import {
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import type { KategoriId } from '../../lib/certaintyFactor';

interface SolutionCardProps {
  kategori: KategoriId;
  namaKategori: string;
  namaPenyakit: string;
  persentase: number;
  solusi: readonly string[];
  isSehat: boolean;
  hasSupportingEvidence?: boolean;
}

export function SolutionCard({
  kategori,
  namaKategori,
  namaPenyakit,
  persentase,
  solusi,
  isSehat,
  hasSupportingEvidence = true,
}: SolutionCardProps) {
  const isEmergency = kategori === 'K3';
  const isModerate = kategori === 'K2';
  const isMild = kategori === 'K1';

  const headerConfig = (() => {
    if (!hasSupportingEvidence) {
      return {
        badge: 'Tidak Ada Evidence Pendukung · CF = 0%',
        title: 'Tidak Ditemukan Evidence Gejala Aktif',
        subtitle:
          'Seluruh gejala dijawab Tidak Pernah (CF User = 0), sehingga tidak ada hipotesis utama yang disimpulkan. Hasil ini bukan jaminan kondisi pasti sehat secara klinis.',
        cardClass: 'border-[#26352B]/15 bg-[#FFFFFF]',
        bannerClass: 'border-[#26352B]/15 bg-[#E5F3E8]/80 text-[#26352B]',
        iconBg: 'bg-[#526458] text-white',
        Icon: ShieldCheck,
      };
    }
    if (isEmergency) {
      return {
        badge: 'Peringatan Darurat Klinis · Kategori Berat (K3)',
        title: 'Segera Dapatkan Pendampingan Profesional',
        subtitle: `Tingkat keyakinan ${namaPenyakit} berada pada level tinggi (${persentase.toFixed(1)}%). Prioritaskan keselamatan dan konsultasikan langsung dengan tenaga ahli.`,
        cardClass: 'border-rose-300 bg-[#FFFFFF]',
        bannerClass: 'border-rose-200 bg-rose-50 text-rose-900',
        iconBg: 'bg-rose-600 text-white',
        Icon: AlertTriangle,
      };
    }
    if (isModerate) {
      return {
        badge: 'Perlu Perhatian · Kategori Sedang (K2)',
        title: 'Saran Penanganan & Konseling Terarah',
        subtitle: `Indikasi ${namaPenyakit} (${persentase.toFixed(1)}%) menunjukkan gejala yang cukup mengganggu aktivitas dan disarankan untuk dikonsultasikan.`,
        cardClass: 'border-amber-300 bg-[#FFFFFF]',
        bannerClass: 'border-amber-200 bg-amber-50 text-amber-900',
        iconBg: 'bg-amber-600 text-white',
        Icon: Stethoscope,
      };
    }
    if (isMild) {
      return {
        badge: 'Pemantauan Dini · Kategori Ringan (K1)',
        title: 'Langkah Perawatan Mandiri yang Disarankan',
        subtitle: `Terdapat indikasi ringan ${namaPenyakit} (${persentase.toFixed(1)}%). Langkah pencegahan dini berikut dapat membantu menjaga kondisimu tetap stabil.`,
        cardClass: 'border-[#26352B]/15 bg-[#FFFFFF]',
        bannerClass: 'border-[#26352B]/15 bg-[#E5F3E8]/70 text-[#26352B]',
        iconBg: 'bg-[#26352B] text-white',
        Icon: HeartHandshake,
      };
    }
    return {
      badge: `Kondisi Stabil · ${namaKategori} (${kategori})`,
      title: isSehat
        ? 'Pertahankan Kesehatan Mentalmu'
        : 'Rekomendasi Menjaga Keseimbangan Diri',
      subtitle:
        persentase === 0
          ? 'Seluruh gejala dijawab tidak pernah dirasakan dalam 2 minggu terakhir. Terus jaga pola hidup sehat dan keseimbangan aktivitas.'
          : `Skor keyakinan tertinggi berada di rentang aman (${persentase.toFixed(1)}%, kategori ${namaKategori}). Tetap rawat kebiasaan positif sehari-hari.`,
      cardClass: 'border-[#26352B]/15 bg-[#FFFFFF]',
      bannerClass: 'border-[#26352B]/15 bg-[#E5F3E8]/80 text-[#26352B]',
      iconBg: 'bg-[#064E3B] text-white',
      Icon: ShieldCheck,
    };
  })();

  const { Icon } = headerConfig;

  return (
    <section
      aria-label="Rekomendasi Penanganan"
      className={`rounded-3xl border p-6 shadow-[0_16px_40px_-18px_rgba(2,44,34,0.16)] sm:p-7 ${headerConfig.cardClass}`}
    >
      <div
        className={`mb-5 flex items-start gap-3.5 rounded-2xl border p-4 ${headerConfig.bannerClass}`}
      >
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${headerConfig.iconBg}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[11px] font-bold tracking-wide uppercase">
            {headerConfig.badge}
          </p>
          <h3 className="mt-0.5 text-base font-extrabold sm:text-lg">
            {headerConfig.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed opacity-90 sm:text-sm">
            {headerConfig.subtitle}
          </p>
        </div>
      </div>

      {isEmergency && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-600 p-4 text-white shadow-sm">
          <PhoneCall className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="text-xs leading-relaxed sm:text-sm">
            <p className="font-extrabold">Peringatan Darurat Klinis (76–100%)</p>
            <p className="mt-0.5 text-rose-50">
              Jika kamu merasa tidak aman, sangat tertekan, atau muncul pikiran
              menyakiti diri sendiri, segera hubungi{' '}
              <span className="font-bold underline">
                Layanan Konseling SEJIWA 119 (ext. 8)
              </span>
              , Halo Kemenkes <span className="font-bold">1500-567</span>, atau
              kunjungi IGD rumah sakit/psikiater terdekat.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        <p className="text-xs font-bold tracking-wide text-[#526458] uppercase">
          Rekomendasi Tindakan ({solusi.length} Poin)
        </p>
        <ul className="space-y-2.5">
          {solusi.map((item, idx) => (
            <li
              key={item}
              className="flex items-start gap-3 rounded-2xl border border-[#26352B]/10 bg-[#E5F3E8]/40 px-4 py-3 text-sm leading-relaxed text-[#26352B]"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#26352B] text-[11px] font-bold text-white">
                {idx + 1}
              </span>
              <span className="flex-1">{item}</span>
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#064E3B]/70" />
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-5 rounded-xl bg-[#E5F3E8]/60 px-3.5 py-2.5 text-xs leading-relaxed text-[#526458]">
        <strong className="text-[#26352B]">Catatan Medis:</strong> Hasil ini
        merupakan skrining awal berbasis sistem pakar metode Certainty Factor
        (bukan diagnosis klinis resmi). Konsultasikan dengan psikolog atau
        psikiater untuk evaluasi mendalam.
      </p>
    </section>
  );
}
