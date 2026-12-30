import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../components/admin/AdminAuthContext';
import { isFixtureModeEnabled } from '../../lib/supabaseClient';

export default function AdminLoginPage() {
  const { session, loading, login } = useAdminAuth();
  const navigate = useNavigate();
  const fixtureMode = isFixtureModeEnabled();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && session?.isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Email dan password administrator wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Autentikasi gagal. Periksa kembali kredensial Anda.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F7F5] px-4 py-10 text-[#26352B]">
      <div className="w-full max-w-[420px] rounded-[6px] bg-white p-7 border border-[#DCE6DF]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded bg-[#064E3B] text-white">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-[0.6px] text-[#526458] uppercase">
              MindCare · Sistem Pakar CF
            </p>
            <h1 className="text-xl font-bold text-[#26352B]">
              Login Administrator
            </h1>
          </div>
        </div>

        <p className="mt-3 text-[13px] leading-relaxed text-[#526458]">
          Masuk untuk mengelola master kondisi, gejala, basis pengetahuan
          Certainty Factor, dan menjalankan simulasi konsultasi.
        </p>

        {fixtureMode && (
          <div
            role="status"
            className="mt-4 rounded border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950"
          >
            <p className="font-bold">Development / Fixture Mode Aktif</p>
            <p className="mt-1">
              Hanya untuk pengembangan lokal tanpa database produksi. Gunakan
              email uji valid (mis. <code>admin@dev.local</code>) dan password
              minimal 6 karakter. Email diawali <code>nonadmin@</code> ditolak.
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase"
            >
              Email Administrator
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@dev.local"
              className="h-[37px] w-full rounded border border-[#DCE6DF] bg-white px-3 text-sm text-[#26352B] outline-none transition focus:border-[#064E3B]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1 block text-[11px] font-bold tracking-[0.5px] text-[#526458] uppercase"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-[37px] w-full rounded border border-[#DCE6DF] bg-white px-3 text-sm text-[#26352B] outline-none transition focus:border-[#064E3B]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex h-[37px] w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#064E3B] px-4 text-sm font-semibold text-white transition hover:bg-[#053D2E] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            <span>{submitting ? 'Memverifikasi…' : 'Masuk'}</span>
          </button>
        </form>

        <div className="mt-5 border-t border-[#DCE6DF] pt-4 text-center">
          <Link
            to="/"
            className="text-xs font-semibold text-[#526458] hover:text-[#064E3B] hover:underline"
          >
            ← Kembali ke Beranda Publik
          </Link>
        </div>
      </div>
    </main>
  );
}
