// [HAK MILIK Hifdzi] Komponen kartu per gangguan
import { ArrowRight } from "lucide-react";
import type { Condition } from "../../data/diseaseContent";

type Props = {
  item: Condition;
  isActive: boolean;
  hasActive: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  onOpen: () => void;
};

export default function DiseaseCard({ item, isActive, hasActive, onActivate, onDeactivate, onOpen }: Props) {
  const flex = !hasActive ? "md:flex-1" : isActive ? "md:flex-[2.6]" : "md:flex-[0.7]";

  return (
    <article
      tabIndex={0}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && onDeactivate()}
      className={`education-card flex min-h-56 min-w-0 flex-col overflow-hidden rounded-2xl p-5 text-white outline-none focus-visible:ring-4 focus-visible:ring-[#26352B]/40 sm:p-6 md:min-h-0 ${flex}`}
      style={{ backgroundColor: item.color }}
    >
      <h3 className="text-center text-lg font-bold">{item.label}</h3>

      <div className="mt-4 flex min-h-0 flex-1 gap-5">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className={`text-sm font-semibold leading-6 ${hasActive && !isActive ? "md:hidden" : ""}`}>
            <span className="block text-base font-bold">Apa itu {item.label.toLowerCase()}?</span>
            <span className="line-clamp-4 md:line-clamp-5">{item.definition}</span>
          </p>
          <button onClick={onOpen} className="mt-auto flex w-fit items-center gap-1.5 pt-4 text-xs font-bold hover:underline">
            Selengkapnya <ArrowRight size={13} />
          </button>
        </div>

        {isActive && (
          <img
            src={item.image}
            alt={`Ilustrasi edukasi ${item.label}`}
            className="card-photo hidden w-[42%] shrink-0 rounded-xl object-cover md:block"
          />
        )}
      </div>
    </article>
  );
}
