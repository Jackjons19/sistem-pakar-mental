import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import "../../styles/landing.css";

export default function AppLayout() {
  const { pathname, hash } = useLocation();
  const isHome = pathname === "/";

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#E5F3E8] text-[#26352B]">
      <Navbar />
      {isHome ? (
        <main>
          <Outlet />
        </main>
      ) : (
        <Outlet />
      )}
      <Footer />
    </div>
  );
}
