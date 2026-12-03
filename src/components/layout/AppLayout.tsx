import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import "../../styles/landing.css";

export default function AppLayout() {
  const { pathname, hash } = useLocation();

  // Pindah halaman: mulai dari atas. Kalau ada #bagian, scroll-nya diurus HomePage.
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash]);

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#E5F3E8] text-[#26352B]">
      <Navbar />
      <Outlet />
      <Footer />
    </div>
  );
}