import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, MapPin, Users, Trophy } from "lucide-react";
import type { Hackathon } from "@/lib/api";
import { registerForHackathon } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

// Parse date strings like "Mar 15-17, 2026" or "Apr 12, 2026"
// Returns true if the hackathon end date is in the past
const isHackathonPast = (dateStr: string): boolean => {
  try {
    // Extract the last date part — handles "Mar 15-17, 2026" and "Apr 12, 2026"
    const cleaned = dateStr.replace(/(\w+ )(\d+)-(\d+)(, \d+)/, "$1$3$4"); // "Mar 17, 2026"
    const parsed = new Date(cleaned);
    if (isNaN(parsed.getTime())) return false;
    // Compare with today (end of day)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return parsed < today;
  } catch {
    return false;
  }
};

const HackathonCard = ({ hackathon }: { hackathon: Hackathon }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [feedback, setFeedback] = useState("");

  const modeVariant =
    hackathon.mode === "online" ? "online" : hackathon.mode === "offline" ? "offline" : "domain";

  const isPast = isHackathonPast(hackathon.date);
  const canRegister = hackathon.registrationOpen && !isPast && !registered;

  const handleRegister = async () => {
    if (!user) { navigate("/signin"); return; }
    setLoading(true);
    try {
      await registerForHackathon(hackathon._id);
      setRegistered(true);
      setFeedback("Registered!");
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="group rounded-xl border border-border bg-card p-5 card-hover">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
            {hackathon.title}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">{hackathon.organizer}</p>
        </div>
        <Badge variant={modeVariant} className="capitalize text-[10px]">{hackathon.mode}</Badge>
        {isPast && <Badge variant="outline" className="text-[10px] text-muted-foreground">Ended</Badge>}
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Calendar className="h-3 w-3" /><span>{hackathon.date}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <MapPin className="h-3 w-3" /><span>{hackathon.location}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Users className="h-3 w-3" /><span>{hackathon.participants} participants</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Trophy className="h-3 w-3 text-primary" />
          <span className="font-medium text-foreground">{hackathon.prizePool}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-4">
        {hackathon.domains.map((d) => (
          <Badge key={d} variant="domain" className="text-[10px]">{d}</Badge>
        ))}
      </div>

      {feedback && (
        <p className={`text-xs mb-2 text-center ${registered ? "text-primary" : "text-destructive"}`}>
          {feedback}
        </p>
      )}

      <Button
        variant={canRegister ? "hero" : "outline"}
        size="sm"
        className="w-full"
        disabled={!canRegister || loading}
        onClick={handleRegister}
      >
        {loading ? "Registering..." : registered ? "Registered ✓" : isPast ? "Hackathon Ended" : hackathon.registrationOpen ? "Register Now" : "Registration Closed"}
      </Button>
    </div>
  );
};

export default HackathonCard;
