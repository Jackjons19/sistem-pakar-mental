export interface LikertOption {
  label: string;
  value: number;
  description: string;
}

export const LIKERT_OPTIONS: LikertOption[] = [
  {
    label: 'Tidak Pernah',
    value: 0,
    description: 'Tidak pernah terasa dalam 2 minggu terakhir.',
  },
  {
    label: 'Kadang-Kadang',
    value: 0.33,
    description: 'Sesekali terasa (1–2 kali seminggu saat tertekan).',
  },
  {
    label: 'Lumayan Sering',
    value: 0.67,
    description: 'Sering terasa (3–4 kali seminggu) & mengganggu fokus.',
  },
  {
    label: 'Sering Sekali',
    value: 1.0,
    description: 'Terasa hampir setiap hari & menghambat aktivitas.',
  },
];

interface LikertRadioGroupProps {
  selectedValue: number | undefined;
  onSelect: (value: number) => void;
}

export function LikertRadioGroup({
  selectedValue,
  onSelect,
}: LikertRadioGroupProps) {
  return (
    <div
      className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
      role="radiogroup"
      aria-label="Pilihan frekuensi gejala"
    >
      {LIKERT_OPTIONS.map((option) => {
        const isSelected = selectedValue === option.value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(option.value)}
            className={`group flex w-full cursor-pointer items-start gap-2.5 rounded-xl border-2 p-3 text-left transition-all duration-150 ${
              isSelected
                ? 'translate-y-0.5 border-[#26352B] bg-[#E5F3E8] shadow-[0_2px_0_0_#26352B]'
                : 'border-[#26352B]/15 bg-[#FFFFFF] shadow-[0_3px_0_0_rgba(38,53,43,0.14)] hover:-translate-y-0.5 hover:border-[#26352B]/40 hover:shadow-[0_5px_0_0_rgba(38,53,43,0.2)] active:translate-y-0.5 active:shadow-[0_1px_0_0_rgba(38,53,43,0.14)]'
            }`}
          >
            {/* Indikator Radio Custom */}
            <div
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                isSelected
                  ? 'border-[#26352B] bg-[#26352B] shadow-[0_0_0_2px_rgba(38,53,43,0.18)]'
                  : 'border-[#657269]/40 bg-[#FFFFFF] group-hover:border-[#26352B]'
              }`}
            >
              <div
                className={`h-1.5 w-1.5 rounded-full bg-[#FFFFFF] transition-transform duration-200 ${
                  isSelected ? 'scale-100' : 'scale-0'
                }`}
              />
            </div>

            {/* Teks Pilihan & Bobot */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-bold text-[#26352B] sm:text-sm">
                  {option.label}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                    isSelected
                      ? 'bg-[#26352B] text-[#FFFFFF]'
                      : 'bg-[#E5F3E8] text-[#526458]'
                  }`}
                >
                  {option.value.toFixed(2)}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[#657269]">
                {option.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}