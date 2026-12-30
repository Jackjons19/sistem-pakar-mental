import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useAdminAuth } from '../../components/admin/AdminAuthContext';
import {
  QuestionnaireStepper,
  type GejalaItem,
} from '../../components/consultation/QuestionnaireStepper';
import { CFGaugeBar } from '../../components/result/CFGaugeBar';
import {
  DISORDER_THEME,
  SEVERITY_STYLE,
  toSkalaUser,
} from '../../components/result/resultTheme';
import {
  KATEGORI,
  PENYAKIT,
  prosesDiagnosisCF,
  type GejalaInput,
  type HasilDiagnosis,
  type PenyakitId,
  type RuleCFInput,
} from '../../lib/certaintyFactor';
import type { Gejala, KnowledgeVersion } from '../../types/database';

type SimStep = 'intro' | 'questionnaire' | 'result';
type StageKey =
  | 'stage1'
  | 'stage2'
  | 'stage3'
  | 'stage4'
  | 'stage5'
  | 'stage6';

interface QuickScenario {
  id: string;
  label: string;
  description: string;
  answers: Record<string, number>;
}

const QUICK_SCENARIOS: readonly QuickScenario[] = [
  {
    id: 'multi',
    label: 'Beberapa Gejala Aktif',
    description:
      'G01 = 0.67, G06 = 0.33, G12 = 1.00 untuk melihat iterasi Kombinasi CF.',
    answers: { G01: 0.67, G06: 0.33, G12: 1.0 },
  },
  {
    id: 'cross',
    label: 'Gejala Lintas Kondisi',
    description:
      'G03 = 0.67, G05 = 0.67, G11 = 0.33 yang terhubung ke tiga kondisi sekaligus.',
    answers: { G03: 0.67, G05: 0.67, G11: 0.33 },
  },
  {
    id: 'single',
    label: 'Gejala Tunggal',
    description: 'G02 = 0.67 yang hanya mengaktifkan satu aturan pada Kecemasan.',
    answers: { G02: 0.67 },
  },
  {
    id: 'zero',
    label: 'Seluruh Jawaban Nol',
    description: 'Semua 21 gejala bernilai 0.00 tanpa dukungan gejala aktif.',
    answers: {},
  },
];

const ALL_STAGE_KEYS: readonly StageKey[] = [
  'stage1',
  'stage2',
  'stage3',
  'stage4',
  'stage5',
  'stage6',
];

const HYPOTHESIS_ORDER: readonly PenyakitId[] = ['P01', 'P02', 'P03'];

const HYPOTHESIS_BAR_COLOR: Record<PenyakitId, string> = {
  P01: '#064E3B',
  P02: '#1D4ED8',
  P03: '#B45309',
};

interface ExecutedSimulation {
  versionId: number;
  versionCode: string;
  result: HasilDiagnosis;
}

function formatVersionStatus(status: KnowledgeVersion['status']): string {
  if (status === 'active') return 'Aktif';
  if (status === 'draft') return 'Draft';
  return 'Arsip';
}

function formatReasonLabel(
  reason: 'MATCHED' | 'ZERO_EVIDENCE' | 'UNANSWERED'
): string {
  if (reason === 'MATCHED') return 'Sesuai';
  if (reason === 'ZERO_EVIDENCE') return 'Tidak sesuai · CF = 0.00';
  return 'Tidak sesuai · Belum dijawab';
}

