-- ============================================================================
-- MindCare Incremental Non-Destructive Migration (Gate G2 Final)
-- Target Project: sistem-pakar-mental (ref: pmrmsombfmfdkbeqlsgj)
-- Sifat: 100% incremental & non-destructive (NO DROP TABLE, NO TRUNCATE,
--        seluruh 3 penyakit, 21 gejala, 53 aturan_cf, & riwayat_konsultasi
--        existing dipertahankan utuh; kompatibel mundur dgn web publik live).
-- ============================================================================

BEGIN;

-- 1. Tambah kolom metadata non-destruktif pada tabel existing
ALTER TABLE public.penyakit
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.gejala
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 2. Tabel baru: skala_jawaban (read-only baseline: 0.00, 0.33, 0.67, 1.00)
CREATE TABLE IF NOT EXISTS public.skala_jawaban (
  value NUMERIC(4, 2) PRIMARY KEY CHECK (value >= 0 AND value <= 1),
  label VARCHAR(64) NOT NULL UNIQUE,
  keterangan TEXT NOT NULL,
  urutan SMALLINT NOT NULL UNIQUE CHECK (urutan >= 1)
);

INSERT INTO public.skala_jawaban (value, label, keterangan, urutan)
VALUES
  (0.00, 'Tidak Pernah', 'Tidak dialami sama sekali dalam 2 minggu terakhir', 1),
  (0.33, 'Kadang-Kadang', 'Dialami 1-2 kali seminggu pada situasi tertentu', 2),
  (0.67, 'Lumayan Sering', 'Dialami 3-4 kali seminggu dan mengganggu fokus', 3),
  (1.00, 'Sering Sekali', 'Dialami hampir setiap hari dengan intensitas tinggi', 4)
ON CONFLICT (value) DO NOTHING;

-- 3. Tabel baru: knowledge_versions (draft / active / archived, maks 1 active)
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

CREATE UNIQUE INDEX IF NOT EXISTS uq_knowledge_versions_single_active
  ON public.knowledge_versions (status)
  WHERE status = 'active';

-- Seed versi aktif awal untuk menampung 53 aturan_cf existing (tanpa mengubah bobot)
INSERT INTO public.knowledge_versions (version_code, status, source_reference, notes, activated_at)
VALUES (
  'v1.0-baseline',
  'active',
  'Basis pengetahuan standar MindCare (53 aturan single-premise positif)',
  'Versi aktif awal dari data aturan_cf existing.',
  NOW()
)
ON CONFLICT (version_code) DO NOTHING;

-- 4. Upgrade incremental pada aturan_cf: tambah version_id, source_note, created_at
ALTER TABLE public.aturan_cf
  ADD COLUMN IF NOT EXISTS version_id BIGINT REFERENCES public.knowledge_versions(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS source_note TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Backfill 53 aturan existing ke v1.0-baseline
UPDATE public.aturan_cf
SET version_id = (SELECT id FROM public.knowledge_versions WHERE version_code = 'v1.0-baseline'),
    source_note = COALESCE(source_note, 'Basis pengetahuan standar MindCare')
WHERE version_id IS NULL;

ALTER TABLE public.aturan_cf
  ALTER COLUMN version_id SET NOT NULL,
  ALTER COLUMN penyakit_id SET NOT NULL,
  ALTER COLUMN gejala_id SET NOT NULL;

-- Ganti UNIQUE lama (penyakit_id, gejala_id) -> UNIQUE (version_id, penyakit_id, gejala_id)
ALTER TABLE public.aturan_cf
  DROP CONSTRAINT IF EXISTS aturan_cf_penyakit_id_gejala_id_key;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_aturan_cf_version_pair'
  ) THEN
    ALTER TABLE public.aturan_cf
      ADD CONSTRAINT uq_aturan_cf_version_pair UNIQUE (version_id, penyakit_id, gejala_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_aturan_cf_pakar_positive'
  ) THEN
    ALTER TABLE public.aturan_cf
      ADD CONSTRAINT chk_aturan_cf_pakar_positive CHECK (cf_pakar > 0 AND cf_pakar <= 1);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_aturan_cf_version_penyakit
  ON public.aturan_cf (version_id, penyakit_id, gejala_id);

