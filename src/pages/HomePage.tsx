// Menggabungkan Hero + Intro + Edukasi + FAQ
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import HeroSection from "../components/landing/HeroSection";
import DiseaseDirectory from "../components/education/DiseaseDirectory";
import FAQSection from "../components/landing/FAQSection";

export default function HomePage() {
  const location = useLocation();

  // Scroll ke bagian sesuai hash (#edukasi, #faq, dst.), termasuk saat datang dari halaman lain
  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [location]);

  return (
    <>
      <HeroSection />
      <DiseaseDirectory />
      <FAQSection />
    </>
  );
}
