import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, Zap, LogOut, LayoutDashboard, MessageCircle, CalendarPlus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import NotificationBell from "@/components/NotificationBell";

const navLinks = [
  { label: "Hackathons", href: "/hackathons" },
  { label: "Find Teammates", href: "/teammates" },
  { label: "Teams", href: "/teams" },
  { label: "Leaderboard", href: "/leaderboard" },
  { label: "How It Works", href: "/how-it-works" },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate("/"); };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/30">
            <Zap className="h-4 w-4 text-primary" />
          </div>
          <span className="text-lg font-bold text-gradient-primary">HackHub</span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link key={link.label} to={link.href}
              className="text-sm text-muted-foreground hover:text-primary transition-colors duration-200">
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Button variant="ghost" size="sm" asChild className="gap-1.5">
                <Link to="/dashboard">
                  <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
                </Link>
              </Button>
              {(user.role === "organizer" || user.role === "admin") && (
                <Button variant="ghost" size="sm" asChild className="gap-1.5">
                  <Link to="/organizer">
                    <CalendarPlus className="h-3.5 w-3.5" /> Organizer
                  </Link>
                </Button>
              )}
              <Button variant="ghost" size="sm" asChild className="gap-1.5">
                <Link to="/chat">
                  <MessageCircle className="h-3.5 w-3.5" /> Chat
                </Link>
              </Button>
              <NotificationBell />
              <Link to="/dashboard" className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 border border-primary/30 text-xs font-bold text-primary hover:bg-primary/20 transition-colors">
                {user.avatar || user.name[0]}
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1.5">
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild><Link to="/signin">Sign In</Link></Button>
              <Button variant="hero" size="sm" asChild><Link to="/signup">Get Started</Link></Button>
            </>
          )}
        </div>

        <button className="md:hidden text-foreground" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-border/50 bg-background/95 backdrop-blur-xl overflow-hidden"
          >
            <div className="container mx-auto px-4 py-4 flex flex-col gap-3">
              {navLinks.map((link) => (
                <Link key={link.label} to={link.href}
                  className="text-sm text-muted-foreground hover:text-primary py-2"
                  onClick={() => setIsOpen(false)}>
                  {link.label}
                </Link>
              ))}
              {user ? (
                <>
                  <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-primary py-2 flex items-center gap-2" onClick={() => setIsOpen(false)}>
                    <LayoutDashboard className="h-4 w-4" /> Dashboard
                  </Link>
                  <Link to="/chat" className="text-sm text-muted-foreground hover:text-primary py-2 flex items-center gap-2" onClick={() => setIsOpen(false)}>
                    <MessageCircle className="h-4 w-4" /> Chat
                  </Link>
                  <Button variant="ghost" size="sm" onClick={handleLogout} className="mt-2 w-full gap-1.5">
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </Button>
                </>
              ) : (
                <Button variant="hero" size="sm" className="mt-2 w-full" asChild>
                  <Link to="/signup">Get Started</Link>
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
