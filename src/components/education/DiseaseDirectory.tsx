// [HAK MILIK Hifdzi] Grid 3 kartu gangguan (Depresi, Anxiety, Stres)
import { useState } from "react";
import DiseaseCard from "./DiseaseCard";
import ModalDetail from "./ModalDetail";
import { conditions, type Condition } from "../../data/diseaseContent";

export default function DiseaseDirectory() {
  const [active, setActive] = useState<string | null>(null);
  const [selected, setSelected] = useState<Condition | null>(null);

  return (
    <section id="edukasi" className="flex bg-[#E5F3E8] px-5 pb-12 pt-24 sm:px-10 md:min-h-dvh">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 md:justify-between md:gap-10">
        {/* Judul: menempel di atas */}
        <div>
          <h2 className="text-center text-[1.7rem] font-extrabold sm:text-4xl">Kenali Kesehatan Mentalmu</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-7 text-[#526458]">
            Pahami lebih dalam tentang depresi, kecemasan, dan stres. Kenali gejalanya, pahami faktor yang
            memengaruhi, dan tingkatkan kepedulian terhadap kesehatan mental.
          </p>
        </div>

        {/* Kartu: menempel di bawah (desktop), tersusun ke bawah (HP) */}
        <div className="flex flex-col gap-3 md:h-[min(24rem,52vh)] md:flex-row" onMouseLeave={() => setActive(null)}>
          {conditions.map((c) => (
            <DiseaseCard
              key={c.id}
              item={c}
              isActive={active === c.id}
              hasActive={active !== null}
              onActivate={() => setActive(c.id)}
              onDeactivate={() => setActive(null)}
              onOpen={() => setSelected(c)}
            />
          ))}
        </div>
      </div>

      {selected && <ModalDetail item={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
