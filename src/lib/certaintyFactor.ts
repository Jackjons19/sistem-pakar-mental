export type PenyakitId = 'P01' | 'P02' | 'P03';
export type KategoriId = 'K0' | 'K1' | 'K2' | 'K3';
export type SkalaUser = 0.0 | 0.33 | 0.67 | 1.0;

export interface GejalaInput {
  gejalaId: string;
  cfUser: number;
}

export interface RuleCF {
  readonly penyakitId: PenyakitId;
  readonly gejalaId: string;
  readonly cfPakar: number;
}

export interface RuleCFInput {
  readonly penyakitId: string;
  readonly gejalaId: string;
  readonly cfPakar: number;
}

export interface PenyakitInfo {
  readonly id: PenyakitId;
  readonly nama: string;
  readonly istilahMedis: string;
  readonly deskripsi: string;
}

export interface GejalaInfo {
  readonly id: string;
  readonly nama: string;
  readonly pertanyaan: string;
  readonly targetPenyakit: readonly PenyakitId[];
}

export interface KategoriInfo {
  readonly id: KategoriId;
  readonly label: string;
  readonly rentang: string;
  readonly min: number;
  readonly max: number;
  readonly status: string;
  readonly deskripsi: string;
  readonly rekomendasi: readonly string[];
}

export interface GejalaDetail {
  gejalaId: string;
  nama: string;
  cfUser: number;
  cfPakar: number;
  cfGejala: number;
}

export interface LangkahKombinasi {
  step: number;
  gejalaId: string;
  cfOld: number;
  cfNew: number;
  formula: string;
  cfResult: number;
}

export interface HasilDiagnosisPenyakit {
  penyakitId: PenyakitId;
  nama: string;
  istilahMedis: string;
  cfAkhir: number;
  persentase: number;
  kategori: KategoriInfo;
  gejalaTerpilih: GejalaDetail[];
  langkahPerhitungan: LangkahKombinasi[];
  solusi: string[];
}

export interface UserEvidenceTraceItem {
  gejalaId: string;
  nama: string;
  cfUser: number;
  answered: boolean;
  isActive: boolean;
}

export interface RuleMatchingTraceItem {
  ruleId: string;
  hypothesisId: PenyakitId;
  gejalaId: string;
  cfRule: number;
  cfUser: number;
  answered: boolean;
  matched: boolean;
  reason: 'MATCHED' | 'ZERO_EVIDENCE' | 'UNANSWERED';
}

export interface CfEvidenceTraceItem {
  ruleId: string;
  hypothesisId: PenyakitId;
  gejalaId: string;
  premiseType: 'SINGLE_PREMISE';
  cfUser: number;
  cfEvidence: number;
  formula: string;
}

export interface ApplyRuleTraceItem {
  ruleId: string;
  hypothesisId: PenyakitId;
  gejalaId: string;
  cfEvidence: number;
  cfRule: number;
  cfHypothesis: number;
  formula: string;
}

export interface CombineIterationTrace {
  step: number;
  ruleId: string;
  gejalaId: string;
  cfOld: number;
  cfNew: number;
  formula: string;
  cfResult: number;
}

export interface HypothesisCombineTrace {
  hypothesisId: PenyakitId;
  nama: string;
  matchedRuleCount: number;
  iterations: CombineIterationTrace[];
  cfFinal: number;
}

export interface ConclusionHypothesisSummary {
  hypothesisId: PenyakitId;
  nama: string;
  cfFinal: number;
  persentase: number;
  kategoriId: KategoriId;
  kategoriLabel: string;
  matchedRuleCount: number;
}

export interface ConclusionTrace {
  hasSupportingEvidence: boolean;
  status: 'NO_EVIDENCE' | 'WITH_EVIDENCE';
  primaryHypothesisId: PenyakitId | null;
  primaryHypothesisName: string | null;
  summary: string;
  disclaimer: string;
  hypotheses: ConclusionHypothesisSummary[];
}

