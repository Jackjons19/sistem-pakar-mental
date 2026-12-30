import { useEffect, useState } from 'react';
import { Pencil, Save, X } from 'lucide-react';
import { useAdminAuth } from '../../components/admin/AdminAuthContext';
import type { Penyakit } from '../../types/database';

export default function AdminConditionsPage() {
  const { repository } = useAdminAuth();
  const [items, setItems] = useState<Penyakit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<Penyakit | null>(null);
  const [form, setForm] = useState({
    nama_penyakit: '',
    deskripsi: '',
    solusi_ringan: '',
    solusi_sedang: '',
    solusi_berat: '',
  });
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    repository
      .listConditions()
      .then((rows) => {
        if (!cancelled) {
          setItems(rows);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Gagal memuat master kondisi.'
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [repository]);

  const openEditModal = (item: Penyakit) => {
    setEditingItem(item);
    setStatusMsg(null);
    setError(null);
    setForm({
      nama_penyakit: item.nama_penyakit,
      deskripsi: item.deskripsi ?? '',
      solusi_ringan: item.solusi_ringan ?? '',
      solusi_sedang: item.solusi_sedang ?? '',
      solusi_berat: item.solusi_berat ?? '',
    });
  };

  const handleSave = async () => {
    if (!editingItem) return;
    if (!form.nama_penyakit.trim()) {
      setError('Nama kondisi wajib diisi.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await repository.updateCondition(editingItem.id, form);
      setItems((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setEditingItem(null);
      setStatusMsg(`Metadata kondisi ${updated.id} berhasil diperbarui.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#26352B]">
          Master Kondisi
        </h1>
        <p className="mt-1 text-[13px] text-[#526458]">
          3 hipotesis tetap (<code>P01</code>, <code>P02</code>,{' '}
          <code>P03</code>). Edit dibatasi pada metadata deskriptif agar struktur
          inferensi tetap konsisten.
        </p>
      </div>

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

      <section className="rounded-[6px] bg-white p-4">
        {loading ? (
          <p className="py-4 text-sm text-[#526458]">Memuat master kondisi…</p>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#526458]">
            Belum ada data kondisi.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DCE6DF] text-[11px] font-bold tracking-[0.6px] text-[#26352B] uppercase">
                  <th className="px-3 py-2.5">Kode</th>
                  <th className="px-3 py-2.5">Nama Kondisi</th>
                  <th className="px-3 py-2.5">Deskripsi</th>
                  <th className="px-3 py-2.5">Ringkasan Solusi (K1–K3)</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE6DF] text-[13px]">
                {items.map((item) => (
                  <tr key={item.id} className="align-top hover:bg-[#F4F7F5]/70">
                    <td className="px-3 py-3 font-mono font-bold text-[#064E3B]">
                      {item.id}
                    </td>
                    <td className="px-3 py-3 font-semibold text-[#26352B] whitespace-nowrap">
                      {item.nama_penyakit}
                    </td>
                    <td className="px-3 py-3 text-[#526458]">
                      {item.deskripsi || '—'}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#526458] space-y-1">
                      <p>
                        <strong className="text-[#26352B]">K1:</strong>{' '}
                        {item.solusi_ringan || '—'}
                      </p>
                      <p>
                        <strong className="text-[#26352B]">K2:</strong>{' '}
                        {item.solusi_sedang || '—'}
                      </p>
                      <p>
                        <strong className="text-[#26352B]">K3:</strong>{' '}
                        {item.solusi_berat || '—'}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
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

      {/* Vuestic-style Flat Edit Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-condition-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-xl rounded-[6px] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#DCE6DF] pb-3">
              <h2
                id="edit-condition-title"
                className="text-base font-bold text-[#26352B]"
              >
                Edit Kondisi {editingItem.id}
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
                  Nama Kondisi
                </label>
                <input
                  type="text"
                  value={form.nama_penyakit}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, nama_penyakit: e.target.value }))
                  }
                  className="h-[37px] w-full rounded border border-[#DCE6DF] px-3 text-sm outline-none focus:border-[#064E3B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                  Deskripsi
                </label>
                <textarea
                  rows={2}
                  value={form.deskripsi}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, deskripsi: e.target.value }))
                  }
                  className="w-full rounded border border-[#DCE6DF] p-2.5 text-sm outline-none focus:border-[#064E3B]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                    Solusi K1
                  </label>
                  <textarea
                    rows={3}
                    value={form.solusi_ringan}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, solusi_ringan: e.target.value }))
                    }
                    className="w-full rounded border border-[#DCE6DF] p-2 text-xs outline-none focus:border-[#064E3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                    Solusi K2
                  </label>
                  <textarea
                    rows={3}
                    value={form.solusi_sedang}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, solusi_sedang: e.target.value }))
                    }
                    className="w-full rounded border border-[#DCE6DF] p-2 text-xs outline-none focus:border-[#064E3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase">
                    Solusi K3
                  </label>
                  <textarea
                    rows={3}
                    value={form.solusi_berat}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, solusi_berat: e.target.value }))
                    }
                    className="w-full rounded border border-[#DCE6DF] p-2 text-xs outline-none focus:border-[#064E3B]"
                  />
                </div>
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
