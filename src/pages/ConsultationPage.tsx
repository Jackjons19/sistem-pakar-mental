import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import mockGejala from '../data/mockGejala.json';
import {
  CF_RULES,
  prosesDiagnosisCF,
  type GejalaInput,
  type HasilDiagnosis,
  type RuleCFInput,
} from '../lib/certaintyFactor';
import {
  KnowledgeLoadError,
  ambilBasisPengetahuanAktif,
  isFixtureModeEnabled,
  simpanRiwayat,
  type KnowledgeLoadErrorCode,
} from '../lib/supabaseClient';
import type { RiwayatKonsultasiInsert } from '../types/database';
import {
  BiodataForm,
  type BiodataUser,
} from '../components/consultation/BiodataForm';
import {
  QuestionnaireStepper,
  type GejalaItem,
} from '../components/consultation/QuestionnaireStepper';
import { ResultView } from '../components/result/ResultView';
import { toSkalaUser } from '../components/result/resultTheme';

interface KnowledgeLoadState {
  status: 'loading' | 'ready' | 'error';
  source: 'supabase' | 'fixture' | null;
  versionId: number | null;
  versionCode: string | null;
  errorCode: KnowledgeLoadErrorCode | null;
  errorMessage: string | null;
}

async function saveDiagnosisHistory(
  biodata: BiodataUser,
  hasil: HasilDiagnosis,
  jawaban: Record<string, number>,
  versionId: number | null,
  source: 'supabase' | 'fixture' | null
): Promise<string | null> {
  if (source !== 'supabase') return null;
  const top = hasil.penyakitUtama;

  const payload: RiwayatKonsultasiInsert = {
    version_id: versionId,
    nama_pengguna: biodata.namaInisial.trim() || 'Anonim',
    usia: typeof biodata.usia === 'number' ? biodata.usia : 0,
    jenis_kelamin: biodata.jenisKelamin || '-',
    penyakit_tertinggi: !hasil.hasSupportingEvidence || !top
      ? 'Tidak Ada Evidence Pendukung'
      : hasil.isSehat
        ? 'Sehat / Normal'
        : top.nama,
    nilai_cf_tertinggi: top?.cfAkhir ?? 0,
    persentase_cf: top?.persentase ?? 0,
    detail_perhitungan: {
      hasSupportingEvidence: hasil.hasSupportingEvidence,
      isSehat: hasil.isSehat,
      penyakitUtama: top?.nama ?? null,
      semuaHasil: hasil.semuaHasil,
      jawaban,
    },
  };

  try {
    await simpanRiwayat(payload);
    return null;
  } catch (err) {
    return err instanceof Error
      ? err.message
      : 'Riwayat konsultasi gagal disimpan ke database.';
  }
}

