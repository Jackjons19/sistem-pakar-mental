-- ============================================================
-- SKEMA DATABASE Sistem Pakar Diagnosa Kesehatan Mental (Certainty Factor)
-- Supabase (PostgreSQL) | Dibuat oleh: Jack (Backend & DevOps)
-- Jalankan di Supabase SQL Editor. Setelah ini jalankan seed_data.sql
-- ============================================================

-- 1. Tabel Kategori Penyakit / Gangguan Mental
CREATE TABLE IF NOT EXISTS penyakit (
  id VARCHAR(10) PRIMARY KEY,
  nama_penyakit VARCHAR(100) NOT NULL,
  deskripsi TEXT,
  solusi_ringan TEXT,
  solusi_sedang TEXT,
  solusi_berat TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Tabel Gejala (G01 s.d. G21)
CREATE TABLE IF NOT EXISTS gejala (
  id VARCHAR(10) PRIMARY KEY,
  nama_gejala VARCHAR(255) NOT NULL,
  kategori_terkait VARCHAR(50),
  pertanyaan_kuesioner TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Tabel Aturan & Bobot Pakar (Rule-Base)
CREATE TABLE IF NOT EXISTS aturan_cf (
  id SERIAL PRIMARY KEY,
  penyakit_id VARCHAR(10) REFERENCES penyakit(id) ON DELETE CASCADE,
  gejala_id VARCHAR(10) REFERENCES gejala(id) ON DELETE CASCADE,
  cf_pakar NUMERIC(3, 2) NOT NULL,
  UNIQUE(penyakit_id, gejala_id)
);

-- 4. Tabel Riwayat Konsultasi Pengguna
CREATE TABLE IF NOT EXISTS riwayat_konsultasi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_pengguna VARCHAR(100),
  usia INTEGER,
  jenis_kelamin VARCHAR(20),
  penyakit_tertinggi VARCHAR(100),
  nilai_cf_tertinggi NUMERIC(5, 4),
  persentase_cf NUMERIC(5, 2),
  detail_perhitungan JSONB,
  tanggal_konsultasi TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- KEAMANAN: Row Level Security (RLS)
-- ============================================================
ALTER TABLE penyakit ENABLE ROW LEVEL SECURITY;
ALTER TABLE gejala ENABLE ROW LEVEL SECURITY;
ALTER TABLE aturan_cf ENABLE ROW LEVEL SECURITY;
ALTER TABLE riwayat_konsultasi ENABLE ROW LEVEL SECURITY;

-- Data master (penyakit, gejala, aturan) boleh dibaca publik
CREATE POLICY "Baca publik penyakit" ON penyakit FOR SELECT USING (true);
CREATE POLICY "Baca publik gejala" ON gejala FOR SELECT USING (true);
CREATE POLICY "Baca publik aturan" ON aturan_cf FOR SELECT USING (true);

-- Riwayat konsultasi hanya boleh DITULIS dari aplikasi, tidak bisa dibaca dari browser
-- (data bersifat sensitif; disetujui PM). Tidak ada policy SELECT untuk tabel ini.
CREATE POLICY "Simpan publik riwayat" ON riwayat_konsultasi FOR INSERT WITH CHECK (true);

-- Izin akses API (project dibuat tanpa opsi "Grant API access to new tables automatically")
GRANT SELECT ON penyakit, gejala, aturan_cf TO anon, authenticated;
GRANT INSERT ON riwayat_konsultasi TO anon, authenticated;