export interface CalculationTraceCF {
  modelMeta: {
    inferenceMode: 'SINGLE_PREMISE';
    precision: 'IEEE_754_FULL';
    totalSymptoms: number;
    totalHypotheses: number;
    totalRules: number;
  };
  stage1UserEvidence: UserEvidenceTraceItem[];
  stage2RuleMatching: RuleMatchingTraceItem[];
  stage3CfEvidence: CfEvidenceTraceItem[];
  stage4ApplyRule: ApplyRuleTraceItem[];
  stage5CombineByHypothesis: Record<PenyakitId, HypothesisCombineTrace>;
  stage6Conclusion: ConclusionTrace;
}

export interface HasilDiagnosis {
  penyakitUtama: HasilDiagnosisPenyakit | null;
  semuaHasil: HasilDiagnosisPenyakit[];
  isSehat: boolean;
  hasSupportingEvidence: boolean;
  totalGejalaAktif: number;
  timestamp: string;
  trace: CalculationTraceCF;
}

export const PENYAKIT: Record<PenyakitId, PenyakitInfo> = {
  P01: {
    id: 'P01',
    nama: 'Depresi Akademik',
    istilahMedis: 'Major Depressive Disorder (Academic Context)',
    deskripsi: 'Penurunan suasana hati menetap, anhedonia (hilang minat), pesimisme kognitif, dan keputusasaan menghadapi studi.',
  },
  P02: {
    id: 'P02',
    nama: 'Kecemasan Akademik (Anxiety)',
    istilahMedis: 'Generalized Anxiety Disorder (Academic Context)',
    deskripsi: 'Kekhawatiran berlebihan dan kecemasan antisipatoris disertai gejala otonom (tremor, takikardia, hiperventilasi).',
  },
  P03: {
    id: 'P03',
    nama: 'Stres Akademik',
    istilahMedis: 'Academic Distress & Burnout Syndrome',
    deskripsi: 'Reaksi fisik dan mental akibat beban kerja, tuntutan deadline, serta konflik peran yang melampaui kapasitas adaptasi.',
  },
};

