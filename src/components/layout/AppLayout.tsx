// [HAK MILIK Hifdzi] Pembungkus halaman (Navbar + Konten + Footer)
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import "../../styles/landing.css";

export default function AppLayout() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#E5F3E8] text-[#26352B]">
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
