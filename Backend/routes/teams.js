const express = require("express");
const Team = require("../models/Team");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/auth");

const router = express.Router();

// GET /api/teams?hackathonId=xxx — list open teams for a hackathon
router.get("/", async (req, res) => {
  try {
    const { hackathonId } = req.query;
    const query = { isOpen: true };
    if (hackathonId) query.hackathon = hackathonId;
    const teams = await Team.find(query)
      .populate("leader", "name avatar")
      .populate("members", "name avatar skills")
      .populate("hackathon", "title date");
    res.json({ teams });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/teams/my — teams I'm in
router.get("/my", protect, async (req, res) => {
  try {
    const teams = await Team.find({ $or: [{ leader: req.user._id }, { members: req.user._id }] })
      .populate("leader", "name avatar")
      .populate("members", "name avatar skills")
      .populate("hackathon", "title date location");
    res.json({ teams });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/teams — create a team
router.post("/", protect, async (req, res) => {
  try {
    const { name, hackathonId, description, skills, maxSize } = req.body;
    if (!name || !hackathonId) return res.status(400).json({ message: "Name and hackathonId required" });
    const team = await Team.create({
      name, hackathon: hackathonId, leader: req.user._id,
      members: [req.user._id], description, skills, maxSize: maxSize || 4,
    });
    await team.populate(["leader", "hackathon"]);
    res.status(201).json({ team });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/teams/:id/invite — invite a user
router.post("/:id/invite", protect, async (req, res) => {
  try {
    const { userId } = req.body;
    const team = await Team.findById(req.params.id).populate("hackathon", "title");
    if (!team) return res.status(404).json({ message: "Team not found" });
    if (team.leader.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Only the team leader can invite" });
    if (team.members.length >= team.maxSize)
      return res.status(400).json({ message: "Team is full" });
    if (team.invites.includes(userId))
      return res.status(400).json({ message: "Already invited" });

    team.invites.push(userId);
    await team.save();

    // Create notification for invited user
    await Notification.create({
      recipient: userId, type: "team_invite",
      title: "Team Invitation",
      message: `${req.user.name} invited you to join team "${team.name}" for ${team.hackathon.title}`,
      link: "/dashboard",
      meta: { teamId: team._id },
    });

    res.json({ message: "Invitation sent" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/teams/:id/join — accept invite / join open team
router.post("/:id/join", protect, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: "Team not found" });
    if (team.members.includes(req.user._id))
      return res.status(400).json({ message: "Already a member" });
    if (team.members.length >= team.maxSize)
      return res.status(400).json({ message: "Team is full" });

    team.members.push(req.user._id);
    team.invites = team.invites.filter((id) => id.toString() !== req.user._id.toString());
    if (team.members.length >= team.maxSize) team.isOpen = false;
    await team.save();
    res.json({ message: "Joined team" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/teams/:id/leave — leave a team
router.delete("/:id/leave", protect, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: "Team not found" });
    team.members = team.members.filter((id) => id.toString() !== req.user._id.toString());
    team.isOpen = true;
    await team.save();
    res.json({ message: "Left team" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/teams/:id — update team (leader only)
router.put("/:id", protect, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: "Team not found" });
    if (team.leader.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Only leader can update" });
    const { name, description, skills, maxSize, isOpen } = req.body;
    Object.assign(team, { name, description, skills, maxSize, isOpen });
    await team.save();
    res.json({ team });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
