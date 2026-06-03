import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Send, MessageCircle, Users, Hash } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { getSocket } from "@/lib/socket";
import {
  getDMHistory, getTeamHistory, getConversations, getMyConnections, getMyHackathons,
  type ChatMessage, type Conversation, type TeammateUser, type Hackathon,
} from "@/lib/api";

type RoomType = "dm" | "team";
interface ActiveRoom { type: RoomType; id: string; name: string; avatar?: string }

export default function Chat() {
  const { user, token, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [activeRoom, setActiveRoom] = useState<ActiveRoom | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [connections, setConnections] = useState<TeammateUser[]>([]);
  const [myHackathons, setMyHackathons] = useState<Hackathon[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate("/signin");
  }, [user, authLoading, navigate]);

  // Load sidebar data
  useEffect(() => {
    if (!user) return;
    getConversations().then((r) => setConversations(r.conversations)).catch(() => {});
    getMyConnections().then((r) => setConnections(r.connections)).catch(() => {});
    getMyHackathons().then((r) => setMyHackathons(r.hackathons)).catch(() => {});
  }, [user]);

  // Setup socket
  useEffect(() => {
    if (!token) return;
    const s = getSocket(token);
    socketRef.current = s;

    s.on("message:dm", (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    });
    s.on("message:team", (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      s.off("message:dm");
      s.off("message:team");
    };
  }, [token]);

  // Open room from query param e.g. /chat?dm=userId
  useEffect(() => {
    const dmId = searchParams.get("dm");
    if (dmId && connections.length > 0) {
      const conn = connections.find((c) => c._id === dmId);
      if (conn) openDM(conn);
    }
  }, [searchParams, connections]);

  const openDM = useCallback((conn: TeammateUser) => {
    const room: ActiveRoom = { type: "dm", id: conn._id, name: conn.name, avatar: conn.avatar };
    setActiveRoom(room);
    setLoadingMsgs(true);
    socketRef.current?.emit("join:dm", conn._id);
    getDMHistory(conn._id)
      .then((r) => setMessages(r.messages))
      .finally(() => setLoadingMsgs(false));
  }, []);

  const openTeam = useCallback((h: Hackathon) => {
    const room: ActiveRoom = { type: "team", id: h._id, name: h.title };
    setActiveRoom(room);
    setLoadingMsgs(true);
    socketRef.current?.emit("join:team", h._id);
    getTeamHistory(h._id)
      .then((r) => setMessages(r.messages))
      .finally(() => setLoadingMsgs(false));
  }, []);

  const sendMessage = () => {
    if (!input.trim() || !activeRoom || !socketRef.current) return;
    if (activeRoom.type === "dm") {
      socketRef.current.emit("send:dm", { toUserId: activeRoom.id, content: input.trim() });
    } else {
      socketRef.current.emit("send:team", { hackathonId: activeRoom.id, content: input.trim() });
    }
    setInput("");
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (authLoading || !user) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex-1 flex pt-16 h-[calc(100vh-4rem)]">
        {/* Sidebar */}
        <aside className="w-72 shrink-0 border-r border-border flex flex-col bg-card">
          <div className="p-4 border-b border-border">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-primary" /> Messages
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* Direct Messages */}
            <div className="p-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 px-1">
                Direct Messages
              </p>
              {connections.length === 0 && (
                <p className="text-xs text-muted-foreground px-1">No connections yet</p>
              )}
              {connections.map((c) => (
                <button key={c._id} onClick={() => openDM(c)}
                  className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg text-left transition-colors ${
                    activeRoom?.type === "dm" && activeRoom.id === c._id
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted text-foreground"
                  }`}>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary">
                    {c.avatar}
                  </div>
                  <span className="text-sm truncate">{c.name}</span>
                </button>
              ))}
            </div>

            {/* Team Rooms */}
            {myHackathons.length > 0 && (
              <div className="p-3 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 px-1 flex items-center gap-1">
                  <Users className="h-3 w-3" /> Team Rooms
                </p>
                {myHackathons.map((h) => (
                  <button key={h._id} onClick={() => openTeam(h)}
                    className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left transition-colors ${
                      activeRoom?.type === "team" && activeRoom.id === h._id
                        ? "bg-primary/10 text-primary"
                        : "hover:bg-muted text-foreground"
                    }`}>
                    <Hash className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span className="text-sm truncate">{h.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Chat window */}
        <div className="flex-1 flex flex-col">
          {activeRoom ? (
            <>
              {/* Header */}
              <div className="h-14 border-b border-border flex items-center px-5 gap-3 bg-card/50">
                {activeRoom.type === "dm" ? (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary">
                    {activeRoom.avatar}
                  </div>
                ) : (
                  <Hash className="h-4 w-4 text-primary" />
                )}
                <span className="font-semibold text-foreground">{activeRoom.name}</span>
                {activeRoom.type === "team" && (
                  <span className="text-xs text-muted-foreground">Team Room</span>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                {loadingMsgs && (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className={`flex gap-3 ${i % 2 ? "flex-row-reverse" : ""}`}>
                        <div className="h-8 w-8 rounded-full bg-muted animate-pulse shrink-0" />
                        <div className="h-10 w-48 rounded-xl bg-muted animate-pulse" />
                      </div>
                    ))}
                  </div>
                )}
                {!loadingMsgs && messages.length === 0 && (
                  <p className="text-center text-muted-foreground text-sm py-12">
                    No messages yet. Say hello!
                  </p>
                )}
                {!loadingMsgs && messages.map((msg) => {
                  const isMe = msg.sender._id === (user.id || user._id);
                  return (
                    <div key={msg._id} className={`flex gap-2.5 ${isMe ? "flex-row-reverse" : ""}`}>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary">
                        {msg.sender.avatar}
                      </div>
                      <div className={`max-w-xs lg:max-w-md ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                        {!isMe && <span className="text-xs text-muted-foreground px-1">{msg.sender.name}</span>}
                        <div className={`px-3.5 py-2 rounded-2xl text-sm ${
                          isMe
                            ? "bg-primary text-primary-foreground rounded-tr-sm"
                            : "bg-muted text-foreground rounded-tl-sm"
                        }`}>
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-muted-foreground px-1">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="border-t border-border p-4">
                <div className="flex gap-2 items-center bg-muted rounded-xl px-4 py-2">
                  <input
                    className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
                    placeholder={`Message ${activeRoom.name}...`}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
                  />
                  <Button size="sm" variant="hero" className="h-8 w-8 p-0 shrink-0" onClick={sendMessage} disabled={!input.trim()}>
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
              <MessageCircle className="h-12 w-12 text-muted-foreground/30" />
              <p className="text-muted-foreground">Select a conversation or team room to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
