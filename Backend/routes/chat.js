const express = require("express");
const Message = require("../models/Message");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

const router = express.Router();

// Build a stable DM roomId from two user IDs
const dmRoomId = (a, b) => [a, b].sort().join("_");

// GET /api/chat/dm/:userId  - fetch DM history with a user
router.get("/dm/:userId", protect, async (req, res) => {
  try {
    const roomId = dmRoomId(req.user._id.toString(), req.params.userId);
    const messages = await Message.find({ roomId, type: "dm" })
      .populate("sender", "name avatar")
      .sort({ createdAt: 1 })
      .limit(100);
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/chat/team/:hackathonId  - fetch team room history
router.get("/team/:hackathonId", protect, async (req, res) => {
  try {
    const messages = await Message.find({ roomId: req.params.hackathonId, type: "team" })
      .populate("sender", "name avatar")
      .sort({ createdAt: 1 })
      .limit(100);
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/chat/conversations  - list all DM conversations for current user
router.get("/conversations", protect, async (req, res) => {
  try {
    const uid = req.user._id.toString();

    // Find all DM rooms this user is part of
    const rooms = await Message.aggregate([
      { $match: { type: "dm", roomId: { $regex: uid } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: "$roomId", lastMessage: { $first: "$$ROOT" } } },
    ]);

    // Get the other user's info for each room
    const conversations = await Promise.all(
      rooms.map(async (r) => {
        const otherId = r._id.replace(uid, "").replace("_", "");
        const other = await User.findById(otherId).select("name avatar");
        return { roomId: r._id, other, lastMessage: r.lastMessage };
      })
    );

    res.json({ conversations: conversations.filter((c) => c.other) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