export default function AdminCalculationWorkspacePage() {
  const { repository } = useAdminAuth();

  const [versions, setVersions] = useState<KnowledgeVersion[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(
    null
  );
  const [symptoms, setSymptoms] = useState<Gejala[]>([]);
  const [rules, setRules] = useState<RuleCFInput[]>([]);

  const [step, setStep] = useState<SimStep>('intro');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [executed, setExecuted] = useState<ExecutedSimulation | null>(null);

  const [openStages, setOpenStages] = useState<Record<StageKey, boolean>>({
    stage1: false,
    stage2: false,
    stage3: false,
    stage4: false,
    stage5: true,
    stage6: false,
  });

  const [matchFilter, setMatchFilter] = useState<
    'all' | 'matched' | 'unmatched'
  >('matched');
  const [hypothesisFilter, setHypothesisFilter] = useState<'ALL' | PenyakitId>(
    'ALL'
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([repository.listVersions(), repository.listSymptoms()])
      .then(async ([verRows, sympRows]) => {
        if (cancelled) return;
        setVersions(verRows);
        setSymptoms(sympRows);

        const activeVer =
          verRows.find((v) => v.status === 'active') ?? verRows[0] ?? null;
        if (activeVer) {
          setSelectedVersionId(activeVer.id);
          const dbRules = await repository.listRulesByVersion(activeVer.id);
          if (cancelled) return;
          setRules(
            dbRules.map((r) => ({
              penyakitId: r.penyakit_id,
              gejalaId: r.gejala_id,
              cfPakar: r.cf_pakar,
            }))
          );
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data simulasi konsultasi.'
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [repository]);

  const handleVersionChange = async (versionId: number) => {
    setSelectedVersionId(versionId);
    setError(null);
    try {
      const dbRules = await repository.listRulesByVersion(versionId);
      setRules(
        dbRules.map((r) => ({
          penyakitId: r.penyakit_id,
          gejalaId: r.gejala_id,
          cfPakar: r.cf_pakar,
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat aturan versi.'
      );
    }
  };

  const gejalaList: GejalaItem[] = useMemo(
    () =>
      symptoms.map((s) => ({
        id: s.id,
        nama_gejala: s.nama_gejala,
        kategori_terkait: s.kategori_terkait ?? '',
        pertanyaan_kuesioner: s.pertanyaan_kuesioner ?? s.nama_gejala,
      })),
    [symptoms]
  );

  const symptomNameMap = useMemo(
    () => new Map(symptoms.map((s) => [s.id, s.nama_gejala])),
    [symptoms]
  );

  const executeConsultation = (finalAnswers: Record<string, number>) => {
    if (!selectedVersionId || gejalaList.length === 0 || rules.length === 0) {
      return;
    }
    const ver = versions.find((v) => v.id === selectedVersionId);
    const inputs: GejalaInput[] = gejalaList.map((g) => ({
      gejalaId: g.id,
      cfUser: toSkalaUser(finalAnswers[g.id] ?? 0),
    }));
    const result = prosesDiagnosisCF(inputs, rules);
    setExecuted({
      versionId: selectedVersionId,
      versionCode: ver?.version_code ?? `v#${selectedVersionId}`,
      result,
    });
    setMatchFilter(result.totalGejalaAktif === 0 ? 'all' : 'matched');
    setHypothesisFilter('ALL');
    setStep('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartFresh = () => {
    setAnswers({});
    setExecuted(null);
    setStep('questionnaire');
  };

  const handleQuickPreset = (preset: QuickScenario) => {
    const fullAnswers: Record<string, number> = {};
    for (const g of gejalaList) {
      fullAnswers[g.id] = preset.answers[g.id] ?? 0;
    }
    setAnswers(fullAnswers);
    executeConsultation(fullAnswers);
  };

  const handleAnswerChange = (gejalaId: string, cfUser: number) => {
    setAnswers((prev) => ({ ...prev, [gejalaId]: cfUser }));
  };

  const handleFinishQuestionnaire = () => {
    executeConsultation(answers);
  };

  const handleRestart = () => {
    setAnswers({});
    setExecuted(null);
    setStep('intro');
  };

  const toggleStage = (key: StageKey) => {
    setOpenStages((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const areAllStagesOpen = ALL_STAGE_KEYS.every((k) => openStages[k]);

  const toggleAllStages = () => {
    const next = !areAllStagesOpen;
    setOpenStages({
      stage1: next,
      stage2: next,
      stage3: next,
      stage4: next,
      stage5: next,
      stage6: next,
    });
  };

  const filteredRuleMatching = useMemo(() => {
    const all = executed?.result.trace.stage2RuleMatching ?? [];
    return all.filter((r) => {
      if (matchFilter === 'matched' && !r.matched) return false;
      if (matchFilter === 'unmatched' && r.matched) return false;
      if (hypothesisFilter !== 'ALL' && r.hypothesisId !== hypothesisFilter) {
        return false;
      }
      return true;
    });
  }, [executed, hypothesisFilter, matchFilter]);

  if (loading) {
    return (
      <div className="rounded-[6px] bg-white p-5 text-sm text-[#526458]">
        Memuat data simulasi konsultasi…
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-[6px] border border-rose-200 bg-white p-5 text-sm text-rose-800"
      >
        <p className="font-bold">Gagal Memuat Simulasi Konsultasi</p>
        <p className="mt-1 text-xs">{error}</p>
      </div>
    );
  }

  const selectedVersion = versions.find((v) => v.id === selectedVersionId);
  const result = executed?.result ?? null;
  const trace = result?.trace ?? null;
  const dominant = result?.penyakitUtama ?? null;
  const hasEvidence = Boolean(result?.hasSupportingEvidence && dominant);
  const dominantTheme = dominant ? DISORDER_THEME[dominant.penyakitId] : null;
  const dominantKategori = dominant ? dominant.kategori : KATEGORI.K0;
  const dominantSeverity = SEVERITY_STYLE[dominantKategori.id];

  const conclusionHypotheses = trace?.stage6Conclusion.hypotheses ?? [];
  const topScore =
    conclusionHypotheses.length > 0 ? conclusionHypotheses[0].cfFinal : 0;
  const tiedTopHypotheses =
    hasEvidence && topScore > 0
      ? conclusionHypotheses.filter(
          (h) => Math.abs(h.cfFinal - topScore) <= 1e-9
        )
      : [];

  return (
    <div className="space-y-4">
      {/* Vuestic Page Title + Stepper Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#26352B]">
            Simulasi Konsultasi
          </h1>
          <p className="mt-1 text-[13px] text-[#526458]">
            Jalankan alur konsultasi 21 pertanyaan tanpa biodata pribadi untuk
            meninjau hasil simulasi dan enam tahapan perhitungan Metode
            Certainty Factor.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span
            className={`rounded px-3 py-1.5 ${
              step === 'intro' || step === 'questionnaire'
                ? 'bg-[#064E3B] text-white'
                : 'border border-[#DCE6DF] bg-white text-[#26352B]'
            }`}
          >
            1. Kuesioner
          </span>
          <span className="text-[#8A9A90]">→</span>
          <span
            className={`rounded px-3 py-1.5 ${
              step === 'result'
                ? 'bg-[#064E3B] text-white'
                : 'border border-[#DCE6DF] bg-white text-[#526458]'
            }`}
          >
            2. Hasil Simulasi
          </span>
        </div>
      </div>

      {/* STEP 1: HALAMAN AWAL SIMULASI */}
      {step === 'intro' && (
        <div className="mx-auto max-w-2xl space-y-4 pt-2">
          <section className="rounded-[6px] bg-white p-6">
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#ECF3EE] text-[#064E3B]">
                <ClipboardList className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#26352B]">
                  Mulai Simulasi Konsultasi
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#526458]">
                  Jawab 21 pertanyaan gejala secara berurutan seperti alur
                  konsultasi publik. Setelah selesai, sistem menampilkan hasil
                  simulasi beserta enam tahapan perhitungan Metode Certainty
                  Factor.
                </p>
              </div>
            </div>

            {versions.length > 1 && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded border border-[#DCE6DF] bg-[#F4F7F5] px-4 py-3 text-xs">
                <label
                  htmlFor="sim-version-select"
                  className="text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase"
                >
                  Basis Pengetahuan
                </label>
                <select
                  id="sim-version-select"
                  value={selectedVersionId ?? ''}
                  onChange={(e) =>
                    void handleVersionChange(Number(e.target.value))
                  }
                  className="h-[34px] rounded border border-[#DCE6DF] bg-white px-3 font-semibold text-[#26352B] outline-none focus:border-[#064E3B]"
                >
                  {versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.version_code} · {formatVersionStatus(v.status)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#526458]">
                Tidak meminta biodata dan tidak disimpan ke riwayat pengguna.
              </p>
              <button
                type="button"
                onClick={handleStartFresh}
                className="inline-flex h-[37px] cursor-pointer items-center gap-2 rounded bg-[#064E3B] px-5 text-sm font-semibold text-white transition hover:bg-[#053D2E]"
              >
                <Play className="h-4 w-4" />
                Mulai Simulasi Konsultasi
              </button>
            </div>
          </section>

          <section className="rounded-[6px] bg-white p-5">
            <h3 className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
              Skenario Cepat
            </h3>
            <p className="mt-1 text-xs text-[#526458]">
              Pilih skenario berikut untuk langsung melihat hasil simulasi dan
              tahapan perhitungan. Jawaban tetap dapat diubah setelahnya.
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {QUICK_SCENARIOS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleQuickPreset(preset)}
                  className="cursor-pointer rounded border border-[#DCE6DF] bg-[#F4F7F5]/70 p-3 text-left transition hover:border-[#064E3B] hover:bg-[#ECF3EE]"
                >
                  <span className="block text-[13px] font-bold text-[#26352B]">
                    {preset.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-[#526458]">
                    {preset.description}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* STEP 2: KUESIONER 21 PERTANYAAN (REUSE QuestionnaireStepper) */}
      {step === 'questionnaire' && (
        <section className="space-y-4 pt-2">
          <div className="mx-auto flex max-w-2xl items-center justify-between text-xs text-[#526458]">
            <span>
              {selectedVersion && selectedVersion.status !== 'active' ? (
                <>
                  Basis pengetahuan:{' '}
                  <strong className="font-mono text-[#26352B]">
                    {selectedVersion.version_code}
                  </strong>
                </>
              ) : (
                'Kuesioner Simulasi Konsultasi'
              )}
            </span>
            <span>
              Terjawab:{' '}
              <strong className="font-mono text-[#26352B]">
                {Object.keys(answers).length} / {gejalaList.length}
              </strong>
            </span>
          </div>

          <QuestionnaireStepper
            gejalaList={gejalaList}
            answers={answers}
            onAnswerChange={handleAnswerChange}
            onBackToBiodata={() => setStep('intro')}
            onFinish={handleFinishQuestionnaire}
            firstStepBackLabel="Awal Simulasi"
            finishLabel="Lihat Hasil Simulasi ✓"
          />
        </section>
      )}

      {/* STEP 3: HASIL KONSULTASI ADMIN + "BAGAIMANA HASIL INI DIPEROLEH?" */}
      {step === 'result' && executed && result && trace && (
        <div className="mx-auto max-w-4xl space-y-5">
          {/* Ringkasan Hasil Simulasi */}
          <section
            aria-label="Ringkasan Hasil Simulasi Konsultasi"
            className="rounded-[6px] bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE6DF] pb-3 text-xs">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-[#26352B]">
                <span className="rounded bg-[#ECF3EE] px-2.5 py-1 font-mono text-[#064E3B]">
                  Gejala Aktif: {result.totalGejalaAktif} / {gejalaList.length}
                </span>
                {selectedVersion && selectedVersion.status !== 'active' && (
                  <span className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-amber-900">
                    Draft: {executed.versionCode}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#526458]">
                Hasil Simulasi · Tidak Disimpan ke Riwayat
              </span>
            </div>

            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] text-white"
                  style={{
                    backgroundColor: !hasEvidence
                      ? '#526458'
                      : result.isSehat
                        ? '#064E3B'
                        : (dominantTheme?.color ?? '#064E3B'),
                  }}
                >
                  {!hasEvidence || result.isSehat ? (
                    <ShieldCheck className="h-6 w-6" />
                  ) : (
                    <CheckCircle2 className="h-6 w-6" />
                  )}
                </div>

                <div>
                  <span
                    className="inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: dominantSeverity.bg,
                      color: dominantSeverity.text,
                      borderColor: dominantSeverity.border,
                    }}
                  >
                    {!hasEvidence
                      ? 'Tidak Ada Dukungan Gejala'
                      : result.isSehat
                        ? dominantKategori.label
                        : `Hipotesis dengan Dukungan Tertinggi · ${dominantKategori.label}`}
                  </span>

                  <h2 className="mt-1.5 text-xl font-bold text-[#26352B]">
                    {!hasEvidence
                      ? 'Tidak Terdapat Dukungan Gejala'
                      : dominant!.nama}
                  </h2>

                  <p className="mt-1 text-[13px] leading-relaxed text-[#526458]">
                    {!hasEvidence
                      ? 'Tidak terdapat dukungan gejala berdasarkan jawaban yang diberikan. Tidak ada hipotesis utama yang dipilih dan hasil ini tidak menyimpulkan pengguna pasti sehat secara klinis.'
                      : `Hipotesis dengan dukungan tertinggi mengarah pada ${dominant!.nama} dengan nilai CF ${dominant!.cfAkhir.toFixed(4)} atau tingkat keyakinan ${dominant!.persentase.toFixed(2)}% pada kategori ${dominant!.kategori.label}.`}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-row items-baseline justify-between rounded border border-[#DCE6DF] bg-[#F4F7F5] px-4 py-3 sm:flex-col sm:items-end">
                <span className="text-[10px] font-bold tracking-[0.6px] text-[#526458] uppercase">
                  Tingkat Keyakinan
                </span>
                <span className="font-mono text-3xl font-bold text-[#26352B]">
                  {(dominant?.persentase ?? 0).toFixed(2)}%
                </span>
                <span className="font-mono text-xs text-[#526458]">
                  CF = {(dominant?.cfAkhir ?? 0).toFixed(6)}
                </span>
              </div>
            </div>

            {tiedTopHypotheses.length > 1 && (
              <div
                role="status"
                className="mt-4 rounded border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
              >
                <strong>Skor Seri:</strong>{' '}
                {tiedTopHypotheses
                  .map(
                    (h) =>
                      `${h.hypothesisId} ${h.nama} (${h.cfFinal.toFixed(6)})`
                  )
                  .join(' dan ')}{' '}
                memiliki nilai CF akhir yang sama pada peringkat teratas.
              </div>
            )}

            {/* Perbandingan Ketiga Hipotesis (Reuse CFGaugeBar) */}
            <div className="mt-5 border-t border-[#DCE6DF] pt-4">
              <h3 className="mb-3 text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
                Perbandingan Tingkat Keyakinan
              </h3>
              <div className="space-y-3">
                {result.semuaHasil.map((item, idx) => (
                  <CFGaugeBar
                    key={item.penyakitId}
                    penyakitId={item.penyakitId}
                    namaPenyakit={item.nama}
                    persentase={item.persentase}
                    cfAkhir={item.cfAkhir}
                    kategori={item.kategori.id}
                    namaKategori={
                      hasEvidence ? item.kategori.label : 'Tidak Ada Dukungan'
                    }
                    isDominant={hasEvidence && !result.isSehat && idx === 0}
                    delay={idx * 0.08}
                  />
                ))}
              </div>
            </div>

            <p className="mt-4 rounded border border-[#DCE6DF] bg-[#F4F7F5] px-3.5 py-2.5 text-xs leading-relaxed text-[#526458]">
              <strong className="text-[#26352B]">Catatan Skrining:</strong>{' '}
              MindCare merupakan sistem skrining awal berbasis Metode Certainty
              Factor dan bukan pengganti diagnosis profesional.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#DCE6DF] pt-4">
              <button
                type="button"
                onClick={() => setStep('questionnaire')}
                className="h-[37px] cursor-pointer rounded border border-[#DCE6DF] bg-white px-4 text-xs font-semibold text-[#26352B] hover:bg-[#F4F7F5]"
              >
                ← Ubah Jawaban
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex h-[37px] cursor-pointer items-center gap-1.5 rounded bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#053D2E]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Simulasi Ulang
              </button>
            </div>
          </section>

          {/* TAHAPAN PERHITUNGAN METODE CERTAINTY FACTOR */}
          <section
            aria-label="Tahapan Perhitungan Metode Certainty Factor"
            className="space-y-3"
          >
            <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#26352B]">
                  Tahapan Perhitungan
                </h2>
                <p className="text-xs text-[#526458]">
                  Rincian enam tahapan perhitungan Metode Certainty Factor
                  berdasarkan jawaban simulasi.
                </p>
              </div>
              <button
                type="button"
                onClick={toggleAllStages}
                className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded border border-[#DCE6DF] bg-white px-3 text-xs font-semibold text-[#26352B] hover:bg-[#ECF3EE]"
              >
                <Layers className="h-3.5 w-3.5 text-[#064E3B]" />
                {areAllStagesOpen
                  ? 'Tutup Semua Tahapan'
                  : 'Tampilkan Semua Tahapan'}
              </button>
            </div>

            {/* TAHAP 1: NILAI CF PENGGUNA */}
            <StageAccordion
              num="01"
              title="Nilai CF Pengguna"
              summary={`${result.totalGejalaAktif} dari ${trace.stage1UserEvidence.length} gejala aktif`}
              isOpen={openStages.stage1}
              onToggle={() => toggleStage('stage1')}
            >
              <StageSpecBlock
                objective="Mengumpulkan Nilai CF Pengguna untuk seluruh 21 gejala."
                input="21 jawaban kuesioner pada skala {0.00, 0.33, 0.67, 1.00}."
                formula="CF_user(G_i) ∈ [0, 1]; aktif jika CF_user(G_i) > 0"
                substitution={`Gejala aktif = ${result.totalGejalaAktif} / ${trace.stage1UserEvidence.length}`}
                output={
                  result.totalGejalaAktif > 0
                    ? trace.stage1UserEvidence
                        .filter((e) => e.isActive)
                        .map((e) => `${e.gejalaId}=${e.cfUser.toFixed(2)}`)
                        .join(', ')
                    : 'Tidak ada gejala aktif'
                }
                interpretation={
                  result.totalGejalaAktif > 0
                    ? `${result.totalGejalaAktif} gejala aktif diteruskan ke tahap pencocokan aturan.`
                    : 'Seluruh gejala bernilai 0.00 sehingga tidak terdapat aturan sesuai.'
                }
              />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#DCE6DF] text-[11px] font-bold tracking-[0.6px] text-[#26352B] uppercase">
                      <th className="px-3 py-2">Kode</th>
                      <th className="px-3 py-2">Nama Gejala</th>
                      <th className="px-3 py-2 text-right">Nilai CF Pengguna</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE6DF] text-[13px]">
                    {trace.stage1UserEvidence.map((item) => (
                      <tr
                        key={item.gejalaId}
                        className={item.isActive ? 'bg-[#ECF3EE]/60' : ''}
                      >
                        <td className="px-3 py-2 font-mono font-bold text-[#064E3B]">
                          {item.gejalaId}
                        </td>
                        <td className="px-3 py-2">{item.nama}</td>
                        <td className="px-3 py-2 text-right font-mono font-semibold">
                          {item.cfUser.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-xs font-semibold">
                          {item.isActive ? (
                            <span className="text-[#064E3B]">Aktif</span>
                          ) : (
                            <span className="text-[#8A9A90]">Tidak Aktif</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </StageAccordion>

            {/* TAHAP 2: PENCOCOKAN ATURAN */}
            <StageAccordion
              num="02"
              title="Pencocokan Aturan"
              summary={`${trace.stage2RuleMatching.filter((r) => r.matched).length} aturan sesuai dari ${trace.stage2RuleMatching.length} aturan`}
              isOpen={openStages.stage2}
              onToggle={() => toggleStage('stage2')}
            >
              <StageSpecBlock
                objective="Mencocokkan gejala aktif dengan seluruh aturan dalam Basis Pengetahuan."
                input={`${result.totalGejalaAktif} gejala aktif dibandingkan terhadap ${trace.stage2RuleMatching.length} aturan.`}
                formula="IF CF_user(G_i) > 0 THEN R(P_k, G_i) = Sesuai"
                substitution={`Aturan sesuai = ${trace.stage2RuleMatching.filter((r) => r.matched).length}; Tidak sesuai = ${trace.stage2RuleMatching.filter((r) => !r.matched).length}`}
                output={`${trace.stage2RuleMatching.filter((r) => r.matched).length} aturan sesuai masuk ke Tahap 03`}
                interpretation="Aturan yang tidak sesuai tidak memengaruhi perhitungan Certainty Factor."
              />

              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#DCE6DF] py-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      [
                        'matched',
                        `Aturan Sesuai · ${trace.stage2RuleMatching.filter((r) => r.matched).length}`,
                      ],
                      [
                        'unmatched',
                        `Tidak Sesuai · ${trace.stage2RuleMatching.filter((r) => !r.matched).length}`,
                      ],
                      ['all', `Semua · ${trace.stage2RuleMatching.length}`],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setMatchFilter(val)}
                      className={`h-8 cursor-pointer rounded border px-2.5 text-xs font-semibold ${
                        matchFilter === val
                          ? 'border-[#064E3B] bg-[#064E3B] text-white'
                          : 'border-[#DCE6DF] bg-white text-[#26352B] hover:bg-[#F4F7F5]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#526458] uppercase">
                    Hipotesis:
                  </span>
                  {(['ALL', 'P01', 'P02', 'P03'] as const).map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHypothesisFilter(h)}
                      className={`h-8 cursor-pointer rounded border px-2.5 font-mono text-xs font-semibold ${
                        hypothesisFilter === h
                          ? 'border-[#064E3B] bg-[#064E3B] text-white'
                          : 'border-[#DCE6DF] bg-white text-[#26352B] hover:bg-[#F4F7F5]'
                      }`}
                    >
                      {h === 'ALL' ? 'Semua' : h}
                    </button>
                  ))}
                </div>
              </div>

              {filteredRuleMatching.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#526458]">
                  Tidak ada aturan pada filter ini.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#DCE6DF] text-[11px] font-bold tracking-[0.6px] text-[#26352B] uppercase">
                        <th className="px-3 py-2">Kode Aturan</th>
                        <th className="px-3 py-2">Hipotesis</th>
                        <th className="px-3 py-2">Gejala</th>
                        <th className="px-3 py-2 text-right">
                          Nilai CF Pengguna
                        </th>
                        <th className="px-3 py-2 text-right">Nilai CF Pakar</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE6DF] text-[13px]">
                      {filteredRuleMatching.map((r) => (
                        <tr
                          key={r.ruleId}
                          className={
                            r.matched ? 'bg-[#ECF3EE]/60' : 'text-[#526458]'
                          }
                        >
                          <td className="px-3 py-2 font-mono font-bold text-[#26352B]">
                            {r.ruleId}
                          </td>
                          <td className="px-3 py-2">
                            <span className="font-mono font-bold text-[#064E3B]">
                              {r.hypothesisId}
                            </span>{' '}
                            · {PENYAKIT[r.hypothesisId].nama}
                          </td>
                          <td className="px-3 py-2">
                            <span className="font-mono font-bold">
                              {r.gejalaId}
                            </span>{' '}
                            · {symptomNameMap.get(r.gejalaId) ?? r.gejalaId}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {r.cfUser.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {r.cfRule.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-xs font-semibold">
                            <span
                              className={
                                r.matched ? 'text-[#064E3B]' : 'text-[#8A9A90]'
                              }
                            >
                              {formatReasonLabel(r.reason)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </StageAccordion>

            {/* TAHAP 3: NILAI CF EVIDENCE */}
            <StageAccordion
              num="03"
              title="Nilai CF Evidence"
              summary={`${trace.stage3CfEvidence.length} aturan sesuai memperoleh CF(E)`}
              isOpen={openStages.stage3}
              onToggle={() => toggleStage('stage3')}
            >
              <StageSpecBlock
                objective="Menetapkan nilai CF(E) untuk setiap aturan sesuai."
                input={`${trace.stage3CfEvidence.length} aturan sesuai.`}
                formula="CF(E) = CF_user(G_i)"
                substitution={
                  trace.stage3CfEvidence.length > 0
                    ? `Contoh: ${trace.stage3CfEvidence[0].ruleId} → CF(E) = ${trace.stage3CfEvidence[0].cfUser.toFixed(2)}`
                    : 'Tidak ada aturan sesuai'
                }
                output={`${trace.stage3CfEvidence.length} nilai CF(E) diteruskan ke Tahap 04`}
                interpretation="Setiap aturan memiliki satu gejala premis sehingga CF(E) bernilai sama dengan Nilai CF Pengguna."
              />
              {trace.stage3CfEvidence.length === 0 ? (
                <p className="py-3 text-center text-xs text-[#526458]">
                  Tidak ada aturan sesuai.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#DCE6DF] text-[11px] font-bold tracking-[0.6px] text-[#26352B] uppercase">
                        <th className="px-3 py-2">Kode Aturan</th>
                        <th className="px-3 py-2">Gejala</th>
                        <th className="px-3 py-2">Substitusi</th>
                        <th className="px-3 py-2 text-right">CF(E)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE6DF] text-[13px]">
                      {trace.stage3CfEvidence.map((item) => (
                        <tr key={item.ruleId}>
                          <td className="px-3 py-2 font-mono font-bold text-[#064E3B]">
                            {item.ruleId}
                          </td>
                          <td className="px-3 py-2">
                            {item.gejalaId} ·{' '}
                            {symptomNameMap.get(item.gejalaId) ?? item.gejalaId}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-[#526458]">
                            CF(E) = CF_user({item.gejalaId}) ={' '}
                            {item.cfUser.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-bold">
                            {item.cfEvidence.toFixed(6)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </StageAccordion>

            {/* TAHAP 4: PENERAPAN NILAI CF PAKAR */}
            <StageAccordion
              num="04"
              title="Penerapan Nilai CF Pakar"
              summary={`${trace.stage4ApplyRule.length} perkalian CF(E) × CF_pakar per hipotesis`}
              isOpen={openStages.stage4}
              onToggle={() => toggleStage('stage4')}
            >
              <StageSpecBlock
                objective="Mengalikan nilai CF(E) dengan Nilai CF Pakar pada presisi penuh."
                input={`${trace.stage4ApplyRule.length} pasangan CF(E) dan Nilai CF Pakar.`}
                formula="CF(H,E) = CF(E) × CF_pakar"
                substitution={
                  trace.stage4ApplyRule.length > 0
                    ? `${trace.stage4ApplyRule[0].ruleId}: ${trace.stage4ApplyRule[0].cfEvidence.toFixed(2)} × ${trace.stage4ApplyRule[0].cfRule.toFixed(2)} = ${trace.stage4ApplyRule[0].cfHypothesis.toFixed(6)}`
                    : 'Tidak ada perkalian aturan'
                }
                output={`${trace.stage4ApplyRule.length} nilai CF(H,E) dikelompokkan untuk P01, P02, P03`}
                interpretation="Nilai CF(H,E) pada hipotesis yang sama selanjutnya digabungkan pada Tahap 05."
              />

              <div className="space-y-3">
                {HYPOTHESIS_ORDER.map((pid) => {
                  const group = trace.stage4ApplyRule.filter(
                    (a) => a.hypothesisId === pid
                  );
                  return (
                    <div
                      key={pid}
                      className="rounded border border-[#DCE6DF] bg-[#F4F7F5] p-4"
                    >
                      <div className="mb-2.5 flex items-center justify-between border-b border-[#DCE6DF] pb-2">
                        <h4 className="text-xs font-bold text-[#26352B]">
                          <span className="mr-1.5 font-mono text-[#064E3B]">
                            {pid}
                          </span>
                          {PENYAKIT[pid].nama}
                        </h4>
                        <span className="font-mono text-xs text-[#526458]">
                          {group.length} aturan sesuai
                        </span>
                      </div>
                      {group.length === 0 ? (
                        <p className="text-xs text-[#526458]">
                          Tidak ada aturan sesuai untuk {pid}.
                        </p>
                      ) : (
                        <div className="grid gap-2.5 md:grid-cols-2">
                          {group.map((item) => (
                            <div
                              key={item.ruleId}
                              className="rounded border border-[#DCE6DF] bg-white p-3 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono font-bold text-[#064E3B]">
                                  {item.ruleId}
                                </span>
                                <span className="text-[#526458]">
                                  {item.gejalaId} ·{' '}
                                  {symptomNameMap.get(item.gejalaId) ??
                                    item.gejalaId}
                                </span>
                              </div>
                              <div className="mt-2 space-y-0.5 border-t border-[#DCE6DF] pt-2 font-mono text-[12px]">
                                <p className="text-[#526458]">
                                  CF(H,E) = CF(E) × CF_pakar
                                </p>
                                <p className="text-[#26352B]">
                                  CF(H,E) = {item.cfEvidence.toFixed(2)} ×{' '}
                                  {item.cfRule.toFixed(2)}
                                </p>
                                <p className="font-bold text-[#064E3B]">
                                  Hasil = {item.cfHypothesis.toFixed(6)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </StageAccordion>

            {/* TAHAP 5: KOMBINASI CF */}
            <StageAccordion
              num="05"
              title="Kombinasi CF"
              summary={HYPOTHESIS_ORDER.map(
                (pid) =>
                  `${pid}: ${trace.stage5CombineByHypothesis[pid].cfFinal.toFixed(4)}`
              ).join(' · ')}
              isOpen={openStages.stage5}
              onToggle={() => toggleStage('stage5')}
            >
              <StageSpecBlock
                objective="Menggabungkan seluruh CF(H,E) secara berurutan dan terpisah untuk setiap hipotesis."
                input="Kelompok CF(H,E) dari Tahap 04 untuk P01, P02, dan P03."
                formula="CF_combine = CF_old + CF_new × (1 − CF_old)"
                substitution={HYPOTHESIS_ORDER.map(
                  (pid) =>
                    `${pid} = ${trace.stage5CombineByHypothesis[pid].cfFinal.toFixed(6)}`
                ).join(' | ')}
                output="CF Akhir independen untuk masing-masing hipotesis"
                interpretation="Hasil setiap iterasi diteruskan sebagai CF_old pada iterasi berikutnya. Bila hanya ada satu aturan sesuai, tidak diperlukan kombinasi tambahan."
              />

              <div className="space-y-4">
                {HYPOTHESIS_ORDER.map((pid) => {
                  const hTrace = trace.stage5CombineByHypothesis[pid];
                  return (
                    <div
                      key={pid}
                      className="rounded border border-[#DCE6DF] bg-[#F4F7F5] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE6DF] pb-2.5">
                        <div>
                          <h4 className="text-sm font-bold text-[#26352B]">
                            <span className="mr-1.5 font-mono text-[#064E3B]">
                              {pid}
                            </span>
                            {hTrace.nama}
                          </h4>
                          <p className="text-xs text-[#526458]">
                            Aturan sesuai:{' '}
                            <strong className="font-mono">
                              {hTrace.matchedRuleCount}
                            </strong>
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                            CF Akhir
                          </span>
                          <span className="font-mono text-base font-bold text-[#064E3B]">
                            {hTrace.cfFinal.toFixed(6)}
                          </span>
                        </div>
                      </div>

                      {hTrace.matchedRuleCount === 0 && (
                        <p className="mt-2.5 text-xs text-[#526458]">
                          Tidak ada aturan sesuai untuk {pid} → CF Akhir ={' '}
                          <code className="font-mono font-bold">0.000000</code>.
                        </p>
                      )}

                      {hTrace.matchedRuleCount === 1 && (
                        <div className="mt-2.5 rounded border border-[#DCE6DF] bg-white p-3 text-xs">
                          <p className="font-bold text-[#26352B]">
                            Aturan tunggal: {hTrace.iterations[0].ruleId} ·{' '}
                            {hTrace.iterations[0].gejalaId}{' '}
                            {symptomNameMap.get(hTrace.iterations[0].gejalaId) ??
                              hTrace.iterations[0].gejalaId}
                          </p>
                          <p className="mt-1 text-[#526458]">
                            Hanya terdapat satu aturan yang mendukung {pid},
                            sehingga tidak diperlukan iterasi kombinasi
                            tambahan.
                          </p>
                          <p className="mt-1 font-mono font-bold text-[#064E3B]">
                            CF Akhir = CF(H,E) ={' '}
                            {hTrace.iterations[0].cfResult.toFixed(6)}
                          </p>
                        </div>
                      )}

                      {hTrace.matchedRuleCount >= 2 && (
                        <div className="mt-3 space-y-2">
                          {hTrace.iterations.map((it, idx) => {
                            const isFirst = idx === 0;
                            const isLast = idx === hTrace.iterations.length - 1;
                            return (
                              <div key={it.step}>
                                <div className="rounded border border-[#DCE6DF] bg-white p-3.5 text-xs">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-[#26352B]">
                                      Iterasi #{it.step} ·{' '}
                                      <span className="font-mono text-[#064E3B]">
                                        {it.ruleId}
                                      </span>{' '}
                                      ({it.gejalaId} ·{' '}
                                      {symptomNameMap.get(it.gejalaId) ??
                                        it.gejalaId}
                                      )
                                    </span>
                                    <span className="font-mono font-bold text-[#064E3B]">
                                      CF = {it.cfResult.toFixed(6)}
                                    </span>
                                  </div>

                                  {isFirst ? (
                                    <p className="mt-2 border-t border-[#DCE6DF] pt-2 font-mono text-[12px] text-[#526458]">
                                      Inisialisasi CF_old = CF(H,E) pertama ={' '}
                                      <strong className="text-[#26352B]">
                                        {it.cfResult.toFixed(6)}
                                      </strong>
                                    </p>
                                  ) : (
                                    <div className="mt-2 space-y-1 border-t border-[#DCE6DF] pt-2 font-mono text-[12px]">
                                      <p className="text-[#526458]">
                                        CF_old (hasil Iterasi #{it.step - 1}) ={' '}
                                        {it.cfOld.toFixed(6)} | CF_new (
                                        {it.ruleId}) = {it.cfNew.toFixed(6)}
                                      </p>
                                      <p className="text-[#526458]">
                                        CF_combine = CF_old + CF_new × (1 −
                                        CF_old)
                                      </p>
                                      <p className="text-[#26352B]">
                                        CF_combine = {it.cfOld.toFixed(6)} +{' '}
                                        {it.cfNew.toFixed(6)} × (1 −{' '}
                                        {it.cfOld.toFixed(6)})
                                      </p>
                                      <p className="font-bold text-[#064E3B]">
                                        Hasil Iterasi #{it.step} ={' '}
                                        {it.cfResult.toFixed(6)}
                                        {isLast
                                          ? ' (CF Final)'
                                          : ` → menjadi CF_old Iterasi #${it.step + 1}`}
                                      </p>
                                    </div>
                                  )}
                                </div>
                                {!isLast && (
                                  <div className="flex justify-center py-0.5 text-[#064E3B]/60">
                                    <ArrowDown className="h-3.5 w-3.5" />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </StageAccordion>

            {/* TAHAP 6: KESIMPULAN */}
            <StageAccordion
              num="06"
              title="Kesimpulan"
              summary={
                hasEvidence
                  ? `${dominant!.nama} · ${dominant!.persentase.toFixed(2)}%`
                  : 'Tidak ada dukungan gejala · 0.00%'
              }
              isOpen={openStages.stage6}
              onToggle={() => toggleStage('stage6')}
            >
              <StageSpecBlock
                objective="Menetapkan peringkat hipotesis, konversi tingkat keyakinan, kategori, dan kesimpulan skrining awal."
                input="CF Akhir P01, P02, P03 dari Tahap 05."
                formula="Tingkat Keyakinan = round(CF_final × 100, 2); K0 ≤ 25%, K1 ≤ 50%, K2 ≤ 75%, K3 > 75%"
                substitution={
                  hasEvidence
                    ? `Tertinggi: ${dominant!.penyakitId} ${dominant!.nama} = ${dominant!.cfAkhir.toFixed(6)} × 100 = ${dominant!.persentase.toFixed(2)}%`
                    : 'Seluruh CF Akhir = 0.000000 → Tidak ada dukungan gejala'
                }
                output={
                  hasEvidence
                    ? `${dominant!.nama} · ${dominant!.kategori.label}`
                    : 'Tidak ada hipotesis utama'
                }
                interpretation={
                  hasEvidence
                    ? `Hipotesis dengan dukungan tertinggi adalah ${dominant!.nama} dengan tingkat keyakinan ${dominant!.persentase.toFixed(2)}%.`
                    : 'Tidak terdapat dukungan gejala berdasarkan jawaban yang diberikan.'
                }
              />

              <div className="space-y-2.5 rounded border border-[#DCE6DF] bg-[#F4F7F5] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                    Perbandingan Nilai CF Akhir
                  </span>
                </div>
                {conclusionHypotheses.map((h, idx) => (
                  <div key={h.hypothesisId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#26352B]">
                        {hasEvidence ? `#${idx + 1} · ` : ''}
                        <span className="font-mono text-[#064E3B]">
                          {h.hypothesisId}
                        </span>{' '}
                        {h.nama}
                      </span>
                      <span className="font-mono font-bold">
                        {h.cfFinal.toFixed(6)} · {h.persentase.toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded bg-[#DCE6DF]">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.min(100, Math.max(0, h.persentase))}%`,
                          backgroundColor: HYPOTHESIS_BAR_COLOR[h.hypothesisId],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#DCE6DF] text-[11px] font-bold tracking-[0.6px] text-[#26352B] uppercase">
                      <th className="px-3 py-2">Peringkat</th>
                      <th className="px-3 py-2">Hipotesis</th>
                      <th className="px-3 py-2 text-right">Aturan Sesuai</th>
                      <th className="px-3 py-2 text-right">CF Akhir</th>
                      <th className="px-3 py-2 text-right">
                        Tingkat Keyakinan
                      </th>
                      <th className="px-3 py-2">Kategori</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE6DF] text-[13px]">
                    {conclusionHypotheses.map((h, idx) => (
                      <tr
                        key={h.hypothesisId}
                        className={
                          hasEvidence && idx === 0
                            ? 'bg-[#ECF3EE]/70 font-semibold'
                            : ''
                        }
                      >
                        <td className="px-3 py-2 font-mono font-bold">
                          {hasEvidence ? `#${idx + 1}` : '—'}
                        </td>
                        <td className="px-3 py-2">
                          <span className="mr-1.5 font-mono font-bold text-[#064E3B]">
                            {h.hypothesisId}
                          </span>
                          {h.nama}
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          {h.matchedRuleCount}
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          {h.cfFinal.toFixed(6)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          {h.persentase.toFixed(2)}%
                        </td>
                        <td className="px-3 py-2 text-xs">
                          {hasEvidence
                            ? h.kategoriLabel
                            : 'Tidak Ada Dukungan'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </StageAccordion>
          </section>
        </div>
      )}
    </div>
  );
}

function StageAccordion({
  num,
  title,
  summary,
  isOpen,
  onToggle,
  children,
}: {
  num: string;
  title: string;
  summary: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[6px] bg-white">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-[#F4F7F5]"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#064E3B] font-mono text-xs font-bold text-white">
            {num}
          </span>
          <div>
            <span className="block text-sm font-bold text-[#26352B]">
              {title}
            </span>
            <span className="block font-mono text-[11px] text-[#526458]">
              {summary}
            </span>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#526458] transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && (
        <div className="space-y-4 border-t border-[#DCE6DF] p-4">
          {children}
        </div>
      )}
    </div>
  );
}

function StageSpecBlock({
  objective,
  input,
  formula,
  substitution,
  output,
  interpretation,
}: {
  objective: string;
  input: string;
  formula: string;
  substitution: string;
  output: string;
  interpretation: string;
}) {
  return (
    <dl className="grid gap-1.5 rounded border border-[#DCE6DF] bg-[#F4F7F5] p-3.5 text-xs leading-relaxed sm:grid-cols-[110px_1fr]">
      <dt className="font-bold text-[#26352B]">Tujuan</dt>
      <dd className="text-[#526458]">{objective}</dd>

      <dt className="font-bold text-[#26352B]">Masukan</dt>
      <dd className="text-[#526458]">{input}</dd>

      <dt className="font-bold text-[#26352B]">Rumus</dt>
      <dd>
        <code className="rounded border border-[#DCE6DF] bg-white px-2 py-0.5 font-mono font-bold text-[#064E3B]">
          {formula}
        </code>
      </dd>

      <dt className="font-bold text-[#26352B]">Substitusi</dt>
      <dd className="font-mono text-[#26352B]">{substitution}</dd>

      <dt className="font-bold text-[#26352B]">Hasil</dt>
      <dd className="font-semibold text-[#064E3B]">{output}</dd>

      <dt className="font-bold text-[#26352B]">Keterangan</dt>
      <dd className="text-[#526458]">{interpretation}</dd>
    </dl>
  );
}
