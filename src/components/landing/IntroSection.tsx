// [HAK MILIK Hifdzi] Penjelasan cara kerja sistem pakar (ditampilkan di dalam bagian FAQ)
import { Calculator, ClipboardList, FileText, ListChecks } from "lucide-react";

const steps = [
  { icon: ClipboardList, title: "Isi Biodata", text: "Masukkan nama inisial, usia, dan jenis kelamin sebagai data awal." },
  { icon: ListChecks, title: "Jawab Gejala", text: "Pilih seberapa sering kamu mengalami setiap gejala, satu per satu." },
  { icon: Calculator, title: "Dihitung dengan CF", text: "Sistem menghitung tingkat keyakinan memakai metode Certainty Factor." },
  { icon: FileText, title: "Lihat Hasil", text: "Dapatkan gambaran awal beserta saran penanganan yang sesuai." },
];

export default function IntroSection() {
  return (
    <div>
      <h2 className="text-center text-[1.7rem] font-extrabold sm:text-4xl">Bagaimana Sistem Ini Bekerja?</h2>
      <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-7 text-[#526458]">
        Empat langkah singkat untuk mendapatkan gambaran awal kondisi kesehatan mentalmu.
      </p>

      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E5F3E8] text-[#26352B]">
                <s.icon size={20} />
              </span>
              <span className="text-sm font-bold text-[#26352B]/40">0{i + 1}</span>
            </div>
            <h3 className="mt-4 font-bold">{s.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#657269]">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