-- 5. Tambah kolom opsional version_id pada riwayat_konsultasi (nullable agar kompatibel mundur)
ALTER TABLE public.riwayat_konsultasi
  ADD COLUMN IF NOT EXISTS version_id BIGINT REFERENCES public.knowledge_versions(id) ON DELETE SET NULL;

-- 6. Tabel baru: admin_memberships (otorisasi admin; diisi out-of-band, bukan self-signup)
CREATE TABLE IF NOT EXISTS public.admin_memberships (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role VARCHAR(24) NOT NULL DEFAULT 'admin' CHECK (role = 'admin'),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT
);

-- 7. Helper fungsi is_active_admin(), trigger immutability, & RPC aktivasi atomik
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_memberships am
    WHERE am.user_id = auth.uid()
      AND am.role = 'admin'
      AND am.active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.guard_aturan_cf_draft_only()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_status VARCHAR(16);
  v_target_version_id BIGINT;
BEGIN
  v_target_version_id := COALESCE(NEW.version_id, OLD.version_id);

  SELECT status INTO v_status
  FROM public.knowledge_versions
  WHERE id = v_target_version_id;

  IF v_status IS DISTINCT FROM 'draft' THEN
    RAISE EXCEPTION 'Aturan CF hanya dapat diubah pada versi berstatus draft (status saat ini: %).', COALESCE(v_status, 'UNKNOWN')
      USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_aturan_cf_draft_only ON public.aturan_cf;
CREATE TRIGGER trg_guard_aturan_cf_draft_only
  BEFORE INSERT OR UPDATE OR DELETE ON public.aturan_cf
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_aturan_cf_draft_only();

CREATE OR REPLACE FUNCTION public.guard_knowledge_version_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_setting('mindcare.allow_version_activation', TRUE) = 'on' THEN
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF OLD.status <> 'draft' THEN
    RAISE EXCEPTION 'Versi pengetahuan berstatus % bersifat immutable dan tidak dapat diedit langsung.', OLD.status
      USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.status <> 'draft' THEN
    RAISE EXCEPTION 'Aktivasi versi pengetahuan wajib melalui RPC activate_knowledge_version().'
      USING ERRCODE = 'check_violation';
  END IF;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_knowledge_version_update ON public.knowledge_versions;
CREATE TRIGGER trg_guard_knowledge_version_update
  BEFORE UPDATE ON public.knowledge_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_knowledge_version_update();

CREATE OR REPLACE FUNCTION public.guard_knowledge_version_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF OLD.status <> 'draft' THEN
    RAISE EXCEPTION 'Versi pengetahuan berstatus % tidak dapat dihapus.', OLD.status
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_knowledge_version_delete ON public.knowledge_versions;
CREATE TRIGGER trg_guard_knowledge_version_delete
  BEFORE DELETE ON public.knowledge_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_knowledge_version_delete();

