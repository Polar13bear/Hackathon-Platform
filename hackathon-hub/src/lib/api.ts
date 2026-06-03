const BASE_URL = "http://localhost:5000/api";

const getToken = () => localStorage.getItem("token");

const headers = (auth = false): HeadersInit => ({
  "Content-Type": "application/json",
  ...(auth && getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
});

async function request<T>(path: string, options: RequestInit = {}, auth = false): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: headers(auth),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data as T;
}

// Auth
export const registerUser = (body: { name: string; email: string; password: string }) =>
  request<{ token: string; user: User }>("/auth/register", { method: "POST", body: JSON.stringify(body) });

export const loginUser = (body: { email: string; password: string }) =>
  request<{ token: string; user: User }>("/auth/login", { method: "POST", body: JSON.stringify(body) });

export const getMe = () => request<{ user: User }>("/auth/me", {}, true);

export const updateProfile = (body: Partial<{ name: string; bio: string; location: string; skills: string[]; lookingFor: string }>) =>
  request<{ user: User }>("/auth/profile", { method: "PUT", body: JSON.stringify(body) }, true);

export const getMyHackathons = () =>
  request<{ hackathons: Hackathon[] }>("/auth/my-hackathons", {}, true);

export const getMyOrganizedHackathons = () =>
  request<{ hackathons: Hackathon[] }>("/auth/my-organized", {}, true);

export const getHackathonRegistrations = (id: string) =>
  request<{ registrations: OrganizerRegistrant[]; total: number }>(`/hackathons/${id}/registrations`, {}, true);

export const createHackathon = (body: Partial<Hackathon>) =>
  request<{ hackathon: Hackathon }>("/hackathons", { method: "POST", body: JSON.stringify(body) }, true);

export const updateHackathon = (id: string, body: Partial<Hackathon>) =>
  request<{ hackathon: Hackathon }>(`/hackathons/${id}`, { method: "PUT", body: JSON.stringify(body) }, true);

export const deleteHackathon = (id: string) =>
  request<{ message: string }>(`/hackathons/${id}`, { method: "DELETE" }, true);

export const getMyConnections = () =>
  request<{ connections: TeammateUser[]; pendingRequests: TeammateUser[] }>("/auth/connections", {}, true);

export const acceptConnection = (id: string) =>
  request<{ message: string }>(`/auth/connections/${id}/accept`, { method: "PUT" }, true);

export const declineConnection = (id: string) =>
  request<{ message: string }>(`/auth/connections/${id}/decline`, { method: "DELETE" }, true);

// Hackathons
export const fetchHackathons = (params?: Record<string, string>) => {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return request<{ hackathons: Hackathon[]; total: number }>(`/hackathons${qs}`);
};

export const registerForHackathon = (id: string) =>
  request<{ message: string }>(`/hackathons/${id}/register`, { method: "POST" }, true);

// Teammates
export const fetchTeammates = (params?: Record<string, string>) => {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return request<{ teammates: TeammateUser[]; total: number }>(`/teammates${qs}`);
};

export const sendConnectRequest = (id: string) =>
  request<{ message: string }>(`/teammates/${id}/connect`, { method: "POST" }, true);

// Chat
export const getDMHistory = (userId: string) =>
  request<{ messages: ChatMessage[] }>(`/chat/dm/${userId}`, {}, true);

export const getTeamHistory = (hackathonId: string) =>
  request<{ messages: ChatMessage[] }>(`/chat/team/${hackathonId}`, {}, true);

export const getConversations = () =>
  request<{ conversations: Conversation[] }>("/chat/conversations", {}, true);

// Platform stats
export const getPlatformStats = () =>
  request<{ hackathons: number; students: number; submissions: number; cities: number }>("/stats");

// Submissions
export const getMySubmissions = () =>
  request<{ submissions: Submission[] }>("/submissions/my", {}, true);

export const upsertSubmission = (body: {
  hackathonId: string; projectTitle: string; description: string;
  techStack?: string[]; repoUrl?: string; demoUrl?: string;
  presentationUrl?: string; progress?: Submission["progress"];
}) => request<{ submission: Submission }>("/submissions", { method: "POST", body: JSON.stringify(body) }, true);

export const updateProgress = (id: string, progress: Submission["progress"]) =>
  request<{ submission: Submission }>(`/submissions/${id}/progress`, { method: "PATCH", body: JSON.stringify({ progress }) }, true);

export const getHackathonSubmissions = (hackathonId: string) =>
  request<{ submissions: Submission[] }>(`/submissions/hackathon/${hackathonId}`, {}, true);

