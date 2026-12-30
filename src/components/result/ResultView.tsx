import { CheckCircle2, Printer, RotateCcw, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { KATEGORI, type HasilDiagnosis } from '../../lib/certaintyFactor';
import type { BiodataUser } from '../consultation/BiodataForm';
import type { GejalaItem } from '../consultation/QuestionnaireStepper';
import { PrintableDiagnosisReport } from '../print/PrintableDiagnosisReport';
import { CFBreakdownAccordion } from './CFBreakdownAccordion';
import { CFGaugeBar } from './CFGaugeBar';
import { DISORDER_THEME, SEVERITY_STYLE } from './resultTheme';
import { SolutionCard } from './SolutionCard';

interface ResultViewProps {
  biodata: BiodataUser;
  hasil: HasilDiagnosis;
  jawaban: Record<string, number>;
  gejalaList: readonly GejalaItem[];
  tanggalKonsultasi: Date;
  onBackToQuestionnaire: () => void;
  onReset: () => void;
}

export function ResultView({
  biodata,
  hasil,
  jawaban,
  gejalaList,
  tanggalKonsultasi,
  onBackToQuestionnaire,
  onReset,
}: ResultViewProps) {
  const dominant = hasil.penyakitUtama;
  const hasEvidence = hasil.hasSupportingEvidence && dominant !== null;
  const dominantTheme = dominant ? DISORDER_THEME[dominant.penyakitId] : null;
  const dominantKategori = dominant ? dominant.kategori : KATEGORI.K0;
  const dominantSeverity = SEVERITY_STYLE[dominantKategori.id];
  const dominantPersentase = dominant?.persentase ?? 0;
  const dominantCfAkhir = dominant?.cfAkhir ?? 0;
  const dominantSolusi = dominant?.solusi ?? KATEGORI.K0.rekomendasi;

  const gejalaMap: Record<string, string> = {};
  for (const item of gejalaList) {
    gejalaMap[item.id] = item.nama_gejala;
  }

  return (
    <>
      {/* Tampilan Layar Interaktif (Disembunyikan Saat Cetak PDF) */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="space-y-5 print:hidden"
      >
        {/* Kartu Ringkasan Utama + Identitas User */}
        <section
          aria-label="Ringkasan Hasil Diagnosa"
          className="rounded-3xl border border-[#26352B]/12 bg-[#FFFFFF] p-6 shadow-[0_20px_50px_-15px_rgba(2,44,34,0.18)] sm:p-7"
        >
          {/* Identitas User */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#26352B]/10 pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#26352B]">
              <span className="rounded-lg bg-[#E5F3E8] px-3 py-1.5">
                Inisial: {biodata.namaInisial}
              </span>
              <span className="rounded-lg bg-[#E5F3E8] px-3 py-1.5">
                Usia: {biodata.usia} th
              </span>
              <span className="rounded-lg bg-[#E5F3E8] px-3 py-1.5">
                {biodata.jenisKelamin}
              </span>
            </div>

            <span className="text-[11px] font-medium text-[#657269]">
              Metode Certainty Factor
            </span>
          </div>

          {/* Headline Kondisi Dominan / Sehat */}
          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-[#FFFFFF] shadow-md"
                style={{
                  backgroundColor: !hasEvidence
                    ? '#526458'
                    : hasil.isSehat
                      ? '#064E3B'
                      : (dominantTheme?.color ?? '#064E3B'),
                }}
              >
                {!hasEvidence || hasil.isSehat ? (
                  <ShieldCheck className="h-7 w-7" />
                ) : (
                  <CheckCircle2 className="h-7 w-7" />
                )}
              </div>

              <div>
                <span
                  className="inline-flex items-center rounded-full border px-3 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: dominantSeverity.bg,
                    color: dominantSeverity.text,
                    borderColor: dominantSeverity.border,
                  }}
                >
                  {!hasEvidence
                    ? 'Tidak Ada Evidence Pendukung'
                    : hasil.isSehat
                      ? `${dominantKategori.id} · ${dominantKategori.label}`
                      : `Indikasi Dominan · ${dominantKategori.id} (${dominantKategori.label})`}
                </span>

                <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#26352B] sm:text-2xl">
                  {!hasEvidence
                    ? 'Tidak Ada Evidence Pendukung'
                    : hasil.isSehat
                      ? 'Indikasi Rendah (Rentang K0)'
                      : dominant.nama}
                </h2>

                <p className="mt-1 text-sm text-[#526458]">
                  {!hasEvidence
                    ? 'Seluruh 21 gejala dijawab Tidak Pernah (CF = 0). Tidak ada hipotesis utama yang dipilih; hasil ini bukan kesimpulan bahwa kondisi pasti sehat secara klinis.'
                    : hasil.isSehat
                      ? `Indikasi tertinggi tercatat pada ${dominant.nama} sebesar ${dominantPersentase.toFixed(1)}% (dalam rentang 0–25%).`
                      : `Berdasarkan 21 gejala yang kamu isi, indikasi tertinggi mengarah pada ${dominant.nama} dengan tingkat keyakinan ${dominantPersentase.toFixed(1)}%.`}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-row items-baseline justify-between rounded-2xl border border-[#26352B]/12 bg-[#E5F3E8]/60 px-5 py-3.5 sm:flex-col sm:items-end">
              <span className="text-[11px] font-bold tracking-wide text-[#526458] uppercase">
                {!hasEvidence
                  ? 'Status Evidence'
                  : hasil.isSehat
                    ? 'Skor Tertinggi'
                    : 'Keyakinan CF'}
              </span>
              <span className="text-3xl font-black text-[#26352B]">
                {dominantPersentase.toFixed(1)}%
              </span>
              <span className="hidden text-[11px] font-mono text-[#657269] sm:block">
                CF = {dominantCfAkhir.toFixed(4)}
              </span>
            </div>
          </div>

          {/* Tombol Aksi: Cetak PDF & Diagnosa Ulang */}
          <div className="mt-6 flex flex-col gap-3 border-t border-[#26352B]/10 pt-5 sm:flex-row">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#26352B] px-5 py-3 text-sm font-bold text-[#FFFFFF] shadow-[0_5px_0_0_#17251D] transition hover:-translate-y-0.5 hover:bg-[#064E3B] active:translate-y-0.5"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak Hasil Diagnosa (PDF)</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-[#26352B]/20 bg-[#FFFFFF] px-5 py-3 text-sm font-bold text-[#26352B] shadow-[0_4px_0_0_rgba(38,53,43,0.14)] transition hover:-translate-y-0.5 hover:border-[#26352B]/40 active:translate-y-0.5"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Diagnosa Ulang</span>
            </button>

            <button
              type="button"
              onClick={onBackToQuestionnaire}
              className="cursor-pointer rounded-2xl px-4 py-3 text-xs font-bold text-[#526458] transition hover:bg-[#E5F3E8] hover:text-[#26352B] sm:text-sm"
            >
              ← Cek Jawaban
            </button>
          </div>
        </section>

        {/* Perbandingan 3 Kondisi (P01, P02, P03) */}
        <section
          aria-label="Perbandingan 3 Kondisi Kesehatan Mental"
          className="rounded-3xl border border-[#26352B]/12 bg-[#FFFFFF] p-6 shadow-[0_16px_40px_-18px_rgba(2,44,34,0.16)] sm:p-7"
        >
          <div className="mb-4">
            <h3 className="text-base font-extrabold text-[#26352B] sm:text-lg">
              Perbandingan Tingkat Keyakinan (3 Kondisi)
            </h3>
            <p className="mt-0.5 text-xs text-[#657269] sm:text-sm">
              Persentase keyakinan Certainty Factor untuk Depresi, Kecemasan,
              dan Stres.
            </p>
          </div>

          <div className="space-y-3">
            {hasil.semuaHasil.map((item, idx) => (
              <CFGaugeBar
                key={item.penyakitId}
                penyakitId={item.penyakitId}
                namaPenyakit={item.nama}
                persentase={item.persentase}
                cfAkhir={item.cfAkhir}
                kategori={item.kategori.id}
                namaKategori={item.kategori.label}
                isDominant={hasEvidence && !hasil.isSehat && idx === 0}
                delay={idx * 0.12}
              />
            ))}
          </div>
        </section>

        {/* Kartu Solusi & Peringatan Klinis */}
        <SolutionCard
          kategori={dominantKategori.id}
          namaKategori={dominantKategori.label}
          namaPenyakit={dominant?.nama ?? 'Tidak Ada Hipotesis Utama'}
          persentase={dominantPersentase}
          solusi={dominantSolusi}
          isSehat={hasil.isSehat}
          hasSupportingEvidence={hasEvidence}
        />

        {/* Accordion Rincian Perhitungan CF */}
        <CFBreakdownAccordion diagnosa={hasil.semuaHasil} gejalaMap={gejalaMap} />
      </motion.div>

      {/* Layout Khusus Cetak PDF (Muncul hanya saat window.print()) */}
      <PrintableDiagnosisReport
        biodata={biodata}
        hasil={hasil}
        jawaban={jawaban}
        gejalaList={gejalaList}
        tanggalKonsultasi={tanggalKonsultasi}
      />
    </>
  );
}
