import { useEffect, useRef, useState } from 'react';
import { LikertRadioGroup } from './LikertRadioGroup';

export interface GejalaItem {
  id: string;
  nama_gejala: string;
  kategori_terkait: string;
  pertanyaan_kuesioner: string;
}

interface QuestionnaireStepperProps {
  gejalaList: GejalaItem[];
  answers: Record<string, number>;
  onAnswerChange: (gejalaId: string, cfUser: number) => void;
  onBackToBiodata: () => void;
  onFinish: () => void;
  firstStepBackLabel?: string;
  finishLabel?: string;
}

export function QuestionnaireStepper({
  gejalaList,
  answers,
  onAnswerChange,
  onBackToBiodata,
  onFinish,
  firstStepBackLabel = 'Biodata',
  finishLabel = 'Lihat Hasil Diagnosa ✓',
}: QuestionnaireStepperProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const autoNextTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (autoNextTimerRef.current) {
        window.clearTimeout(autoNextTimerRef.current);
      }
    };
  }, []);

  if (gejalaList.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[#26352B]/15 bg-[#FFFFFF] p-6 text-center text-sm text-[#526458]">
        Daftar pertanyaan gejala belum tersedia.
      </div>
    );
  }

  const totalQuestions = gejalaList.length;
  const currentGejala = gejalaList[currentIndex];
  const currentAnswer = answers[currentGejala.id];

  const isCurrentAnswered = currentAnswer !== undefined;
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const progressPercent = Math.round(
    ((currentIndex + 1) / totalQuestions) * 100
  );

  const handleSelectOption = (val: number) => {
    onAnswerChange(currentGejala.id, val);

    if (autoNextTimerRef.current) {
      window.clearTimeout(autoNextTimerRef.current);
    }

    if (!isLastQuestion) {
      autoNextTimerRef.current = window.setTimeout(() => {
        setCurrentIndex((prev) =>
          prev < totalQuestions - 1 ? prev + 1 : prev
        );
      }, 280);
    }
  };

  const handleNext = () => {
    if (!isCurrentAnswered) return;
    if (autoNextTimerRef.current) {
      window.clearTimeout(autoNextTimerRef.current);
    }

    if (isLastQuestion) {
      onFinish();
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (autoNextTimerRef.current) {
      window.clearTimeout(autoNextTimerRef.current);
    }

    if (currentIndex === 0) {
      onBackToBiodata();
    } else {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="rounded-3xl border border-[#26352B]/10 bg-[#FFFFFF] p-5 shadow-[0_20px_50px_-15px_rgba(2,44,34,0.16),0_0_0_1px_rgba(38,53,43,0.06)] sm:p-6">
        {/* Header Progres Pertanyaan (Posisi Tengah) */}
        <div className="mb-4">
          <div className="mb-2 flex items-center justify-center text-xs font-semibold">
            <span className="rounded-full bg-[#E5F3E8] px-3.5 py-1 text-[#26352B] ring-1 ring-[#26352B]/15">
              Pertanyaan {currentIndex + 1} dari {totalQuestions}
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5F3E8] shadow-inner">
            <div
              className="h-full rounded-full bg-[#26352B] transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Kotak Pertanyaan Gejala */}
        <div className="mb-4 rounded-2xl border border-[#26352B]/10 bg-[#E5F3E8]/55 p-4">
          <p className="mb-1 text-[11px] font-bold tracking-wide text-[#526458] uppercase">
            {currentGejala.nama_gejala}
          </p>
          <h2 className="text-base leading-snug font-bold text-[#26352B] sm:text-lg">
            {currentGejala.pertanyaan_kuesioner}
          </h2>
        </div>

        {/* 4 Pilihan Skala Bobot (Grid 2x2) */}
        <LikertRadioGroup
          selectedValue={currentAnswer}
          onSelect={handleSelectOption}
        />

        {/* Tombol Navigasi Bawah */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrev}
            className="cursor-pointer rounded-xl border-2 border-[#26352B]/20 bg-[#FFFFFF] px-4 py-2.5 text-xs font-bold text-[#526458] shadow-[0_3px_0_0_rgba(38,53,43,0.15)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#26352B]/40 hover:text-[#26352B] active:translate-y-0.5 active:shadow-[0_1px_0_0_rgba(38,53,43,0.15)] sm:text-sm"
          >
            ← {currentIndex === 0 ? firstStepBackLabel : 'Sebelumnya'}
          </button>

          <span className="hidden text-[11px] text-[#657269] sm:inline">
            {isLastQuestion
              ? 'Klik tombol kanan untuk melihat hasil'
              : 'Klik opsi untuk lanjut otomatis'}
          </span>

          <button
            type="button"
            disabled={!isCurrentAnswered}
            onClick={handleNext}
            className={`rounded-xl px-5 py-2.5 text-xs font-bold tracking-wide transition-all duration-150 sm:text-sm ${
              isCurrentAnswered
                ? 'cursor-pointer bg-[#26352B] text-[#FFFFFF] shadow-[0_4px_0_0_#17251D,0_8px_16px_-6px_rgba(2,44,34,0.35)] hover:-translate-y-0.5 hover:bg-[#064E3B] active:translate-y-0.5 active:shadow-[0_1px_0_0_#17251D]'
                : 'cursor-not-allowed bg-[#E5F3E8] text-[#657269]/60 shadow-[0_3px_0_0_rgba(38,53,43,0.12)]'
            }`}
          >
            {isLastQuestion ? finishLabel : 'Selanjutnya →'}
          </button>
        </div>
      </div>
    </div>
  );
}