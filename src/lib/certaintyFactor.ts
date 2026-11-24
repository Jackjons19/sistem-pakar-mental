// =============================================================================
// certaintyFactor.ts
// Engine inferensi Certainty Factor untuk diagnosis gangguan kesehatan mental
// Metode: Shortliffe & Buchanan (1975) — CF_combine = CF_old + CF_new*(1-CF_old)
// =============================================================================

// ---------------------------------------------------------------------------
// TYPES
// ---------------------------------------------------------------------------

export type PenyakitId = "P01" | "P02" | "P03";
export type KategoriId = "K0" | "K1" | "K2" | "K3";
export type SkalaUser = 0.0 | 0.33 | 0.67 | 1.0;

export interface GejalaInput {
  readonly gejalaId: string;
  readonly skalaUser: SkalaUser;
}

export interface RuleCF {
  readonly gejalaId: string;
  readonly penyakitId: PenyakitId;
  readonly cfPakar: number;
}

export interface LangkahKombinasi {
  readonly gejalaId: string;
  readonly cfPakar: number;
  readonly skalaUser: SkalaUser;
  readonly cfUser: number;
  readonly cfLama: number;
  readonly cfBaru: number;
}

export interface HasilDiagnosis {
  readonly penyakitId: PenyakitId;
  readonly namaPenyakit: string;
  readonly cfAkhir: number;
  readonly persentase: number;
  readonly kategori: KategoriId;
  readonly namaKategori: string;
  readonly solusi: readonly string[];
  readonly langkahPerhitungan: readonly LangkahKombinasi[];
}

export interface HasilProses {
  readonly diagnosa: readonly HasilDiagnosis[];
  readonly isSehat: boolean;
}

// ---------------------------------------------------------------------------
// BASIS PENGETAHUAN — PENYAKIT
// ---------------------------------------------------------------------------

export const PENYAKIT: Readonly<Record<PenyakitId, string>> = {
  P01: "Depresi",
  P02: "Kecemasan (Anxiety)",
  P03: "Stres",
} as const;

// ---------------------------------------------------------------------------
// BASIS PENGETAHUAN — GEJALA (21 gejala)
// ---------------------------------------------------------------------------

export const GEJALA: Readonly<Record<string, string>> = {
  G01: "Merasa sedih atau kosong hampir setiap hari",
  G02: "Kehilangan minat atau kesenangan pada aktivitas yang biasa dinikmati",
  G03: "Perubahan berat badan atau nafsu makan yang signifikan",
  G04: "Gangguan tidur (insomnia atau tidur berlebihan)",
  G05: "Mudah lelah atau kehilangan energi",
  G06: "Merasa tidak berharga atau bersalah secara berlebihan",
  G07: "Sulit berkonsentrasi atau membuat keputusan",
  G08: "Pikiran tentang kematian atau menyakiti diri sendiri",
  G09: "Merasa cemas atau khawatir berlebihan hampir setiap hari",
  G10: "Sulit mengendalikan rasa khawatir",
  G11: "Mudah gelisah, tegang, atau merasa di ujung tanduk",
  G12: "Mudah lelah akibat kecemasan",
  G13: "Ketegangan otot akibat kecemasan",
  G14: "Gangguan tidur akibat kecemasan",
  G15: "Jantung berdebar atau napas pendek saat cemas",
  G16: "Mudah marah atau frustrasi",
  G17: "Merasa kewalahan dengan tanggung jawab atau tugas",
  G18: "Sulit berkonsentrasi akibat tekanan",
  G19: "Sakit kepala atau ketegangan fisik akibat tekanan",
  G20: "Perubahan kebiasaan makan akibat stres",
  G21: "Menarik diri dari interaksi sosial",
} as const;

// ---------------------------------------------------------------------------
// BASIS PENGETAHUAN — ATURAN CF PAKAR (53 aturan)
// ---------------------------------------------------------------------------

