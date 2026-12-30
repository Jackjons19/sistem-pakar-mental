-- ============================================================================
-- MindCare Development Database — Migration 0002: Auth, Immutability, Atomic
-- Activation, Row Level Security (RLS), and Least-Privilege Grants
-- ============================================================================

-- 1. Helper fungsi verifikasi admin aktif (SECURITY DEFINER, search_path terkunci)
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

-- 2. Trigger proteksi immutability untuk versi pengetahuan non-draft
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
    RAISE EXCEPTION 'Aturan CF hanya dapat diubah pada knowledge_versions berstatus draft (status saat ini: %).', COALESCE(v_status, 'UNKNOWN')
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

-- Mencegah perubahan langsung terhadap baris knowledge_versions aktif/archived (aktivasi wajib via RPC)
CREATE OR REPLACE FUNCTION public.guard_knowledge_version_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Izinkan transisi status hanya melalui RPC terotorisasi (ditandai variabel transaksi lokal)
  IF current_setting('mindcare.allow_version_activation', TRUE) = 'on' THEN
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF OLD.status <> 'draft' THEN
    RAISE EXCEPTION 'Versi pengetahuan berstatus % bersifat immutable dan tidak dapat diedit langsung.', OLD.status
      USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.status <> 'draft' THEN
    RAISE EXCEPTION 'Aktivasi atau pengarsipan versi pengetahuan wajib melalui RPC activate_knowledge_version().'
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

-- 3. RPC Aktivasi Versi Pengetahuan Secara Atomik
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
  IF NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya admin aktif yang dapat mengaktifkan versi pengetahuan.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Kunci baris target dan versi aktif saat ini agar atomik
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

-- 4. Aktifkan Row Level Security (RLS) pada seluruh tabel
ALTER TABLE public.penyakit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gejala ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skala_jawaban ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aturan_cf ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.riwayat_konsultasi ENABLE ROW LEVEL SECURITY;

-- 5. Least-Privilege Grants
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

-- 6. RLS Policies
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

-- skala_jawaban (read-only untuk anon & authenticated)
DROP POLICY IF EXISTS skala_jawaban_public_select ON public.skala_jawaban;
CREATE POLICY skala_jawaban_public_select ON public.skala_jawaban
  FOR SELECT TO anon, authenticated USING (TRUE);

-- knowledge_versions: publik & non-admin hanya melihat 'active'; admin melihat semua & hanya tulis 'draft'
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

-- aturan_cf: publik & non-admin hanya melihat aturan milik versi 'active'; admin hanya tulis versi 'draft'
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

-- admin_memberships: hanya baca baris sendiri; tidak ada INSERT/UPDATE/DELETE via klien (cegah privilege escalation)
DROP POLICY IF EXISTS admin_memberships_select_self ON public.admin_memberships;
CREATE POLICY admin_memberships_select_self ON public.admin_memberships
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- riwayat_konsultasi: write-only (INSERT saja; tidak ada SELECT/UPDATE/DELETE untuk publik maupun admin)
DROP POLICY IF EXISTS riwayat_insert_only ON public.riwayat_konsultasi;
CREATE POLICY riwayat_insert_only ON public.riwayat_konsultasi
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    length(trim(nama_pengguna)) > 0
    AND usia >= 10 AND usia <= 100
    AND nilai_cf_tertinggi >= 0 AND nilai_cf_tertinggi <= 1
    AND persentase_cf >= 0 AND persentase_cf <= 100
  );
