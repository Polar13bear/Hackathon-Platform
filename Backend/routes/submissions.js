const express = require("express");
const Submission = require("../models/Submission");
const Hackathon = require("../models/Hackathon");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { protect, organizerOnly } = require("../middleware/auth");
const { awardBadges } = require("../utils/badges");

const router = express.Router();

// GET /api/submissions/my  — all my submissions
router.get("/my", protect, async (req, res) => {
  try {
    const submissions = await Submission.find({ submittedBy: req.user._id })
      .populate("hackathon", "title date location mode prizePool domains organizer")
      .sort({ updatedAt: -1 });
    res.json({ submissions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/submissions/hackathon/:hackathonId  — organizer views all submissions for a hackathon
router.get("/hackathon/:hackathonId", protect, organizerOnly, async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.hackathonId);
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
    if (req.user.role === "organizer" && hackathon.createdBy.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not your hackathon" });

    const submissions = await Submission.find({ hackathon: req.params.hackathonId })
      .populate("submittedBy", "name email avatar skills")
      .sort({ createdAt: -1 });
    res.json({ submissions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/submissions  — create or update submission (upsert)
router.post("/", protect, async (req, res) => {
  try {
    const { hackathonId, projectTitle, description, techStack, repoUrl, demoUrl, presentationUrl, progress } = req.body;
    if (!hackathonId || !projectTitle || !description)
      return res.status(400).json({ message: "hackathonId, projectTitle and description are required" });

    // Must be registered for the hackathon
    const hackathon = await Hackathon.findById(hackathonId);
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
    if (!hackathon.registeredUsers.map(String).includes(req.user._id.toString()))
      return res.status(403).json({ message: "You must register for this hackathon first" });

    const submission = await Submission.findOneAndUpdate(
      { hackathon: hackathonId, submittedBy: req.user._id },
      { projectTitle, description, techStack, repoUrl, demoUrl, presentationUrl,
        progress: progress || "idea", hackathon: hackathonId, submittedBy: req.user._id },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ submission });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/submissions/:id/progress  — update just the progress stage
router.patch("/:id/progress", protect, async (req, res) => {
  try {
    const { progress } = req.body;
    const submission = await Submission.findOne({ _id: req.params.id, submittedBy: req.user._id });
    if (!submission) return res.status(404).json({ message: "Submission not found" });
    submission.progress = progress;
    await submission.save();
    res.json({ submission });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/submissions/:id/review  — organizer reviews a submission
router.patch("/:id/review", protect, organizerOnly, async (req, res) => {
  try {
    const { status, organizerNote } = req.body;
    const submission = await Submission.findByIdAndUpdate(
      req.params.id, { status, organizerNote }, { new: true }
    ).populate("submittedBy", "name email avatar");
    if (!submission) return res.status(404).json({ message: "Submission not found" });

    // Award winner badge + increment wins
    if (status === "winner") {
      await User.findByIdAndUpdate(submission.submittedBy._id, { $inc: { wins: 1 } });
      await awardBadges(submission.submittedBy._id);
    }

    // Notify the submitter
    const statusMessages = {
      reviewed: "Your submission has been reviewed by the organizer.",
      shortlisted: "🎉 Your project has been shortlisted!",
      winner: "🏆 Congratulations! Your project won!",
    };
    if (statusMessages[status]) {
      await Notification.create({
        recipient: submission.submittedBy._id, type: "submission_status",
        title: `Submission Update: ${submission.projectTitle}`,
        message: statusMessages[status],
        link: "/dashboard",
      });
    }

    res.json({ submission });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
