import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Users, X, UserPlus, ChevronDown, ChevronUp } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import {
  getTeams, getMyTeams, createTeam, joinTeam, leaveTeam,
  fetchHackathons, inviteToTeam, getMyConnections,
  type Team, type Hackathon, type TeammateUser,
} from "@/lib/api";

export default function Teams() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [teams, setTeams] = useState<Team[]>([]);
  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"discover" | "my">("discover");
  const [showCreate, setShowCreate] = useState(false);
  const [hackathonFilter, setHackathonFilter] = useState("");
  const [form, setForm] = useState({ name: "", hackathonId: "", description: "", skills: [] as string[], maxSize: 4 });
  const [skillInput, setSkillInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [connections, setConnections] = useState<TeammateUser[]>([]);
  const [inviteOpenId, setInviteOpenId] = useState<string | null>(null);
  const [inviting, setInviting] = useState<string | null>(null);
  const [invitedIds, setInvitedIds] = useState<Record<string, Set<string>>>({});

  const load = () => {
    setLoading(true);
    const p: Promise<unknown>[] = [getTeams(hackathonFilter || undefined).then((r) => setTeams(r.teams))];
    if (user) p.push(getMyTeams().then((r) => setMyTeams(r.teams)));
    Promise.all(p).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [hackathonFilter, user]);
  useEffect(() => { fetchHackathons({ limit: "50" }).then((r) => setHackathons(r.hackathons)); }, []);
  useEffect(() => { if (user) getMyConnections().then((r) => setConnections(r.connections)); }, [user]);

  const handleCreate = async () => {
    if (!user) { navigate("/signin"); return; }
    if (!form.name || !form.hackathonId) return;
    setSaving(true);
    try {
      await createTeam(form);
      setShowCreate(false);
      setForm({ name: "", hackathonId: "", description: "", skills: [], maxSize: 4 });
      load();
    } finally { setSaving(false); }
  };

  const handleJoin = async (teamId: string) => {
    if (!user) { navigate("/signin"); return; }
    await joinTeam(teamId);
    load();
  };

  const handleLeave = async (teamId: string) => {
    await leaveTeam(teamId);
    load();
  };

  const isMember = (team: Team) => user && team.members.some((m) => m._id === (user.id || user._id));
  const isLeader = (team: Team) => user && team.leader?._id === (user.id || user._id);

  const handleInvite = async (teamId: string, userId: string) => {
    setInviting(userId);
    try {
      await inviteToTeam(teamId, userId);
      setInvitedIds((prev) => ({
        ...prev,
        [teamId]: new Set([...(prev[teamId] || []), userId]),
      }));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Failed to invite");
    } finally {
      setInviting(null);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 pt-24 pb-12 max-w-5xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Teams</h1>
            <p className="text-sm text-muted-foreground mt-1">Find or create a team for your next hackathon</p>
          </div>
          <Button variant="hero" className="gap-2" onClick={() => user ? setShowCreate(true) : navigate("/signin")}>
            <Plus className="h-4 w-4" /> Create Team
          </Button>
        </div>

        {/* Create form */}
        {showCreate && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-primary/30 bg-card p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-foreground">Create New Team</h2>
              <button onClick={() => setShowCreate(false)}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Team Name *</label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Team Awesome" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Hackathon *</label>
                <select value={form.hackathonId} onChange={(e) => setForm({ ...form, hackathonId: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary">
                  <option value="">Select hackathon...</option>
                  {hackathons.map((h) => <option key={h._id} value={h._id}>{h.title}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Max Team Size</label>
                <Input type="number" min={2} max={10} value={form.maxSize}
                  onChange={(e) => setForm({ ...form, maxSize: parseInt(e.target.value) })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Skills Needed</label>
                <div className="flex gap-2">
                  <Input value={skillInput} onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (skillInput.trim()) { setForm({ ...form, skills: [...form.skills, skillInput.trim()] }); setSkillInput(""); } } }}
                    placeholder="Add skill & Enter" />
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {form.skills.map((s) => (
                    <span key={s} className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      {s}<button onClick={() => setForm({ ...form, skills: form.skills.filter((x) => x !== s) })}><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs text-muted-foreground">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary resize-none" rows={2} />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button variant="hero" onClick={handleCreate} disabled={saving || !form.name || !form.hackathonId}>
                {saving ? "Creating..." : "Create Team"}
              </Button>
              <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </motion.div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-6 border-b border-border">
          {(["discover", "my"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-sm font-medium capitalize border-b-2 -mb-px transition-colors ${
                tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}>
              {t === "discover" ? "Discover Teams" : `My Teams (${myTeams.length})`}
            </button>
          ))}
        </div>

        {/* Filter */}
        {tab === "discover" && (
          <div className="flex gap-3 mb-6">
            <select value={hackathonFilter} onChange={(e) => setHackathonFilter(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary">
              <option value="">All Hackathons</option>
              {hackathons.map((h) => <option key={h._id} value={h._id}>{h.title}</option>)}
            </select>
          </div>
        )}

        {loading ? (
          <div className="grid sm:grid-cols-2 gap-4">{[...Array(4)].map((_, i) => <div key={i} className="h-40 rounded-xl border border-border bg-card animate-pulse" />)}</div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {(tab === "discover" ? teams : myTeams).map((team) => (
              <div key={team._id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="p-5">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-foreground">{team.name}</h3>
                      <p className="text-xs text-muted-foreground">{team.hackathon?.title}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${team.isOpen ? "bg-green-500/10 text-green-400" : "bg-muted text-muted-foreground"}`}>
                      {team.isOpen ? "Open" : "Full"}
                    </span>
                  </div>

                  {team.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{team.description}</p>}

                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                    <Users className="h-3.5 w-3.5" />
                    <span>{team.members.length}/{team.maxSize} members</span>
                    <span>·</span>
                    <span>Led by {team.leader?.name}</span>
                  </div>

                  {/* Member avatars */}
                  <div className="flex -space-x-2 mb-3">
                    {team.members.slice(0, 5).map((m) => (
                      <div key={m._id} title={m.name}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 border-2 border-card text-[10px] font-bold text-primary">
                        {m.avatar}
                      </div>
                    ))}
                  </div>

                  {team.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {team.skills.map((s) => <Badge key={s} variant="skill" className="text-[10px]">{s}</Badge>)}
                    </div>
                  )}

                  <div className="flex gap-2">
                    {isMember(team) ? (
                      <>
                        {/* Leader can invite */}
                        {isLeader(team) && team.isOpen && (
                          <Button size="sm" variant="hero-outline" className="flex-1 gap-1.5"
                            onClick={() => setInviteOpenId(inviteOpenId === team._id ? null : team._id)}>
                            <UserPlus className="h-3.5 w-3.5" /> Invite
                            {inviteOpenId === team._id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          </Button>
                        )}
                        <Button size="sm" variant="outline" className="flex-1 text-destructive hover:border-destructive"
                          onClick={() => handleLeave(team._id)}>
                          Leave Team
                        </Button>
                      </>
                    ) : team.isOpen ? (
                      <Button size="sm" variant="hero" className="w-full" onClick={() => handleJoin(team._id)}>
                        Join Team
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" className="w-full" disabled>Team Full</Button>
                    )}
                  </div>
                </div>

                {/* Invite panel — only for leader */}
                {inviteOpenId === team._id && isLeader(team) && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                    className="border-t border-border bg-background/50 px-5 py-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                      Invite from your connections
                    </p>
                    {connections.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No connections yet. Connect with teammates first.</p>
                    ) : (
                      <div className="space-y-2">
                        {connections
                          .filter((c) => !team.members.some((m) => m._id === c._id)) // exclude existing members
                          .map((c) => {
                            const alreadyInvited = invitedIds[team._id]?.has(c._id) || team.invites?.includes(c._id as any);
                            return (
                              <div key={c._id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary">
                                    {c.avatar}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-foreground truncate">{c.name}</p>
                                    <div className="flex flex-wrap gap-1">
                                      {c.skills?.slice(0, 2).map((s) => (
                                        <Badge key={s} variant="skill" className="text-[10px]">{s}</Badge>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                                <Button size="sm" variant={alreadyInvited ? "outline" : "hero"}
                                  className="shrink-0 h-7 text-xs gap-1"
                                  disabled={alreadyInvited || inviting === c._id}
                                  onClick={() => handleInvite(team._id, c._id)}>
                                  {inviting === c._id ? "..." : alreadyInvited ? "Invited ✓" : "Invite"}
                                </Button>
                              </div>
                            );
                          })}
                        {connections.filter((c) => !team.members.some((m) => m._id === c._id)).length === 0 && (
                          <p className="text-xs text-muted-foreground">All your connections are already in this team.</p>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            ))}
            {(tab === "discover" ? teams : myTeams).length === 0 && (
              <p className="text-muted-foreground text-sm col-span-2 text-center py-12">
                {tab === "discover" ? "No open teams found." : "You're not in any teams yet."}
              </p>
            )}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
