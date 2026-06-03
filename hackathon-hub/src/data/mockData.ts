export type Hackathon = {
  id: string;
  title: string;
  organizer: string;
  date: string;
  mode: "online" | "offline" | "hybrid";
  location: string;
  domains: string[];
  prizePool: string;
  participants: number;
  registrationOpen: boolean;
};

export type Teammate = {
  id: string;
  name: string;
  avatar: string;
  skills: string[];
  bio: string;
  location: string;
  lookingFor: string;
  hackathonsCompleted: number;
};

export const hackathons: Hackathon[] = [
  {
    id: "1",
    title: "HackAI 2026",
    organizer: "TechCorp India",
    date: "Mar 15-17, 2026",
    mode: "offline",
    location: "Pune, India",
    domains: ["AI / ML", "Data Science"],
    prizePool: "₹5,00,000",
    participants: 320,
    registrationOpen: true,
  },
  {
    id: "2",
    title: "Web3 Global Hack",
    organizer: "ETHGlobal",
    date: "Apr 5-7, 2026",
    mode: "online",
    location: "Remote",
    domains: ["Blockchain", "Web3"],
    prizePool: "$50,000",
    participants: 1200,
    registrationOpen: true,
  },
  {
    id: "3",
    title: "IoTech Challenge",
    organizer: "IEEE Pune",
    date: "Mar 28-30, 2026",
    mode: "offline",
    location: "Mumbai, India",
    domains: ["IoT", "Embedded Systems"],
    prizePool: "₹3,00,000",
    participants: 180,
    registrationOpen: true,
  },
  {
    id: "4",
    title: "CyberShield CTF",
    organizer: "NASSCOM",
    date: "Apr 12, 2026",
    mode: "online",
    location: "Global",
    domains: ["Cybersecurity"],
    prizePool: "$20,000",
    participants: 800,
    registrationOpen: false,
  },
  {
    id: "5",
    title: "FullStack Fiesta",
    organizer: "DevCommunity",
    date: "May 1-3, 2026",
    mode: "hybrid",
    location: "Bangalore, India",
    domains: ["Web Dev", "Mobile"],
    prizePool: "₹4,00,000",
    participants: 500,
    registrationOpen: true,
  },  
  {
    id: "6",
    title: "Green Tech Hack",
    organizer: "ClimateAction",
    date: "May 10-12, 2026",
    mode: "online",
    location: "Remote",
    domains: ["Sustainability", "AI / ML"],
    prizePool: "$30,000",
    participants: 650,
    registrationOpen: true,
  },
];

export const teammates: Teammate[] = [
  {
    id: "1",
    name: "Priya Sharma",
    avatar: "PS",
    skills: ["React", "TypeScript", "Node.js"],
    bio: "Full-stack developer passionate about building scalable web apps.",
    location: "Pune, India",
    lookingFor: "AI/ML hackathon team",
    hackathonsCompleted: 8,
  },
  {
    id: "2",
    name: "Arjun Patel",
    avatar: "AP",
    skills: ["Python", "TensorFlow", "Computer Vision"],
    bio: "ML engineer with research experience in computer vision and NLP.",
    location: "Bangalore, India",
    lookingFor: "Web3 + AI hackathon team",
    hackathonsCompleted: 12,
  },
  {
    id: "3",
    name: "Sneha Reddy",
    avatar: "SR",
    skills: ["UI/UX", "Figma", "React Native"],
    bio: "Designer who codes. Love creating beautiful, accessible interfaces.",
    location: "Mumbai, India",
    lookingFor: "Mobile app hackathon team",
    hackathonsCompleted: 5,
  },
  {
    id: "4",
    name: "Rohit Gupta",
    avatar: "RG",
    skills: ["Solidity", "Rust", "Web3"],
    bio: "Blockchain dev building the decentralized future. Smart contract specialist.",
    location: "Delhi, India",
    lookingFor: "Blockchain hackathon team",
    hackathonsCompleted: 15,
  },
  {
    id: "5",
    name: "Ananya Singh",
    avatar: "AS",
    skills: ["Python", "Data Analysis", "SQL"],
    bio: "Data scientist turning messy data into actionable insights.",
    location: "Pune, India",
    lookingFor: "Data science hackathon",
    hackathonsCompleted: 6,
  },
  {
    id: "6",
    name: "Karthik Nair",
    avatar: "KN",
    skills: ["Arduino", "Raspberry Pi", "Embedded C"],
    bio: "Hardware hacker and IoT enthusiast. Love building tangible solutions.",
    location: "Chennai, India",
    lookingFor: "IoT hackathon team",
    hackathonsCompleted: 9,
  },
];
