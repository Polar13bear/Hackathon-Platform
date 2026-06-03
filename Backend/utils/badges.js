const User = require("../models/User");

const BADGE_RULES = [
  { id: "first_hackathon", label: "First Hackathon", check: (u) => u.hackathonsCompleted >= 1 },
  { id: "team_player", label: "Team Player", check: (u) => u.connections.length >= 3 },
  { id: "10x_hacker", label: "10x Hacker", check: (u) => u.hackathonsCompleted >= 10 },
  { id: "winner", label: "Winner 🏆", check: (u) => u.wins >= 1 },
  { id: "networker", label: "Networker", check: (u) => u.connections.length >= 10 },
];

const awardBadges = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return;
  let updated = false;
  for (const rule of BADGE_RULES) {
    if (!user.badges.includes(rule.id) && rule.check(user)) {
      user.badges.push(rule.id);
      updated = true;
    }
  }
  if (updated) await user.save();
  return user.badges;
};

const BADGE_META = {
  first_hackathon: { label: "First Hackathon", emoji: "🎯", color: "text-primary" },
  team_player: { label: "Team Player", emoji: "🤝", color: "text-blue-400" },
  "10x_hacker": { label: "10x Hacker", emoji: "⚡", color: "text-yellow-400" },
  winner: { label: "Winner", emoji: "🏆", color: "text-primary" },
  networker: { label: "Networker", emoji: "🌐", color: "text-purple-400" },
};

module.exports = { awardBadges, BADGE_META };
