// src/types/database.ts
// Kontrak tipe data database Supabase (dipegang Jack & Saka).
// Nama field = nama kolom di database (snake_case). JANGAN diubah sepihak:
// kalau skema tabel berubah, kabari Jack & Saka dulu.

/** Tabel: penyakit (3 baris: P01 Depresi, P02 Anxiety, P03 Stres) */
export interface Penyakit {
  id: string // 'P01' | 'P02' | 'P03'
  nama_penyakit: string
  deskripsi: string | null
  solusi_ringan: string | null
  solusi_sedang: string | null
  solusi_berat: string | null
  created_at?: string
}

/** Tabel: gejala (21 baris: G01 s.d. G21) */
export interface Gejala {
  id: string // 'G01' ... 'G21'
  nama_gejala: string
  kategori_terkait: string | null
  pertanyaan_kuesioner: string | null
  created_at?: string
}

/** Tabel: aturan_cf (bobot pakar per pasangan penyakit-gejala) */
export interface AturanCF {
  id: number
  penyakit_id: string // relasi ke penyakit.id
  gejala_id: string // relasi ke gejala.id
  cf_pakar: number // contoh: 0.5, 0.6
}

/**
 * Tabel: riwayat_konsultasi, data yang DIKIRIM aplikasi.
 * Kolom id (UUID) dan tanggal_konsultasi diisi otomatis oleh database.
 * Tabel ini hanya bisa DIISI dari browser (tidak bisa dibaca), sesuai keputusan keamanan tim.
 */
export interface RiwayatKonsultasiInsert {
  nama_pengguna: string // nama inisial
  usia: number
  jenis_kelamin: string
  penyakit_tertinggi: string
  nilai_cf_tertinggi: number // contoh: 0.8080
  persentase_cf: number // contoh: 80.80
  detail_perhitungan: unknown // JSON rincian hitungan per gejala
}

/**
 * Bentuk aturan yang dipakai mesin CF (src/lib/certaintyFactor.ts, milik Saka).
 * Sama dengan interface RuleCF di sana.
 */
export interface RuleCFData {
  penyakitId: string
  gejalaId: string
  cfPakar: number
}
