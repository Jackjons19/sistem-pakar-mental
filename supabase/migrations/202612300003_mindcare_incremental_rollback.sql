-- ============================================================================
-- MindCare Incremental Rollback Script (Non-Destructive terhadap data existing)
-- Mengembalikan skema ke kondisi pra-MC-04 (hanya hapus objek tambahan baru;
-- mempertahankan 3 penyakit, 21 gejala, 53 aturan_cf versi aktif, & riwayat).
-- ============================================================================

BEGIN;

-- 1. Guard keamanan: pastikan ada tepat 1 versi active sebelum menghapus aturan non-active
DO $$
DECLARE
  v_active_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_active_count
  FROM public.knowledge_versions
  WHERE status = 'active';

  IF v_active_count <> 1 THEN
    RAISE EXCEPTION 'Rollback dibatalkan: jumlah versi active harus tepat 1 (ditemukan: %).', v_active_count;
  END IF;
END $$;

-- 2. Hapus seluruh RLS policy baru TERLEBIH DAHULU (karena bergantung pada is_active_admin())
DROP POLICY IF EXISTS penyakit_public_select ON public.penyakit;
DROP POLICY IF EXISTS penyakit_admin_insert ON public.penyakit;
DROP POLICY IF EXISTS penyakit_admin_update ON public.penyakit;
DROP POLICY IF EXISTS gejala_public_select ON public.gejala;
DROP POLICY IF EXISTS gejala_admin_insert ON public.gejala;
DROP POLICY IF EXISTS gejala_admin_update ON public.gejala;
DROP POLICY IF EXISTS skala_jawaban_public_select ON public.skala_jawaban;
DROP POLICY IF EXISTS kv_select_active_or_admin ON public.knowledge_versions;
DROP POLICY IF EXISTS kv_admin_insert_draft ON public.knowledge_versions;
DROP POLICY IF EXISTS kv_admin_update_draft ON public.knowledge_versions;
DROP POLICY IF EXISTS aturan_select_active_or_admin ON public.aturan_cf;
DROP POLICY IF EXISTS aturan_admin_insert_draft ON public.aturan_cf;
DROP POLICY IF EXISTS aturan_admin_update_draft ON public.aturan_cf;
DROP POLICY IF EXISTS aturan_admin_delete_draft ON public.aturan_cf;
DROP POLICY IF EXISTS admin_memberships_select_self ON public.admin_memberships;
DROP POLICY IF EXISTS riwayat_insert_only ON public.riwayat_konsultasi;

-- 3. Hapus trigger & function tambahan
DROP TRIGGER IF EXISTS trg_guard_aturan_cf_draft_only ON public.aturan_cf;
DROP TRIGGER IF EXISTS trg_guard_knowledge_version_update ON public.knowledge_versions;
DROP TRIGGER IF EXISTS trg_guard_knowledge_version_delete ON public.knowledge_versions;
DROP FUNCTION IF EXISTS public.activate_knowledge_version(BIGINT);
DROP FUNCTION IF EXISTS public.guard_knowledge_version_update();
DROP FUNCTION IF EXISTS public.guard_knowledge_version_delete();
DROP FUNCTION IF EXISTS public.guard_aturan_cf_draft_only();
DROP FUNCTION IF EXISTS public.is_active_admin();

-- 4. Hapus aturan draft & archived saja (pertahankan 53 aturan versi active)
DELETE FROM public.aturan_cf
WHERE version_id IN (
  SELECT id FROM public.knowledge_versions WHERE status <> 'active'
);

-- 5. Kembalikan constraint unik lama pada aturan_cf
ALTER TABLE public.aturan_cf
  DROP CONSTRAINT IF EXISTS uq_aturan_cf_version_pair,
  DROP CONSTRAINT IF EXISTS chk_aturan_cf_pakar_positive,
  DROP COLUMN IF EXISTS version_id,
  DROP COLUMN IF EXISTS source_note,
  DROP COLUMN IF EXISTS created_at;

ALTER TABLE public.aturan_cf
  ADD CONSTRAINT aturan_cf_penyakit_id_gejala_id_key UNIQUE (penyakit_id, gejala_id);

-- 6. Hapus kolom opsional tambahan
ALTER TABLE public.riwayat_konsultasi DROP COLUMN IF EXISTS version_id;
ALTER TABLE public.penyakit DROP COLUMN IF EXISTS updated_at;
ALTER TABLE public.gejala DROP COLUMN IF EXISTS updated_at;

-- 7. Hapus tabel baru saja (4 tabel existing utuh)
DROP TABLE IF EXISTS public.admin_memberships;
DROP TABLE IF EXISTS public.knowledge_versions;
DROP TABLE IF EXISTS public.skala_jawaban;

-- 8. Pulihkan 4 policy publik awal + grant baca/insert
GRANT SELECT ON public.penyakit, public.gejala, public.aturan_cf TO anon, authenticated;
GRANT INSERT ON public.riwayat_konsultasi TO anon, authenticated;

CREATE POLICY "Baca publik penyakit" ON public.penyakit FOR SELECT TO public USING (true);
CREATE POLICY "Baca publik gejala" ON public.gejala FOR SELECT TO public USING (true);
CREATE POLICY "Baca publik aturan" ON public.aturan_cf FOR SELECT TO public USING (true);
CREATE POLICY "Simpan publik riwayat" ON public.riwayat_konsultasi FOR INSERT TO public WITH CHECK (true);

COMMIT;
