import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Brain,
  Calculator,
  CheckCircle2,
  Grid3X3,
  ListChecks,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAdminAuth } from '../../components/admin/AdminAuthContext';
import type { KnowledgeVersion } from '../../types/database';

interface DashboardData {
  conditionCount: number;
  symptomCount: number;
  activeRuleCount: number;
  activeVersion: KnowledgeVersion | null;
  draftCount: number;
  scaleCount: number;
}

export default function AdminDashboardPage() {
  const { repository } = useAdminAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      repository.listConditions(),
      repository.listSymptoms(),
      repository.listResponseScale(),
      repository.listVersions(),
    ])
      .then(async ([conditions, symptoms, scale, versions]) => {
        if (cancelled) return;
        const activeVersion =
          versions.find((v) => v.status === 'active') ?? null;
        const activeRules = activeVersion
          ? await repository.listRulesByVersion(activeVersion.id)
          : [];
        if (cancelled) return;
        setData({
          conditionCount: conditions.length,
          symptomCount: symptoms.length,
          activeRuleCount: activeRules.length,
          activeVersion,
          draftCount: versions.filter((v) => v.status === 'draft').length,
          scaleCount: scale.length,
        });
        setError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat ringkasan dashboard.'
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [repository, reloadTick]);

  const handleReload = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  if (loading) {
    return (
      <div className="rounded-[6px] bg-white p-5 text-sm text-[#526458]">
        Memuat ringkasan basis pengetahuan…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="rounded-[6px] border border-rose-200 bg-white p-5 text-sm text-rose-800"
      >
        <p className="font-bold">Gagal Memuat Dashboard</p>
        <p className="mt-1 text-xs">{error}</p>
        <button
          type="button"
          onClick={handleReload}
          className="mt-3 inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded bg-[#064E3B] px-3 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Coba Lagi
        </button>
      </div>
    );
  }

  const isIntegrityOk =
    data.conditionCount === 3 &&
    data.symptomCount === 21 &&
    data.activeRuleCount > 0 &&
    data.activeVersion !== null;

  return (
    <div className="space-y-4">
      {/* Vuestic Page Title Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#26352B]">
          Dashboard
        </h1>
        <button
          type="button"
          onClick={handleReload}
          className="inline-flex h-[37px] cursor-pointer items-center gap-1.5 rounded border border-[#DCE6DF] bg-white px-3.5 text-xs font-semibold text-[#26352B] transition hover:bg-[#ECF3EE]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#526458]" />
          Muat Ulang
        </button>
      </div>

      {/* 4-Column Compact Vuestic Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[6px] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
              Hipotesis / Kondisi
            </span>
            <Brain className="h-4 w-4 text-[#064E3B]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-[#26352B]">
            {data.conditionCount}
          </p>
          <p className="mt-1 text-xs text-[#526458]">Kode: P01, P02, P03</p>
        </div>

        <div className="rounded-[6px] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
              Master Gejala
            </span>
            <ListChecks className="h-4 w-4 text-[#064E3B]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-[#26352B]">
            {data.symptomCount}
          </p>
          <p className="mt-1 text-xs text-[#526458]">
            Skala CF User: {data.scaleCount} tingkat
          </p>
        </div>

        <div className="rounded-[6px] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
              Aturan CF Aktif
            </span>
            <Grid3X3 className="h-4 w-4 text-[#064E3B]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-[#26352B]">
            {data.activeRuleCount}
          </p>
          <p className="mt-1 text-xs text-[#526458]">
            Versi:{' '}
            <strong className="font-mono text-[#26352B]">
              {data.activeVersion?.version_code ?? '—'}
            </strong>
          </p>
        </div>

        <div className="rounded-[6px] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
              Versi Draft
            </span>
            <Calculator className="h-4 w-4 text-[#064E3B]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-[#26352B]">
            {data.draftCount}
          </p>
          <p className="mt-1 text-xs text-[#526458]">Aktivasi eksplisit</p>
        </div>
      </div>

      {/* Status Integritas & Akses Cepat (2-Column Vuestic Grid) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-[6px] bg-white p-4 lg:col-span-2">
          <h2 className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
            Status Basis Pengetahuan &amp; Privasi
          </h2>
          <div className="mt-3 flex items-start gap-3">
            {isIntegrityOk ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#064E3B]" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            )}
            <div className="space-y-1.5 text-[13px] leading-relaxed text-[#526458]">
              <p className="font-bold text-[#26352B]">
                {isIntegrityOk
                  ? 'Basis pengetahuan aktif siap digunakan.'
                  : 'Basis pengetahuan memerlukan pemeriksaan.'}
              </p>
              <p>
                Model inferensi: <strong>Single-Premise CF Positif</strong>{' '}
                (enam tahapan Certainty Factor). Referensi versi aktif:{' '}
                <strong>
                  {data.activeVersion?.source_reference ?? 'Tidak tersedia'}
                </strong>
                .
              </p>
              <p className="text-xs text-[#526458]">
                Panel admin tidak menampilkan riwayat konsultasi pribadi
                mahasiswa. MindCare berfungsi sebagai alat bantu skrining awal,
                bukan diagnosis klinis.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-[6px] bg-white p-4 space-y-2.5">
          <h2 className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
            Navigasi Cepat
          </h2>
          <Link
            to="/admin/basis-pengetahuan"
            className="flex items-center justify-between rounded border border-[#DCE6DF] p-3 text-xs font-semibold text-[#26352B] transition hover:border-[#064E3B] hover:bg-[#F4F7F5]"
          >
            <span>Matriks &amp; Versi Basis Pengetahuan</span>
            <ArrowRight className="h-4 w-4 text-[#064E3B]" />
          </Link>
          <Link
            to="/admin/simulasi-cf"
            className="flex items-center justify-between rounded border border-[#DCE6DF] p-3 text-xs font-semibold text-[#26352B] transition hover:border-[#064E3B] hover:bg-[#F4F7F5]"
          >
            <span>Buka Simulasi Konsultasi</span>
            <ArrowRight className="h-4 w-4 text-[#064E3B]" />
          </Link>
        </section>
      </div>
    </div>
  );
}
