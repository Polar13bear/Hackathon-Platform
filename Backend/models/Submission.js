const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    hackathon: { type: mongoose.Schema.Types.ObjectId, ref: "Hackathon", required: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Project details
    projectTitle: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    techStack: [{ type: String }],
    repoUrl: { type: String, default: "" },
    demoUrl: { type: String, default: "" },
    presentationUrl: { type: String, default: "" },

    // Progress tracking — stages a team goes through
    progress: {
      type: String,
      enum: ["idea", "planning", "building", "testing", "submitted"],
      default: "idea",
    },

    // Organizer review
    status: {
      type: String,
      enum: ["pending", "reviewed", "shortlisted", "winner"],
      default: "pending",
    },
    organizerNote: { type: String, default: "" },
  },
  { timestamps: true }
);

// One submission per user per hackathon
submissionSchema.index({ hackathon: 1, submittedBy: 1 }, { unique: true });

module.exports = mongoose.model("Submission", submissionSchema);
