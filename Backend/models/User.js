const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    avatar: { type: String, default: "" }, // initials or image URL
    role: { type: String, enum: ["student", "organizer", "admin"], default: "student" },
    // Profile fields (used in teammate discovery)
    skills: [{ type: String }],
    bio: { type: String, default: "" },
    location: { type: String, default: "" },
    lookingFor: { type: String, default: "" },
    hackathonsCompleted: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    badges: [{ type: String }], // e.g. "first_hackathon", "team_player", "10x_hacker", "winner"
    // Connections
    connections: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    connectionRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
