const express = require("express");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/auth");

const router = express.Router();

// GET /api/teammates - list with skill/search filters
router.get("/", async (req, res) => {
  try {
    const { skill, search, location, page = 1, limit = 10 } = req.query;
    const query = { role: "student" };

    if (skill && skill !== "all") query.skills = { $regex: skill, $options: "i" };
    if (location) query.location = { $regex: location, $options: "i" };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { skills: { $regex: search, $options: "i" } },
        { bio: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await User.countDocuments(query);
    const teammates = await User.find(query)
      .select("-password -connections -connectionRequests")
      .skip(skip)
      .limit(parseInt(limit));

    res.json({ teammates, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/teammates/:id - single profile
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password -connectionRequests");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ teammate: user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/teammates/:id/connect - send connection request (protected)
router.post("/:id/connect", protect, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString())
      return res.status(400).json({ message: "Cannot connect with yourself" });

    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: "User not found" });

    if (target.connectionRequests.includes(req.user._id))
      return res.status(400).json({ message: "Connection request already sent" });

    if (target.connections.includes(req.user._id))
      return res.status(400).json({ message: "Already connected" });

    target.connectionRequests.push(req.user._id);
    await target.save();

    // Notify target
    await Notification.create({
      recipient: target._id, type: "connection_request",
      title: "New Connection Request",
      message: `${req.user.name} wants to connect with you`,
      link: "/dashboard",
    });

    res.json({ message: "Connection request sent" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/teammates/requests/:id/accept - accept a connection request (protected)
router.put("/requests/:id/accept", protect, async (req, res) => {
  try {
    const me = await User.findById(req.user._id);
    const requesterId = req.params.id;

    if (!me.connectionRequests.includes(requesterId))
      return res.status(400).json({ message: "No connection request from this user" });

    // Add to both users' connections
    me.connections.push(requesterId);
    me.connectionRequests = me.connectionRequests.filter((id) => id.toString() !== requesterId);
    await me.save();

    await User.findByIdAndUpdate(requesterId, { $addToSet: { connections: req.user._id } });

    res.json({ message: "Connection accepted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/teammates/me/connections - get my connections (protected)
router.get("/me/connections", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("connections", "-password -connectionRequests")
      .populate("connectionRequests", "name avatar skills location");

    res.json({
      connections: user.connections,
      pendingRequests: user.connectionRequests,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
