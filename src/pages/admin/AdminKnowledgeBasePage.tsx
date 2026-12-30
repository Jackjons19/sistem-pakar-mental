import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Grid3X3,
  Plus,
  Save,
  Table as TableIcon,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../components/admin/AdminAuthContext';
import type { PenyakitId } from '../../lib/certaintyFactor';
import type {
  AturanCF,
  Gejala,
  KnowledgeVersion,
  Penyakit,
} from '../../types/database';

const HYPOTHESIS_IDS: readonly PenyakitId[] = ['P01', 'P02', 'P03'];

function formatVersionStatus(status: KnowledgeVersion['status'] | undefined): string {
  if (status === 'active') return 'Aktif';
  if (status === 'draft') return 'Draft';
  if (status === 'archived') return 'Arsip';
  return '—';
}

export default function AdminKnowledgeBasePage() {
  const { repository } = useAdminAuth();
  const [versions, setVersions] = useState<KnowledgeVersion[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(
    null
  );
  const [conditions, setConditions] = useState<Penyakit[]>([]);
  const [symptoms, setSymptoms] = useState<Gejala[]>([]);
  const [rules, setRules] = useState<AturanCF[]>([]);
  const [viewMode, setViewMode] = useState<'matrix' | 'table'>('matrix');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [selectedCell, setSelectedCell] = useState<{
    gejalaId: string;
    penyakitId: PenyakitId;
  } | null>(null);
  const [cellCfInput, setCellCfInput] = useState('');
  const [cellSourceInput, setCellSourceInput] = useState('');
  const [busy, setBusy] = useState(false);

  const [showDraftModal, setShowDraftModal] = useState(false);
  const [draftCode, setDraftCode] = useState('');
  const [draftSource, setDraftSource] = useState('');
  const [draftNotes, setDraftNotes] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      repository.listVersions(),
      repository.listConditions(),
      repository.listSymptoms(),
    ])
      .then(async ([verRows, condRows, sympRows]) => {
        if (cancelled) return;
        setVersions(verRows);
        setConditions(condRows);
        setSymptoms(sympRows);

        const defaultVersion =
          verRows.find((v) => v.status === 'active') ?? verRows[0] ?? null;
        if (defaultVersion) {
          setSelectedVersionId(defaultVersion.id);
          const ruleRows = await repository.listRulesByVersion(
            defaultVersion.id
          );
          if (!cancelled) setRules(ruleRows);
        }
        if (!cancelled) setLoading(false);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat basis pengetahuan.'
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [repository]);

  const handleSelectVersion = async (versionId: number) => {
    setSelectedVersionId(versionId);
    setSelectedCell(null);
    setStatusMsg(null);
    setError(null);
    try {
      setRules(await repository.listRulesByVersion(versionId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat aturan versi.'
      );
    }
  };

  const selectedVersion = useMemo(
    () => versions.find((v) => v.id === selectedVersionId) ?? null,
    [selectedVersionId, versions]
  );

  const isDraft = selectedVersion?.status === 'draft';

  const ruleMap = useMemo(() => {
    const map = new Map<string, AturanCF>();
    for (const r of rules) {
      map.set(`${r.penyakit_id}-${r.gejala_id}`, r);
    }
    return map;
  }, [rules]);

  const conditionMap = useMemo(
    () => new Map(conditions.map((c) => [c.id, c])),
    [conditions]
  );

  const symptomMap = useMemo(
    () => new Map(symptoms.map((s) => [s.id, s])),
    [symptoms]
  );

  const openCell = (gejalaId: string, penyakitId: PenyakitId) => {
    const existing = ruleMap.get(`${penyakitId}-${gejalaId}`);
    setSelectedCell({ gejalaId, penyakitId });
    setCellCfInput(existing ? String(existing.cf_pakar) : '');
    setCellSourceInput(existing?.source_note ?? '');
    setError(null);
    setStatusMsg(null);
  };

  const handleCreateDraft = async () => {
    if (!draftCode.trim() || !draftSource.trim()) {
      setError('Kode versi draft dan sumber referensi wajib diisi.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const activeVersion = versions.find((v) => v.status === 'active');
      const created = await repository.createDraftVersion(
        draftCode,
        draftSource,
        draftNotes,
        activeVersion?.id
      );
      const updatedVersions = await repository.listVersions();
      setVersions(updatedVersions);
      setSelectedVersionId(created.id);
      setRules(await repository.listRulesByVersion(created.id));
      setShowDraftModal(false);
      setDraftCode('');
      setDraftSource('');
      setDraftNotes('');
      setStatusMsg(
        `Draft "${created.version_code}" dibuat dari versi aktif. Versi aktif tidak berubah sampai aktivasi eksplisit.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat draft.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCell = async () => {
    if (!selectedCell || !selectedVersion || !isDraft) return;
    const numericCf = Number(cellCfInput);
    if (!Number.isFinite(numericCf) || numericCf <= 0 || numericCf > 1) {
      setError('CF Pakar harus berupa angka valid pada rentang (0, 1].');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await repository.upsertDraftRule(
        selectedVersion.id,
        selectedCell.penyakitId,
        selectedCell.gejalaId,
        numericCf,
        cellSourceInput
      );
      setRules(await repository.listRulesByVersion(selectedVersion.id));
      setStatusMsg(
        `Aturan R-${selectedCell.penyakitId}-${selectedCell.gejalaId} pada draft disimpan (CF = ${numericCf.toFixed(2)}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan aturan.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCell = async () => {
    if (!selectedCell || !selectedVersion || !isDraft) return;
    setBusy(true);
    setError(null);
    try {
      await repository.deleteDraftRule(
        selectedVersion.id,
        selectedCell.penyakitId,
        selectedCell.gejalaId
      );
      setRules(await repository.listRulesByVersion(selectedVersion.id));
      setCellCfInput('');
      setCellSourceInput('');
      setStatusMsg(
        `Aturan R-${selectedCell.penyakitId}-${selectedCell.gejalaId} dihapus dari draft.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus aturan.');
    } finally {
      setBusy(false);
    }
  };

  const handleActivateDraft = async () => {
    if (!selectedVersion || !isDraft) return;
    setBusy(true);
    setError(null);
    try {
      const activated = await repository.activateVersion(selectedVersion.id);
      const updatedVersions = await repository.listVersions();
      setVersions(updatedVersions);
      setSelectedVersionId(activated.id);
      setRules(await repository.listRulesByVersion(activated.id));
      setStatusMsg(
        `Versi "${activated.version_code}" berhasil diaktifkan. Versi sebelumnya telah diarsipkan.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengaktifkan versi draft.'
      );
    } finally {
      setBusy(false);
    }
  };

  const selectedRule = selectedCell
    ? ruleMap.get(`${selectedCell.penyakitId}-${selectedCell.gejalaId}`)
    : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#26352B]">
            Basis Pengetahuan
          </h1>
          <p className="mt-1 text-[13px] text-[#526458]">
            Matriks dan tabel aturan Metode Certainty Factor. Perubahan aturan
            dilakukan melalui draft sebelum diaktifkan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowDraftModal(true);
          }}
          className="inline-flex h-[37px] cursor-pointer items-center gap-1.5 rounded bg-[#064E3B] px-4 text-xs font-semibold text-white transition hover:bg-[#053D2E]"
        >
          <Plus className="h-4 w-4" />
          Buat Draft Baru
        </button>
      </div>

      {/* Vuestic Toolbar Card */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="version-select"
            className="text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase"
          >
            Versi:
          </label>
          <select
            id="version-select"
            value={selectedVersionId ?? ''}
            onChange={(e) => void handleSelectVersion(Number(e.target.value))}
            className="h-[37px] rounded border border-[#DCE6DF] bg-white px-3 text-xs font-semibold text-[#26352B] outline-none focus:border-[#064E3B]"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.version_code} · {formatVersionStatus(v.status)}
              </option>
            ))}
          </select>

          {selectedVersion && (
            <span
              className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                selectedVersion.status === 'active'
                  ? 'bg-[#ECF3EE] text-[#064E3B]'
                  : selectedVersion.status === 'draft'
                    ? 'bg-amber-50 text-amber-900 border border-amber-200'
                    : 'bg-slate-100 text-slate-700'
              }`}
            >
              {formatVersionStatus(selectedVersion.status)} · {rules.length}{' '}
              aturan
            </span>
          )}

          {isDraft && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleActivateDraft()}
              className="inline-flex h-[37px] cursor-pointer items-center gap-1.5 rounded bg-[#064E3B] px-3.5 text-xs font-semibold text-white hover:bg-[#053D2E] disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Aktifkan Draft
            </button>
          )}
        </div>

        {/* Vuestic Segmented Toggle */}
        <div className="inline-flex h-[37px] rounded border border-[#DCE6DF] bg-[#F4F7F5] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('matrix')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-3 text-xs font-semibold ${
              viewMode === 'matrix'
                ? 'bg-white text-[#064E3B] shadow-xs'
                : 'text-[#526458]'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            Matriks
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-3 text-xs font-semibold ${
              viewMode === 'table'
                ? 'bg-white text-[#064E3B] shadow-xs'
                : 'text-[#526458]'
            }`}
          >
            <TableIcon className="h-3.5 w-3.5" />
            Tabel
          </button>
        </div>
      </section>

      {statusMsg && (
        <div
          role="status"
          className="rounded border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900"
        >
          {statusMsg}
        </div>
      )}

      {error && !showDraftModal && (
        <div
          role="alert"
          className="rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-[6px] bg-white p-5 text-sm text-[#526458]">
          Memuat matriks basis pengetahuan…
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          {/* Matriks / Tabel Utama */}
          <div className="rounded-[6px] bg-white p-4 xl:col-span-2">
            {viewMode === 'matrix' ? (
              <div className="overflow-x-auto">
                <p className="mb-3 text-xs text-[#526458]">
                  Tanda <code>—</code> menunjukkan tidak ada relasi aturan. Klik
                  sel untuk melihat detail
                  {isDraft ? ' atau mengubah bobot draft' : ''}.
                </p>
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#DCE6DF] text-[11px] font-bold tracking-[0.6px] text-[#26352B] uppercase">
                      <th className="sticky left-0 z-10 bg-white px-3 py-2.5">
                        Gejala
                      </th>
                      {HYPOTHESIS_IDS.map((pid) => (
                        <th key={pid} className="px-3 py-2.5 text-center">
                          {pid}
                          <span className="block text-[10px] font-medium tracking-normal text-[#526458] normal-case">
                            {conditionMap.get(pid)?.nama_penyakit ?? pid}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE6DF] text-[13px]">
                    {symptoms.map((sym) => (
                      <tr key={sym.id} className="hover:bg-[#F4F7F5]/60">
                        <td className="sticky left-0 z-10 bg-white px-3 py-2 font-medium text-[#26352B]">
                          <span className="mr-1.5 font-mono font-bold text-[#064E3B]">
                            {sym.id}
                          </span>
                          <span>{sym.nama_gejala}</span>
                        </td>
                        {HYPOTHESIS_IDS.map((pid) => {
                          const r = ruleMap.get(`${pid}-${sym.id}`);
                          const isSelected =
                            selectedCell?.gejalaId === sym.id &&
                            selectedCell?.penyakitId === pid;
                          return (
                            <td key={pid} className="px-2 py-1.5 text-center">
                              <button
                                type="button"
                                onClick={() => openCell(sym.id, pid)}
                                className={`h-8 w-full cursor-pointer rounded font-mono text-xs transition ${
                                  isSelected
                                    ? 'bg-[#064E3B] font-bold text-white'
                                    : r
                                      ? 'bg-[#ECF3EE] font-semibold text-[#064E3B] hover:bg-[#DCECE1]'
                                      : 'text-[#8A9A90] hover:bg-[#F4F7F5]'
                                }`}
                              >
                                {r ? r.cf_pakar.toFixed(2) : '—'}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#DCE6DF] text-[11px] font-bold tracking-[0.6px] text-[#26352B] uppercase">
                      <th className="px-3 py-2.5">Kode Aturan</th>
                      <th className="px-3 py-2.5">Hipotesis</th>
                      <th className="px-3 py-2.5">Gejala</th>
                      <th className="px-3 py-2.5 text-right">Nilai CF Pakar</th>
                      <th className="px-3 py-2.5">Referensi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE6DF] text-[13px]">
                    {rules.map((r) => (
                      <tr
                        key={r.id}
                        onClick={() =>
                          openCell(r.gejala_id, r.penyakit_id as PenyakitId)
                        }
                        className="cursor-pointer hover:bg-[#F4F7F5]/70"
                      >
                        <td className="px-3 py-2.5 font-mono font-bold text-[#064E3B]">
                          R-{r.penyakit_id}-{r.gejala_id}
                        </td>
                        <td className="px-3 py-2.5">
                          {r.penyakit_id} ·{' '}
                          {conditionMap.get(r.penyakit_id)?.nama_penyakit}
                        </td>
                        <td className="px-3 py-2.5">
                          {r.gejala_id} ·{' '}
                          {symptomMap.get(r.gejala_id)?.nama_gejala}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold">
                          {r.cf_pakar.toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-[#526458]">
                          {r.source_note || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Panel Detail Sel / Editor Draft */}
          <aside className="rounded-[6px] bg-white p-4">
            <h2 className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
              Detail Aturan
            </h2>
            {!selectedCell ? (
              <p className="mt-3 text-[13px] text-[#526458]">
                Pilih salah satu sel pada matriks atau baris tabel untuk melihat
                detail aturan.
              </p>
            ) : (
              <div className="mt-3 space-y-3 text-[13px]">
                <dl className="space-y-1.5 rounded border border-[#DCE6DF] bg-[#F4F7F5] p-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="font-semibold text-[#526458]">
                      Kode Aturan
                    </dt>
                    <dd className="font-mono font-bold text-[#26352B]">
                      R-{selectedCell.penyakitId}-{selectedCell.gejalaId}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="font-semibold text-[#526458]">Gejala</dt>
                    <dd className="text-right font-medium text-[#26352B]">
                      {selectedCell.gejalaId} —{' '}
                      {symptomMap.get(selectedCell.gejalaId)?.nama_gejala}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="font-semibold text-[#526458]">Hipotesis</dt>
                    <dd className="text-right font-medium text-[#26352B]">
                      {selectedCell.penyakitId} —{' '}
                      {conditionMap.get(selectedCell.penyakitId)?.nama_penyakit}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="font-semibold text-[#526458]">
                      Nilai CF Pakar
                    </dt>
                    <dd className="font-mono font-bold text-[#064E3B]">
                      {selectedRule
                        ? selectedRule.cf_pakar.toFixed(2)
                        : 'Tidak ada relasi'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="font-semibold text-[#526458]">Status</dt>
                    <dd className="font-medium text-[#26352B]">
                      {formatVersionStatus(selectedVersion?.status)}
                    </dd>
                  </div>
                </dl>

                {isDraft ? (
                  <div className="space-y-3 border-t border-[#DCE6DF] pt-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                        CF Pakar (0 &lt; CF ≤ 1)
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        min="0.01"
                        max="1"
                        value={cellCfInput}
                        onChange={(e) => setCellCfInput(e.target.value)}
                        placeholder="0.60"
                        className="h-[37px] w-full rounded border border-[#DCE6DF] px-3 font-mono text-xs outline-none focus:border-[#064E3B]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                        Catatan Referensi
                      </label>
                      <input
                        type="text"
                        value={cellSourceInput}
                        onChange={(e) => setCellSourceInput(e.target.value)}
                        placeholder="Referensi perubahan draft"
                        className="h-[37px] w-full rounded border border-[#DCE6DF] px-3 text-xs outline-none focus:border-[#064E3B]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSaveCell()}
                        className="inline-flex h-[37px] cursor-pointer items-center gap-1.5 rounded bg-[#064E3B] px-3.5 text-xs font-semibold text-white hover:bg-[#053D2E] disabled:opacity-60"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Simpan Draft
                      </button>
                      {selectedRule && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteCell()}
                          className="inline-flex h-[37px] cursor-pointer items-center gap-1.5 rounded border border-rose-300 bg-rose-50 px-3.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                    Versi ini tidak dapat diubah langsung. Klik{' '}
                    <strong>Buat Draft Baru</strong> untuk menyusun perubahan
                    aturan.
                  </p>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Vuestic-style Create Draft Modal */}
      {showDraftModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-draft-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-lg rounded-[6px] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#DCE6DF] pb-3">
              <h2
                id="create-draft-title"
                className="text-base font-bold text-[#26352B]"
              >
                Buat Draft Baru
              </h2>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setShowDraftModal(false)}
                className="rounded p-1 text-[#526458] hover:bg-[#F4F7F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs text-[#526458]">
              Draft menyalin seluruh aturan dari versi aktif. Cantumkan sumber
              referensi pakar yang sah sebelum aktivasi.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-3 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
              >
                {error}
              </div>
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                  Kode Versi
                </label>
                <input
                  type="text"
                  placeholder="mis. revisi-2026-01"
                  value={draftCode}
                  onChange={(e) => setDraftCode(e.target.value)}
                  className="h-[37px] w-full rounded border border-[#DCE6DF] px-3 text-sm outline-none focus:border-[#064E3B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                  Sumber Referensi
                </label>
                <input
                  type="text"
                  placeholder="mis. Validasi pakar / jurnal acuan"
                  value={draftSource}
                  onChange={(e) => setDraftSource(e.target.value)}
                  className="h-[37px] w-full rounded border border-[#DCE6DF] px-3 text-sm outline-none focus:border-[#064E3B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                  Catatan
                </label>
                <textarea
                  rows={2}
                  placeholder="Alasan perubahan atau catatan review"
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  className="w-full rounded border border-[#DCE6DF] p-2.5 text-sm outline-none focus:border-[#064E3B]"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-[#DCE6DF] pt-3">
              <button
                type="button"
                onClick={() => setShowDraftModal(false)}
                className="h-[37px] cursor-pointer rounded border border-[#DCE6DF] bg-white px-4 text-xs font-semibold text-[#526458] hover:bg-[#F4F7F5]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleCreateDraft()}
                className="h-[37px] cursor-pointer rounded bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#053D2E] disabled:opacity-60"
              >
                Simpan Draft
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