export const GEJALA: Record<string, GejalaInfo> = {
  G01: { id: 'G01', nama: 'Sering Marah', pertanyaan: 'Apakah akhir-akhir ini emosimu mudah meledak atau cepat marah karena hal kecil?', targetPenyakit: ['P01', 'P03'] },
  G02: { id: 'G02', nama: 'Mulut Kering', pertanyaan: 'Apakah mulut atau tenggorokanmu terasa kering saat menghadapi situasi tegang?', targetPenyakit: ['P02'] },
  G03: { id: 'G03', nama: 'Hilang Rasa Senang', pertanyaan: 'Apakah kamu sulit merasakan kepuasan, kegembiraan, atau kesenangan pada aktivitas sehari-hari?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G04: { id: 'G04', nama: 'Susah Bernapas', pertanyaan: 'Apakah napasmu terasa pendek atau sesak saat merasa cemas tanpa beban fisik berat?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G05: { id: 'G05', nama: 'Badan Lemas', pertanyaan: 'Apakah tubuhmu terasa lemas dan kehilangan tenaga untuk memulai tugas atau kuliah?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G06: { id: 'G06', nama: 'Reaksi Berlebihan', pertanyaan: 'Apakah kamu cenderung panik atau bereaksi berlebihan terhadap hambatan kecil?', targetPenyakit: ['P01', 'P03'] },
  G07: { id: 'G07', nama: 'Tubuh Gemetar', pertanyaan: 'Apakah tangan atau bagian tubuhmu gemetar saat berada dalam situasi menekan?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G08: { id: 'G08', nama: 'Energi Cepat Habis', pertanyaan: 'Apakah energimu langsung drop begitu rasa khawatir atau cemas mulai muncul?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G09: { id: 'G09', nama: 'Takut Panik di Depan Umum', pertanyaan: 'Apakah kamu sangat cemas akan mengalami serangan panik atau mempermalukan diri saat tampil di depan kelas?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G10: { id: 'G10', nama: 'Masa Depan Suram', pertanyaan: 'Apakah kamu merasa masa depanmu gelap dan tidak ada harapan baik yang bisa dicapai?', targetPenyakit: ['P01', 'P03'] },
  G11: { id: 'G11', nama: 'Gelisah & Resah', pertanyaan: 'Apakah kamu merasa gelisah terus-menerus dan sulit duduk diam dengan tenang?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G12: { id: 'G12', nama: 'Sulit Bersantai', pertanyaan: 'Apakah pikiranmu terus tegang hingga sangat sulit untuk rileks atau beristirahat?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G13: { id: 'G13', nama: 'Sedih & Tertekan', pertanyaan: 'Apakah kamu merasa murung, sedih mendalam, dan tertekan secara berkepanjangan?', targetPenyakit: ['P01', 'P03'] },
  G14: { id: 'G14', nama: 'Tidak Sabaran', pertanyaan: 'Apakah kamu mudah jengkel atau tidak sabar menghadapi antrean atau revisi dosen?', targetPenyakit: ['P01', 'P03'] },
  G15: { id: 'G15', nama: 'Hampir Panik Luar Biasa', pertanyaan: 'Apakah kamu pernah merasakan dorongan panik yang sangat hebat tanpa sebab objektif?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G16: { id: 'G16', nama: 'Hilang Antusiasme', pertanyaan: 'Apakah kamu kehilangan motivasi terhadap perkuliahan atau hobi yang biasa kamu nikmati?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G17: { id: 'G17', nama: 'Merasa Tidak Berharga', pertanyaan: 'Apakah kamu merasa dirimu gagal, tidak berguna, atau hanya menjadi beban bagi orang lain?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G18: { id: 'G18', nama: 'Mudah Tersinggung', pertanyaan: 'Apakah kamu merasa sangat sensitif dan mudah tersinggung oleh komentar teman?', targetPenyakit: ['P01', 'P03'] },
  G19: { id: 'G19', nama: 'Jantung Berdebar', pertanyaan: 'Apakah detak jantungmu berpacu cepat padahal sedang tidak melakukan aktivitas fisik?', targetPenyakit: ['P02', 'P03'] },
  G20: { id: 'G20', nama: 'Takut Tanpa Alasan', pertanyaan: 'Apakah kamu sering didera rasa takut yang mengambang tanpa alasan yang jelas?', targetPenyakit: ['P01', 'P02', 'P03'] },
  G21: { id: 'G21', nama: 'Hidup Terasa Sia-sia', pertanyaan: 'Apakah pernah terlintas dalam pikiran bahwa hidupmu tidak lagi memiliki arti?', targetPenyakit: ['P01', 'P03'] },
};

export const CF_RULES: readonly RuleCF[] = [
  { penyakitId: 'P01', gejalaId: 'G01', cfPakar: 0.50 },
  { penyakitId: 'P03', gejalaId: 'G01', cfPakar: 0.40 },
  { penyakitId: 'P02', gejalaId: 'G02', cfPakar: 0.60 },
  { penyakitId: 'P01', gejalaId: 'G03', cfPakar: 0.60 },
  { penyakitId: 'P02', gejalaId: 'G03', cfPakar: 0.30 },
  { penyakitId: 'P03', gejalaId: 'G03', cfPakar: 0.30 },
  { penyakitId: 'P01', gejalaId: 'G04', cfPakar: 0.10 },
  { penyakitId: 'P02', gejalaId: 'G04', cfPakar: 0.70 },
  { penyakitId: 'P03', gejalaId: 'G04', cfPakar: 0.20 },
  { penyakitId: 'P01', gejalaId: 'G05', cfPakar: 0.60 },
  { penyakitId: 'P02', gejalaId: 'G05', cfPakar: 0.20 },
  { penyakitId: 'P03', gejalaId: 'G05', cfPakar: 0.60 },
  { penyakitId: 'P01', gejalaId: 'G06', cfPakar: 0.20 },
  { penyakitId: 'P03', gejalaId: 'G06', cfPakar: 0.60 },
  { penyakitId: 'P01', gejalaId: 'G07', cfPakar: 0.10 },
  { penyakitId: 'P02', gejalaId: 'G07', cfPakar: 0.70 },
  { penyakitId: 'P03', gejalaId: 'G07', cfPakar: 0.30 },
  { penyakitId: 'P01', gejalaId: 'G08', cfPakar: 0.10 },
  { penyakitId: 'P02', gejalaId: 'G08', cfPakar: 0.70 },
  { penyakitId: 'P03', gejalaId: 'G08', cfPakar: 0.40 },
  { penyakitId: 'P01', gejalaId: 'G09', cfPakar: 0.10 },
  { penyakitId: 'P02', gejalaId: 'G09', cfPakar: 0.70 },
  { penyakitId: 'P03', gejalaId: 'G09', cfPakar: 0.30 },
  { penyakitId: 'P01', gejalaId: 'G10', cfPakar: 0.90 },
  { penyakitId: 'P03', gejalaId: 'G10', cfPakar: 0.50 },
  { penyakitId: 'P01', gejalaId: 'G11', cfPakar: 0.50 },
  { penyakitId: 'P02', gejalaId: 'G11', cfPakar: 0.80 },
  { penyakitId: 'P03', gejalaId: 'G11', cfPakar: 0.60 },
  { penyakitId: 'P01', gejalaId: 'G12', cfPakar: 0.30 },
  { penyakitId: 'P02', gejalaId: 'G12', cfPakar: 0.50 },
  { penyakitId: 'P03', gejalaId: 'G12', cfPakar: 0.80 },
  { penyakitId: 'P01', gejalaId: 'G13', cfPakar: 0.80 },
  { penyakitId: 'P03', gejalaId: 'G13', cfPakar: 0.40 },
  { penyakitId: 'P01', gejalaId: 'G14', cfPakar: 0.20 },
  { penyakitId: 'P03', gejalaId: 'G14', cfPakar: 0.70 },
  { penyakitId: 'P01', gejalaId: 'G15', cfPakar: 0.30 },
  { penyakitId: 'P02', gejalaId: 'G15', cfPakar: 0.80 },
  { penyakitId: 'P03', gejalaId: 'G15', cfPakar: 0.30 },
  { penyakitId: 'P01', gejalaId: 'G16', cfPakar: 0.80 },
  { penyakitId: 'P02', gejalaId: 'G16', cfPakar: 0.30 },
  { penyakitId: 'P03', gejalaId: 'G16', cfPakar: 0.30 },
  { penyakitId: 'P01', gejalaId: 'G17', cfPakar: 0.80 },
  { penyakitId: 'P02', gejalaId: 'G17', cfPakar: 0.20 },
  { penyakitId: 'P03', gejalaId: 'G17', cfPakar: 0.30 },
  { penyakitId: 'P01', gejalaId: 'G18', cfPakar: 0.40 },
  { penyakitId: 'P03', gejalaId: 'G18', cfPakar: 0.60 },
  { penyakitId: 'P02', gejalaId: 'G19', cfPakar: 0.70 },
  { penyakitId: 'P03', gejalaId: 'G19', cfPakar: 0.30 },
  { penyakitId: 'P01', gejalaId: 'G20', cfPakar: 0.20 },
  { penyakitId: 'P02', gejalaId: 'G20', cfPakar: 0.70 },
  { penyakitId: 'P03', gejalaId: 'G20', cfPakar: 0.40 },
  { penyakitId: 'P01', gejalaId: 'G21', cfPakar: 0.90 },
  { penyakitId: 'P03', gejalaId: 'G21', cfPakar: 0.40 },
] as const;

export const KATEGORI: Record<KategoriId, KategoriInfo> = {
  K0: {
    id: 'K0',
    label: 'Sehat / Normal',
    rentang: '0% - 25%',
    min: 0,
    max: 25.0,
    status: 'Kondisi Mental Prima & Stabil',
    deskripsi: 'Indikasi gejala berada pada ambang dinamika normal perkuliahan. Tidak ditemukan pola disfungsi afektif yang signifikan.',
    rekomendasi: [
      'Pertahankan ritme studi dan jadwal tidur teratur 7-8 jam per hari.',
      'Jaga keseimbangan antara kegiatan akademik, ibadah, dan relaksasi pribadi.',
      'Pertahankan jejaring sosial suportif dengan sesama rekan mahasiswa.',
    ],
  },
  K1: {
    id: 'K1',
    label: 'Indikasi Ringan',
    rentang: '26% - 50%',
    min: 25.01,
    max: 50.0,
    status: 'Kelelahan / Stres Adaptif Ringan',
    deskripsi: 'Mulai timbul kelelahan kognitif atau kecemasan temporer akibat beban tugas, namun fungsi adaptif harian masih terkendali.',
    rekomendasi: [
      'Gunakan teknik Pomodoro (25 menit fokus, 5 menit jeda) untuk memecah beban tugas.',
      'Hindari kebiasaan begadang menjelang deadline demi menjaga stabilitas konsentrasi.',
      'Luangkan waktu olahraga aerobik ringan 20 menit untuk memicu pelepasan endorfin.',
    ],
  },
  K2: {
    id: 'K2',
    label: 'Indikasi Sedang',
    rentang: '51% - 75%',
    min: 50.01,
    max: 75.0,
    status: 'Perlu Pendampingan Konseling',
    deskripsi: 'Beban emosional mulai mengganggu konsentrasi belajar, kualitas tidur, dan stabilitas suasana hati secara berkelanjutan.',
    rekomendasi: [
      'Manfaatkan layanan konseling di Unit Pelayanan Bimbingan & Konseling (UPT-BK) kampus atau psikolog di Puskesmas terdekat (BPJS).',
      'Diskusikan penyesuaian jadwal target bimbingan secara objektif dengan Dosen Pembimbing.',
      'Terapkan pembatasan konsumsi media sosial untuk mereduksi distorsi kognitif dan FOMO.',
      'Praktikkan latihan napas diafragma 4-7-8 ketika intensitas ketegangan meningkat.',
    ],
  },
  K3: {
    id: 'K3',
    label: 'Indikasi Berat',
    rentang: '76% - 100%',
    min: 75.01,
    max: 100.0,
    status: 'Rujukan Klinis Segera',
    deskripsi: 'Gejala berada pada intensitas tinggi dengan disfungsi kognitif dan afektif nyata yang membutuhkan intervensi medis profesional.',
    rekomendasi: [
      'Jadwalkan konsultasi evaluasi klinis dengan Dokter Spesialis Kedokteran Jiwa (Psikiater) di fasilitas kesehatan terdekat.',
      'Diskusikan permohonan dispensasi akademik atau cuti studi bersama keluarga dan ketua program studi.',
      'Pastikan ada pendampingan dari keluarga atau rekan dekat; hindari mengisolasi diri di kamar kos.',
      'Hubungi sambungan darurat krisis kejiwaan Kemenkes di 119 ext 8 jika muncul dorongan menyakiti diri.',
    ],
  },
};

export const SKALA_PILIHAN = [
  { label: 'Tidak Pernah', value: 0.0, keterangan: 'Tidak dialami sama sekali dalam 2 minggu terakhir' },
  { label: 'Kadang-Kadang', value: 0.33, keterangan: 'Dialami 1-2 kali seminggu pada situasi tertentu' },
  { label: 'Lumayan Sering', value: 0.67, keterangan: 'Dialami 3-4 kali seminggu dan mengganggu fokus' },
  { label: 'Sering Sekali', value: 1.0, keterangan: 'Dialami hampir setiap hari dengan intensitas tinggi' },
] as const;

const SCREENING_DISCLAIMER =
  'Hasil Certainty Factor merupakan alat bantu skrining awal berbasis aturan pakar, bukan probabilitas formal dan bukan diagnosis klinis resmi.';

/**
 * Menggabungkan dua nilai Certainty Factor sesuai kaidah Shortliffe & Buchanan
 * dengan presisi IEEE-754 penuh tanpa pembulatan antara.
 */
export function combineCF(cf1: number, cf2: number): number {
  if (!Number.isFinite(cf1) || !Number.isFinite(cf2)) {
    throw new Error('Nilai CF harus berupa angka finite.');
  }
  if (cf1 < -1 || cf1 > 1 || cf2 < -1 || cf2 > 1) {
    throw new Error('Nilai CF harus berada dalam rentang [-1, 1].');
  }
  if (cf1 >= 0 && cf2 >= 0) {
    return cf1 + cf2 * (1 - cf1);
  }
  if (cf1 < 0 && cf2 < 0) {
    return cf1 + cf2 * (1 + cf1);
  }
  const minAbs = Math.min(Math.abs(cf1), Math.abs(cf2));
  if (1 - minAbs === 0) return 0;
  return (cf1 + cf2) / (1 - minAbs);
}

/**
 * Menentukan kategori tingkat keparahan berdasarkan persentase kepastian (0 - 100).
 */
export function classifySeverity(persentase: number): KategoriInfo {
  if (persentase <= 25.0) return KATEGORI.K0;
  if (persentase <= 50.0) return KATEGORI.K1;
  if (persentase <= 75.0) return KATEGORI.K2;
  return KATEGORI.K3;
}

/**
 * Menjalankan inferensi Certainty Factor terhadap array input gejala pengguna
 * sekaligus menghasilkan calculation trace 6 tahap sesuai materi dosen.
 */
export function prosesDiagnosisCF(
  inputUser: readonly GejalaInput[],
  rules: readonly RuleCFInput[] = CF_RULES
): HasilDiagnosis {
  const timestamp = new Date().toISOString();
  const answeredMap = new Map<string, number>();

  for (const item of inputUser) {
    if (!item.gejalaId || typeof item.gejalaId !== 'string') {
      throw new Error('ID gejala pada input pengguna wajib berupa teks tidak kosong.');
    }
    if (!Number.isFinite(item.cfUser) || item.cfUser < 0 || item.cfUser > 1) {
      throw new Error(
        `Nilai CF User untuk ${item.gejalaId} tidak valid (${String(item.cfUser)}). Harus berada pada rentang [0, 1].`
      );
    }
    answeredMap.set(item.gejalaId, item.cfUser);
  }

  for (const rule of rules) {
    if (
      !Number.isFinite(rule.cfPakar) ||
      rule.cfPakar < -1 ||
      rule.cfPakar > 1
    ) {
      throw new Error(
        `Nilai CF Pakar tidak valid pada aturan ${rule.penyakitId}-${rule.gejalaId} (${String(rule.cfPakar)}).`
      );
    }
  }

  // Tahap 1: User Evidence (urut G01-G21 + gejala ekstra bila ada)
  const stage1UserEvidence: UserEvidenceTraceItem[] = [];
  const seenSymptoms = new Set<string>();

  for (const gejala of Object.values(GEJALA)) {
    seenSymptoms.add(gejala.id);
    const answered = answeredMap.has(gejala.id);
    const cfUser = answered ? (answeredMap.get(gejala.id) ?? 0) : 0;
    stage1UserEvidence.push({
      gejalaId: gejala.id,
      nama: gejala.nama,
      cfUser,
      answered,
      isActive: cfUser > 0,
    });
  }

  for (const [gejalaId, cfUser] of answeredMap.entries()) {
    if (seenSymptoms.has(gejalaId)) continue;
    stage1UserEvidence.push({
      gejalaId,
      nama: GEJALA[gejalaId]?.nama ?? gejalaId,
      cfUser,
      answered: true,
      isActive: cfUser > 0,
    });
  }

  const totalGejalaAktif = stage1UserEvidence.filter((e) => e.isActive).length;

  const penyakitIds: readonly PenyakitId[] = ['P01', 'P02', 'P03'];
  const semuaHasil: HasilDiagnosisPenyakit[] = [];
  const stage2RuleMatching: RuleMatchingTraceItem[] = [];
  const stage3CfEvidence: CfEvidenceTraceItem[] = [];
  const stage4ApplyRule: ApplyRuleTraceItem[] = [];
  const stage5CombineByHypothesis = {} as Record<PenyakitId, HypothesisCombineTrace>;

  for (const pId of penyakitIds) {
    const info = PENYAKIT[pId];
    const rulesPenyakit = rules.filter((r) => r.penyakitId === pId);
    const gejalaTerpilih: GejalaDetail[] = [];
    const matchedRuleIds: string[] = [];

    for (const rule of rulesPenyakit) {
      const ruleId = `R-${pId}-${rule.gejalaId}`;
      const answered = answeredMap.has(rule.gejalaId);
      const cfUser = answered ? (answeredMap.get(rule.gejalaId) ?? 0) : 0;
      const matched = answered && cfUser > 0;
      const reason: RuleMatchingTraceItem['reason'] = matched
        ? 'MATCHED'
        : answered
          ? 'ZERO_EVIDENCE'
          : 'UNANSWERED';

      // Tahap 2: Rule Matching
      stage2RuleMatching.push({
        ruleId,
        hypothesisId: pId,
        gejalaId: rule.gejalaId,
        cfRule: rule.cfPakar,
        cfUser,
        answered,
        matched,
        reason,
      });

      if (matched) {
        // Tahap 3: CF Evidence (single-premise: CF(E) = CF_user)
        const cfEvidence = cfUser;
        stage3CfEvidence.push({
          ruleId,
          hypothesisId: pId,
          gejalaId: rule.gejalaId,
          premiseType: 'SINGLE_PREMISE',
          cfUser,
          cfEvidence,
          formula: `CF(E) = CF_user(${rule.gejalaId}) = ${cfUser}`,
        });

        // Tahap 4: Apply Rule CF (presisi penuh)
        const cfGejala = cfEvidence * rule.cfPakar;
        stage4ApplyRule.push({
          ruleId,
          hypothesisId: pId,
          gejalaId: rule.gejalaId,
          cfEvidence,
          cfRule: rule.cfPakar,
          cfHypothesis: cfGejala,
          formula: `CF(${ruleId}) = ${cfEvidence} * ${rule.cfPakar} = ${cfGejala}`,
        });

        const masterGejala = GEJALA[rule.gejalaId];
        gejalaTerpilih.push({
          gejalaId: rule.gejalaId,
          nama: masterGejala ? masterGejala.nama : rule.gejalaId,
          cfUser,
          cfPakar: rule.cfPakar,
          cfGejala,
        });
        matchedRuleIds.push(ruleId);
      }
    }

    if (gejalaTerpilih.length === 0) {
      const kat = KATEGORI.K0;
      stage5CombineByHypothesis[pId] = {
        hypothesisId: pId,
        nama: info.nama,
        matchedRuleCount: 0,
        iterations: [],
        cfFinal: 0,
      };
      semuaHasil.push({
        penyakitId: pId,
        nama: info.nama,
        istilahMedis: info.istilahMedis,
        cfAkhir: 0,
        persentase: 0,
        kategori: kat,
        gejalaTerpilih: [],
        langkahPerhitungan: [],
        solusi: [...kat.rekomendasi],
      });
      continue;
    }

    // Tahap 5: Combine CF (terpisah per hipotesis, presisi penuh)
    const langkahPerhitungan: LangkahKombinasi[] = [];
    const iterations: CombineIterationTrace[] = [];
    let cfAccumulator = gejalaTerpilih[0].cfGejala;

    const firstFormula = `CF Gejala Pertama = ${gejalaTerpilih[0].cfUser} * ${gejalaTerpilih[0].cfPakar} = ${gejalaTerpilih[0].cfGejala}`;
    langkahPerhitungan.push({
      step: 1,
      gejalaId: gejalaTerpilih[0].gejalaId,
      cfOld: 0,
      cfNew: gejalaTerpilih[0].cfGejala,
      formula: firstFormula,
      cfResult: cfAccumulator,
    });
    iterations.push({
      step: 1,
      ruleId: matchedRuleIds[0],
      gejalaId: gejalaTerpilih[0].gejalaId,
      cfOld: 0,
      cfNew: gejalaTerpilih[0].cfGejala,
      formula: firstFormula,
      cfResult: cfAccumulator,
    });

    for (let i = 1; i < gejalaTerpilih.length; i++) {
      const cur = gejalaTerpilih[i];
      const prev = cfAccumulator;
      cfAccumulator = combineCF(prev, cur.cfGejala);
      const stepFormula = `${prev.toFixed(5)} + ${cur.cfGejala.toFixed(5)} * (1 - ${prev.toFixed(5)}) = ${cfAccumulator.toFixed(5)}`;

      langkahPerhitungan.push({
        step: i + 1,
        gejalaId: cur.gejalaId,
        cfOld: prev,
        cfNew: cur.cfGejala,
        formula: stepFormula,
        cfResult: cfAccumulator,
      });
      iterations.push({
        step: i + 1,
        ruleId: matchedRuleIds[i],
        gejalaId: cur.gejalaId,
        cfOld: prev,
        cfNew: cur.cfGejala,
        formula: stepFormula,
        cfResult: cfAccumulator,
      });
    }

    stage5CombineByHypothesis[pId] = {
      hypothesisId: pId,
      nama: info.nama,
      matchedRuleCount: gejalaTerpilih.length,
      iterations,
      cfFinal: cfAccumulator,
    };

    const persentase = roundDecimals(Math.max(0, cfAccumulator * 100), 2);
    const kategori = classifySeverity(persentase);

    semuaHasil.push({
      penyakitId: pId,
      nama: info.nama,
      istilahMedis: info.istilahMedis,
      cfAkhir: cfAccumulator,
      persentase,
      kategori,
      gejalaTerpilih,
      langkahPerhitungan,
      solusi: [...kategori.rekomendasi],
    });
  }

  const hasSupportingEvidence = semuaHasil.some((h) => h.cfAkhir > 0);

  if (hasSupportingEvidence) {
    semuaHasil.sort((a, b) =>
      b.cfAkhir !== a.cfAkhir
        ? b.cfAkhir - a.cfAkhir
        : a.penyakitId.localeCompare(b.penyakitId)
    );
  }

  const penyakitUtama: HasilDiagnosisPenyakit | null = hasSupportingEvidence
    ? semuaHasil[0]
    : null;

  // Tahap 6: Conclusion
  const stage6Conclusion: ConclusionTrace = {
    hasSupportingEvidence,
    status: hasSupportingEvidence ? 'WITH_EVIDENCE' : 'NO_EVIDENCE',
    primaryHypothesisId: penyakitUtama?.penyakitId ?? null,
    primaryHypothesisName: penyakitUtama?.nama ?? null,
    summary: hasSupportingEvidence && penyakitUtama
      ? `Indikasi awal tertinggi mengarah pada ${penyakitUtama.nama} (CF = ${penyakitUtama.cfAkhir.toFixed(4)} / ${penyakitUtama.persentase.toFixed(2)}%, ${penyakitUtama.kategori.id} · ${penyakitUtama.kategori.label}).`
      : 'Tidak ada evidence pendukung (seluruh gejala bernilai 0). Tidak ada hipotesis utama yang dipilih dan hasil ini tidak menyatakan pengguna pasti sehat secara klinis.',
    disclaimer: SCREENING_DISCLAIMER,
    hypotheses: semuaHasil.map((h) => ({
      hypothesisId: h.penyakitId,
      nama: h.nama,
      cfFinal: h.cfAkhir,
      persentase: h.persentase,
      kategoriId: h.kategori.id,
      kategoriLabel: h.kategori.label,
      matchedRuleCount: h.gejalaTerpilih.length,
    })),
  };

  return {
    penyakitUtama,
    semuaHasil,
    isSehat: penyakitUtama !== null && penyakitUtama.kategori.id === 'K0',
    hasSupportingEvidence,
    totalGejalaAktif,
    timestamp,
    trace: {
      modelMeta: {
        inferenceMode: 'SINGLE_PREMISE',
        precision: 'IEEE_754_FULL',
        totalSymptoms: Object.keys(GEJALA).length,
        totalHypotheses: penyakitIds.length,
        totalRules: rules.length,
      },
      stage1UserEvidence,
      stage2RuleMatching,
      stage3CfEvidence,
      stage4ApplyRule,
      stage5CombineByHypothesis,
      stage6Conclusion,
    },
  };
}

/**
 * Utilitas pembulatan presisi desimal hanya untuk tampilan persentase.
 */
function roundDecimals(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * factor) / factor;
}
