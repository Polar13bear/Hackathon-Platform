import Navbar from "@/components/Navbar";
import HackathonSection from "@/components/HackathonSection";
import Footer from "@/components/Footer";

const Hackathons = () => (
  <div className="min-h-screen bg-background">
    <Navbar />
    <div className="pt-16">
      <HackathonSection />
    </div>
    <Footer />
  </div>
);

export default Hackathons;
