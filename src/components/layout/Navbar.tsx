import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Brain } from "lucide-react";

const items = [
  { id: "beranda", label: "Beranda" },
  { id: "edukasi", label: "Edukasi" },
  { id: "faq", label: "FAQ" },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const [active, setActive] = useState(0);

  // Menandai bagian yang sedang terlihat saat di-scroll (hanya di halaman beranda)
  useEffect(() => {
    if (!isHome) return;
    const update = () => {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let idx = 0;
      items.forEach((it, i) => {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top <= 160) idx = i;
      });
      setActive(atBottom ? items.length - 1 : idx);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [isHome]);

  // Di halaman lain (mis. konsultasi), tidak ada menu yang aktif
  const current = isHome ? active : -1;

  return (
    <>
      {/* Logo: absolute, jadi ikut naik dan hilang saat halaman di-scroll.
          Tingginya sama dengan navbar (h-14) supaya sejajar. */}
      <div className="pointer-events-none absolute inset-x-0 top-4 z-30 px-4 sm:px-8 print:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center">
          <Link to="/#beranda" className="pointer-events-auto flex items-center gap-2.5 font-bold text-[#26352B]">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#26352B] text-white shadow-md">
              <Brain size={22} />
            </span>
            <span className="hidden text-lg lg:inline">MindCare</span>
          </Link>
        </div>
      </div>

      {/* Navbar: fixed (diam saat scroll) hanya di beranda.
          Di halaman lain ia relative, jadi tidak menimpa bagian atas halaman. */}
      <header
        className={`pointer-events-none z-40 flex justify-end px-4 pt-4 sm:justify-center sm:px-8 ${
          isHome ? "fixed inset-x-0 top-0" : "relative"
        }`}
      >
        <nav
          aria-label="Navigasi utama"
          className="pointer-events-auto rounded-full bg-[#26352B] p-1.5 shadow-lg shadow-emerald-950/20"
        >
          <div className="relative grid grid-cols-3">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-[#E5F3E8] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
              style={{ transform: `translateX(${Math.max(current, 0) * 100}%)`, opacity: current < 0 ? 0 : 1 }}
            />
            {items.map((it, i) => (
              <Link
                key={it.id}
                to={`/#${it.id}`}
                onClick={() => isHome && setActive(i)}
                aria-current={current === i ? "page" : undefined}
                className={`relative z-10 flex h-11 w-[4.5rem] items-center justify-center rounded-full text-[13px] font-semibold transition-colors duration-300 sm:w-32 sm:text-sm ${
                  current === i ? "text-[#26352B]" : "text-white/80 hover:text-white"
                }`}
              >
                {it.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}