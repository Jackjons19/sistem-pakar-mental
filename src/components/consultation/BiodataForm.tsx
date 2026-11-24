import { useState, type FormEvent, type MouseEvent } from 'react';

export interface BiodataUser {
  namaInisial: string;
  usia: number | '';
  jenisKelamin: 'Laki-laki' | 'Perempuan' | '';
}

interface BiodataFormProps {
  initialData: BiodataUser;
  onNext: (data: BiodataUser) => void;
}

export function BiodataForm({ initialData, onNext }: BiodataFormProps) {
  const [formData, setFormData] = useState<BiodataUser>(initialData);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const namaValid = formData.namaInisial.trim().length > 0;
  const usiaValid = typeof formData.usia === 'number' && formData.usia >= 17;
  const genderValid = formData.jenisKelamin !== '';
  const isFormValid = namaValid && usiaValid && genderValid;

  const filledCount = [namaValid, usiaValid, genderValid].filter(Boolean).length;
  const progressPercent = Math.round((filledCount / 3) * 100);

  // Efek 3D tilt halus mengikuti gerakan kursor
  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -4; // maks 4 derajat agar nyaman diketik
    const rotateY = ((x - centerX) / centerX) * 4;

    setTilt({ rotateX, rotateY });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    onNext({
      ...formData,
      namaInisial: formData.namaInisial.trim(),
    });
  };

  return (
    <div className="relative mx-auto w-full max-w-md py-6 [perspective:1200px]">
      {/* Elemen Dekorasi 3D Mengambang di Belakang Kartu */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 -left-6 h-28 w-28 rounded-full bg-gradient-to-br from-teal-300/60 to-cyan-500/40 blur-2xl transition-transform duration-500"
        style={{
          transform: `translate3d(${tilt.rotateY * -2}px, ${tilt.rotateX * 2}px, 0)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 -bottom-4 h-32 w-32 rounded-full bg-gradient-to-tr from-emerald-300/50 to-sky-400/40 blur-2xl transition-transform duration-500"
        style={{
          transform: `translate3d(${tilt.rotateY * 2}px, ${tilt.rotateX * -2}px, 0)`,
        }}
      />

      {/* Kartu Utama dengan Efek 3D Tilt & Depth Shadow */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
          transformStyle: 'preserve-3d',
        }}
        className="relative rounded-3xl border border-white/80 bg-white/90 p-7 shadow-[0_20px_50px_-15px_rgba(13,148,136,0.22),0_0_0_1px_rgba(226,232,240,0.8)] backdrop-blur-xl transition-transform duration-200 ease-out"
      >
        {/* Header + Ikon 3D Clay */}
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 via-teal-500 to-emerald-600 text-white shadow-[0_10px_20px_-5px_rgba(13,148,136,0.5),inset_0_2px_4px_rgba(255,255,255,0.6)] transition-transform duration-300 hover:scale-105 hover:-rotate-3">
            <svg
              className="h-7 w-7 drop-shadow-sm"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
              />
            </svg>
          </div>

          <div>
            <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-teal-200/70">
              Langkah 1 dari 2
            </span>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-800">
              Data Diri Singkat
            </h2>
          </div>
        </div>

        {/* Live Progress Bar Kelengkapan Form */}
        <div className="mb-6">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Kelengkapan Biodata</span>
            <span className={isFormValid ? 'font-bold text-teal-600' : ''}>
              {filledCount}/3 terisi
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-500 transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Input Nama Inisial */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">
                Nama Inisial
              </label>
              {namaValid && (
                <span className="text-xs font-semibold text-emerald-600 transition-opacity duration-300">
                  ✓ Valid
                </span>
              )}
            </div>
            <input
              type="text"
              placeholder="Contoh: Ny. A atau SB"
              value={formData.namaInisial}
              onChange={(e) =>
                setFormData({ ...formData, namaInisial: e.target.value })
              }
              className="w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-800 shadow-[inset_0_2px_4px_rgba(15,23,42,0.04)] transition-all duration-200 focus:-translate-y-0.5 focus:border-teal-500 focus:bg-white focus:shadow-[0_8px_20px_-8px_rgba(20,184,166,0.35)] focus:outline-none"
            />
          </div>

          {/* Input Usia */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">
                Usia <span className="font-normal text-slate-400">(min. 17 tahun)</span>
              </label>
              {usiaValid && (
                <span className="text-xs font-semibold text-emerald-600 transition-opacity duration-300">
                  ✓ Valid
                </span>
              )}
            </div>
            <input
              type="number"
              min={15}
              placeholder="Contoh: 21"
              value={formData.usia}
              onChange={(e) => {
                const val = e.target.value;
                setFormData({
                  ...formData,
                  usia: val === '' ? '' : Number(val),
                });
              }}
              className={`w-full rounded-xl border-2 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-800 shadow-[inset_0_2px_4px_rgba(15,23,42,0.04)] transition-all duration-200 focus:-translate-y-0.5 focus:bg-white focus:outline-none ${
                formData.usia !== '' && !usiaValid
                  ? 'border-rose-400 focus:border-rose-500 focus:shadow-[0_8px_20px_-8px_rgba(244,63,94,0.3)]'
                  : 'border-slate-200 focus:border-teal-500 focus:shadow-[0_8px_20px_-8px_rgba(20,184,166,0.35)]'
              }`}
            />
            {formData.usia !== '' && !usiaValid && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                <span>⚠</span> Usia minimal untuk mengikuti tes adalah 17 tahun.
              </p>
            )}
          </div>

          {/* Pilihan Jenis Kelamin (3D Tactile Cards) */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Jenis Kelamin
            </label>
            <div className="grid grid-cols-2 gap-3.5">
              {(
                [
                  { value: 'Laki-laki', emoji: '👨' },
                  { value: 'Perempuan', emoji: '👩' },
                ] as const
              ).map((item) => {
                const isSelected = formData.jenisKelamin === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, jenisKelamin: item.value })
                    }
                    className={`group flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-150 ${
                      isSelected
                        ? 'translate-y-0.5 border-teal-500 bg-gradient-to-b from-teal-50 to-teal-100/70 text-teal-800 shadow-[0_2px_0_0_#0d9488]'
                        : 'border-slate-200 bg-white text-slate-600 shadow-[0_5px_0_0_#e2e8f0] hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-[0_6px_0_0_#cbd5e1] active:translate-y-1 active:shadow-[0_1px_0_0_#cbd5e1]'
                    }`}
                  >
                    <span className="text-lg transition-transform duration-200 group-hover:scale-125">
                      {item.emoji}
                    </span>
                    <span>{item.value}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tombol Submit 3D Pushable */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={!isFormValid}
              className={`w-full rounded-2xl px-5 py-3.5 text-sm font-bold tracking-wide transition-all duration-150 ${
                isFormValid
                  ? 'cursor-pointer bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-[0_6px_0_0_#0f766e,0_12px_24px_-6px_rgba(13,148,136,0.45)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:shadow-[0_2px_0_0_#0f766e]'
                  : 'cursor-not-allowed bg-slate-200 text-slate-400 shadow-[0_4px_0_0_#cbd5e1]'
              }`}
            >
              {isFormValid ? 'Mulai Pertanyaan →' : 'Lengkapi Biodata Dahulu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}