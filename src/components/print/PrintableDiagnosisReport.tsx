import {
  GEJALA,
  KATEGORI,
  type HasilDiagnosis,
} from '../../lib/certaintyFactor';
import type { BiodataUser } from '../consultation/BiodataForm';
import type { GejalaItem } from '../consultation/QuestionnaireStepper';
import {
  DISORDER_THEME,
  getSkalaLabel,
  toSkalaUser,
} from '../result/resultTheme';

interface PrintableDiagnosisReportProps {
  biodata: BiodataUser;
  hasil: HasilDiagnosis;
  jawaban: Record<string, number>;
  gejalaList: readonly GejalaItem[];
  tanggalKonsultasi: Date;
}

export function PrintableDiagnosisReport({
  biodata,
  hasil,
  jawaban,
  gejalaList,
  tanggalKonsultasi,
}: PrintableDiagnosisReportProps) {
  const dominant = hasil.penyakitUtama;
  const hasEvidence = hasil.hasSupportingEvidence && dominant !== null;
  const dominantKategori = dominant ? dominant.kategori : KATEGORI.K0;
  const dominantPersentase = dominant?.persentase ?? 0;
  const dominantCfAkhir = dominant?.cfAkhir ?? 0;
  const dominantSolusi = dominant?.solusi ?? KATEGORI.K0.rekomendasi;

  const activeSymptoms = gejalaList
    .map((item) => {
      const raw = jawaban[item.id] ?? 0;
      const skala = toSkalaUser(raw);
      return {
        id: item.id,
        nama: GEJALA[item.id]?.nama ?? item.nama_gejala,
        skala,
        label: getSkalaLabel(skala),
      };
    })
    .filter((s) => s.skala > 0);

  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(tanggalKonsultasi);

  return (
    <article
      aria-label="Laporan Hasil Skrining Kesehatan Mental"
      className="hidden bg-white text-[#17251D] print:block"
    >
      {/* Kop Sistem */}
      <header className="flex items-start justify-between border-b-2 border-[#26352B] pb-4">
        <div>
          <p className="text-[10px] font-bold tracking-widest text-[#064E3B] uppercase">
            MindCare · Sistem Pakar Kesehatan Mental
          </p>
          <h1 className="mt-1 text-xl font-extrabold text-[#26352B]">
            Laporan Hasil Skrining Mandiri
          </h1>
          <p className="mt-0.5 text-xs text-[#526458]">
            Metode Inferensi: Certainty Factor (Shortliffe &amp; Buchanan)
          </p>
        </div>

        <div className="text-right text-xs text-[#526458]">
          <p className="font-bold text-[#26352B]">Tanggal Skrining</p>
          <p>{formattedDate}</p>
          <p className="mt-0.5 text-[11px]">
            Gejala Aktif: {activeSymptoms.length} / {gejalaList.length}
          </p>
        </div>
      </header>

      {/* Biodata Pasien / Pengguna */}
      <section className="mt-4 rounded-xl border border-[#26352B]/20 p-3.5">
        <h2 className="mb-2 text-xs font-extrabold tracking-wide text-[#26352B] uppercase">
          Identitas Pengguna
        </h2>
        <div className="grid grid-cols-3 gap-4 text-xs">
          <div>
            <span className="block text-[#657269]">Nama Inisial</span>
            <span className="font-bold text-[#26352B]">
              {biodata.namaInisial || '-'}
            </span>
          </div>
          <div>
            <span className="block text-[#657269]">Usia</span>
            <span className="font-bold text-[#26352B]">
              {biodata.usia ? `${biodata.usia} tahun` : '-'}
            </span>
          </div>
          <div>
            <span className="block text-[#657269]">Jenis Kelamin</span>
            <span className="font-bold text-[#26352B]">
              {biodata.jenisKelamin || '-'}
            </span>
          </div>
        </div>
      </section>

      {/* Ringkasan Hasil Utama */}
      <section className="mt-4 rounded-xl border border-[#26352B]/25 bg-[#E5F3E8]/50 p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-wide text-[#526458] uppercase">
              {!hasEvidence
                ? 'Status Evidence Skrining'
                : hasil.isSehat
                  ? 'Status Kondisi Mental'
                  : 'Indikasi Gangguan Dominan'}
            </p>
            <p className="mt-0.5 text-lg font-extrabold text-[#26352B]">
              {!hasEvidence
                ? 'Tidak Ada Evidence Pendukung (Tidak Ada Hipotesis Utama)'
                : hasil.isSehat
                  ? `Indikasi Rendah (${dominantKategori.id})`
                  : `${dominant.nama} — ${dominantKategori.label} (${dominantKategori.id})`}
            </p>
          </div>
          <div className="text-right">
            <span className="block text-[11px] font-semibold text-[#526458]">
              Tingkat Keyakinan
            </span>
            <span className="text-2xl font-black text-[#26352B]">
              {dominantPersentase.toFixed(1)}%
            </span>
            <span className="block font-mono text-[10px] text-[#526458]">
              CF = {dominantCfAkhir.toFixed(4)}
            </span>
          </div>
        </div>
      </section>

      {/* Skor Persentase 3 Kondisi */}
      <section className="mt-4 break-inside-avoid">
        <h2 className="mb-2 text-xs font-extrabold tracking-wide text-[#26352B] uppercase">
          Perbandingan 3 Kondisi (Certainty Factor)
        </h2>
        <table className="w-full border-collapse border border-[#26352B]/20 text-xs">
          <thead>
            <tr className="bg-[#E5F3E8]/70 text-left text-[#26352B]">
              <th className="border border-[#26352B]/20 px-3 py-2 font-bold">
                Kode
              </th>
              <th className="border border-[#26352B]/20 px-3 py-2 font-bold">
                Kondisi
              </th>
              <th className="border border-[#26352B]/20 px-3 py-2 font-bold">
                Kategori
              </th>
              <th className="border border-[#26352B]/20 px-3 py-2 text-right font-bold">
                CF Akhir
              </th>
              <th className="border border-[#26352B]/20 px-3 py-2 text-right font-bold">
                Persentase
              </th>
            </tr>
          </thead>
          <tbody>
            {hasil.semuaHasil.map((item) => {
              const theme = DISORDER_THEME[item.penyakitId];
              return (
                <tr key={item.penyakitId}>
                  <td className="border border-[#26352B]/20 px-3 py-2 font-mono font-bold">
                    {item.penyakitId}
                  </td>
                  <td className="border border-[#26352B]/20 px-3 py-2 font-semibold">
                    <span
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: theme.color }}
                    />
                    {item.nama}
                  </td>
                  <td className="border border-[#26352B]/20 px-3 py-2">
                    {item.kategori.id} ({item.kategori.label})
                  </td>
                  <td className="border border-[#26352B]/20 px-3 py-2 text-right font-mono">
                    {item.cfAkhir.toFixed(4)}
                  </td>
                  <td className="border border-[#26352B]/20 px-3 py-2 text-right font-bold">
                    {item.persentase.toFixed(1)}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Rincian Gejala Aktif */}
      <section className="mt-4">
        <h2 className="mb-2 text-xs font-extrabold tracking-wide text-[#26352B] uppercase">
          Rincian Gejala Aktif yang Dilaporkan ({activeSymptoms.length})
        </h2>
        {activeSymptoms.length === 0 ? (
          <p className="rounded-lg border border-[#26352B]/15 px-3 py-2.5 text-xs text-[#526458]">
            Tidak ada gejala yang dirasakan (seluruh {gejalaList.length}{' '}
            pertanyaan dijawab Tidak Pernah / 0).
          </p>
        ) : (
          <table className="w-full border-collapse border border-[#26352B]/20 text-xs">
            <thead>
              <tr className="bg-[#E5F3E8]/70 text-left text-[#26352B]">
                <th className="border border-[#26352B]/20 px-3 py-1.5 font-bold">
                  Kode
                </th>
                <th className="border border-[#26352B]/20 px-3 py-1.5 font-bold">
                  Gejala
                </th>
                <th className="border border-[#26352B]/20 px-3 py-1.5 font-bold">
                  Frekuensi
                </th>
                <th className="border border-[#26352B]/20 px-3 py-1.5 text-right font-bold">
                  Bobot User
                </th>
              </tr>
            </thead>
            <tbody>
              {activeSymptoms.map((s) => (
                <tr key={s.id} className="break-inside-avoid">
                  <td className="border border-[#26352B]/20 px-3 py-1.5 font-mono font-bold">
                    {s.id}
                  </td>
                  <td className="border border-[#26352B]/20 px-3 py-1.5">
                    {s.nama}
                  </td>
                  <td className="border border-[#26352B]/20 px-3 py-1.5 font-medium">
                    {s.label}
                  </td>
                  <td className="border border-[#26352B]/20 px-3 py-1.5 text-right font-mono">
                    {s.skala.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Saran Penanganan */}
      <section className="mt-4 break-inside-avoid rounded-xl border border-[#26352B]/20 p-3.5">
        <h2 className="mb-2 text-xs font-extrabold tracking-wide text-[#26352B] uppercase">
          {!hasEvidence
            ? 'Catatan Skrining (Tidak Ada Evidence Pendukung)'
            : `Saran Penanganan (${dominantKategori.id} · ${dominantKategori.label})`}
        </h2>
        {hasEvidence && dominantKategori.id === 'K3' && (
          <p className="mb-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900">
            PERINGATAN DARURAT KLINIS: Segera konsultasikan kondisi ini dengan
            psikiater/psikolog klinis atau hubungi Layanan Konseling SEJIWA 119
            (ext. 8) / Halo Kemenkes 1500-567 jika membutuhkan bantuan segera.
          </p>
        )}
        <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[#26352B]">
          {dominantSolusi.map((saran) => (
            <li key={saran}>{saran}</li>
          ))}
        </ol>
      </section>

      {/* Disclaimer Medis */}
      <footer className="mt-5 break-inside-avoid border-t border-[#26352B]/20 pt-3 text-[11px] leading-relaxed text-[#526458]">
        <p>
          <strong className="text-[#26352B]">Disclaimer Medis:</strong> Laporan
          ini dihasilkan secara otomatis oleh sistem pakar MindCare sebagai
          sarana skrining awal dan edukasi kesehatan mental. Hasil perhitungan
          Certainty Factor bukan merupakan diagnosis medis resmi dan tidak
          menggantikan pemeriksaan langsung oleh psikolog, psikiater, atau
          tenaga profesional kesehatan mental berlisensi.
        </p>
      </footer>
    </article>
  );
}
