-- ============================================================================
-- MindCare Development Database — Migration 0001: Core Schema
-- Target: mindcare-dev (Supabase Development Project — isolated from production)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Master Kondisi / Hipotesis (P01..P03)
CREATE TABLE IF NOT EXISTS public.penyakit (
  id VARCHAR(10) PRIMARY KEY CHECK (id ~ '^P[0-9]{2}$'),
  nama_penyakit VARCHAR(120) NOT NULL,
  istilah_medis VARCHAR(160),
  deskripsi TEXT,
  solusi_ringan TEXT,
  solusi_sedang TEXT,
  solusi_berat TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Master Gejala (G01..G21)
CREATE TABLE IF NOT EXISTS public.gejala (
  id VARCHAR(10) PRIMARY KEY CHECK (id ~ '^G[0-9]{2}$'),
  nama_gejala VARCHAR(120) NOT NULL,
  kategori_terkait VARCHAR(120),
  pertanyaan_kuesioner TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Skala Jawaban Pengguna (read-only baseline: 0.00, 0.33, 0.67, 1.00)
CREATE TABLE IF NOT EXISTS public.skala_jawaban (
  value NUMERIC(4, 2) PRIMARY KEY CHECK (value >= 0 AND value <= 1),
  label VARCHAR(64) NOT NULL UNIQUE,
  keterangan TEXT NOT NULL,
  urutan SMALLINT NOT NULL UNIQUE CHECK (urutan >= 1)
);

-- 4. Versi Basis Pengetahuan (Draft / Active / Archived)
CREATE TABLE IF NOT EXISTS public.knowledge_versions (
  id BIGSERIAL PRIMARY KEY,
  version_code VARCHAR(40) NOT NULL UNIQUE,
  status VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived')),
  source_reference TEXT NOT NULL CHECK (length(trim(source_reference)) > 0),
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  activated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  activated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Menjamin maksimal hanya 1 versi berstatus 'active' pada satu waktu
CREATE UNIQUE INDEX IF NOT EXISTS uq_knowledge_versions_single_active
  ON public.knowledge_versions (status)
  WHERE status = 'active';

-- 5. Basis Pengetahuan Aturan Certainty Factor (single-premise positif per versi)
CREATE TABLE IF NOT EXISTS public.aturan_cf (
  id BIGSERIAL PRIMARY KEY,
  version_id BIGINT NOT NULL REFERENCES public.knowledge_versions(id) ON DELETE CASCADE,
  penyakit_id VARCHAR(10) NOT NULL REFERENCES public.penyakit(id) ON DELETE RESTRICT,
  gejala_id VARCHAR(10) NOT NULL REFERENCES public.gejala(id) ON DELETE RESTRICT,
  cf_pakar NUMERIC(5, 4) NOT NULL CHECK (cf_pakar > 0 AND cf_pakar <= 1),
  source_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_aturan_cf_version_pair UNIQUE (version_id, penyakit_id, gejala_id)
);

CREATE INDEX IF NOT EXISTS idx_aturan_cf_version_penyakit
  ON public.aturan_cf (version_id, penyakit_id, gejala_id);

-- 6. Otorisasi Administrator (diisi out-of-band via Supabase Dashboard/SQL, bukan self-signup)
CREATE TABLE IF NOT EXISTS public.admin_memberships (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role VARCHAR(24) NOT NULL DEFAULT 'admin' CHECK (role = 'admin'),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT
);

-- 7. Riwayat Konsultasi (write-only dari klien; tidak dapat dibaca publik maupun admin)
CREATE TABLE IF NOT EXISTS public.riwayat_konsultasi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id BIGINT REFERENCES public.knowledge_versions(id) ON DELETE SET NULL,
  nama_pengguna VARCHAR(80) NOT NULL CHECK (length(trim(nama_pengguna)) > 0),
  usia INTEGER NOT NULL CHECK (usia >= 10 AND usia <= 100),
  jenis_kelamin VARCHAR(32) NOT NULL CHECK (length(trim(jenis_kelamin)) > 0),
  penyakit_tertinggi VARCHAR(120) NOT NULL,
  nilai_cf_tertinggi NUMERIC(7, 6) NOT NULL CHECK (nilai_cf_tertinggi >= 0 AND nilai_cf_tertinggi <= 1),
  persentase_cf NUMERIC(5, 2) NOT NULL CHECK (persentase_cf >= 0 AND persentase_cf <= 100),
  detail_perhitungan JSONB NOT NULL,
  tanggal_konsultasi TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_riwayat_konsultasi_tanggal
  ON public.riwayat_konsultasi (tanggal_konsultasi DESC);
