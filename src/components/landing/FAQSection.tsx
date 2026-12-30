// [HAK MILIK Hifdzi] Cara kerja sistem + accordion tanya jawab umum
import { useState } from "react";
import { Plus } from "lucide-react";
import IntroSection from "./IntroSection";

type Faq = { id: string; category: "Umum" | "Konsultasi" | "Privasi"; question: string; answer: string };

const faqs: Faq[] = [
  { id: "apa-itu-sistem", category: "Umum", question: "Apa itu MindCare?",
    answer: "MindCare adalah sistem pakar skrining awal yang membantu memberikan gambaran indikasi Depresi, Kecemasan, dan Stres berdasarkan gejala yang kamu pilih. Hasilnya bersifat edukatif dan tidak menggantikan penilaian tenaga profesional." },
  { id: "pengganti-psikolog", category: "Umum", question: "Apakah sistem ini bisa menggantikan psikolog atau psikiater?",
    answer: "Tidak. Sistem ini hanya sarana skrining awal dan edukasi. Untuk diagnosis dan penanganan yang tepat, tetap konsultasikan kondisimu dengan psikolog, psikiater, atau tenaga kesehatan mental profesional." },
  { id: "metode-cf", category: "Konsultasi", question: "Apa itu Metode Certainty Factor?",
    answer: "Certainty Factor adalah metode yang menghitung tingkat keyakinan berdasarkan gejala yang kamu alami. Setiap gejala memiliki bobot, lalu bobot tersebut digabungkan menjadi tingkat keyakinan untuk setiap kondisi." },
  { id: "lama-diagnosa", category: "Konsultasi", question: "Berapa lama proses konsultasi berlangsung?",
    answer: "Biasanya hanya sekitar 3 sampai 5 menit, tergantung jumlah gejala yang kamu jawab. Tidak ada jawaban benar atau salah, jawab sesuai kondisi yang kamu rasakan." },
  { id: "arti-hasil", category: "Konsultasi", question: "Bagaimana cara membaca hasil skrining?",
    answer: "Hasil menampilkan tingkat keyakinan untuk Depresi, Kecemasan, dan Stres. Semakin tinggi nilainya, semakin kuat dukungan gejala terhadap kondisi tersebut. Angka ini merupakan hasil skrining awal, bukan diagnosis medis." },
  { id: "hasil-tinggi", category: "Konsultasi", question: "Apa yang harus dilakukan jika hasilnya tinggi?",
    answer: "Tetap tenang. Hasil tinggi bukan diagnosis akhir. Sebaiknya ceritakan kondisimu kepada orang yang kamu percaya dan buat janji dengan tenaga profesional kesehatan mental untuk pemeriksaan lebih lanjut." },
  { id: "data-disimpan", category: "Privasi", question: "Apakah jawaban saya disimpan?",
    answer: "Hasil skrining berupa nama inisial, usia, jenis kelamin, dan hasil perhitungan disimpan secara anonim sebagai riwayat konsultasi. Gunakan nama inisial, bukan nama lengkap." },
  { id: "wajib-akun", category: "Privasi", question: "Apakah saya perlu membuat akun untuk menggunakan sistem ini?",
    answer: "Tidak perlu. Kamu bisa langsung mengisi biodata dan kuesioner tanpa membuat akun atau login." },
];

const categories = ["Semua", "Umum", "Konsultasi", "Privasi"] as const;
type Category = (typeof categories)[number];

export default function FAQSection() {
  const [openId, setOpenId] = useState<string | null>(faqs[0].id);
  const [category, setCategory] = useState<Category>("Semua");
  const visible = faqs.filter((f) => category === "Semua" || f.category === category);

  return (
    <section id="faq" className="bg-[#E5F3E8] px-5 pb-16 pt-24 sm:px-10 sm:pb-20 sm:pt-28">
      <div className="mx-auto max-w-6xl">
        {/* Cara kerja sistem */}
        <IntroSection />

        {/* Tanya jawab */}
        <div className="mx-auto mt-16 max-w-3xl sm:mt-20">
          <h2 className="text-center text-[1.7rem] font-extrabold sm:text-4xl">Pertanyaan yang Sering Diajukan</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-7 text-[#526458]">
            Temukan jawaban seputar cara kerja sistem, proses konsultasi, dan penggunaan data kamu.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Kategori FAQ">
            {categories.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={category === c}
                onClick={() => {
                  setCategory(c);
                  setOpenId(null);
                }}
                className={`rounded-full px-5 py-2 text-xs font-semibold transition ${
                  category === c ? "bg-[#26352B] text-white" : "bg-white text-[#26352B] hover:bg-white/70"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="mt-8 space-y-3">
            {visible.map((faq) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`overflow-hidden rounded-2xl bg-white transition-shadow ${
                    isOpen ? "shadow-lg shadow-emerald-950/10" : "shadow-sm"
                  }`}
                >
                  <h3>
                    <button
                      onClick={() => setOpenId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-${faq.id}`}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#26352B] sm:px-6 sm:py-5"
                    >
                      <span className="text-sm font-bold sm:text-base">{faq.question}</span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                          isOpen ? "rotate-45 bg-[#26352B] text-white" : "bg-[#E5F3E8] text-[#26352B]"
                        }`}
                      >
                        <Plus size={16} />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={`faq-${faq.id}`}
                    role="region"
                    className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-6 text-sm leading-7 text-[#657269] sm:px-6">{faq.answer}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}