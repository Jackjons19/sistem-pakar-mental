import { useState } from 'react';
import {
  BiodataForm,
  type BiodataUser,
} from '../components/consultation/BiodataForm';

export default function ConsultationPage() {
  const [step, setStep] = useState<'biodata' | 'questionnaire'>('biodata');
  const [biodata, setBiodata] = useState<BiodataUser>({
    namaInisial: '',
    usia: '',
    jenisKelamin: '',
  });

  const handleBiodataSubmit = (data: BiodataUser) => {
    setBiodata(data);
    setStep('questionnaire');
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-teal-50/40 to-emerald-50/60 px-4 py-10 sm:py-14">
      {/* Dekorasi Ambient Background Halus */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-teal-200/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-80 w-80 rounded-full bg-emerald-200/30 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-2xl">
        {/* Header Halaman */}
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal-200/70 bg-white/80 px-4 py-1.5 text-xs font-semibold text-teal-700 shadow-sm backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Sistem Pakar Kesehatan Mental
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 sm:text-3xl">
            Konsultasi & Skrining Mandiri
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Data pribadimu dijaga kerahasiaannya. Jawab setiap tahap dengan
            jujur sesuai kondisi yang kamu rasakan seminggu terakhir.
          </p>
        </div>

        {/* Indikator Stepper Atas */}
        <div className="mx-auto mb-8 flex max-w-sm items-center justify-center gap-3">
          {/* Step 1 */}
          <div className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-all duration-300 ${
                step === 'biodata'
                  ? 'bg-gradient-to-br from-teal-400 to-emerald-500 text-white shadow-[0_6px_14px_-3px_rgba(13,148,136,0.5)]'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {step === 'questionnaire' ? '✓' : '1'}
            </div>
            <span
              className={`text-xs font-semibold ${
                step === 'biodata' ? 'text-slate-800' : 'text-emerald-700'
              }`}
            >
              Biodata
            </span>
          </div>

          {/* Garis Penghubung */}
          <div className="h-1 w-12 overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-500 transition-all duration-500 ${
                step === 'questionnaire' ? 'w-full' : 'w-0'
              }`}
            />
          </div>

          {/* Step 2 */}
          <div className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-all duration-300 ${
                step === 'questionnaire'
                  ? 'bg-gradient-to-br from-teal-400 to-emerald-500 text-white shadow-[0_6px_14px_-3px_rgba(13,148,136,0.5)]'
                  : 'bg-white text-slate-400 ring-1 ring-slate-200'
              }`}
            >
              2
            </div>
            <span
              className={`text-xs font-semibold ${
                step === 'questionnaire' ? 'text-slate-800' : 'text-slate-400'
              }`}
            >
              Kuesioner (21)
            </span>
          </div>
        </div>

        {/* Konten Utama Berdasarkan Step */}
        {step === 'biodata' ? (
          <BiodataForm initialData={biodata} onNext={handleBiodataSubmit} />
        ) : (
          <div className="mx-auto max-w-md rounded-3xl border border-white/80 bg-white/90 p-7 text-center shadow-[0_20px_50px_-15px_rgba(13,148,136,0.22),0_0_0_1px_rgba(226,232,240,0.8)] backdrop-blur-xl transition-all duration-300">
            {/* Badge 3D Clay Centang */}
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-2xl text-white shadow-[0_10px_20px_-5px_rgba(16,185,129,0.5),inset_0_2px_4px_rgba(255,255,255,0.6)]">
              ✓
            </div>

            <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
              Langkah 2 dari 2
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-800">
              Biodata Tersimpan!
            </h2>

            {/* Ringkasan Biodata */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-slate-600">
              <span className="rounded-lg bg-slate-100 px-3 py-1.5">
                👤 {biodata.namaInisial}
              </span>
              <span className="rounded-lg bg-slate-100 px-3 py-1.5">
                🎂 {biodata.usia} tahun
              </span>
              <span className="rounded-lg bg-slate-100 px-3 py-1.5">
                {biodata.jenisKelamin === 'Laki-laki' ? '👨' : '👩'}{' '}
                {biodata.jenisKelamin}
              </span>
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Komponen <strong>QuestionnaireStepper</strong> untuk 21 pertanyaan
              gejala akan langsung dipasang di area ini pada Hari ke-3.
            </p>

            {/* Tombol Kembali 3D Tactile */}
            <button
              type="button"
              onClick={() => setStep('biodata')}
              className="mt-6 w-full cursor-pointer rounded-2xl border-2 border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 shadow-[0_5px_0_0_#e2e8f0] transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-[0_6px_0_0_#cbd5e1] active:translate-y-1 active:shadow-[0_1px_0_0_#cbd5e1]"
            >
              ← Ubah Biodata
            </button>
          </div>
        )}
      </div>
    </main>
  );
}