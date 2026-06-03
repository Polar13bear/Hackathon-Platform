import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getPlatformStats } from "@/lib/api";

const domains = ["All Domains", "AI / ML", "Web Dev", "Blockchain", "IoT", "Cybersecurity", "Mobile", "Data Science"];
const locations = ["Global", "India", "Pune", "Mumbai", "Bangalore", "Delhi", "Remote"];

const HeroSection = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();
  const [stats, setStats] = useState<{ hackathons: number; students: number; submissions: number; cities: number } | null>(null);

  useEffect(() => {
    getPlatformStats().then(setStats).catch(() => {});
  }, []);

  const handleSearch = () => {
    navigate(`/hackathons${searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : ""}`);
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-16 bg-grid overflow-hidden">
      {/* Glow orbs */}
      <div className="absolute top-1/4 -left-32 w-64 h-64 rounded-full bg-primary/5 blur-[100px] animate-float" />
      <div className="absolute bottom-1/4 -right-32 w-64 h-64 rounded-full bg-glow-secondary/5 blur-[100px] animate-float" style={{ animationDelay: "3s" }} />

      <div className="container mx-auto px-4 text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            {stats ? `${stats.hackathons}+ Active Hackathons Worldwide` : "Active Hackathons Worldwide"}
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-6">
            Discover. Team Up.
            <br />
            <span className="text-gradient-primary">Hack Together.</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            Your centralized platform to find hackathons, build dream teams, and create 
            something extraordinary — all in one place.
          </p>
        </motion.div>

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="max-w-3xl mx-auto"
        >
          <div className="flex flex-col sm:flex-row gap-3 p-3 rounded-2xl border border-border bg-card/80 backdrop-blur-sm border-glow animate-pulse-glow">
            <div className="flex-1 flex items-center gap-2 px-3">
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                type="text"
                placeholder="Search hackathons, skills, or domains..."
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <select className="bg-muted text-sm text-foreground rounded-lg px-3 py-2 outline-none border border-border">
                {domains.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select className="bg-muted text-sm text-foreground rounded-lg px-3 py-2 outline-none border border-border">
                {locations.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
              <Button variant="hero" className="shrink-0" onClick={handleSearch}>
                Search
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <span className="text-xs text-muted-foreground">Popular:</span>
            {["AI / ML", "Web3", "Open Source", "FinTech"].map((tag) => (
              <button
                key={tag}
                className="text-xs text-primary/70 hover:text-primary border border-primary/10 hover:border-primary/30 rounded-full px-3 py-1 transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.6 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-2xl mx-auto mt-16"
        >
          {[
            { value: stats?.hackathons ?? "—", label: "Hackathons" },
            { value: stats?.students ?? "—", label: "Students" },
            { value: stats?.submissions ?? "—", label: "Projects Submitted" },
            { value: stats?.cities ?? "—", label: "Cities" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-2xl md:text-3xl font-bold text-gradient-primary">{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
