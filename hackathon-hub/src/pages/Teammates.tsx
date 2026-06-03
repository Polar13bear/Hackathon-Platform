import Navbar from "@/components/Navbar";
import TeammateSection from "@/components/TeammateSection";
import Footer from "@/components/Footer";

const Teammates = () => (
  <div className="min-h-screen bg-background">
    <Navbar />
    <div className="pt-16">
      <TeammateSection />
    </div>
    <Footer />
  </div>
);

export default Teammates;
