const mongoose = require("mongoose");

const hackathonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    organizer: { type: String, required: true },
    date: { type: String, required: true }, // e.g. "Mar 15-17, 2026"
    startDate: { type: Date },
    endDate: { type: Date },
    mode: { type: String, enum: ["online", "offline", "hybrid"], required: true },
    location: { type: String, default: "Remote" },
    domains: [{ type: String }],
    prizePool: { type: String, default: "TBD" },
    participants: { type: Number, default: 0 },
    registrationOpen: { type: Boolean, default: true },
    registrationDeadline: { type: Date },
    description: { type: String, default: "" },
    websiteUrl: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    registeredUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

// Text index for search
hackathonSchema.index({ title: "text", organizer: "text", domains: "text" });

module.exports = mongoose.model("Hackathon", hackathonSchema);
