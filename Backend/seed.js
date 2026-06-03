const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");
const Hackathon = require("./models/Hackathon");

const hackathonsData = [
  { title: "HackAI 2027", organizer: "TechCorp India", date: "Mar 15-17, 2027", mode: "offline", location: "Pune, India", domains: ["AI / ML", "Data Science"], prizePool: "₹5,00,000", participants: 320, registrationOpen: true },
  { title: "Web3 Global Hack", organizer: "ETHGlobal", date: "Apr 5-7, 2027", mode: "online", location: "Remote", domains: ["Blockchain", "Web3"], prizePool: "$50,000", participants: 1200, registrationOpen: true },
  { title: "IoTech Challenge", organizer: "IEEE Pune", date: "Mar 28-30, 2027", mode: "offline", location: "Mumbai, India", domains: ["IoT", "Embedded Systems"], prizePool: "₹3,00,000", participants: 180, registrationOpen: true },
  { title: "CyberShield CTF", organizer: "NASSCOM", date: "Apr 12, 2027", mode: "online", location: "Global", domains: ["Cybersecurity"], prizePool: "$20,000", participants: 800, registrationOpen: false },
  { title: "FullStack Fiesta", organizer: "DevCommunity", date: "May 1-3, 2027", mode: "hybrid", location: "Bangalore, India", domains: ["Web Dev", "Mobile"], prizePool: "₹4,00,000", participants: 500, registrationOpen: true },
  { title: "Green Tech Hack", organizer: "ClimateAction", date: "May 10-12, 2027", mode: "online", location: "Remote", domains: ["Sustainability", "AI / ML"], prizePool: "$30,000", participants: 650, registrationOpen: true },
];

const usersData = [
  { name: "Priya Sharma", email: "priya@example.com", password: "password123", avatar: "PS", skills: ["React", "TypeScript", "Node.js"], bio: "Full-stack developer passionate about building scalable web apps.", location: "Pune, India", lookingFor: "AI/ML hackathon team", hackathonsCompleted: 8 },
  { name: "Arjun Patel", email: "arjun@example.com", password: "password123", avatar: "AP", skills: ["Python", "TensorFlow", "Computer Vision"], bio: "ML engineer with research experience in computer vision and NLP.", location: "Bangalore, India", lookingFor: "Web3 + AI hackathon team", hackathonsCompleted: 12 },
  { name: "Sneha Reddy", email: "sneha@example.com", password: "password123", avatar: "SR", skills: ["UI/UX", "Figma", "React Native"], bio: "Designer who codes. Love creating beautiful, accessible interfaces.", location: "Mumbai, India", lookingFor: "Mobile app hackathon team", hackathonsCompleted: 5 },
  { name: "Rohit Gupta", email: "rohit@example.com", password: "password123", avatar: "RG", skills: ["Solidity", "Rust", "Web3"], bio: "Blockchain dev building the decentralized future.", location: "Delhi, India", lookingFor: "Blockchain hackathon team", hackathonsCompleted: 15 },
  { name: "Ananya Singh", email: "ananya@example.com", password: "password123", avatar: "AS", skills: ["Python", "Data Analysis", "SQL"], bio: "Data scientist turning messy data into actionable insights.", location: "Pune, India", lookingFor: "Data science hackathon", hackathonsCompleted: 6 },
  { name: "Karthik Nair", email: "karthik@example.com", password: "password123", avatar: "KN", skills: ["Arduino", "Raspberry Pi", "Embedded C"], bio: "Hardware hacker and IoT enthusiast.", location: "Chennai, India", lookingFor: "IoT hackathon team", hackathonsCompleted: 9 },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  await Hackathon.deleteMany({});
  await User.deleteMany({});
  console.log("Cleared existing data");

  await Hackathon.insertMany(hackathonsData);
  console.log("Seeded hackathons");

  // Hash passwords before inserting users
  const hashedUsers = await Promise.all(
    usersData.map(async (u) => ({ ...u, password: await bcrypt.hash(u.password, 12) }))
  );
  await User.insertMany(hashedUsers);
  console.log("Seeded users");

  console.log("Seed complete!");
  process.exit(0);
}

seed().catch((err) => { console.error(err); process.exit(1); });
