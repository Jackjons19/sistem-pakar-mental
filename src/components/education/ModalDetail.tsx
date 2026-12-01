
import { useEffect } from "react";
import { ShieldCheck, X } from "lucide-react";
import type { Condition } from "../../data/diseaseContent";

function BulletList({
  items,
  color,
}: {
  items: string[];
  color: string;
}) {
  return (
    <ul className="space-y-2 text-white">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-sm leading-6">
          <span
            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: color }}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

export default function ModalDetail({
  item,
  onClose,
}: {
  item: Condition;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const sections = [
    {
      heading: `Apa itu ${item.label.toLowerCase()}?`,
      body: (
        <p className="text-sm leading-7 text-white">
          {item.definition}
        </p>
      ),
    },
    {
      heading: "Gejala yang umum dialami",
      body: (
        <BulletList items={item.symptoms} color="#FFFFFF" />
      ),
    },
    {
      heading: "Faktor yang dapat memengaruhi",
      body: (
        <BulletList items={item.factors} color="#FFFFFF" />
      ),
    },
    {
      heading: "Cara mengelola",
      body: (
        <BulletList items={item.management} color="#FFFFFF" />
      ),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17251D]/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) =>
        e.target === e.currentTarget && onClose()
      }
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        className="modal-enter relative max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 text-white shadow-2xl sm:p-10"
        style={{ backgroundColor: item.color }}
      >
        <button
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-5 top-5 rounded-full bg-white/40 p-2 text-white transition hover:bg-white/70"
        >
          <X size={18} />
        </button>

        <p className="pr-10 text-xs font-semibold text-white">
          Edukasi · Informasi kesehatan mental
        </p>

        <h2 className="mt-2 text-center text-3xl font-bold text-white">
          {item.title}
        </h2>

        <div className="mt-8 space-y-6">
          {sections.map((s) => (
            <section key={s.heading}>
              <h3 className="mb-2 font-bold text-white">
                {s.heading}
              </h3>

              {s.body}
            </section>
          ))}
        </div>

        <div className="mt-8 flex gap-3 rounded-2xl bg-white/20 p-4 text-white">
          <ShieldCheck
            className="mt-0.5 shrink-0"
            size={18}
          />

          <p className="text-xs leading-6 text-white">
            Informasi ini bersifat edukatif dan bukan merupakan
            diagnosis medis. Gejala yang disebutkan tidak selalu
            menunjukkan bahwa seseorang mengalami kondisi tertentu.
            Untuk memperoleh penilaian yang tepat, konsultasikan
            kondisi kepada tenaga profesional kesehatan mental.
          </p>
        </div>
      </div>
    </div>
  );
}
