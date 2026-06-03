import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Pencil, Trash2, Users, X, Save, ChevronDown, ChevronUp, FileText, Star, Github, Globe, BarChart2, Download, Megaphone } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import {
  getMyOrganizedHackathons, getHackathonRegistrations, createHackathon,
  updateHackathon, deleteHackathon, getHackathonSubmissions, reviewSubmission,
  sendAnnouncement, getHackathonAnalytics, exportRegistrationsCSV,
  type Hackathon, type OrganizerRegistrant, type Submission, type HackathonAnalytics,
} from "@/lib/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const emptyForm = {
  title: "", organizer: "", date: "", mode: "online" as Hackathon["mode"],
  location: "", prizePool: "", description: "", websiteUrl: "",
  domains: [] as string[], registrationOpen: true,
};

export default function OrganizerDashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [domainInput, setDomainInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedTab, setExpandedTab] = useState<Record<string, "registrations" | "submissions" | "analytics" | "announce">>({});
  const [registrations, setRegistrations] = useState<Record<string, OrganizerRegistrant[]>>({});
  const [submissionsMap, setSubmissionsMap] = useState<Record<string, Submission[]>>({});
  const [analyticsMap, setAnalyticsMap] = useState<Record<string, HackathonAnalytics>>({});
  const [announceText, setAnnounceText] = useState<Record<string, string>>({});
  const [announceSending, setAnnounceSending] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!authLoading && !user) { navigate("/signin"); return; }
    if (!authLoading && user && user.role === "student") { navigate("/dashboard"); return; }
  }, [user, authLoading, navigate]);

  const load = () => {
    getMyOrganizedHackathons().then((r) => setHackathons(r.hackathons)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => { setForm({ ...emptyForm }); setEditingId(null); setError(""); setShowForm(true); };
  const openEdit = (h: Hackathon) => {
    setForm({ title: h.title, organizer: h.organizer, date: h.date, mode: h.mode,
      location: h.location, prizePool: h.prizePool, description: (h as any).description || "",
      websiteUrl: (h as any).websiteUrl || "", domains: [...h.domains], registrationOpen: h.registrationOpen });
    setEditingId(h._id); setError(""); setShowForm(true);
  };

  const addDomain = () => {
    const d = domainInput.trim();
    if (d && !form.domains.includes(d)) setForm({ ...form, domains: [...form.domains, d] });
    setDomainInput("");
  };

  const save = async () => {
    if (!form.title || !form.organizer || !form.date || !form.mode)
      return setError("Title, organizer, date and mode are required");
    setSaving(true); setError("");
    try {
      if (editingId) await updateHackathon(editingId, form);
      else await createHackathon(form);
      setShowForm(false); load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this hackathon?")) return;
    await deleteHackathon(id);
    load();
  };

  const toggleRegistrations = async (id: string) => {
    if (expandedId === id) { setExpandedId(null); return; }
    setExpandedId(id);
    setExpandedTab((prev) => ({ ...prev, [id]: prev[id] || "registrations" }));
    if (!registrations[id]) {
      const r = await getHackathonRegistrations(id);
      setRegistrations((prev) => ({ ...prev, [id]: r.registrations }));
    }
  };

  const switchTab = async (id: string, tab: "registrations" | "submissions" | "analytics" | "announce") => {
    setExpandedTab((prev) => ({ ...prev, [id]: tab }));
    if (tab === "submissions" && !submissionsMap[id]) {
      const s = await getHackathonSubmissions(id);
      setSubmissionsMap((prev) => ({ ...prev, [id]: s.submissions }));
    }
    if (tab === "registrations" && !registrations[id]) {
      const r = await getHackathonRegistrations(id);
      setRegistrations((prev) => ({ ...prev, [id]: r.registrations }));
    }
    if (tab === "analytics" && !analyticsMap[id]) {
      const a = await getHackathonAnalytics(id);
      setAnalyticsMap((prev) => ({ ...prev, [id]: a }));
    }
  };

  const handleAnnounce = async (id: string) => {
    const msg = announceText[id]?.trim();
    if (!msg) return;
    setAnnounceSending((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await sendAnnouncement(id, msg);
      alert(res.message);
      setAnnounceText((prev) => ({ ...prev, [id]: "" }));
    } finally {
      setAnnounceSending((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleReview = async (hackathonId: string, submissionId: string, status: string, note: string) => {
    await reviewSubmission(submissionId, { status, organizerNote: note });
    const s = await getHackathonSubmissions(hackathonId);
    setSubmissionsMap((prev) => ({ ...prev, [hackathonId]: s.submissions }));
  };

  if (authLoading || !user) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 pt-24 pb-12 max-w-5xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Organizer Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">Manage your hackathons and view registrations</p>
          </div>
          <Button variant="hero" className="gap-2" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Post Hackathon
          </Button>
        </div>

        {/* Create / Edit Form */}
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-primary/30 bg-card p-6 mb-8">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-foreground">{editingId ? "Edit Hackathon" : "Post New Hackathon"}</h2>
              <button onClick={() => setShowForm(false)}><X className="h-4 w-4 text-muted-foreground hover:text-foreground" /></button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Title *</label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="HackAI 2026" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Organizer *</label>
                <Input value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} placeholder="Your org name" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Date *</label>
                <Input value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} placeholder="Mar 15-17, 2026" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Mode *</label>
                <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as Hackathon["mode"] })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary">
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Location</label>
                <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Pune, India / Remote" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Prize Pool</label>
                <Input value={form.prizePool} onChange={(e) => setForm({ ...form, prizePool: e.target.value })} placeholder="₹5,00,000" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Website URL</label>
                <Input value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} placeholder="https://..." />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Registration</label>
                <select value={form.registrationOpen ? "open" : "closed"}
                  onChange={(e) => setForm({ ...form, registrationOpen: e.target.value === "open" })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary">
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <label className="text-xs text-muted-foreground">Description</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary resize-none" rows={3} placeholder="Describe your hackathon..." />
            </div>

            <div className="mt-4 space-y-1.5">
              <label className="text-xs text-muted-foreground">Domains</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {form.domains.map((d) => (
                  <span key={d} className="flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-xs text-primary">
                    {d}<button onClick={() => setForm({ ...form, domains: form.domains.filter((x) => x !== d) })}><X className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <Input value={domainInput} onChange={(e) => setDomainInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addDomain())}
                  placeholder="Add domain & press Enter" className="text-sm" />
                <Button size="sm" variant="outline" onClick={addDomain}><Plus className="h-3.5 w-3.5" /></Button>
              </div>
            </div>

            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

            <div className="flex gap-2 mt-5">
              <Button variant="hero" onClick={save} disabled={saving} className="gap-1.5">
                <Save className="h-3.5 w-3.5" />{saving ? "Saving..." : editingId ? "Update" : "Post Hackathon"}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </motion.div>
        )}

        {/* Hackathon list */}
        {loading ? (
          <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-28 rounded-xl border border-border bg-card animate-pulse" />)}</div>
        ) : hackathons.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <p>No hackathons posted yet.</p>
            <Button variant="hero" className="mt-4 gap-2" onClick={openCreate}><Plus className="h-4 w-4" />Post your first hackathon</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {hackathons.map((h) => (
              <div key={h._id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="p-5 flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-foreground">{h.title}</h3>
                      <Badge variant={h.mode === "online" ? "online" : h.mode === "offline" ? "offline" : "domain"} className="capitalize text-[10px]">{h.mode}</Badge>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${h.registrationOpen ? "bg-green-500/10 text-green-400" : "bg-muted text-muted-foreground"}`}>
                        {h.registrationOpen ? "Open" : "Closed"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{h.date} · {h.location}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {h.domains.map((d) => <Badge key={d} variant="domain" className="text-[10px]">{d}</Badge>)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => toggleRegistrations(h._id)}>
                      <Users className="h-3.5 w-3.5" />{h.participants}
                      {expandedId === h._id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    </Button>                    <Button size="sm" variant="outline" className="h-8 w-8 p-0" onClick={() => openEdit(h)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="outline" className="h-8 w-8 p-0 hover:border-destructive hover:text-destructive" onClick={() => remove(h._id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>

                {/* Registrations / Submissions panel */}
                {expandedId === h._id && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                    className="border-t border-border bg-background/50">
                    {/* Sub-tabs */}
                    <div className="flex border-b border-border px-5 overflow-x-auto">
                      {(["registrations", "submissions", "analytics", "announce"] as const).map((t) => (
                        <button key={t} onClick={() => switchTab(h._id, t)}
                          className={`px-3 py-2.5 text-xs font-medium capitalize border-b-2 -mb-px transition-colors whitespace-nowrap ${
                            (expandedTab[h._id] || "registrations") === t
                              ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
                          }`}>
                          {t === "registrations" && <><Users className="h-3 w-3 inline mr-1" />Registrations</>}
                          {t === "submissions" && <><FileText className="h-3 w-3 inline mr-1" />Submissions</>}
                          {t === "analytics" && <><BarChart2 className="h-3 w-3 inline mr-1" />Analytics</>}
                          {t === "announce" && <><Megaphone className="h-3 w-3 inline mr-1" />Announce</>}
                        </button>
                      ))}
                    </div>

                    <div className="px-5 py-4">
                      {(expandedTab[h._id] || "registrations") === "registrations" && (
                        <>
                          <div className="flex justify-end mb-3">
                            <a href={exportRegistrationsCSV(h._id)} download
                              className="flex items-center gap-1.5 text-xs text-primary hover:underline">
                              <Download className="h-3.5 w-3.5" /> Export CSV
                            </a>
                          </div>
                          {!registrations[h._id] ? <div className="h-10 animate-pulse bg-muted rounded-lg" />
                          : registrations[h._id].length === 0 ? <p className="text-sm text-muted-foreground">No registrations yet.</p>
                          : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {registrations[h._id].map((r) => (
                                <div key={r._id} className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary">{r.avatar}</div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-foreground truncate">{r.name}</p>
                                    <p className="text-xs text-muted-foreground truncate">{r.email}</p>
                                    <div className="flex flex-wrap gap-1 mt-1">{r.skills?.slice(0, 2).map((s) => <Badge key={s} variant="skill" className="text-[10px]">{s}</Badge>)}</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          }
                        </>
                      )}
                      {(expandedTab[h._id]) === "submissions" && (
                        <SubmissionsReview hackathonId={h._id} submissions={submissionsMap[h._id]} onReview={handleReview} />
                      )}
                      {(expandedTab[h._id]) === "analytics" && (
                        <AnalyticsPanel analytics={analyticsMap[h._id]} />
                      )}
                      {(expandedTab[h._id]) === "announce" && (
                        <div className="space-y-3 max-w-lg">
                          <p className="text-xs text-muted-foreground">Send a message to all {h.participants} registered participants.</p>
                          <textarea value={announceText[h._id] || ""}
                            onChange={(e) => setAnnounceText((prev) => ({ ...prev, [h._id]: e.target.value }))}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary resize-none" rows={4}
                            placeholder="Write your announcement..." />
                          <Button variant="hero" className="gap-1.5" disabled={announceSending[h._id] || !announceText[h._id]?.trim()}
                            onClick={() => handleAnnounce(h._id)}>
                            <Megaphone className="h-3.5 w-3.5" />{announceSending[h._id] ? "Sending..." : "Send Announcement"}
                          </Button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}

// ── Submissions Review Component ───────────────────────────────────────────
const STAGE_LABELS: Record<string, string> = {
  idea: "💡 Idea", planning: "📋 Planning", building: "🔨 Building",
  testing: "🧪 Testing", submitted: "🚀 Submitted",
};
const STATUS_OPTIONS = ["pending", "reviewed", "shortlisted", "winner"];

function SubmissionsReview({ hackathonId, submissions, onReview }: {
  hackathonId: string;
  submissions: Submission[] | undefined;
  onReview: (hackathonId: string, submissionId: string, status: string, note: string) => void;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});

  if (!submissions) return <div className="h-10 animate-pulse bg-muted rounded-lg" />;
  if (submissions.length === 0) return <p className="text-sm text-muted-foreground">No submissions yet.</p>;

  return (
    <div className="space-y-4">
      {submissions.map((s) => (
        <div key={s._id} className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-semibold text-foreground">{s.projectTitle}</h4>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary">{STAGE_LABELS[s.progress]}</span>
                <span className={`text-[10px] font-medium capitalize px-2 py-0.5 rounded-full ${
                  s.status === "winner" ? "bg-primary/20 text-primary" :
                  s.status === "shortlisted" ? "bg-yellow-500/10 text-yellow-400" :
                  s.status === "reviewed" ? "bg-blue-500/10 text-blue-400" : "bg-muted text-muted-foreground"
                }`}>{s.status}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">by {s.submittedBy?.name} · {s.submittedBy?.email}</p>
            </div>
          </div>

          <p className="text-sm text-foreground mb-3">{s.description}</p>

          {s.techStack?.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {s.techStack.map((t) => <Badge key={t} variant="skill" className="text-[10px]">{t}</Badge>)}
            </div>
          )}

          <div className="flex flex-wrap gap-3 mb-4 text-xs">
            {s.repoUrl && <a href={s.repoUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1"><Github className="h-3 w-3" />Repo</a>}
            {s.demoUrl && <a href={s.demoUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1"><Globe className="h-3 w-3" />Demo</a>}
            {s.presentationUrl && <a href={s.presentationUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1"><Star className="h-3 w-3" />Slides</a>}
          </div>

          {/* Review controls */}
          <div className="flex flex-wrap gap-2 items-end">
            <div className="flex-1 min-w-48">
              <input value={notes[s._id] ?? s.organizerNote ?? ""}
                onChange={(e) => setNotes((prev) => ({ ...prev, [s._id]: e.target.value }))}
                placeholder="Add feedback note..."
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary" />
            </div>
            <select defaultValue={s.status}
              onChange={(e) => onReview(hackathonId, s._id, e.target.value, notes[s._id] ?? s.organizerNote ?? "")}
              className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary">
              {STATUS_OPTIONS.map((o) => <option key={o} value={o} className="capitalize">{o}</option>)}
            </select>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Analytics Panel ────────────────────────────────────────────────────────
const COLORS = ["#00d4ff", "#7c3aed", "#10b981", "#f59e0b", "#ef4444"];

function AnalyticsPanel({ analytics }: { analytics: HackathonAnalytics | undefined }) {
  if (!analytics) return <div className="h-40 animate-pulse bg-muted rounded-lg" />;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Registrations", value: analytics.totalRegistrations },
          { label: "Total Submissions", value: analytics.totalSubmissions },
          { label: "Submission Rate", value: analytics.totalRegistrations ? `${Math.round((analytics.totalSubmissions / analytics.totalRegistrations) * 100)}%` : "0%" },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-card p-3 text-center">
            <p className="text-xl font-bold text-gradient-primary">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Submission progress breakdown */}
      {analytics.progressBreakdown.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Submission Progress</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={analytics.progressBreakdown}>
              <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ background: "#1a1f2e", border: "1px solid #2d3748", borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" fill="#00d4ff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top skills */}
      {analytics.topSkills.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Top Skills Among Participants</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={analytics.topSkills} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
              <YAxis type="category" dataKey="skill" tick={{ fontSize: 11 }} width={80} />
              <Tooltip contentStyle={{ background: "#1a1f2e", border: "1px solid #2d3748", borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {analytics.topSkills.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
