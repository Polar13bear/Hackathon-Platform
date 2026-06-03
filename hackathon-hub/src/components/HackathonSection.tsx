import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { fetchHackathons, type Hackathon } from "@/lib/api";
import HackathonCard from "./HackathonCard";

const filters = ["All", "Online", "Offline", "Hybrid"];

const HackathonSection = () => {
  const [activeFilter, setActiveFilter] = useState("All");
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (activeFilter !== "All") params.mode = activeFilter.toLowerCase();
    fetchHackathons(params)
      .then((res) => setHackathons(res.hackathons))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [activeFilter]);

  return (
    <section id="hackathons" className="py-20 relative">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Trending <span className="text-gradient-primary">Hackathons</span>
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Browse upcoming hackathons and find the perfect challenge for your skills.
          </p>
        </motion.div>

        <div className="flex justify-center gap-2 mb-8">
          {filters.map((f) => (
            <button key={f} onClick={() => setActiveFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                activeFilter === f
                  ? "bg-primary text-primary-foreground shadow-[0_0_15px_hsl(185_100%_50%/0.2)]"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}>
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5 h-64 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {hackathons.map((h, i) => (
              <motion.div key={h._id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.1 }}>
                <HackathonCard hackathon={h} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default HackathonSection;
