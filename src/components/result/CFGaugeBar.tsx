import { motion } from 'framer-motion';
import type { KategoriId, PenyakitId } from '../../lib/certaintyFactor';
import { DISORDER_THEME, SEVERITY_STYLE } from './resultTheme';

interface CFGaugeBarProps {
  penyakitId: PenyakitId;
  namaPenyakit: string;
  persentase: number;
  cfAkhir: number;
  kategori: KategoriId;
  namaKategori: string;
  isDominant?: boolean;
  delay?: number;
}

export function CFGaugeBar({
  penyakitId,
  namaPenyakit,
  persentase,
  cfAkhir,
  kategori,
  namaKategori,
  isDominant = false,
  delay = 0,
}: CFGaugeBarProps) {
  const theme = DISORDER_THEME[penyakitId];
  const severity = SEVERITY_STYLE[kategori];
  const clampedPercent = Math.min(100, Math.max(0, persentase));

  return (
    <div
      className={`rounded-2xl border p-4 transition-shadow ${isDominant
        ? 'border-[#26352B]/25 bg-[#FFFFFF] shadow-sm'
        : 'border-[#26352B]/10 bg-[#E5F3E8]/35'
        }`}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-[#FFFFFF] shadow-sm"
            style={{ backgroundColor: theme.color }}
          />
          <span className="text-sm font-bold text-[#26352B] sm:text-base">
            {namaPenyakit}
          </span>
          {isDominant && persentase > 0 && (
            <span className="rounded-full bg-[#26352B] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#FFFFFF] uppercase">
              Dominan
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span
            className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
            style={{
              backgroundColor: severity.bg,
              color: severity.text,
              borderColor: severity.border,
            }}
          >
            {kategori} · {namaKategori}
          </span>
          <span className="min-w-[3.5rem] text-right text-sm font-extrabold text-[#26352B] sm:text-base">
            {persentase.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Meteran / Progress Bar */}
      <div
        role="progressbar"
        aria-valuenow={Math.round(clampedPercent)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Tingkat keyakinan ${namaPenyakit}`}
        className="h-3.5 w-full overflow-hidden rounded-full bg-[#E5F3E8] ring-1 ring-[#26352B]/10"
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${clampedPercent}%` }}
          transition={{ duration: 0.75, ease: 'easeOut', delay }}
          className="h-full rounded-full"
          style={{
            backgroundColor: theme.color,
            minWidth: clampedPercent > 0 ? '0.5rem' : '0px',
          }}
        />
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-[#657269]">
        <span>Kode: {penyakitId}</span>
        <span>Nilai CF Akhir: {cfAkhir.toFixed(4)}</span>
      </div>
    </div>
  );
}
