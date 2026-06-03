import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Calendar, MapPin, Trophy, Users, Check, X, Pencil, Save,
  Plus, Github, Globe, Presentation, ChevronDown, ChevronUp, Send,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import {
  getMyHackathons, getMyConnections, acceptConnection, declineConnection,
  updateProfile, getMySubmissions, upsertSubmission, updateProgress,
  type Hackathon, type TeammateUser, type Submission,
} from "@/lib/api";

const tabs = ["My Hackathons", "Connections", "My Profile"] as const;
type Tab = typeof tabs[number];

export default function Dashboard() {
  const { user, loading: authLoading, login, token } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>("My Hackathons");

  useEffect(() => {
    if (!authLoading && !user) navigate("/signin");
  }, [user, authLoading, navigate]);

  if (authLoading || !user) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 pt-24 pb-12 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 border border-primary/30 text-lg font-bold text-primary">
            {user.avatar || user.name[0]}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">{user.name}</h1>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-8 border-b border-border">
          {tabs.map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}>
              {tab}
            </button>
          ))}
        </div>

        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          {activeTab === "My Hackathons" && <MyHackathons />}
          {activeTab === "Connections" && <Connections />}
          {activeTab === "My Profile" && <MyProfile user={user} token={token} login={login} />}
        </motion.div>
      </div>
      <Footer />
    </div>
  );
}

// ── Progress stages config ─────────────────────────────────────────────────
const STAGES: Submission["progress"][] = ["idea", "planning", "building", "testing", "submitted"];
const STAGE_LABELS: Record<Submission["progress"], string> = {
  idea: "💡 Idea", planning: "📋 Planning", building: "🔨 Building",
  testing: "🧪 Testing", submitted: "🚀 Submitted",
};
const STATUS_COLORS: Record<string, string> = {
  pending: "text-muted-foreground", reviewed: "text-blue-400",
  shortlisted: "text-yellow-400", winner: "text-primary",
};

