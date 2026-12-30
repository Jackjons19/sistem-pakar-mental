import { useEffect, useMemo, useState } from 'react';
import { Pencil, Save, Search, X } from 'lucide-react';
import { useAdminAuth } from '../../components/admin/AdminAuthContext';
import type { Gejala, SkalaJawaban } from '../../types/database';

export default function AdminSymptomsPage() {
  const { repository } = useAdminAuth();
  const [symptoms, setSymptoms] = useState<Gejala[]>([]);
  const [scales, setScales] = useState<SkalaJawaban[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<Gejala | null>(null);
  const [form, setForm] = useState({
    nama_gejala: '',
    kategori_terkait: '',
    pertanyaan_kuesioner: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([repository.listSymptoms(), repository.listResponseScale()])
      .then(([gejalaRows, scaleRows]) => {
        if (!cancelled) {
          setSymptoms(gejalaRows);
          setScales(scaleRows);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat gejala dan skala.'
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [repository]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return symptoms;
    return symptoms.filter(
      (g) =>
        g.id.toLowerCase().includes(q) ||
        g.nama_gejala.toLowerCase().includes(q) ||
        (g.pertanyaan_kuesioner ?? '').toLowerCase().includes(q)
    );
  }, [search, symptoms]);

  const openEditModal = (g: Gejala) => {
    setEditingItem(g);
    setStatusMsg(null);
    setError(null);
    setForm({
      nama_gejala: g.nama_gejala,
      kategori_terkait: g.kategori_terkait ?? '',
      pertanyaan_kuesioner: g.pertanyaan_kuesioner ?? '',
    });
  };

  const handleSave = async () => {
    if (!editingItem) return;
    if (!form.nama_gejala.trim() || !form.pertanyaan_kuesioner.trim()) {
      setError('Nama gejala dan pertanyaan kuesioner wajib diisi.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await repository.updateSymptom(editingItem.id, form);
      setSymptoms((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setEditingItem(null);
      setStatusMsg(`Metadata gejala ${updated.id} berhasil diperbarui.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan gejala.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#26352B]">
          Gejala &amp; Skala Jawaban
        </h1>
        <p className="mt-1 text-[13px] text-[#526458]">
          21 gejala tetap (<code>G01–G21</code>) beserta skala CF User
          read-only.
        </p>
      </div>

      {/* Card Skala Jawaban Existing (Read-Only) */}
      <section className="rounded-[6px] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
            Skala Jawaban Pengguna (CF User · Read-Only)
          </h2>
          <span className="rounded bg-[#ECF3EE] px-2 py-0.5 text-[11px] font-semibold text-[#064E3B]">
            Terkunci
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#DCE6DF] text-[11px] font-bold tracking-[0.6px] text-[#26352B] uppercase">
                <th className="px-3 py-2">Urutan</th>
                <th className="px-3 py-2">Label</th>
                <th className="px-3 py-2 text-right">Nilai CF User</th>
                <th className="px-3 py-2">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE6DF] text-[13px]">
              {scales.map((s) => (
                <tr key={s.urutan}>
                  <td className="px-3 py-2.5 font-mono font-bold text-[#526458]">
                    {s.urutan}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-[#26352B]">
                    {s.label}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-bold text-[#064E3B]">
                    {s.value.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 text-[#526458]">{s.keterangan}</td>
                </tr>
              ))}
            </tbody>
          </table>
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

      {error && !editingItem && (
        <div
          role="alert"
          className="rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
        >
          {error}
        </div>
      )}

      {/* Card Daftar Gejala (Vuestic Users-style Toolbar + Flat DataTable) */}
      <section className="rounded-[6px] bg-white p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
            Daftar Gejala ({filtered.length} / {symptoms.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#8A9A90]" />
            <input
              type="search"
              aria-label="Cari gejala"
              placeholder="Cari kode, nama, atau pertanyaan…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-[37px] w-full rounded border border-[#DCE6DF] bg-white pr-3 pl-9 text-[13px] text-[#26352B] outline-none focus:border-[#064E3B]"
            />
          </div>
        </div>

        {loading ? (
          <p className="py-4 text-sm text-[#526458]">Memuat data gejala…</p>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#526458]">
            Tidak ada gejala yang cocok dengan pencarian.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DCE6DF] text-[11px] font-bold tracking-[0.6px] text-[#26352B] uppercase">
                  <th className="px-3 py-2.5">Kode</th>
                  <th className="px-3 py-2.5">Nama Gejala</th>
                  <th className="px-3 py-2.5">Pertanyaan Kuesioner</th>
                  <th className="px-3 py-2.5">Kategori Terkait</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE6DF] text-[13px]">
                {filtered.map((g) => (
                  <tr key={g.id} className="align-top hover:bg-[#F4F7F5]/70">
                    <td className="px-3 py-3 font-mono font-bold text-[#064E3B]">
                      {g.id}
                    </td>
                    <td className="px-3 py-3 font-semibold text-[#26352B] whitespace-nowrap">
                      {g.nama_gejala}
                    </td>
                    <td className="px-3 py-3 text-[#526458]">
                      {g.pertanyaan_kuesioner}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#526458]">
                      {g.kategori_terkait || '—'}
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(g)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded border border-[#DCE6DF] bg-white px-2.5 text-xs font-semibold text-[#26352B] transition hover:border-[#064E3B] hover:text-[#064E3B]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Vuestic-style Edit Gejala Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-symptom-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-lg rounded-[6px] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#DCE6DF] pb-3">
              <h2
                id="edit-symptom-title"
                className="text-base font-bold text-[#26352B]"
              >
                Edit Gejala {editingItem.id}
              </h2>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setEditingItem(null)}
                className="rounded p-1 text-[#526458] hover:bg-[#F4F7F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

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
                  Nama Gejala
                </label>
                <input
                  type="text"
                  value={form.nama_gejala}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, nama_gejala: e.target.value }))
                  }
                  className="h-[37px] w-full rounded border border-[#DCE6DF] px-3 text-sm outline-none focus:border-[#064E3B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                  Pertanyaan Kuesioner
                </label>
                <textarea
                  rows={3}
                  value={form.pertanyaan_kuesioner}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      pertanyaan_kuesioner: e.target.value,
                    }))
                  }
                  className="w-full rounded border border-[#DCE6DF] p-2.5 text-sm outline-none focus:border-[#064E3B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                  Kategori Terkait
                </label>
                <input
                  type="text"
                  value={form.kategori_terkait}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, kategori_terkait: e.target.value }))
                  }
                  className="h-[37px] w-full rounded border border-[#DCE6DF] px-3 text-sm outline-none focus:border-[#064E3B]"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-[#DCE6DF] pt-3">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="h-[37px] cursor-pointer rounded border border-[#DCE6DF] bg-white px-4 text-xs font-semibold text-[#526458] hover:bg-[#F4F7F5]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex h-[37px] cursor-pointer items-center gap-1.5 rounded bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#053D2E] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Menyimpan…' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
