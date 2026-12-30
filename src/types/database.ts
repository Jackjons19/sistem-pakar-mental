// src/types/database.ts
// Kontrak tipe data database Supabase MindCare (skema development mindcare-dev).

/** Tabel: penyakit (3 baris: P01 Depresi, P02 Anxiety, P03 Stres) */
export interface Penyakit {
  id: string; // 'P01' | 'P02' | 'P03'
  nama_penyakit: string;
  istilah_medis?: string | null;
  deskripsi: string | null;
  solusi_ringan: string | null;
  solusi_sedang: string | null;
  solusi_berat: string | null;
  created_at?: string;
  updated_at?: string;
}

/** Tabel: gejala (21 baris: G01 s.d. G21) */
export interface Gejala {
  id: string; // 'G01' ... 'G21'
  nama_gejala: string;
  kategori_terkait: string | null;
  pertanyaan_kuesioner: string | null;
  created_at?: string;
  updated_at?: string;
}

/** Tabel: skala_jawaban (0.00, 0.33, 0.67, 1.00) */
export interface SkalaJawaban {
  value: number;
  label: string;
  keterangan: string;
  urutan: number;
}

export type KnowledgeVersionStatus = 'draft' | 'active' | 'archived';

/** Tabel: knowledge_versions */
export interface KnowledgeVersion {
  id: number;
  version_code: string;
  status: KnowledgeVersionStatus;
  source_reference: string;
  notes: string | null;
  created_by?: string | null;
  activated_by?: string | null;
  activated_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

/** Tabel: aturan_cf (bobot pakar per pasangan penyakit-gejala dalam satu versi) */
export interface AturanCF {
  id: number;
  version_id: number;
  penyakit_id: string;
  gejala_id: string;
  cf_pakar: number;
  source_note?: string | null;
  created_at?: string;
}

/** Tabel: admin_memberships */
export interface AdminMembership {
  user_id: string;
  role: 'admin';
  active: boolean;
  granted_by?: string | null;
  granted_at?: string;
  notes?: string | null;
}

/**
 * Tabel: riwayat_konsultasi (write-only dari browser).
 * JANGAN menambahkan .select() setelah .insert().
 */
export interface RiwayatKonsultasiInsert {
  version_id?: number | null;
  nama_pengguna: string;
  usia: number;
  jenis_kelamin: string;
  penyakit_tertinggi: string;
  nilai_cf_tertinggi: number;
  persentase_cf: number;
  detail_perhitungan: unknown;
}

/** Bentuk aturan yang dipakai mesin CF (src/lib/certaintyFactor.ts). */
export interface RuleCFData {
  penyakitId: string;
  gejalaId: string;
  cfPakar: number;
}

/** Bundel basis pengetahuan aktif yang dimuat untuk konsultasi. */
export interface ActiveKnowledgeBundle {
  source: 'supabase' | 'fixture';
  version: KnowledgeVersion;
  penyakit: Penyakit[];
  gejala: Gejala[];
  rules: RuleCFData[];
}
