const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hackathon: { type: mongoose.Schema.Types.ObjectId, ref: "Hackathon", required: true },
    leader: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    invites: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // pending invites
    maxSize: { type: Number, default: 4 },
    description: { type: String, default: "" },
    skills: [{ type: String }], // skills the team is looking for
    isOpen: { type: Boolean, default: true }, // open for new members
  },
  { timestamps: true }
);

module.exports = mongoose.model("Team", teamSchema);