CREATE OR REPLACE FUNCTION public.activate_knowledge_version(p_version_id BIGINT)
RETURNS public.knowledge_versions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_target public.knowledge_versions;
  v_rule_count INTEGER;
  v_hypothesis_count INTEGER;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya admin aktif yang dapat mengaktifkan versi pengetahuan.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  PERFORM id FROM public.knowledge_versions WHERE status = 'active' FOR UPDATE;

  SELECT * INTO v_target
  FROM public.knowledge_versions
  WHERE id = p_version_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Versi pengetahuan % tidak ditemukan.', p_version_id
      USING ERRCODE = 'no_data_found';
  END IF;

  IF v_target.status <> 'draft' THEN
    RAISE EXCEPTION 'Hanya versi berstatus draft yang dapat diaktifkan (status saat ini: %).', v_target.status
      USING ERRCODE = 'check_violation';
  END IF;

  IF length(trim(COALESCE(v_target.source_reference, ''))) = 0 THEN
    RAISE EXCEPTION 'source_reference wajib diisi sebelum mengaktifkan versi pengetahuan.'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT COUNT(*), COUNT(DISTINCT penyakit_id)
    INTO v_rule_count, v_hypothesis_count
  FROM public.aturan_cf
  WHERE version_id = p_version_id;

  IF v_rule_count = 0 OR v_hypothesis_count < 3 THEN
    RAISE EXCEPTION 'Versi draft tidak lengkap: membutuhkan aturan CF valid untuk seluruh 3 hipotesis (aturan: %, hipotesis: %).', v_rule_count, v_hypothesis_count
      USING ERRCODE = 'check_violation';
  END IF;

  PERFORM set_config('mindcare.allow_version_activation', 'on', TRUE);

  UPDATE public.knowledge_versions
  SET status = 'archived',
      updated_at = NOW()
  WHERE status = 'active';

  UPDATE public.knowledge_versions
  SET status = 'active',
      activated_by = auth.uid(),
      activated_at = NOW(),
      updated_at = NOW()
  WHERE id = p_version_id
  RETURNING * INTO v_target;

  RETURN v_target;
END;
$$;

-- 8. RLS & Least-Privilege Grants
ALTER TABLE public.penyakit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gejala ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skala_jawaban ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aturan_cf ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.riwayat_konsultasi ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.penyakit, public.gejala, public.skala_jawaban,
  public.knowledge_versions, public.aturan_cf, public.admin_memberships,
  public.riwayat_konsultasi FROM anon, authenticated;

GRANT SELECT ON public.penyakit, public.gejala, public.skala_jawaban,
  public.knowledge_versions, public.aturan_cf TO anon, authenticated;

GRANT INSERT, UPDATE ON public.penyakit, public.gejala TO authenticated;
GRANT INSERT, UPDATE ON public.knowledge_versions TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.aturan_cf TO authenticated;
GRANT SELECT ON public.admin_memberships TO authenticated;
GRANT INSERT ON public.riwayat_konsultasi TO anon, authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO anon, authenticated;

REVOKE ALL ON FUNCTION public.activate_knowledge_version(BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.activate_knowledge_version(BIGINT) TO authenticated;

-- Hapus policy lama yang terlalu luas (aturan_cf USING true akan membocorkan draft)
DROP POLICY IF EXISTS "Baca publik aturan" ON public.aturan_cf;
DROP POLICY IF EXISTS "Baca publik gejala" ON public.gejala;
DROP POLICY IF EXISTS "Baca publik penyakit" ON public.penyakit;
DROP POLICY IF EXISTS "Simpan publik riwayat" ON public.riwayat_konsultasi;

-- penyakit
DROP POLICY IF EXISTS penyakit_public_select ON public.penyakit;
CREATE POLICY penyakit_public_select ON public.penyakit
  FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS penyakit_admin_insert ON public.penyakit;
CREATE POLICY penyakit_admin_insert ON public.penyakit
  FOR INSERT TO authenticated WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS penyakit_admin_update ON public.penyakit;
CREATE POLICY penyakit_admin_update ON public.penyakit
  FOR UPDATE TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- gejala
DROP POLICY IF EXISTS gejala_public_select ON public.gejala;
CREATE POLICY gejala_public_select ON public.gejala
  FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS gejala_admin_insert ON public.gejala;
CREATE POLICY gejala_admin_insert ON public.gejala
  FOR INSERT TO authenticated WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS gejala_admin_update ON public.gejala;
CREATE POLICY gejala_admin_update ON public.gejala
  FOR UPDATE TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- skala_jawaban (read-only)
DROP POLICY IF EXISTS skala_jawaban_public_select ON public.skala_jawaban;
CREATE POLICY skala_jawaban_public_select ON public.skala_jawaban
  FOR SELECT TO anon, authenticated USING (TRUE);

-- knowledge_versions
DROP POLICY IF EXISTS kv_select_active_or_admin ON public.knowledge_versions;
CREATE POLICY kv_select_active_or_admin ON public.knowledge_versions
  FOR SELECT TO anon, authenticated
  USING (status = 'active' OR public.is_active_admin());

DROP POLICY IF EXISTS kv_admin_insert_draft ON public.knowledge_versions;
CREATE POLICY kv_admin_insert_draft ON public.knowledge_versions
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin() AND status = 'draft');

