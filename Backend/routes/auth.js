const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/auth");
const { awardBadges } = require("../utils/badges");

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "Please provide name, email and password" });

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: "Email already registered" });

    // Generate avatar initials
    const avatar = name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

    const user = await User.create({ name, email, password, avatar });

    res.status(201).json({
      token: generateToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Please provide email and password" });

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: "Invalid email or password" });

    res.json({
      token: generateToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me  (protected)
router.get("/me", protect, async (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile  (protected) - update own profile
router.put("/profile", protect, async (req, res) => {
  try {
    const { name, bio, location, skills, lookingFor } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { name, bio, location, skills, lookingFor },
      { new: true, runValidators: true }
    ).select("-password");
    res.json({ user: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/my-hackathons - hackathons the logged-in user registered for
router.get("/my-hackathons", protect, async (req, res) => {
  try {
    const Hackathon = require("../models/Hackathon");
    const hackathons = await Hackathon.find({ registeredUsers: req.user._id });
    res.json({ hackathons });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/my-organized - hackathons created by this organizer
router.get("/my-organized", protect, async (req, res) => {
  try {
    const Hackathon = require("../models/Hackathon");
    const hackathons = await Hackathon.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ hackathons });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/connections - my connections + pending requests
router.get("/connections", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("connections", "name avatar skills location bio lookingFor hackathonsCompleted")
      .populate("connectionRequests", "name avatar skills location");
    res.json({ connections: user.connections, pendingRequests: user.connectionRequests });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/connections/:id/accept
router.put("/connections/:id/accept", protect, async (req, res) => {
  try {
    const me = await User.findById(req.user._id);
    const requesterId = req.params.id;
    if (!me.connectionRequests.map(String).includes(requesterId))
      return res.status(400).json({ message: "No request from this user" });
    me.connections.push(requesterId);
    me.connectionRequests = me.connectionRequests.filter((id) => id.toString() !== requesterId);
    await me.save();
    await User.findByIdAndUpdate(requesterId, { $addToSet: { connections: req.user._id } });
    res.json({ message: "Connection accepted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/auth/connections/:id/decline
router.delete("/connections/:id/decline", protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { connectionRequests: req.params.id },
    });
    res.json({ message: "Request declined" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
