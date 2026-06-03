const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["connection_request", "connection_accepted", "team_message", "submission_status", "announcement", "team_invite"],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    link: { type: String, default: "" }, // frontend route to navigate to
    meta: { type: mongoose.Schema.Types.Mixed, default: {} }, // extra data
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