export default function ConsultationPage() {
  const [step, setStep] = useState<'biodata' | 'questionnaire' | 'result'>(
    'biodata'
  );
  const [biodata, setBiodata] = useState<BiodataUser>({
    namaInisial: '',
    usia: '',
    jenisKelamin: '',
  });
  const [jawaban, setJawaban] = useState<Record<string, number>>({});
  const fixtureEnabled = isFixtureModeEnabled();
  const [gejalaList, setGejalaList] = useState<GejalaItem[]>(() =>
    fixtureEnabled ? (mockGejala as GejalaItem[]) : []
  );
  const [rulesCF, setRulesCF] = useState<RuleCFInput[]>(() =>
    fixtureEnabled ? [...CF_RULES] : []
  );
  const [knowledgeState, setKnowledgeState] = useState<KnowledgeLoadState>(() =>
    fixtureEnabled
      ? {
          status: 'ready',
          source: 'fixture',
          versionId: null,
          versionCode: 'fixture-local',
          errorCode: null,
          errorMessage: null,
        }
      : {
          status: 'loading',
          source: null,
          versionId: null,
          versionCode: null,
          errorCode: null,
          errorMessage: null,
        }
  );
  const [saveWarning, setSaveWarning] = useState<string | null>(null);
  const [hasilDiagnosis, setHasilDiagnosis] = useState<HasilDiagnosis | null>(
    null
  );
  const [tanggalKonsultasi, setTanggalKonsultasi] = useState<Date>(
    () => new Date()
  );

  const fetchFromSupabase = useCallback(async () => {
    try {
      const bundle = await ambilBasisPengetahuanAktif();
      setGejalaList(
        bundle.gejala.map((g) => ({
          id: g.id,
          nama_gejala: g.nama_gejala,
          kategori_terkait: g.kategori_terkait ?? '',
          pertanyaan_kuesioner: g.pertanyaan_kuesioner ?? g.nama_gejala,
        }))
      );
      setRulesCF(bundle.rules);
      setKnowledgeState({
        status: 'ready',
        source: 'supabase',
        versionId: bundle.version.id,
        versionCode: bundle.version.version_code,
        errorCode: null,
        errorMessage: null,
      });
    } catch (err) {
      const isTyped = err instanceof KnowledgeLoadError;
      setGejalaList([]);
      setRulesCF([]);
      setKnowledgeState({
        status: 'error',
        source: null,
        versionId: null,
        versionCode: null,
        errorCode: isTyped ? err.code : 'DB_UNAVAILABLE',
        errorMessage:
          err instanceof Error
            ? err.message
            : 'Database basis pengetahuan tidak dapat diakses saat ini.',
      });
    }
  }, []);

  const handleRetryLoad = useCallback(() => {
    if (fixtureEnabled) return;
    setKnowledgeState({
      status: 'loading',
      source: null,
      versionId: null,
      versionCode: null,
      errorCode: null,
      errorMessage: null,
    });
    void fetchFromSupabase();
  }, [fetchFromSupabase, fixtureEnabled]);

  useEffect(() => {
    if (fixtureEnabled) return;
    let cancelled = false;
    ambilBasisPengetahuanAktif()
      .then((bundle) => {
        if (cancelled) return;
        setGejalaList(
          bundle.gejala.map((g) => ({
            id: g.id,
            nama_gejala: g.nama_gejala,
            kategori_terkait: g.kategori_terkait ?? '',
            pertanyaan_kuesioner: g.pertanyaan_kuesioner ?? g.nama_gejala,
          }))
        );
        setRulesCF(bundle.rules);
        setKnowledgeState({
          status: 'ready',
          source: 'supabase',
          versionId: bundle.version.id,
          versionCode: bundle.version.version_code,
          errorCode: null,
          errorMessage: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const isTyped = err instanceof KnowledgeLoadError;
        setGejalaList([]);
        setRulesCF([]);
        setKnowledgeState({
          status: 'error',
          source: null,
          versionId: null,
          versionCode: null,
          errorCode: isTyped ? err.code : 'DB_UNAVAILABLE',
          errorMessage:
            err instanceof Error
              ? err.message
              : 'Database basis pengetahuan tidak dapat diakses saat ini.',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [fixtureEnabled]);

  const handleBiodataSubmit = (data: BiodataUser) => {
    setBiodata(data);
    setStep('questionnaire');
  };

  const handleAnswerChange = (gejalaId: string, cfUser: number) => {
    setJawaban((prev) => ({
      ...prev,
      [gejalaId]: cfUser,
    }));
  };

  const handleFinishQuestionnaire = () => {
    if (knowledgeState.status !== 'ready' || rulesCF.length === 0) return;

    const seenIds = new Set<string>();
    const inputGejala: GejalaInput[] = [];

    for (const item of gejalaList) {
      seenIds.add(item.id);
      inputGejala.push({
        gejalaId: item.id,
        cfUser: toSkalaUser(jawaban[item.id] ?? 0),
      });
    }

    for (const [gejalaId, value] of Object.entries(jawaban)) {
      if (seenIds.has(gejalaId)) continue;
      inputGejala.push({
        gejalaId,
        cfUser: toSkalaUser(value),
      });
    }

    const hasil = prosesDiagnosisCF(inputGejala, rulesCF);
    setHasilDiagnosis(hasil);
    setTanggalKonsultasi(new Date());
    setSaveWarning(null);
    setStep('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    void saveDiagnosisHistory(
      biodata,
      hasil,
      jawaban,
      knowledgeState.versionId,
      knowledgeState.source
    ).then((warning) => {
      if (warning) setSaveWarning(warning);
    });
  };

  const handleReset = () => {
    setJawaban({});
    setHasilDiagnosis(null);
    setSaveWarning(null);
    setStep('biodata');
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#E5F3E8] px-4 pt-14 pb-6 sm:py-7 print:min-h-0 print:overflow-visible print:bg-white print:p-0">
      {/* Animasi Melayang 3D Lambat (Non-Distracting) */}
      <style>{`
        @keyframes floatMed3D {
          0%, 100% { transform: translate3d(0, 0px, 0) rotate(0deg); }
          50% { transform: translate3d(0, -14px, 0) rotate(3deg); }
        }
        @keyframes floatMed3DReverse {
          0%, 100% { transform: translate3d(0, 0px, 0) rotate(0deg); }
          50% { transform: translate3d(0, 12px, 0) rotate(-3deg); }
        }
      `}</style>

      {/* TOMBOL KEMBALI KE BERANDA (POJOK KIRI ATAS) */}
      <Link
        to="/"
        aria-label="Kembali ke Beranda"
        className="group absolute top-4 left-4 z-20 inline-flex items-center gap-2 rounded-2xl border-2 border-[#26352B]/15 bg-[#FFFFFF]/95 px-3.5 py-2 text-xs font-bold text-[#26352B] shadow-[0_4px_0_0_rgba(38,53,43,0.16)] backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-[#26352B]/40 hover:bg-[#FFFFFF] hover:shadow-[0_6px_0_0_rgba(38,53,43,0.2)] active:translate-y-0.5 active:shadow-[0_1px_0_0_rgba(38,53,43,0.16)] sm:top-6 sm:left-6 sm:px-4 sm:py-2.5 sm:text-sm print:hidden"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#E5F3E8] text-[#26352B] transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:bg-[#26352B] group-hover:text-[#FFFFFF]">
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
            />
          </svg>
        </span>
        <span>Kembali ke Beranda</span>
      </Link>

      {/* LAYER BACKGROUND ELEMEN 3D MEDIS */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none print:hidden"
      >
        {/* Pola Dot-Grid Halus */}
        <div className="absolute inset-0 bg-[radial-gradient(#26352B_1px,transparent_1px)] [background-size:26px_26px] opacity-[0.055] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_50%,#000_40%,transparent_100%)]" />

        {/* Ambient Corner Glow (Harmoni Palet Warna Tim) */}
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#FF91AD]/15 blur-3xl" />
        <div className="absolute -top-20 -right-24 h-80 w-80 rounded-full bg-[#9362BE]/14 blur-3xl" />
        <div className="absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-[#FFBD4A]/15 blur-3xl" />
        <div className="absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#064E3B]/12 blur-3xl" />

        {/* 1. KIRI ATAS (Di Bawah Tombol Beranda): 3D Medical Cross */}
        <svg
          className="absolute top-24 left-4 hidden h-36 w-36 opacity-30 drop-shadow-[0_18px_20px_rgba(2,44,34,0.22)] md:block lg:left-12 lg:h-44 lg:w-44"
          style={{ animation: 'floatMed3D 8s ease-in-out infinite' }}
          viewBox="0 0 200 200"
          fill="none"
        >
          <defs>
            <linearGradient
              id="medCrossFront"
              x1="30"
              y1="20"
              x2="160"
              y2="170"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#064E3B" />
              <stop offset="55%" stopColor="#26352B" />
              <stop offset="100%" stopColor="#17251D" />
            </linearGradient>
            <linearGradient
              id="medCrossHighlight"
              x1="50"
              y1="30"
              x2="130"
              y2="120"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M84 34H120C126.6 34 132 39.4 132 46V76H162C168.6 76 174 81.4 174 88V124C174 130.6 168.6 136 162 136H132V166C132 172.6 126.6 178 120 178H84C77.4 178 72 172.6 72 166V136H42C35.4 136 30 130.6 30 124V88C30 81.4 35.4 76 42 76H72V46C72 39.4 77.4 34 84 34Z"
            fill="#022C22"
          />
          <path
            d="M76 26H112C118.6 26 124 31.4 124 38V68H154C160.6 68 166 73.4 166 80V116C166 122.6 160.6 128 154 128H124V158C124 164.6 118.6 170 112 170H76C69.4 170 64 164.6 64 158V128H34C27.4 128 22 122.6 22 116V80C22 73.4 27.4 68 34 68H64V38C64 31.4 69.4 26 76 26Z"
            fill="url(#medCrossFront)"
          />
          <path
            d="M76 28H112C117.5 28 122 32.5 122 38V70H154C159.5 70 164 74.5 164 80V92C130 85 75 95 24 114V80C24 74.5 28.5 70 34 70H66V38C66 32.5 70.5 28 76 28Z"
            fill="url(#medCrossHighlight)"
          />
        </svg>

        {/* 2. KIRI BAWAH: 3D Wellness Capsule */}
        <svg
          className="absolute bottom-10 left-3 hidden h-36 w-36 opacity-30 drop-shadow-[0_18px_20px_rgba(2,44,34,0.2)] md:block lg:left-10 lg:h-44 lg:w-44"
          style={{ animation: 'floatMed3DReverse 9.5s ease-in-out infinite' }}
          viewBox="0 0 200 200"
          fill="none"
        >
          <defs>
            <linearGradient
              id="capTop"
              x1="40"
              y1="40"
              x2="120"
              y2="120"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="70%" stopColor="#E5F3E8" />
              <stop offset="100%" stopColor="#B8D4BE" />
            </linearGradient>
            <linearGradient
              id="capBottom"
              x1="80"
              y1="80"
              x2="165"
              y2="165"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#064E3B" />
              <stop offset="60%" stopColor="#26352B" />
              <stop offset="100%" stopColor="#17251D" />
            </linearGradient>
          </defs>
          <g transform="rotate(-35 100 100)">
            <path
              d="M66 55C66 36.2 81.2 21 100 21C118.8 21 134 36.2 134 55V100H66V55Z"
              fill="url(#capTop)"
            />
            <path
              d="M66 100H134V145C134 163.8 118.8 179 100 179C81.2 179 66 163.8 66 145V100Z"
              fill="url(#capBottom)"
            />
            <rect
              x="66"
              y="97"
              width="68"
              height="5"
              fill="#022C22"
              fillOpacity="0.35"
            />
            <rect
              x="77"
              y="36"
              width="11"
              height="122"
              rx="5.5"
              fill="#FFFFFF"
              fillOpacity="0.45"
            />
          </g>
        </svg>

        {/* 3. KANAN ATAS: 3D Heart & EKG Pulse */}
        <svg
          className="absolute top-14 right-4 hidden h-36 w-36 opacity-30 drop-shadow-[0_18px_20px_rgba(2,44,34,0.2)] md:block lg:right-12 lg:h-44 lg:w-44"
          style={{ animation: 'floatMed3DReverse 8.5s ease-in-out infinite' }}
          viewBox="0 0 200 200"
          fill="none"
        >
          <defs>
            <linearGradient
              id="heart3dFill"
              x1="35"
              y1="35"
              x2="165"
              y2="165"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#064E3B" />
              <stop offset="55%" stopColor="#26352B" />
              <stop offset="100%" stopColor="#17251D" />
            </linearGradient>
          </defs>
          <path
            d="M106 172C106 172 36 126 36 74C36 51 54 34 76 34C90 34 101 41 106 51C111 41 122 34 136 34C158 34 176 51 176 74C176 126 106 172 106 172Z"
            fill="#022C22"
          />
          <path
            d="M98 165C98 165 28 119 28 67C28 44 46 27 68 27C82 27 93 34 98 44C103 34 114 27 128 27C150 27 168 44 168 67C168 119 98 165 98 165Z"
            fill="url(#heart3dFill)"
          />
          <path
            d="M44 64C44 49 55 38 69 38"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
            strokeOpacity="0.45"
          />
          <path
            d="M46 96H74L84 74L98 118L112 84L120 96H150"
            stroke="#E5F3E8"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* 4. KANAN BAWAH: 3D Clinical Shield */}
        <svg
          className="absolute right-3 bottom-10 hidden h-36 w-36 opacity-30 drop-shadow-[0_18px_20px_rgba(2,44,34,0.2)] md:block lg:right-10 lg:h-44 lg:w-44"
          style={{ animation: 'floatMed3D 10s ease-in-out infinite' }}
          viewBox="0 0 200 200"
          fill="none"
        >
          <defs>
            <linearGradient
              id="shield3dFill"
              x1="40"
              y1="25"
              x2="155"
              y2="175"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#E5F3E8" />
              <stop offset="100%" stopColor="#9DBAA4" />
            </linearGradient>
          </defs>
          <path
            d="M106 26L168 50V98C168 139 141 172 106 184C71 172 44 139 44 98V50L106 26Z"
            fill="#26352B"
          />
          <path
            d="M98 20L160 44V92C160 133 133 166 98 178C63 166 36 133 36 92V44L98 20Z"
            fill="url(#shield3dFill)"
            stroke="#26352B"
            strokeWidth="3"
          />
          <rect x="89" y="66" width="18" height="58" rx="6" fill="#26352B" />
          <rect x="69" y="86" width="58" height="18" rx="6" fill="#26352B" />
        </svg>
      </div>

      {/* KONTEN UTAMA */}
      <div
        className={`relative z-10 mx-auto ${
          step === 'result' ? 'max-w-3xl print:max-w-none' : 'max-w-2xl'
        }`}
      >
        {/* Header Halaman */}
        <div className="mb-4 text-center print:hidden">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#26352B]/15 bg-[#FFFFFF]/90 px-4 py-1 text-xs font-semibold text-[#26352B] shadow-sm backdrop-blur-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#26352B]" />
            Sistem Pakar Kesehatan Mental
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#26352B] sm:text-3xl">
            Konsultasi & Skrining Mandiri
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#526458]">
            Jawab setiap pertanyaan sesuai kondisi yang kamu rasakan selama 2
            minggu terakhir.
          </p>
        </div>

        {/* Indikator Stepper Atas (3 Tahap) */}
        <div className="mx-auto mb-5 flex max-w-md items-center justify-center gap-2 sm:gap-3 print:hidden">
          {/* Step 1: Biodata */}
          <div className="flex items-center gap-1.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-all ${
                step === 'biodata'
                  ? 'bg-[#26352B] text-[#FFFFFF] shadow-[0_6px_14px_-3px_rgba(2,44,34,0.4)]'
                  : 'border border-[#26352B]/30 bg-[#FFFFFF] text-[#26352B]'
              }`}
            >
              {step === 'biodata' ? '1' : '✓'}
            </div>
            <span className="text-xs font-semibold text-[#26352B]">
              Biodata
            </span>
          </div>

          <div className="h-1 w-8 rounded-full bg-[#26352B]/15">
            <div
              className={`h-full rounded-full bg-[#26352B] transition-all duration-300 ${
                step !== 'biodata' ? 'w-full' : 'w-0'
              }`}
            />
          </div>

          {/* Step 2: Kuesioner */}
          <div className="flex items-center gap-1.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-all ${
                step === 'questionnaire'
                  ? 'bg-[#26352B] text-[#FFFFFF] shadow-[0_6px_14px_-3px_rgba(2,44,34,0.4)]'
                  : step === 'result'
                    ? 'border border-[#26352B]/30 bg-[#FFFFFF] text-[#26352B]'
                    : 'bg-[#FFFFFF] text-[#657269] ring-1 ring-[#26352B]/15'
              }`}
            >
              {step === 'result' ? '✓' : '2'}
            </div>
            <span
              className={`text-xs font-semibold ${
                step === 'biodata' ? 'text-[#657269]' : 'text-[#26352B]'
              }`}
            >
              Kuesioner
            </span>
          </div>

          <div className="h-1 w-8 rounded-full bg-[#26352B]/15">
            <div
              className={`h-full rounded-full bg-[#26352B] transition-all duration-300 ${
                step === 'result' ? 'w-full' : 'w-0'
              }`}
            />
          </div>

          {/* Step 3: Hasil */}
          <div className="flex items-center gap-1.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-all ${
                step === 'result'
                  ? 'bg-[#26352B] text-[#FFFFFF] shadow-[0_6px_14px_-3px_rgba(2,44,34,0.4)]'
                  : 'bg-[#FFFFFF] text-[#657269] ring-1 ring-[#26352B]/15'
              }`}
            >
              3
            </div>
            <span
              className={`text-xs font-semibold ${
                step === 'result' ? 'text-[#26352B]' : 'text-[#657269]'
              }`}
            >
              Hasil
            </span>
          </div>
        </div>

        {/* Status Sumber Basis Pengetahuan (Eksplisit, Tanpa Fallback Diam-Diam) */}
        {knowledgeState.status === 'ready' && (
          <div className="mb-4 flex justify-center print:hidden">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                knowledgeState.source === 'fixture'
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-[#26352B]/15 bg-[#FFFFFF]/90 text-[#26352B]'
              }`}
            >
              <span>
                {knowledgeState.source === 'fixture'
                  ? 'Mode Fixture Lokal (Non-DB)'
                  : `Basis Pengetahuan Aktif: ${knowledgeState.versionCode}`}
              </span>
            </span>
          </div>
        )}

        {saveWarning && step === 'result' && (
          <div
            role="status"
            className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 print:hidden"
          >
            <strong>Catatan penyimpanan:</strong> {saveWarning}
          </div>
        )}

        {/* Loading / Error State Basis Pengetahuan */}
        {knowledgeState.status === 'loading' && (
          <section
            aria-label="Memuat Basis Pengetahuan"
            className="rounded-3xl border border-[#26352B]/12 bg-[#FFFFFF] p-8 text-center shadow-sm"
          >
            <p className="text-sm font-bold text-[#26352B]">
              Memuat master gejala dan basis pengetahuan aktif dari database…
            </p>
            <p className="mt-1 text-xs text-[#657269]">
              Mohon tunggu sebentar.
            </p>
          </section>
        )}

        {knowledgeState.status === 'error' && (
          <section
            role="alert"
            aria-label="Kesalahan Basis Pengetahuan"
            className="rounded-3xl border border-rose-200 bg-[#FFFFFF] p-6 text-center shadow-sm sm:p-8"
          >
            <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-800">
              {knowledgeState.errorCode === 'KNOWLEDGE_INVALID'
                ? 'Basis Pengetahuan Tidak Valid / Kosong'
                : 'Database Tidak Tersedia'}
            </span>
            <h2 className="mt-3 text-lg font-extrabold text-[#26352B]">
              {knowledgeState.errorCode === 'KNOWLEDGE_INVALID'
                ? 'Basis Pengetahuan Aktif Belum Siap'
                : 'Gagal Menghubungi Database MindCare'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#526458] sm:text-sm">
              {knowledgeState.errorMessage}
            </p>
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={handleRetryLoad}
                className="cursor-pointer rounded-2xl bg-[#26352B] px-5 py-2.5 text-sm font-bold text-[#FFFFFF] shadow-[0_4px_0_0_#17251D] transition hover:bg-[#064E3B]"
              >
                Coba Lagi
              </button>
            </div>
          </section>
        )}

        {/* Konten Utama Berdasarkan Tahap */}
        {knowledgeState.status === 'ready' && step === 'biodata' && (
          <BiodataForm initialData={biodata} onNext={handleBiodataSubmit} />
        )}

        {knowledgeState.status === 'ready' && step === 'questionnaire' && (
          <QuestionnaireStepper
            gejalaList={gejalaList}
            answers={jawaban}
            onAnswerChange={handleAnswerChange}
            onBackToBiodata={() => setStep('biodata')}
            onFinish={handleFinishQuestionnaire}
          />
        )}

        {knowledgeState.status === 'ready' && step === 'result' && hasilDiagnosis && (
          <ResultView
            biodata={biodata}
            hasil={hasilDiagnosis}
            jawaban={jawaban}
            gejalaList={gejalaList}
            tanggalKonsultasi={tanggalKonsultasi}
            onBackToQuestionnaire={() => setStep('questionnaire')}
            onReset={handleReset}
          />
        )}
      </div>
    </main>
  );
}