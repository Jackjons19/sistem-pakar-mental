// [HAK MILIK Hifdzi] Informasi kaki halaman & disclaimer singkat
import { Brain } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-[#26352B] px-5 py-8 text-white sm:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 font-bold">
          <Brain size={19} />
          MindCare
        </div>
        <p className="max-w-xl text-xs leading-6 text-white/70">
          Sistem ini merupakan sarana deteksi dini dan edukasi, bukan pengganti diagnosis medis atau konsultasi dengan
          tenaga profesional kesehatan mental.
        </p>
      </div>
    </footer>
  );
}