export const reviewSubmission = (id: string, body: { status: string; organizerNote?: string }) =>
  request<{ submission: Submission }>(`/submissions/${id}/review`, { method: "PATCH", body: JSON.stringify(body) }, true);

// Notifications
export const getNotifications = () =>
  request<{ notifications: AppNotification[]; unreadCount: number }>("/notifications", {}, true);

export const markAllRead = () =>
  request<{ message: string }>("/notifications/read-all", { method: "PATCH" }, true);

export const markOneRead = (id: string) =>
  request<{ message: string }>(`/notifications/${id}/read`, { method: "PATCH" }, true);

// Teams
export const getTeams = (hackathonId?: string) => {
  const qs = hackathonId ? `?hackathonId=${hackathonId}` : "";
  return request<{ teams: Team[] }>(`/teams${qs}`);
};
export const getMyTeams = () => request<{ teams: Team[] }>("/teams/my", {}, true);
export const createTeam = (body: { name: string; hackathonId: string; description?: string; skills?: string[]; maxSize?: number }) =>
  request<{ team: Team }>("/teams", { method: "POST", body: JSON.stringify(body) }, true);
export const inviteToTeam = (teamId: string, userId: string) =>
  request<{ message: string }>(`/teams/${teamId}/invite`, { method: "POST", body: JSON.stringify({ userId }) }, true);
export const joinTeam = (teamId: string) =>
  request<{ message: string }>(`/teams/${teamId}/join`, { method: "POST" }, true);
export const leaveTeam = (teamId: string) =>
  request<{ message: string }>(`/teams/${teamId}/leave`, { method: "DELETE" }, true);

// Leaderboard
export const getLeaderboard = () =>
  request<{ leaders: LeaderboardUser[] }>("/leaderboard");

// Organizer extras
export const sendAnnouncement = (hackathonId: string, message: string) =>
  request<{ message: string }>(`/hackathons/${hackathonId}/announce`, { method: "POST", body: JSON.stringify({ message }) }, true);

export const getHackathonAnalytics = (hackathonId: string) =>
  request<HackathonAnalytics>(`/hackathons/${hackathonId}/analytics`, {}, true);

export const exportRegistrationsCSV = (hackathonId: string) =>
  `http://localhost:5000/api/hackathons/${hackathonId}/export`; // direct link for download

// Types
export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  avatar: string;
  role: string;
  bio?: string;
  location?: string;
  skills?: string[];
  lookingFor?: string;
  hackathonsCompleted?: number;
}

export interface Hackathon {
  _id: string;
  title: string;
  organizer: string;
  date: string;
  mode: "online" | "offline" | "hybrid";
  location: string;
  domains: string[];
  prizePool: string;
  participants: number;
  registrationOpen: boolean;
}

export interface TeammateUser {
  _id: string;
  name: string;
  avatar: string;
  skills: string[];
  bio: string;
  location: string;
  lookingFor: string;
  hackathonsCompleted: number;
}

export interface ChatMessage {
  _id: string;
  roomId: string;
  type: "dm" | "team";
  sender: { _id: string; name: string; avatar: string };
  content: string;
  createdAt: string;
}

export interface Conversation {
  roomId: string;
  other: { _id: string; name: string; avatar: string };
  lastMessage: ChatMessage;
}

export interface OrganizerRegistrant {
  _id: string;
  name: string;
  email: string;
  avatar: string;
  skills: string[];
  location: string;
}

export interface Submission {
  _id: string;
  hackathon: Hackathon;
  submittedBy: { _id: string; name: string; avatar: string; email?: string };
  projectTitle: string;
  description: string;
  techStack: string[];
  repoUrl: string;
  demoUrl: string;
  presentationUrl: string;
  progress: "idea" | "planning" | "building" | "testing" | "submitted";
  status: "pending" | "reviewed" | "shortlisted" | "winner";
  organizerNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  link: string;
  createdAt: string;
}

export interface Team {
  _id: string;
  name: string;
  hackathon: { _id: string; title: string; date: string; location?: string };
  leader: { _id: string; name: string; avatar: string };
  members: { _id: string; name: string; avatar: string; skills?: string[] }[];
  invites: string[];
  maxSize: number;
  description: string;
  skills: string[];
  isOpen: boolean;
}

export interface LeaderboardUser {
  _id: string;
  name: string;
  avatar: string;
  hackathonsCompleted: number;
  wins: number;
  badges: string[];
  location: string;
}

export interface HackathonAnalytics {
  totalRegistrations: number;
  totalSubmissions: number;
  registrationsByDay: { date: string; count: number }[];
  progressBreakdown: { stage: string; count: number }[];
  topSkills: { skill: string; count: number }[];
}
