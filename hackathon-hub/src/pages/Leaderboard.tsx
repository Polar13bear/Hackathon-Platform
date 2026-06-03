import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Trophy, MapPin, Medal } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { getLeaderboard, type LeaderboardUser } from "@/lib/api";

const BADGE_META: Record<string, { label: string; emoji: string }> = {
  first_hackathon: { label: "First Hackathon", emoji: "🎯" },
  team_player: { label: "Team Player", emoji: "🤝" },
  "10x_hacker": { label: "10x Hacker", emoji: "⚡" },
  winner: { label: "Winner", emoji: "🏆" },
  networker: { label: "Networker", emoji: "🌐" },
};

const RANK_COLORS = ["text-yellow-400", "text-slate-300", "text-amber-600"];

export default function Leaderboard() {
  const [leaders, setLeaders] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLeaderboard().then((r) => setLeaders(r.leaders)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 pt-24 pb-12 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            <span className="text-gradient-primary">Leaderboard</span>
          </h1>
          <p className="text-muted-foreground">Top hackers ranked by hackathons completed and wins</p>
        </motion.div>

        {loading ? (
          <div className="space-y-3">{[...Array(10)].map((_, i) => <div key={i} className="h-20 rounded-xl border border-border bg-card animate-pulse" />)}</div>
        ) : (
          <div className="space-y-3">
            {leaders.map((user, i) => (
              <motion.div key={user._id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`flex items-center gap-4 rounded-xl border bg-card p-4 ${i < 3 ? "border-primary/30" : "border-border"}`}>
                {/* Rank */}
                <div className={`text-xl font-bold w-8 text-center shrink-0 ${RANK_COLORS[i] || "text-muted-foreground"}`}>
                  {i < 3 ? <Medal className="h-5 w-5 mx-auto" /> : `#${i + 1}`}
                </div>

                {/* Avatar */}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-sm font-bold text-primary">
                  {user.avatar}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground">{user.name}</p>
                  {user.location && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" />{user.location}
                    </p>
                  )}
                  {user.badges.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {user.badges.map((b) => (
                        <span key={b} className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">
                          {BADGE_META[b]?.emoji} {BADGE_META[b]?.label || b}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-1 text-sm font-semibold text-foreground justify-end">
                    <Trophy className="h-3.5 w-3.5 text-primary" />{user.hackathonsCompleted}
                  </div>
                  {user.wins > 0 && (
                    <p className="text-xs text-yellow-400">{user.wins} win{user.wins > 1 ? "s" : ""}</p>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