export const CF_RULES: readonly RuleCF[] = [
  // Depresi (P01)
  { gejalaId: "G01", penyakitId: "P01", cfPakar: 0.80 },
  { gejalaId: "G02", penyakitId: "P01", cfPakar: 0.80 },
  { gejalaId: "G03", penyakitId: "P01", cfPakar: 0.60 },
  { gejalaId: "G04", penyakitId: "P01", cfPakar: 0.60 },
  { gejalaId: "G05", penyakitId: "P01", cfPakar: 0.60 },
  { gejalaId: "G06", penyakitId: "P01", cfPakar: 0.80 },
  { gejalaId: "G07", penyakitId: "P01", cfPakar: 0.60 },
  { gejalaId: "G08", penyakitId: "P01", cfPakar: 0.90 },
  { gejalaId: "G21", penyakitId: "P01", cfPakar: 0.50 },
  { gejalaId: "G01", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G04", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G05", penyakitId: "P03", cfPakar: 0.40 },

  // Kecemasan (P02)
  { gejalaId: "G09", penyakitId: "P02", cfPakar: 0.80 },
  { gejalaId: "G10", penyakitId: "P02", cfPakar: 0.80 },
  { gejalaId: "G11", penyakitId: "P02", cfPakar: 0.70 },
  { gejalaId: "G12", penyakitId: "P02", cfPakar: 0.60 },
  { gejalaId: "G13", penyakitId: "P02", cfPakar: 0.60 },
  { gejalaId: "G14", penyakitId: "P02", cfPakar: 0.60 },
  { gejalaId: "G15", penyakitId: "P02", cfPakar: 0.70 },
  { gejalaId: "G07", penyakitId: "P02", cfPakar: 0.50 },
  { gejalaId: "G21", penyakitId: "P02", cfPakar: 0.40 },
  { gejalaId: "G11", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G14", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G15", penyakitId: "P03", cfPakar: 0.30 },

  // Stres (P03)
  { gejalaId: "G16", penyakitId: "P03", cfPakar: 0.80 },
  { gejalaId: "G17", penyakitId: "P03", cfPakar: 0.80 },
  { gejalaId: "G18", penyakitId: "P03", cfPakar: 0.70 },
  { gejalaId: "G19", penyakitId: "P03", cfPakar: 0.70 },
  { gejalaId: "G20", penyakitId: "P03", cfPakar: 0.60 },
  { gejalaId: "G21", penyakitId: "P03", cfPakar: 0.60 },
  { gejalaId: "G05", penyakitId: "P03", cfPakar: 0.50 },
  { gejalaId: "G07", penyakitId: "P03", cfPakar: 0.50 },
  { gejalaId: "G04", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G16", penyakitId: "P01", cfPakar: 0.40 },
  { gejalaId: "G17", penyakitId: "P01", cfPakar: 0.40 },
  { gejalaId: "G18", penyakitId: "P01", cfPakar: 0.50 },
  { gejalaId: "G16", penyakitId: "P02", cfPakar: 0.40 },
  { gejalaId: "G17", penyakitId: "P02", cfPakar: 0.40 },
  { gejalaId: "G18", penyakitId: "P02", cfPakar: 0.40 },
  { gejalaId: "G19", penyakitId: "P02", cfPakar: 0.30 },
  { gejalaId: "G20", penyakitId: "P02", cfPakar: 0.30 },
  { gejalaId: "G09", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G10", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G12", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G03", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G03", penyakitId: "P02", cfPakar: 0.30 },
  { gejalaId: "G06", penyakitId: "P03", cfPakar: 0.30 },
  { gejalaId: "G08", penyakitId: "P02", cfPakar: 0.30 },
  { gejalaId: "G08", penyakitId: "P03", cfPakar: 0.30 },
  { gejalaId: "G13", penyakitId: "P03", cfPakar: 0.40 },
  { gejalaId: "G02", penyakitId: "P02", cfPakar: 0.30 },
  { gejalaId: "G02", penyakitId: "P03", cfPakar: 0.30 },
  { gejalaId: "G06", penyakitId: "P02", cfPakar: 0.30 },
] as const;

// ---------------------------------------------------------------------------
// BASIS PENGETAHUAN — KATEGORI KEPARAHAN
// ---------------------------------------------------------------------------

export const KATEGORI: Readonly<Record<KategoriId, {
  readonly nama: string;
  readonly min: number;
  readonly max: number;
  readonly solusi: readonly string[];
}>> = {
  K0: {
    nama: "Sehat / Normal",
    min: 0,
    max: 25,
    solusi: [
      "Pertahankan gaya hidup sehat: tidur cukup, olahraga rutin, dan pola makan bergizi.",
      "Jaga hubungan sosial yang positif dengan keluarga dan teman.",
      "Lakukan aktivitas yang menyenangkan dan menjaga keseimbangan hidup.",
    ],
  },
  K1: {
    nama: "Ringan",
    min: 26,
    max: 50,
    solusi: [
      "Terapkan teknik relaksasi seperti pernapasan dalam atau meditasi ringan.",
      "Jaga jadwal tidur yang teratur dan hindari begadang.",
      "Bicarakan perasaan Anda kepada orang yang dipercaya.",
      "Kurangi konsumsi kafein dan perhatikan pola makan.",
    ],
  },
  K2: {
    nama: "Sedang",
    min: 51,
    max: 75,
    solusi: [
      "Konsultasikan kondisi Anda dengan konselor atau psikolog kampus.",
      "Ikuti program manajemen stres atau kelas kesejahteraan mental.",
      "Batasi paparan terhadap sumber tekanan yang dapat dihindari.",
      "Rutin berolahraga minimal 30 menit per hari.",
      "Pertimbangkan bergabung dengan kelompok dukungan sebaya.",
    ],
  },
  K3: {
    nama: "Berat",
    min: 76,
    max: 100,
    solusi: [
      "Segera temui psikiater atau psikolog klinis untuk evaluasi profesional.",
      "Ikuti rencana perawatan yang direkomendasikan oleh profesional kesehatan.",
      "Jangan hadapi ini sendirian — libatkan keluarga atau orang terdekat.",
      "Jika ada pikiran menyakiti diri sendiri, hubungi hotline kesehatan mental segera.",
      "Patuhi jadwal terapi dan/atau pengobatan yang diberikan.",
    ],
  },
} as const;

// ---------------------------------------------------------------------------
// SKALA PILIHAN PENGGUNA
// ---------------------------------------------------------------------------

export const SKALA_PILIHAN: ReadonlyArray<{ nilai: SkalaUser; label: string }> = [
  { nilai: 0.0,  label: "Tidak Pernah" },
  { nilai: 0.33, label: "Kadang-Kadang" },
  { nilai: 0.67, label: "Lumayan Sering" },
  { nilai: 1.0,  label: "Sering Sekali" },
] as const;

// ---------------------------------------------------------------------------
// HELPERS — INDEX RULES PER PENYAKIT (O(1) lookup)
// ---------------------------------------------------------------------------

const ruleIndex: Map<PenyakitId, Map<string, number>> = new Map();

for (const rule of CF_RULES) {
  if (!ruleIndex.has(rule.penyakitId)) {
    ruleIndex.set(rule.penyakitId, new Map());
  }
  ruleIndex.get(rule.penyakitId)!.set(rule.gejalaId, rule.cfPakar);
}

// ---------------------------------------------------------------------------
// FUNGSI UTAMA
// ---------------------------------------------------------------------------

/** Membulatkan angka ke n desimal menggunakan epsilon correction. */
export function roundDecimals(value: number, decimals = 4): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Menggabungkan dua nilai CF menggunakan rumus Shortliffe & Buchanan:
 * CF_combine = CF_old + CF_new × (1 − CF_old)
 */
export function combineCF(cfLama: number, cfBaru: number): number {
  return roundDecimals(cfLama + cfBaru * (1 - cfLama));
}

/**
 * Mengklasifikasikan tingkat keparahan berdasarkan persentase CF akhir.
 * K0: 0–25% | K1: 26–50% | K2: 51–75% | K3: 76–100%
 */
export function classifySeverity(persentase: number): KategoriId {
  if (persentase <= 25) return "K0";
  if (persentase <= 50) return "K1";
  if (persentase <= 75) return "K2";
  return "K3";
}

/**
 * Menjalankan proses diagnosis Certainty Factor secara lengkap.
 *
 * @param inputGejala - Array gejala yang dipilih pengguna beserta skalanya.
 * @returns HasilProses berisi semua hasil diagnosis yang diurutkan dari CF tertinggi.
 *
 * Alur per penyakit:
 * 1. Hitung CF_user = CF_pakar × skala_user untuk setiap gejala yang cocok.
 * 2. Gabungkan semua CF_user secara iteratif: CF_combine = CF_old + CF_new × (1 − CF_old).
 * 3. Konversi ke persentase (×100), klasifikasikan kategori, ambil solusi.
 */
export function prosesDiagnosisCF(inputGejala: readonly GejalaInput[]): HasilProses {
  // Buat Map untuk lookup cepat skala user O(1)
  const skalaMap = new Map<string, SkalaUser>(
    inputGejala.map((g) => [g.gejalaId, g.skalaUser])
  );

  const penyakitIds: readonly PenyakitId[] = ["P01", "P02", "P03"];

  const diagnosa: HasilDiagnosis[] = penyakitIds.map((penyakitId) => {
    const rulesForPenyakit = ruleIndex.get(penyakitId);
    const langkahPerhitungan: LangkahKombinasi[] = [];
    let cfAkhir = 0;

    if (rulesForPenyakit) {
      for (const [gejalaId, cfPakar] of rulesForPenyakit) {
        const skalaUser = skalaMap.get(gejalaId);
        if (skalaUser === undefined || skalaUser === 0) continue;

        const cfUser = roundDecimals(cfPakar * skalaUser);
        const cfLama = cfAkhir;
        cfAkhir = combineCF(cfAkhir, cfUser);

        langkahPerhitungan.push({
          gejalaId,
          cfPakar,
          skalaUser,
          cfUser,
          cfLama,
          cfBaru: cfAkhir,
        });
      }
    }

    const persentase = roundDecimals(cfAkhir * 100, 2);
    const kategoriId = classifySeverity(persentase);
    const kategoriData = KATEGORI[kategoriId];

    return {
      penyakitId,
      namaPenyakit: PENYAKIT[penyakitId],
      cfAkhir: roundDecimals(cfAkhir),
      persentase,
      kategori: kategoriId,
      namaKategori: kategoriData.nama,
      solusi: kategoriData.solusi,
      langkahPerhitungan,
    };
  });

  // Urutkan dari persentase tertinggi ke terendah
  diagnosa.sort((a, b) => b.persentase - a.persentase);

  // isSehat = true jika semua penyakit masuk kategori K0
  const isSehat = diagnosa.every((d) => d.kategori === "K0");

  return { diagnosa, isSehat };
}
