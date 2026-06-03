const express = require("express");
const Hackathon = require("../models/Hackathon");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { protect, organizerOnly } = require("../middleware/auth");
const { sendRegistrationConfirmation } = require("../utils/email");
const { awardBadges } = require("../utils/badges");

const router = express.Router();

// GET /api/hackathons
router.get("/", async (req, res) => {
  try {
    const { mode, domain, search, registrationOpen, page = 1, limit = 10 } = req.query;
    const query = {};
    if (mode && mode !== "all") query.mode = mode.toLowerCase();
    if (registrationOpen !== undefined) query.registrationOpen = registrationOpen === "true";
    if (domain) query.domains = { $regex: domain, $options: "i" };
    if (search) query.$text = { $search: search };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Hackathon.countDocuments(query);
    const hackathons = await Hackathon.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
    res.json({ hackathons, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/hackathons/:id
router.get("/:id", async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id).populate("createdBy", "name email");
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
    res.json({ hackathon });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/hackathons - organizer/admin creates
router.post("/", protect, organizerOnly, async (req, res) => {
  try {
    const hackathon = await Hackathon.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ hackathon });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/hackathons/:id - organizer (own) or admin
router.put("/:id", protect, organizerOnly, async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
    // Organizers can only edit their own
    if (req.user.role === "organizer" && hackathon.createdBy.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not your hackathon" });

    const updated = await Hackathon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ hackathon: updated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/hackathons/:id
router.delete("/:id", protect, organizerOnly, async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
    if (req.user.role === "organizer" && hackathon.createdBy.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not your hackathon" });
    await hackathon.deleteOne();
    res.json({ message: "Hackathon deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/hackathons/:id/registrations - organizer views who registered
router.get("/:id/registrations", protect, organizerOnly, async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id)
      .populate("registeredUsers", "name email avatar skills location");
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
    if (req.user.role === "organizer" && hackathon.createdBy.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not your hackathon" });
    res.json({ registrations: hackathon.registeredUsers, total: hackathon.registeredUsers.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/hackathons/:id/register - student registers + sends confirmation email
router.post("/:id/register", protect, async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
    if (!hackathon.registrationOpen) return res.status(400).json({ message: "Registration is closed" });
    if (hackathon.registeredUsers.includes(req.user._id))
      return res.status(400).json({ message: "Already registered" });

    hackathon.registeredUsers.push(req.user._id);
    hackathon.participants = hackathon.registeredUsers.length;
    await hackathon.save();

    // Update user stats + award badges
    const user = await User.findById(req.user._id);
    user.hackathonsCompleted = (user.hackathonsCompleted || 0) + 1;
    await user.save();
    await awardBadges(req.user._id);

    // Send confirmation email (non-blocking)
    sendRegistrationConfirmation(user, hackathon);

    // In-app notification
    await Notification.create({
      recipient: req.user._id, type: "submission_status",
      title: "Registration Confirmed",
      message: `You're registered for ${hackathon.title}!`,
      link: "/dashboard",
    });

    res.json({ message: "Registered successfully", participants: hackathon.participants });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

// POST /api/hackathons/:id/announce — broadcast message to all registrants
router.post("/:id/announce", protect, organizerOnly, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: "Message required" });
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
    if (req.user.role === "organizer" && hackathon.createdBy.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not your hackathon" });

    // Create notification for every registered user
    const notifications = hackathon.registeredUsers.map((uid) => ({
      recipient: uid, type: "announcement",
      title: `📢 ${hackathon.title}`,
      message, link: "/hackathons",
    }));
    await Notification.insertMany(notifications);
    res.json({ message: `Announcement sent to ${hackathon.registeredUsers.length} participants` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/hackathons/:id/analytics — registration + submission stats
router.get("/:id/analytics", protect, organizerOnly, async (req, res) => {
  try {
    const Submission = require("../models/Submission");
    const hackathon = await Hackathon.findById(req.params.id)
      .populate("registeredUsers", "createdAt skills location");
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });

    const submissions = await Submission.find({ hackathon: req.params.id });

    // Registrations per day (last 30 days)
    const regByDay = {};
    hackathon.registeredUsers.forEach((u) => {
      const day = new Date(u.createdAt).toISOString().split("T")[0];
      regByDay[day] = (regByDay[day] || 0) + 1;
    });

    // Submission progress breakdown
    const progressBreakdown = { idea: 0, planning: 0, building: 0, testing: 0, submitted: 0 };
    submissions.forEach((s) => { progressBreakdown[s.progress] = (progressBreakdown[s.progress] || 0) + 1; });

    // Domain popularity from registrant skills
    const skillCount = {};
    hackathon.registeredUsers.forEach((u) => {
      u.skills?.forEach((s) => { skillCount[s] = (skillCount[s] || 0) + 1; });
    });
    const topSkills = Object.entries(skillCount).sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([skill, count]) => ({ skill, count }));

    res.json({
      totalRegistrations: hackathon.participants,
      totalSubmissions: submissions.length,
      registrationsByDay: Object.entries(regByDay).map(([date, count]) => ({ date, count })),
      progressBreakdown: Object.entries(progressBreakdown).map(([stage, count]) => ({ stage, count })),
      topSkills,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/hackathons/:id/export — export registrations as CSV
router.get("/:id/export", protect, organizerOnly, async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id)
      .populate("registeredUsers", "name email skills location hackathonsCompleted");
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });

    const rows = [["Name", "Email", "Location", "Skills", "Hackathons Completed"]];
    hackathon.registeredUsers.forEach((u) => {
      rows.push([u.name, u.email, u.location || "", (u.skills || []).join("; "), u.hackathonsCompleted || 0]);
    });
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${hackathon.title}-registrations.csv"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
