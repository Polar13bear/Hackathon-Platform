import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Trophy, MessageCircle } from "lucide-react";
import type { TeammateUser } from "@/lib/api";
import { sendConnectRequest } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const TeammateCard = ({ teammate }: { teammate: TeammateUser }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleConnect = async () => {
    if (!user) { navigate("/signin"); return; }
    setLoading(true);
    try {
      await sendConnectRequest(teammate._id);
      setSent(true);
      setFeedback("Request sent!");
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="group rounded-xl border border-border bg-card p-5 card-hover">
      <div className="flex items-start gap-3 mb-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-sm font-bold text-primary">
          {teammate.avatar}
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground truncate">{teammate.name}</h3>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" /><span>{teammate.location}</span>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{teammate.bio}</p>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {teammate.skills.map((s) => (
          <Badge key={s} variant="skill" className="text-[10px]">{s}</Badge>
        ))}
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
        <Trophy className="h-3 w-3 text-primary" />
        <span>{teammate.hackathonsCompleted} hackathons completed</span>
      </div>

      <div className="text-xs text-muted-foreground mb-4 italic">
        Looking for: {teammate.lookingFor}
      </div>

      {feedback && (
        <p className={`text-xs mb-2 text-center ${sent ? "text-primary" : "text-destructive"}`}>
          {feedback}
        </p>
      )}

      <Button
        variant={sent ? "outline" : "hero-outline"}
        size="sm"
        className="w-full gap-1.5"
        disabled={sent || loading}
        onClick={handleConnect}
      >
        <MessageCircle className="h-3 w-3" />
        {loading ? "Sending..." : sent ? "Request Sent ✓" : "Connect"}
      </Button>
    </div>
  );
};

export default TeammateCard;
