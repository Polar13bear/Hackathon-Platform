const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    // "dm" for direct message, "team" for hackathon team room
    type: { type: String, enum: ["dm", "team"], required: true },

    // For DMs: sorted pair of user IDs joined by "_" e.g. "abc_xyz"
    // For team rooms: hackathon ID
    roomId: { type: String, required: true, index: true },

    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Message", messageSchema);