DROP POLICY IF EXISTS kv_admin_update_draft ON public.knowledge_versions;
CREATE POLICY kv_admin_update_draft ON public.knowledge_versions
  FOR UPDATE TO authenticated
  USING (public.is_active_admin() AND status = 'draft')
  WITH CHECK (public.is_active_admin() AND status = 'draft');

-- aturan_cf (publik hanya melihat aturan versi active -> aman bagi web publik lama & baru)
DROP POLICY IF EXISTS aturan_select_active_or_admin ON public.aturan_cf;
CREATE POLICY aturan_select_active_or_admin ON public.aturan_cf
  FOR SELECT TO anon, authenticated
  USING (
    public.is_active_admin()
    OR EXISTS (
      SELECT 1 FROM public.knowledge_versions kv
      WHERE kv.id = aturan_cf.version_id AND kv.status = 'active'
    )
  );

DROP POLICY IF EXISTS aturan_admin_insert_draft ON public.aturan_cf;
CREATE POLICY aturan_admin_insert_draft ON public.aturan_cf
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_admin()
    AND EXISTS (
      SELECT 1 FROM public.knowledge_versions kv
      WHERE kv.id = aturan_cf.version_id AND kv.status = 'draft'
    )
  );

DROP POLICY IF EXISTS aturan_admin_update_draft ON public.aturan_cf;
CREATE POLICY aturan_admin_update_draft ON public.aturan_cf
  FOR UPDATE TO authenticated
  USING (
    public.is_active_admin()
    AND EXISTS (
      SELECT 1 FROM public.knowledge_versions kv
      WHERE kv.id = aturan_cf.version_id AND kv.status = 'draft'
    )
  )
  WITH CHECK (
    public.is_active_admin()
    AND EXISTS (
      SELECT 1 FROM public.knowledge_versions kv
      WHERE kv.id = aturan_cf.version_id AND kv.status = 'draft'
    )
  );

DROP POLICY IF EXISTS aturan_admin_delete_draft ON public.aturan_cf;
CREATE POLICY aturan_admin_delete_draft ON public.aturan_cf
  FOR DELETE TO authenticated
  USING (
    public.is_active_admin()
    AND EXISTS (
      SELECT 1 FROM public.knowledge_versions kv
      WHERE kv.id = aturan_cf.version_id AND kv.status = 'draft'
    )
  );

-- admin_memberships (baca baris sendiri saja; cegah privilege escalation)
DROP POLICY IF EXISTS admin_memberships_select_self ON public.admin_memberships;
CREATE POLICY admin_memberships_select_self ON public.admin_memberships
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- riwayat_konsultasi (tetap write-only; publik & admin tidak bisa SELECT)
DROP POLICY IF EXISTS riwayat_insert_only ON public.riwayat_konsultasi;
CREATE POLICY riwayat_insert_only ON public.riwayat_konsultasi
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    COALESCE(length(trim(nama_pengguna)), 0) > 0
    AND COALESCE(nilai_cf_tertinggi, 0) >= 0 AND COALESCE(nilai_cf_tertinggi, 0) <= 1
    AND COALESCE(persentase_cf, 0) >= 0 AND COALESCE(persentase_cf, 0) <= 100
  );

COMMIT;
