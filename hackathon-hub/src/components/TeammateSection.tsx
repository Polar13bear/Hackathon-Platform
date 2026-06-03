import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { fetchTeammates, type TeammateUser } from "@/lib/api";
import TeammateCard from "./TeammateCard";
import { Search } from "lucide-react";

const allSkills = ["All", "React", "Python", "Solidity", "UI/UX", "TensorFlow", "Node.js", "IoT"];

const TeammateSection = () => {
  const [skillFilter, setSkillFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [teammates, setTeammates] = useState<TeammateUser[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (skillFilter !== "All") params.skill = skillFilter;
    if (search) params.search = search;
    fetchTeammates(params)
      .then((res) => setTeammates(res.teammates))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [skillFilter, search]);

  useEffect(() => {
    const timer = setTimeout(load, 300); // debounce search
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <section id="teammates" className="py-20 relative">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Find Your <span className="text-gradient-accent">Dream Team</span>
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Browse talented developers, designers, and creators looking for teammates.
          </p>
        </motion.div>

        <div className="max-w-md mx-auto mb-6">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input type="text" placeholder="Search by name or skill..."
              className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="flex justify-center flex-wrap gap-2 mb-8">
          {allSkills.map((s) => (
            <button key={s} onClick={() => setSkillFilter(s)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                skillFilter === s
                  ? "bg-glow-secondary text-secondary-foreground shadow-[0_0_15px_hsl(260_80%_60%/0.2)]"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}>
              {s}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5 h-52 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {teammates.map((t, i) => (
              <motion.div key={t._id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.1 }}>
                <TeammateCard teammate={t} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default TeammateSection;
