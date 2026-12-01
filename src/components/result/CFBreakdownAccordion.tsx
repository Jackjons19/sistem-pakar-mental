import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calculator, ChevronDown } from 'lucide-react';
import {
  GEJALA,
  type HasilDiagnosisPenyakit,
  type PenyakitId,
} from '../../lib/certaintyFactor';
import { DISORDER_THEME, getSkalaLabel } from './resultTheme';

interface CFBreakdownAccordionProps {
  diagnosa: readonly HasilDiagnosisPenyakit[];
  gejalaMap: Readonly<Record<string, string>>;
}

export function CFBreakdownAccordion({
  diagnosa,
  gejalaMap,
}: CFBreakdownAccordionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PenyakitId>(
    diagnosa[0]?.penyakitId ?? 'P01'
  );

  const selectedDiagnosis =
    diagnosa.find((d) => d.penyakitId === activeTab) ?? diagnosa[0];
  const detailMap = new Map(
    (selectedDiagnosis?.gejalaTerpilih ?? []).map((g) => [g.gejalaId, g])
  );

  return (
    <section
      aria-label="Rincian Perhitungan Certainty Factor"
      className="overflow-hidden rounded-3xl border border-[#26352B]/12 bg-[#FFFFFF] shadow-[0_16px_40px_-18px_rgba(2,44,34,0.16)]"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="cf-breakdown-panel"
        className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#E5F3E8]/45 sm:px-7"
      >
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E5F3E8] text-[#26352B] ring-1 ring-[#26352B]/15">
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <span className="block text-sm font-extrabold text-[#26352B] sm:text-base">
              Lihat Rincian Perhitungan
            </span>
            <span className="block text-xs text-[#657269]">
              Transparansi rumus Certainty Factor (CF User, CF Pakar, CF Gejala,
              dan CF Kombinasi)
            </span>
          </div>
        </div>

        <ChevronDown
          className={`h-5 w-5 shrink-0 text-[#26352B] transition-transform duration-300 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && selectedDiagnosis && (
          <motion.div
            id="cf-breakdown-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-[#26352B]/10"
          >
            <div className="space-y-4 p-5 sm:p-7">
              {/* Rumus Ringkas */}
              <div className="rounded-2xl border border-[#26352B]/10 bg-[#E5F3E8]/55 px-4 py-3 text-xs leading-relaxed text-[#526458]">
                <p>
                  <strong className="text-[#26352B]">1. CF Gejala:</strong>{' '}
                  <code className="rounded bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[#26352B]">
                    CF_gejala = CF_pakar × CF_user
                  </code>
                </p>
                <p className="mt-1">
                  <strong className="text-[#26352B]">2. CF Kombinasi:</strong>{' '}
                  <code className="rounded bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[#26352B]">
                    CF_combine = CF_lama + CF_gejala × (1 − CF_lama)
                  </code>
                </p>
              </div>

              {/* Tab Pilih Kondisi */}
              <div
                role="tablist"
                aria-label="Pilih kondisi untuk rincian perhitungan"
                className="flex flex-wrap gap-2"
              >
                {diagnosa.map((item) => {
                  const isActive = item.penyakitId === selectedDiagnosis.penyakitId;
                  const theme = DISORDER_THEME[item.penyakitId];
                  return (
                    <button
                      key={item.penyakitId}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(item.penyakitId)}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all ${
                        isActive
                          ? 'border-[#26352B] bg-[#26352B] text-[#FFFFFF] shadow-sm'
                          : 'border-[#26352B]/15 bg-[#FFFFFF] text-[#26352B] hover:bg-[#E5F3E8]'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: theme.color }}
                      />
                      <span>{item.nama}</span>
                      <span className="opacity-80">
                        ({item.persentase.toFixed(1)}%)
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Tabel Rincian Langkah CF */}
              {selectedDiagnosis.langkahPerhitungan.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#26352B]/20 bg-[#E5F3E8]/35 p-5 text-center text-sm text-[#526458]">
                  Tidak ada gejala aktif untuk{' '}
                  <strong className="text-[#26352B]">
                    {selectedDiagnosis.nama}
                  </strong>{' '}
                  (semua gejala terkait dijawab <em>Tidak Pernah / 0</em>),
                  sehingga nilai <strong>CF Kombinasi Akhir = 0.0000 (0%)</strong>.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#26352B]/12">
                  <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#26352B]/12 bg-[#E5F3E8]/70 text-[#26352B]">
                        <th className="px-3.5 py-3 font-extrabold">Gejala</th>
                        <th className="px-3 py-3 text-right font-extrabold">
                          CF User
                        </th>
                        <th className="px-3 py-3 text-right font-extrabold">
                          CF Pakar
                        </th>
                        <th className="px-3 py-3 text-right font-extrabold">
                          CF Gejala
                        </th>
                        <th className="px-3.5 py-3 text-right font-extrabold">
                          CF Kombinasi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#26352B]/10 bg-[#FFFFFF]">
                      {selectedDiagnosis.langkahPerhitungan.map((step) => {
                        const detail = detailMap.get(step.gejalaId);
                        const namaGejala =
                          GEJALA[step.gejalaId]?.nama ??
                          detail?.nama ??
                          gejalaMap[step.gejalaId] ??
                          step.gejalaId;
                        const cfUserVal = detail?.cfUser ?? 0;
                        const cfPakarVal = detail?.cfPakar ?? 0;
                        return (
                          <tr
                            key={`${selectedDiagnosis.penyakitId}-${step.gejalaId}`}
                            className="hover:bg-[#E5F3E8]/25"
                          >
                            <td className="px-3.5 py-3 text-[#26352B]">
                              <span className="mr-1.5 inline-block rounded bg-[#E5F3E8] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#26352B]">
                                {step.gejalaId}
                              </span>
                              <span className="font-medium">{namaGejala}</span>
                              <span className="mt-0.5 block text-[11px] text-[#657269]">
                                Langkah {step.step}: {getSkalaLabel(cfUserVal)}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-right font-mono font-semibold text-[#526458]">
                              {cfUserVal.toFixed(2)}
                            </td>
                            <td className="px-3 py-3 text-right font-mono font-semibold text-[#526458]">
                              {cfPakarVal.toFixed(2)}
                            </td>
                            <td className="px-3 py-3 text-right font-mono font-bold text-[#26352B]">
                              {step.cfNew.toFixed(4)}
                            </td>
                            <td className="px-3.5 py-3 text-right font-mono">
                              <span className="block text-[10px] text-[#657269]">
                                {step.cfOld.toFixed(4)} →
                              </span>
                              <span className="font-extrabold text-[#064E3B]">
                                {step.cfResult.toFixed(4)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-[#26352B]/15 bg-[#E5F3E8]/60 font-bold text-[#26352B]">
                        <td colSpan={4} className="px-3.5 py-3 text-right">
                          CF Kombinasi Akhir ({selectedDiagnosis.nama})
                        </td>
                        <td className="px-3.5 py-3 text-right font-mono text-sm font-extrabold text-[#064E3B]">
                          {selectedDiagnosis.cfAkhir.toFixed(4)} (
                          {selectedDiagnosis.persentase.toFixed(2)}%)
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
