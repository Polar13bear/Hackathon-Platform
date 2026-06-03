import { motion } from "framer-motion";
import { Search, Users, Rocket, Trophy } from "lucide-react";

const steps = [
  {
    icon: Search,
    title: "Discover",
    description: "Browse hackathons by domain, location, and mode. Find the perfect event for you.",
  },
  {
    icon: Users,
    title: "Team Up",
    description: "Find teammates with complementary skills. Connect and form your dream team.",
  },
  {
    icon: Rocket,
    title: "Build & Submit",
    description: "Collaborate on your project, track progress, and submit your hack.",
  },
  {
    icon: Trophy,
    title: "Win & Grow",
    description: "Track achievements, build your portfolio, and level up your career.",
  },
];

const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-20 relative">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            How It <span className="text-gradient-primary">Works</span>
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            From discovery to victory — four simple steps.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
          {steps.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.15 }}
              className="text-center group"
            >
              <div className="flex items-center justify-center mx-auto mb-4 h-14 w-14 rounded-xl border border-primary/20 bg-primary/5 group-hover:bg-primary/10 group-hover:border-primary/40 transition-all duration-300">
                <step.icon className="h-6 w-6 text-primary" />
              </div>
              <div className="text-xs font-mono text-primary/50 mb-1">0{i + 1}</div>
              <h3 className="font-semibold text-foreground mb-1.5">{step.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