// ── My Hackathons Tab ──────────────────────────────────────────────────────
function MyHackathons() {
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getMyHackathons(), getMySubmissions()])
      .then(([h, s]) => { setHackathons(h.hackathons); setSubmissions(s.submissions); })
      .finally(() => setLoading(false));
  }, []);

  const getSubmission = (hackathonId: string) =>
    submissions.find((s) => (s.hackathon as any)?._id === hackathonId || s.hackathon === hackathonId as any);

  const refreshSubmissions = () =>
    getMySubmissions().then((s) => setSubmissions(s.submissions));

  if (loading) return (
    <div className="space-y-4">{[...Array(3)].map((_, i) =>
      <div key={i} className="h-48 rounded-xl border border-border bg-card animate-pulse" />)}
    </div>
  );

  if (!hackathons.length)
    return <p className="text-center text-muted-foreground py-16">You haven't registered for any hackathons yet.</p>;

  return (
    <div className="space-y-4">
      {hackathons.map((h) => {
        const sub = getSubmission(h._id);
        const isExpanded = expandedId === h._id;
        return (
          <div key={h._id} className="rounded-xl border border-border bg-card overflow-hidden">
            {/* Hackathon header */}
            <div className="p-5">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-foreground">{h.title}</h3>
                    <Badge variant={h.mode === "online" ? "online" : h.mode === "offline" ? "offline" : "domain"} className="capitalize text-[10px]">{h.mode}</Badge>
                    {sub && (
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary`}>
                        {STAGE_LABELS[sub.progress]}
                      </span>
                    )}
                    {sub?.status && sub.status !== "pending" && (
                      <span className={`text-[10px] font-medium capitalize ${STATUS_COLORS[sub.status]}`}>
                        ● {sub.status}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{h.organizer}</p>
                </div>
                <button onClick={() => setExpandedId(isExpanded ? null : h._id)}
                  className="text-muted-foreground hover:text-foreground transition-colors">
                  {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-muted-foreground mb-3">
                <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{h.date}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{h.location}</span>
                <span className="flex items-center gap-1"><Trophy className="h-3 w-3 text-primary" /><span className="text-foreground font-medium">{h.prizePool}</span></span>
              </div>

              {/* Progress bar */}
              {sub && (
                <div className="mt-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs text-muted-foreground">Progress</span>
                    <span className="text-xs text-primary font-medium">{STAGE_LABELS[sub.progress]}</span>
                  </div>
                  <div className="flex gap-1">
                    {STAGES.map((stage, i) => {
                      const currentIdx = STAGES.indexOf(sub.progress);
                      return (
                        <div key={stage} className={`h-1.5 flex-1 rounded-full transition-colors ${
                          i <= currentIdx ? "bg-primary" : "bg-muted"
                        }`} />
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-1 mt-3">
                {h.domains.map((d) => <Badge key={d} variant="domain" className="text-[10px]">{d}</Badge>)}
              </div>
            </div>

            {/* Expanded: submission form + progress controls */}
            {isExpanded && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                className="border-t border-border bg-background/50 px-5 py-5">
                <SubmissionPanel hackathon={h} submission={sub} onSaved={refreshSubmissions} />
              </motion.div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Submission Panel ───────────────────────────────────────────────────────
function SubmissionPanel({ hackathon, submission, onSaved }: {
  hackathon: Hackathon; submission: Submission | undefined; onSaved: () => void;
}) {
  const [techInput, setTechInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    projectTitle: submission?.projectTitle || "",
    description: submission?.description || "",
    techStack: submission?.techStack || [] as string[],
    repoUrl: submission?.repoUrl || "",
    demoUrl: submission?.demoUrl || "",
    presentationUrl: submission?.presentationUrl || "",
    progress: submission?.progress || "idea" as Submission["progress"],
  });

  const addTech = () => {
    const t = techInput.trim();
    if (t && !form.techStack.includes(t)) setForm({ ...form, techStack: [...form.techStack, t] });
    setTechInput("");
  };

  const handleSave = async () => {
    if (!form.projectTitle || !form.description) return setError("Project title and description are required");
    setSaving(true); setError(""); setSuccess("");
    try {
      await upsertSubmission({ hackathonId: hackathon._id, ...form });
      setSuccess("Saved successfully!");
      onSaved();
      setTimeout(() => setSuccess(""), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally { setSaving(false); }
  };

  const handleProgressChange = async (stage: Submission["progress"]) => {
    setForm({ ...form, progress: stage });
    if (submission?._id) {
      await updateProgress(submission._id, stage);
      onSaved();
    }
  };

  return (
    <div className="space-y-5">
      <h3 className="text-sm font-semibold text-foreground">
        {submission ? "Update Your Submission" : "Submit Your Project"}
      </h3>

      {/* Progress stage selector */}
      <div>
        <p className="text-xs text-muted-foreground mb-2">Current Stage</p>
        <div className="flex flex-wrap gap-2">
          {STAGES.map((stage) => (
            <button key={stage} onClick={() => handleProgressChange(stage)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                form.progress === stage
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}>
              {STAGE_LABELS[stage]}
            </button>
          ))}
        </div>
      </div>

      {/* Project details */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5 sm:col-span-2">
          <label className="text-xs text-muted-foreground">Project Title *</label>
          <Input value={form.projectTitle} onChange={(e) => setForm({ ...form, projectTitle: e.target.value })} placeholder="My Awesome Project" />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label className="text-xs text-muted-foreground">Description *</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary resize-none" rows={3}
            placeholder="What does your project do? What problem does it solve?" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground flex items-center gap-1"><Github className="h-3 w-3" />Repo URL</label>
          <Input value={form.repoUrl} onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} placeholder="https://github.com/..." />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground flex items-center gap-1"><Globe className="h-3 w-3" />Demo URL</label>
          <Input value={form.demoUrl} onChange={(e) => setForm({ ...form, demoUrl: e.target.value })} placeholder="https://myproject.vercel.app" />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label className="text-xs text-muted-foreground flex items-center gap-1"><Presentation className="h-3 w-3" />Presentation / Slides URL</label>
          <Input value={form.presentationUrl} onChange={(e) => setForm({ ...form, presentationUrl: e.target.value })} placeholder="https://slides.com/..." />
        </div>
      </div>

      {/* Tech stack */}
      <div>
        <label className="text-xs text-muted-foreground">Tech Stack</label>
        <div className="flex flex-wrap gap-1.5 mt-2 mb-2">
          {form.techStack.map((t) => (
            <span key={t} className="flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-xs text-primary">
              {t}
              <button onClick={() => setForm({ ...form, techStack: form.techStack.filter((x) => x !== t) })}><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <Input value={techInput} onChange={(e) => setTechInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTech())}
            placeholder="Add tech & press Enter" className="text-sm" />
          <Button size="sm" variant="outline" onClick={addTech}><Plus className="h-3.5 w-3.5" /></Button>
        </div>
      </div>

      {/* Organizer feedback */}
      {submission?.organizerNote && (
        <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
          <p className="text-xs font-medium text-muted-foreground mb-1">Organizer Feedback</p>
          <p className="text-sm text-foreground">{submission.organizerNote}</p>
          <p className={`text-xs mt-1 font-medium capitalize ${STATUS_COLORS[submission.status]}`}>
            Status: {submission.status}
          </p>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-primary">{success}</p>}

      <Button variant="hero" onClick={handleSave} disabled={saving} className="gap-1.5">
        <Send className="h-3.5 w-3.5" />{saving ? "Saving..." : submission ? "Update Submission" : "Submit Project"}
      </Button>
    </div>
  );
}

// ── Connections Tab ────────────────────────────────────────────────────────
function Connections() {
  const [connections, setConnections] = useState<TeammateUser[]>([]);
  const [pending, setPending] = useState<TeammateUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = () => {
    getMyConnections().then((r) => { setConnections(r.connections); setPending(r.pendingRequests); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const accept = async (id: string) => { await acceptConnection(id); load(); };
  const decline = async (id: string) => { await declineConnection(id); load(); };

  if (loading) return <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-20 rounded-xl border border-border bg-card animate-pulse" />)}</div>;

  return (
    <div className="space-y-8">
      {/* Pending requests */}
      {pending.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            Pending Requests ({pending.length})
          </h2>
          <div className="space-y-3">
            {pending.map((p) => (
              <div key={p._id} className="rounded-xl border border-border bg-card overflow-hidden">
                {/* Request row */}
                <div className="flex items-center justify-between p-4">
                  <button
                    className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity"
                    onClick={() => setExpandedId(expandedId === p._id ? null : p._id)}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-sm font-bold text-primary shrink-0">{p.avatar}</div>
                    <div>
                      <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        {p.name}
                        <span className="text-xs text-primary/60">{expandedId === p._id ? "▲ hide" : "▼ view profile"}</span>
                      </p>
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {p.skills?.slice(0, 3).map((s) => <Badge key={s} variant="skill" className="text-[10px]">{s}</Badge>)}
                      </div>
                    </div>
                  </button>
                  <div className="flex gap-2 shrink-0 ml-3">
                    <Button size="sm" variant="hero" className="h-8 gap-1" onClick={() => accept(p._id)}><Check className="h-3 w-3" />Accept</Button>
                    <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => decline(p._id)}><X className="h-3 w-3" />Decline</Button>
                  </div>
                </div>

                {/* Expanded profile */}
                {expandedId === p._id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t border-border bg-background/50 px-4 py-4 space-y-3"
                  >
                    {p.bio && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Bio</p>
                        <p className="text-sm text-foreground">{p.bio}</p>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-4">
                      {p.location && (
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 text-primary" />
                          {p.location}
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Trophy className="h-3.5 w-3.5 text-primary" />
                        {p.hackathonsCompleted} hackathons completed
                      </div>
                    </div>
                    {p.lookingFor && (
                      <p className="text-xs text-muted-foreground italic">Looking for: {p.lookingFor}</p>
                    )}
                    {p.skills?.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">All Skills</p>
                        <div className="flex flex-wrap gap-1.5">
                          {p.skills.map((s) => <Badge key={s} variant="skill" className="text-[10px]">{s}</Badge>)}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Connected teammates */}
      <div>
        <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" /> My Connections ({connections.length})
        </h2>
        {connections.length === 0
          ? <p className="text-muted-foreground text-sm py-8 text-center">No connections yet. Start connecting with teammates!</p>
          : <div className="grid sm:grid-cols-2 gap-4">
              {connections.map((c) => (
                <div key={c._id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-sm font-bold text-primary">{c.avatar}</div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{c.name}</p>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{c.location}</div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{c.bio}</p>
                  <div className="flex flex-wrap gap-1">{c.skills?.map((s) => <Badge key={s} variant="skill" className="text-[10px]">{s}</Badge>)}</div>
                </div>
              ))}
            </div>
        }
      </div>
    </div>
  );
}

// ── My Profile Tab ─────────────────────────────────────────────────────────
function MyProfile({ user, token, login }: { user: ReturnType<typeof useAuth>["user"]; token: string | null; login: ReturnType<typeof useAuth>["login"] }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [form, setForm] = useState({
    name: user?.name || "",
    bio: user?.bio || "",
    location: user?.location || "",
    lookingFor: user?.lookingFor || "",
    skills: user?.skills || [] as string[],
  });

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !form.skills.includes(s)) setForm({ ...form, skills: [...form.skills, s] });
    setSkillInput("");
  };

  const removeSkill = (s: string) => setForm({ ...form, skills: form.skills.filter((x) => x !== s) });

  const save = async () => {
    setSaving(true); setError("");
    try {
      const res = await updateProfile(form);
      // refresh auth context with updated user
      login(token!, { ...user!, ...res.user });
      setEditing(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg">
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 border border-primary/30 text-xl font-bold text-primary">
            {user?.avatar || user?.name[0]}
          </div>
          <div>
            {editing
              ? <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="font-semibold" />
              : <p className="text-lg font-semibold text-foreground">{user?.name}</p>
            }
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>
        </div>

        {/* Bio */}
        <div>
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Bio</label>
          {editing
            ? <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary resize-none" rows={3} />
            : <p className="mt-1 text-sm text-foreground">{user?.bio || <span className="text-muted-foreground italic">No bio yet</span>}</p>
          }
        </div>

        {/* Location */}
        <div>
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Location</label>
          {editing
            ? <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="mt-1" placeholder="City, Country" />
            : <p className="mt-1 text-sm text-foreground flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-muted-foreground" />{user?.location || <span className="text-muted-foreground italic">Not set</span>}</p>
          }
        </div>

        {/* Looking For */}
        <div>
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Looking For</label>
          {editing
            ? <Input value={form.lookingFor} onChange={(e) => setForm({ ...form, lookingFor: e.target.value })} className="mt-1" placeholder="e.g. AI/ML hackathon team" />
            : <p className="mt-1 text-sm text-foreground italic">{user?.lookingFor || <span className="text-muted-foreground">Not set</span>}</p>
          }
        </div>

        {/* Skills */}
        <div>
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Skills</label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {form.skills.map((s) => (
              <span key={s} className="flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-xs text-primary">
                {s}
                {editing && <button onClick={() => removeSkill(s)} className="hover:text-destructive"><X className="h-3 w-3" /></button>}
              </span>
            ))}
          </div>
          {editing && (
            <div className="flex gap-2 mt-2">
              <Input value={skillInput} onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                placeholder="Add skill & press Enter" className="text-sm" />
              <Button size="sm" variant="outline" onClick={addSkill}><Plus className="h-3.5 w-3.5" /></Button>
            </div>
          )}
        </div>

        {/* Hackathons completed */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Trophy className="h-4 w-4 text-primary" />
          <span>{user?.hackathonsCompleted || 0} hackathons completed</span>
        </div>

        {/* Badges */}
        {(user as any)?.badges?.length > 0 && (
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Badges</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {((user as any).badges as string[]).map((b: string) => {
                const meta: Record<string, { label: string; emoji: string }> = {
                  first_hackathon: { label: "First Hackathon", emoji: "🎯" },
                  team_player: { label: "Team Player", emoji: "🤝" },
                  "10x_hacker": { label: "10x Hacker", emoji: "⚡" },
                  winner: { label: "Winner", emoji: "🏆" },
                  networker: { label: "Networker", emoji: "🌐" },
                };
                return (
                  <span key={b} className="flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs text-primary">
                    {meta[b]?.emoji} {meta[b]?.label || b}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          {editing ? (
            <>
              <Button variant="hero" size="sm" onClick={save} disabled={saving} className="gap-1.5">
                <Save className="h-3.5 w-3.5" />{saving ? "Saving..." : "Save Changes"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
            </>
          ) : (
            <Button variant="hero-outline" size="sm" onClick={() => setEditing(true)} className="gap-1.5">
              <Pencil className="h-3.5 w-3.5" />Edit Profile
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
