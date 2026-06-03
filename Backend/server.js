const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const hackathonRoutes = require("./routes/hackathons");
const teammateRoutes = require("./routes/teammates");
const chatRoutes = require("./routes/chat");
const submissionRoutes = require("./routes/submissions");
const notificationRoutes = require("./routes/notifications");
const teamRoutes = require("./routes/teams");
const Message = require("./models/Message");
const User = require("./models/User");

const app = express();
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: { origin: "http://localhost:8080", credentials: true },
});

// Middleware
app.use(cors({ origin: "http://localhost:8080", credentials: true }));
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/hackathons", hackathonRoutes);
app.use("/api/teammates", teammateRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/teams", teamRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Leaderboard
app.get("/api/leaderboard", async (req, res) => {
  try {
    const leaders = await User.find({ role: "student" })
      .select("name avatar hackathonsCompleted wins badges location")
      .sort({ hackathonsCompleted: -1, wins: -1 })
      .limit(20);
    res.json({ leaders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Public stats endpoint
app.get("/api/stats", async (req, res) => {
  try {
    const Hackathon = require("./models/Hackathon");
    const Submission = require("./models/Submission");

    const [hackathonCount, studentCount, submissionCount, locationData] = await Promise.all([
      Hackathon.countDocuments(),
      User.countDocuments({ role: "student" }),
      Submission.countDocuments(),
      Hackathon.distinct("location"),
    ]);

    const cities = locationData.filter(
      (l) => l && l.toLowerCase() !== "remote" && l.toLowerCase() !== "global"
    ).length;

    res.json({ hackathons: hackathonCount, students: studentCount, submissions: submissionCount, cities });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.use((req, res) => res.status(404).json({ message: "Route not found" }));
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Internal server error" });
});

// ── Socket.io ──────────────────────────────────────────────────────────────
const dmRoomId = (a, b) => [a, b].sort().join("_");

// Auth middleware for sockets
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("No token"));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("name avatar");
    if (!user) return next(new Error("User not found"));
    socket.user = user;
    next();
  } catch {
    next(new Error("Invalid token"));
  }
});

io.on("connection", (socket) => {
  const uid = socket.user._id.toString();
  console.log(`Socket connected: ${socket.user.name}`);

  // Join a personal room so we can target this user
  socket.join(`user:${uid}`);

  // ── Join a DM room ──
  socket.on("join:dm", (otherUserId) => {
    const room = dmRoomId(uid, otherUserId);
    socket.join(room);
  });

  // ── Join a team/hackathon room ──
  socket.on("join:team", (hackathonId) => {
    socket.join(`team:${hackathonId}`);
  });

  // ── Send DM ──
  socket.on("send:dm", async ({ toUserId, content }) => {
    if (!content?.trim()) return;
    const room = dmRoomId(uid, toUserId);
    const msg = await Message.create({
      type: "dm", roomId: room,
      sender: socket.user._id, content: content.trim(),
    });
    const populated = await msg.populate("sender", "name avatar");
    // Emit to both users
    io.to(room).emit("message:dm", populated);
    // Notify recipient if not in room
    io.to(`user:${toUserId}`).emit("notification:dm", {
      from: { id: uid, name: socket.user.name, avatar: socket.user.avatar },
      preview: content.trim().slice(0, 60),
    });
  });

  // ── Send team message ──
  socket.on("send:team", async ({ hackathonId, content }) => {
    if (!content?.trim()) return;
    const msg = await Message.create({
      type: "team", roomId: hackathonId,
      sender: socket.user._id, content: content.trim(),
    });
    const populated = await msg.populate("sender", "name avatar");
    io.to(`team:${hackathonId}`).emit("message:team", populated);
  });

  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.user.name}`);
  });
});

// ── Start ──────────────────────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB Atlas");
    httpServer.listen(process.env.PORT || 5000, () => {
      console.log(`Server running on port ${process.env.PORT || 5000}`);
    });

    // ── Cron: daily check for hackathons closing in 24h ──
    const cron = require("node-cron");
    const Hackathon = require("./models/Hackathon");
    const { sendDeadlineReminder } = require("./utils/email");

    cron.schedule("0 9 * * *", async () => {
      console.log("Running deadline reminder cron...");
      try {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split("T")[0];

        const hackathons = await Hackathon.find({ registrationOpen: true })
          .populate("registeredUsers", "name email");

        for (const h of hackathons) {
          // Check if registration deadline is tomorrow
          if (h.registrationDeadline) {
            const deadlineStr = new Date(h.registrationDeadline).toISOString().split("T")[0];
            if (deadlineStr === tomorrowStr) {
              for (const user of h.registeredUsers) {
                sendDeadlineReminder(user, h);
              }
            }
          }
        }
      } catch (err) {
        console.error("Cron error:", err.message);
      }
    });
  })
  .catch((err) => { console.error("MongoDB error:", err.message); process.exit(1); });
