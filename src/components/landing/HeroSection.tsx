// [HAK MILIK Hifdzi] Bagian pembuka & tombol CTA "Mulai Diagnosa"
import { Link } from "react-router-dom";
import { Activity, Brain, Heart } from "lucide-react";
import { conditions } from "../../data/diseaseContent";

const heroIcons = [Heart, Brain, Activity];
const heroLabels = ["Depresi", "Anxiety", "Stress"];
const rotations = ["-12deg", "0deg", "12deg"];

export default function HeroSection() {
  return (
    <section id="beranda" className="flex min-h-dvh flex-col items-center px-5 pb-6 pt-24 text-center sm:pb-8">
      <h1 className="hero-enter max-w-4xl text-[1.7rem] font-extrabold leading-tight sm:text-4xl lg:text-[2.75rem]">
        Sistem Pakar
        <span className="block">Diagnosa Gangguan Kesehatan Mental</span>
      </h1>

      {/* Area kartu mengisi sisa tinggi layar, jadi tombol selalu di bawah */}
      <div className="flex w-full flex-1 items-center justify-center py-4" aria-hidden="true">
        <div className="flex items-center justify-center">
          {conditions.map((c, i) => {
            const Icon = heroIcons[i];
            return (
              <div
                key={c.id}
                className="playing-card -mx-3 flex h-36 w-28 flex-col rounded-2xl p-3 text-left text-white shadow-xl sm:h-44 sm:w-36 sm:p-4 lg:h-48 lg:w-40"
                style={{
                  backgroundColor: c.color,
                  zIndex: i + 1,
                  animationDelay: `${i * 160}ms`,
                  ["--card-rotate" as string]: rotations[i],
                }}
              >
                <span className="text-xs font-bold sm:text-sm">{heroLabels[i]}</span>
                <div className="flex flex-1 items-center justify-center">
                  <Icon size={40} className="opacity-90" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="hero-enter w-full max-w-2xl" style={{ animationDelay: "0.9s" }}>
        <p className="text-xs leading-6 text-[#526458] sm:text-sm">
          Kenali kondisi kesehatan mentalmu sejak dini melalui pemeriksaan gejala yang mudah dan praktis. Sistem ini
          membantu mengidentifikasi indikasi Depresi, Gangguan Kecemasan (Anxiety), dan Stres menggunakan metode
          Certainty Factor (CF) untuk menghasilkan tingkat keyakinan berdasarkan gejala yang kamu alami.
        </p>
        <p className="mt-2 hidden text-sm font-medium text-[#526458] sm:block">
          Langkah awal untuk lebih memahami kondisi kesehatan mentalmu.
        </p>
        <Link
          to="/konsultasi"
          className="mt-4 inline-flex w-full max-w-xs justify-center rounded-full bg-[#26352B] px-8 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-emerald-900 sm:mt-5 sm:w-auto sm:py-3 sm:text-xs"
        >
          Mulai Diagnosa
        </Link>
      </div>
    </section>
  );
}
