-- ============================================================================
-- MindCare Development Database — Rollback Script (Development Only)
-- WARNING: Hanya untuk rollback environment development mindcare-dev.
-- ============================================================================

DROP TRIGGER IF EXISTS trg_guard_aturan_cf_draft_only ON public.aturan_cf;
DROP TRIGGER IF EXISTS trg_guard_knowledge_version_update ON public.knowledge_versions;

DROP FUNCTION IF EXISTS public.activate_knowledge_version(BIGINT);
DROP FUNCTION IF EXISTS public.guard_knowledge_version_update();
DROP FUNCTION IF EXISTS public.guard_aturan_cf_draft_only();
DROP FUNCTION IF EXISTS public.is_active_admin();

DROP TABLE IF EXISTS public.riwayat_konsultasi;
DROP TABLE IF EXISTS public.admin_memberships;
DROP TABLE IF EXISTS public.aturan_cf;
DROP TABLE IF EXISTS public.knowledge_versions;
DROP TABLE IF EXISTS public.skala_jawaban;
DROP TABLE IF EXISTS public.gejala;
DROP TABLE IF EXISTS public.penyakit;
