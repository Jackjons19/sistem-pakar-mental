// src/lib/adminRepository.ts
// Service layer & repository abstraction untuk modul Administrator MindCare.
// Mendukung 2 mode eksplisit:
// 1) Supabase Live Mode (default & satu-satunya mode pada production build)
// 2) Development Fixture Mode (HANYA saat import.meta.env.DEV && VITE_USE_FIXTURE_MODE === 'true')

import mockGejala from '../data/mockGejala.json';
import {
  CF_RULES,
  GEJALA,
  PENYAKIT,
  SKALA_PILIHAN,
  type PenyakitId,
} from './certaintyFactor';
import {
  getSupabaseClient,
  isFixtureModeEnabled,
  signInAdmin,
  signOutAdmin,
  getAdminSessionStatus,
} from './supabaseClient';
import type {
  AturanCF,
  Gejala,
  KnowledgeVersion,
  Penyakit,
  SkalaJawaban,
} from '../types/database';

export interface AdminUserSession {
  email: string;
  userId: string;
  isAdmin: boolean;
  mode: 'supabase' | 'fixture';
}

export interface ConditionPatch {
  nama_penyakit: string;
  deskripsi: string | null;
  solusi_ringan: string | null;
  solusi_sedang: string | null;
  solusi_berat: string | null;
}

export interface SymptomPatch {
  nama_gejala: string;
  kategori_terkait: string | null;
  pertanyaan_kuesioner: string;
}

export interface AdminRepository {
  readonly mode: 'supabase' | 'fixture';
  login(email: string, password: string): Promise<AdminUserSession>;
  logout(): Promise<void>;
  getSession(): Promise<AdminUserSession | null>;
  listConditions(): Promise<Penyakit[]>;
  updateCondition(id: string, patch: ConditionPatch): Promise<Penyakit>;
  listSymptoms(): Promise<Gejala[]>;
  updateSymptom(id: string, patch: SymptomPatch): Promise<Gejala>;
  listResponseScale(): Promise<SkalaJawaban[]>;
  listVersions(): Promise<KnowledgeVersion[]>;
  listRulesByVersion(versionId: number): Promise<AturanCF[]>;
  createDraftVersion(
    versionCode: string,
    sourceReference: string,
    notes: string,
    copyFromVersionId?: number
  ): Promise<KnowledgeVersion>;
  upsertDraftRule(
    versionId: number,
    penyakitId: PenyakitId,
    gejalaId: string,
    cfPakar: number,
    sourceNote?: string
  ): Promise<AturanCF>;
  deleteDraftRule(
    versionId: number,
    penyakitId: PenyakitId,
    gejalaId: string
  ): Promise<void>;
  activateVersion(versionId: number): Promise<KnowledgeVersion>;
}

// ============================================================================
// Implementasi 1: Supabase Live Repository (Production & Integrated Dev)
// ============================================================================

class SupabaseAdminRepository implements AdminRepository {
  readonly mode = 'supabase' as const;

  async login(email: string, password: string): Promise<AdminUserSession> {
    const status = await signInAdmin(email, password);
    if (!status.user || !status.isAdmin) {
      throw new Error('Autentikasi administrator gagal.');
    }
    return {
      email: status.user.email ?? email,
      userId: status.user.id,
      isAdmin: true,
      mode: 'supabase',
    };
  }

  async logout(): Promise<void> {
    await signOutAdmin();
  }

  async getSession(): Promise<AdminUserSession | null> {
    const status = await getAdminSessionStatus();
    if (!status.session || !status.user || !status.isAdmin) return null;
    return {
      email: status.user.email ?? 'admin',
      userId: status.user.id,
      isAdmin: true,
      mode: 'supabase',
    };
  }

  async listConditions(): Promise<Penyakit[]> {
    const client = getSupabaseClient();
    const { data, error } = await client.from('penyakit').select('*').order('id');
    if (error) throw new Error(`Gagal memuat master kondisi: ${error.message}`);
    return (data ?? []) as Penyakit[];
  }

  async updateCondition(id: string, patch: ConditionPatch): Promise<Penyakit> {
    if (!patch.nama_penyakit.trim()) {
      throw new Error('Nama kondisi wajib diisi.');
    }
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('penyakit')
      .update({
        nama_penyakit: patch.nama_penyakit.trim(),
        deskripsi: patch.deskripsi?.trim() || null,
        solusi_ringan: patch.solusi_ringan?.trim() || null,
        solusi_sedang: patch.solusi_sedang?.trim() || null,
        solusi_berat: patch.solusi_berat?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(`Gagal memperbarui kondisi ${id}: ${error.message}`);
    return data as Penyakit;
  }

  async listSymptoms(): Promise<Gejala[]> {
    const client = getSupabaseClient();
    const { data, error } = await client.from('gejala').select('*').order('id');
    if (error) throw new Error(`Gagal memuat master gejala: ${error.message}`);
    return (data ?? []) as Gejala[];
  }

  async updateSymptom(id: string, patch: SymptomPatch): Promise<Gejala> {
    if (!patch.nama_gejala.trim() || !patch.pertanyaan_kuesioner.trim()) {
      throw new Error('Nama gejala dan pertanyaan kuesioner wajib diisi.');
    }
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('gejala')
      .update({
        nama_gejala: patch.nama_gejala.trim(),
        kategori_terkait: patch.kategori_terkait?.trim() || null,
        pertanyaan_kuesioner: patch.pertanyaan_kuesioner.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(`Gagal memperbarui gejala ${id}: ${error.message}`);
    return data as Gejala;
  }

  async listResponseScale(): Promise<SkalaJawaban[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('skala_jawaban')
      .select('*')
      .order('urutan');
    if (error) {
      throw new Error(`Gagal memuat skala jawaban: ${error.message}`);
    }
    return (data ?? []).map((r) => ({
      ...r,
      value: Number(r.value),
    })) as SkalaJawaban[];
  }

  async listVersions(): Promise<KnowledgeVersion[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('knowledge_versions')
      .select('*')
      .order('id', { ascending: false });
    if (error) throw new Error(`Gagal memuat versi pengetahuan: ${error.message}`);
    return (data ?? []) as KnowledgeVersion[];
  }

  async listRulesByVersion(versionId: number): Promise<AturanCF[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('aturan_cf')
      .select('id, version_id, penyakit_id, gejala_id, cf_pakar, source_note, created_at')
      .eq('version_id', versionId)
      .order('penyakit_id')
      .order('gejala_id');
    if (error) throw new Error(`Gagal memuat aturan CF: ${error.message}`);
    return (data ?? []).map((r) => ({
      ...r,
      cf_pakar: Number(r.cf_pakar),
    })) as AturanCF[];
  }

  async createDraftVersion(
    versionCode: string,
    sourceReference: string,
    notes: string,
    copyFromVersionId?: number
  ): Promise<KnowledgeVersion> {
    if (!versionCode.trim() || !sourceReference.trim()) {
      throw new Error('Kode versi dan sumber referensi wajib diisi.');
    }
    const client = getSupabaseClient();
    const { data: created, error } = await client
      .from('knowledge_versions')
      .insert({
        version_code: versionCode.trim(),
        status: 'draft',
        source_reference: sourceReference.trim(),
        notes: notes.trim() || null,
      })
      .select()
      .single();
    if (error) throw new Error(`Gagal membuat draft versi: ${error.message}`);

    const version = created as KnowledgeVersion;
    if (copyFromVersionId) {
      const sourceRules = await this.listRulesByVersion(copyFromVersionId);
      if (sourceRules.length > 0) {
        const { error: copyError } = await client.from('aturan_cf').insert(
          sourceRules.map((r) => ({
            version_id: version.id,
            penyakit_id: r.penyakit_id,
            gejala_id: r.gejala_id,
            cf_pakar: r.cf_pakar,
            source_note: r.source_note ?? `Disalin dari versi #${copyFromVersionId}`,
          }))
        );
        if (copyError) {
          throw new Error(`Draft dibuat, tetapi gagal menyalin aturan: ${copyError.message}`);
        }
      }
    }
    return version;
  }

  async upsertDraftRule(
    versionId: number,
    penyakitId: PenyakitId,
    gejalaId: string,
    cfPakar: number,
    sourceNote?: string
  ): Promise<AturanCF> {
    if (!Number.isFinite(cfPakar) || cfPakar <= 0 || cfPakar > 1) {
      throw new Error('Nilai CF Pakar harus berada pada rentang (0, 1].');
    }
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('aturan_cf')
      .upsert(
        {
          version_id: versionId,
          penyakit_id: penyakitId,
          gejala_id: gejalaId,
          cf_pakar: cfPakar,
          source_note: sourceNote?.trim() || null,
        },
        { onConflict: 'version_id,penyakit_id,gejala_id' }
      )
      .select()
      .single();
    if (error) throw new Error(`Gagal menyimpan aturan draft: ${error.message}`);
    return { ...(data as AturanCF), cf_pakar: Number(data.cf_pakar) };
  }

  async deleteDraftRule(
    versionId: number,
    penyakitId: PenyakitId,
    gejalaId: string
  ): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('aturan_cf')
      .delete()
      .eq('version_id', versionId)
      .eq('penyakit_id', penyakitId)
      .eq('gejala_id', gejalaId);
    if (error) throw new Error(`Gagal menghapus aturan draft: ${error.message}`);
  }

  async activateVersion(versionId: number): Promise<KnowledgeVersion> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc('activate_knowledge_version', {
      p_version_id: versionId,
    });
    if (error) throw new Error(`Gagal mengaktifkan versi: ${error.message}`);
    return data as KnowledgeVersion;
  }
}

// ============================================================================
// Implementasi 2: Development Fixture Repository (TERISOLASI, HANYA DEV/TEST)
// ============================================================================

const FIXTURE_STORAGE_KEY = 'mindcare_dev_fixture_store_v1';
const FIXTURE_SESSION_KEY = 'mindcare_dev_fixture_session_v1';

interface FixtureStore {
  conditions: Penyakit[];
  symptoms: Gejala[];
  versions: KnowledgeVersion[];
  rules: AturanCF[];
  nextVersionId: number;
  nextRuleId: number;
}

function buildInitialFixtureStore(): FixtureStore {
  const now = new Date().toISOString();
  const conditions: Penyakit[] = Object.values(PENYAKIT).map((p) => ({
    id: p.id,
    nama_penyakit: p.nama,
    istilah_medis: p.istilahMedis,
    deskripsi: p.deskripsi,
    solusi_ringan: 'Perawatan mandiri & manajemen waktu belajar.',
    solusi_sedang: 'Pendampingan konseling UPT-BK kampus atau psikolog.',
    solusi_berat: 'Evaluasi profesional psikiater/psikolog klinis segera.',
    created_at: now,
    updated_at: now,
  }));

  const symptoms: Gejala[] = (
    mockGejala as Array<{
      id: string;
      nama_gejala: string;
      kategori_terkait: string;
      pertanyaan_kuesioner: string;
    }>
  ).map((g) => ({
    id: g.id,
    nama_gejala: GEJALA[g.id]?.nama ?? g.nama_gejala,
    kategori_terkait: g.kategori_terkait,
    pertanyaan_kuesioner: g.pertanyaan_kuesioner,
    created_at: now,
    updated_at: now,
  }));

  const versions: KnowledgeVersion[] = [
    {
      id: 1,
      version_code: 'v1.0-baseline',
      status: 'active',
      source_reference:
        'Basis pengetahuan standar MindCare (53 aturan single-premise positif)',
      notes: 'Versi aktif awal (3 hipotesis, 21 gejala, 53 aturan CF positif).',
      activated_at: now,
      created_at: now,
      updated_at: now,
    },
  ];

  const rules: AturanCF[] = CF_RULES.map((r, idx) => ({
    id: idx + 1,
    version_id: 1,
    penyakit_id: r.penyakitId,
    gejala_id: r.gejalaId,
    cf_pakar: r.cfPakar,
    source_note: 'Basis pengetahuan standar MindCare',
    created_at: now,
  }));

  return {
    conditions,
    symptoms,
    versions,
    rules,
    nextVersionId: 2,
    nextRuleId: rules.length + 1,
  };
}

export class FixtureAdminRepository implements AdminRepository {
  readonly mode = 'fixture' as const;
  private memoryStore: FixtureStore | null = null;
  private memorySession: AdminUserSession | null = null;

  private readStore(): FixtureStore {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(FIXTURE_STORAGE_KEY);
      if (raw) {
        try {
          return JSON.parse(raw) as FixtureStore;
        } catch {
          // Reset jika korup
        }
      }
      const initial = buildInitialFixtureStore();
      window.sessionStorage.setItem(FIXTURE_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    if (!this.memoryStore) {
      this.memoryStore = buildInitialFixtureStore();
    }
    return this.memoryStore;
  }

  private writeStore(store: FixtureStore): void {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(FIXTURE_STORAGE_KEY, JSON.stringify(store));
    } else {
      this.memoryStore = store;
    }
  }

  async login(email: string, password: string): Promise<AdminUserSession> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Masukkan alamat email administrator yang valid.');
    }
    if (password.length < 6) {
      throw new Error('Password minimal 6 karakter.');
    }
    // Khusus Development Fixture Mode: tolak email non-admin untuk uji negatif
    if (cleanEmail.startsWith('nonadmin@')) {
      throw new Error(
        'Akun terautentikasi tetapi tidak memiliki hak administrator aktif (simulasi non-admin).'
      );
    }
    const session: AdminUserSession = {
      email: cleanEmail,
      userId: 'fixture-admin-dev-only',
      isAdmin: true,
      mode: 'fixture',
    };
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(FIXTURE_SESSION_KEY, JSON.stringify(session));
    } else {
      this.memorySession = session;
    }
    return session;
  }

  async logout(): Promise<void> {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(FIXTURE_SESSION_KEY);
    }
    this.memorySession = null;
  }

  async getSession(): Promise<AdminUserSession | null> {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(FIXTURE_SESSION_KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as AdminUserSession;
      } catch {
        return null;
      }
    }
    return this.memorySession;
  }

  async listConditions(): Promise<Penyakit[]> {
    return [...this.readStore().conditions];
  }

  async updateCondition(id: string, patch: ConditionPatch): Promise<Penyakit> {
    if (!patch.nama_penyakit.trim()) {
      throw new Error('Nama kondisi wajib diisi.');
    }
    const store = this.readStore();
    const idx = store.conditions.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error(`Kondisi ${id} tidak ditemukan.`);
    const updated: Penyakit = {
      ...store.conditions[idx],
      nama_penyakit: patch.nama_penyakit.trim(),
      deskripsi: patch.deskripsi?.trim() || null,
      solusi_ringan: patch.solusi_ringan?.trim() || null,
      solusi_sedang: patch.solusi_sedang?.trim() || null,
      solusi_berat: patch.solusi_berat?.trim() || null,
      updated_at: new Date().toISOString(),
    };
    store.conditions[idx] = updated;
    this.writeStore(store);
    return updated;
  }

  async listSymptoms(): Promise<Gejala[]> {
    return [...this.readStore().symptoms];
  }

  async updateSymptom(id: string, patch: SymptomPatch): Promise<Gejala> {
    if (!patch.nama_gejala.trim() || !patch.pertanyaan_kuesioner.trim()) {
      throw new Error('Nama gejala dan pertanyaan kuesioner wajib diisi.');
    }
    const store = this.readStore();
    const idx = store.symptoms.findIndex((s) => s.id === id);
    if (idx < 0) throw new Error(`Gejala ${id} tidak ditemukan.`);
    const updated: Gejala = {
      ...store.symptoms[idx],
      nama_gejala: patch.nama_gejala.trim(),
      kategori_terkait: patch.kategori_terkait?.trim() || null,
      pertanyaan_kuesioner: patch.pertanyaan_kuesioner.trim(),
      updated_at: new Date().toISOString(),
    };
    store.symptoms[idx] = updated;
    this.writeStore(store);
    return updated;
  }

  async listResponseScale(): Promise<SkalaJawaban[]> {
    return SKALA_PILIHAN.map((s, idx) => ({
      value: s.value,
      label: s.label,
      keterangan: s.keterangan,
      urutan: idx + 1,
    }));
  }

  async listVersions(): Promise<KnowledgeVersion[]> {
    return [...this.readStore().versions].sort((a, b) => b.id - a.id);
  }

  async listRulesByVersion(versionId: number): Promise<AturanCF[]> {
    return this.readStore()
      .rules.filter((r) => r.version_id === versionId)
      .sort((a, b) =>
        a.penyakit_id !== b.penyakit_id
          ? a.penyakit_id.localeCompare(b.penyakit_id)
          : a.gejala_id.localeCompare(b.gejala_id)
      );
  }

  async createDraftVersion(
    versionCode: string,
    sourceReference: string,
    notes: string,
    copyFromVersionId?: number
  ): Promise<KnowledgeVersion> {
    const cleanCode = versionCode.trim();
    const cleanSource = sourceReference.trim();
    if (!cleanCode || !cleanSource) {
      throw new Error('Kode versi dan sumber referensi wajib diisi.');
    }
    const store = this.readStore();
    if (store.versions.some((v) => v.version_code === cleanCode)) {
      throw new Error(`Kode versi "${cleanCode}" sudah digunakan.`);
    }
    const now = new Date().toISOString();
    const draft: KnowledgeVersion = {
      id: store.nextVersionId++,
      version_code: cleanCode,
      status: 'draft',
      source_reference: cleanSource,
      notes: notes.trim() || null,
      created_at: now,
      updated_at: now,
    };
    store.versions.push(draft);

    if (copyFromVersionId) {
      const sourceRules = store.rules.filter((r) => r.version_id === copyFromVersionId);
      for (const r of sourceRules) {
        store.rules.push({
          ...r,
          id: store.nextRuleId++,
          version_id: draft.id,
          created_at: now,
        });
      }
    }
    this.writeStore(store);
    return draft;
  }

  async upsertDraftRule(
    versionId: number,
    penyakitId: PenyakitId,
    gejalaId: string,
    cfPakar: number,
    sourceNote?: string
  ): Promise<AturanCF> {
    if (!Number.isFinite(cfPakar) || cfPakar <= 0 || cfPakar > 1) {
      throw new Error('Nilai CF Pakar harus berada pada rentang (0, 1].');
    }
    const store = this.readStore();
    const version = store.versions.find((v) => v.id === versionId);
    if (!version) throw new Error(`Versi #${versionId} tidak ditemukan.`);
    if (version.status !== 'draft') {
      throw new Error(
        `Versi berstatus "${version.status}" bersifat immutable. Buat draft baru terlebih dahulu.`
      );
    }

    const existingIdx = store.rules.findIndex(
      (r) =>
        r.version_id === versionId &&
        r.penyakit_id === penyakitId &&
        r.gejala_id === gejalaId
    );
    const now = new Date().toISOString();
    if (existingIdx >= 0) {
      const updated: AturanCF = {
        ...store.rules[existingIdx],
        cf_pakar: cfPakar,
        source_note: sourceNote?.trim() || store.rules[existingIdx].source_note,
      };
      store.rules[existingIdx] = updated;
      this.writeStore(store);
      return updated;
    }

    const created: AturanCF = {
      id: store.nextRuleId++,
      version_id: versionId,
      penyakit_id: penyakitId,
      gejala_id: gejalaId,
      cf_pakar: cfPakar,
      source_note: sourceNote?.trim() || 'Draft edit lokal',
      created_at: now,
    };
    store.rules.push(created);
    this.writeStore(store);
    return created;
  }

  async deleteDraftRule(
    versionId: number,
    penyakitId: PenyakitId,
    gejalaId: string
  ): Promise<void> {
    const store = this.readStore();
    const version = store.versions.find((v) => v.id === versionId);
    if (!version || version.status !== 'draft') {
      throw new Error('Hanya aturan pada versi draft yang dapat dihapus.');
    }
    store.rules = store.rules.filter(
      (r) =>
        !(
          r.version_id === versionId &&
          r.penyakit_id === penyakitId &&
          r.gejala_id === gejalaId
        )
    );
    this.writeStore(store);
  }

  async activateVersion(versionId: number): Promise<KnowledgeVersion> {
    const store = this.readStore();
    const target = store.versions.find((v) => v.id === versionId);
    if (!target) throw new Error(`Versi #${versionId} tidak ditemukan.`);
    if (target.status !== 'draft') {
      throw new Error('Hanya versi berstatus draft yang dapat diaktifkan.');
    }
    if (!target.source_reference.trim()) {
      throw new Error('source_reference wajib diisi sebelum aktivasi.');
    }
    const targetRules = store.rules.filter((r) => r.version_id === versionId);
    const coveredHypotheses = new Set(targetRules.map((r) => r.penyakit_id));
    if (targetRules.length === 0 || coveredHypotheses.size < 3) {
      throw new Error(
        `Versi draft tidak lengkap: membutuhkan aturan CF valid untuk seluruh 3 hipotesis (aturan: ${targetRules.length}, hipotesis: ${coveredHypotheses.size}).`
      );
    }

    const now = new Date().toISOString();
    for (const v of store.versions) {
      if (v.status === 'active') {
        v.status = 'archived';
        v.updated_at = now;
      }
    }
    target.status = 'active';
    target.activated_at = now;
    target.updated_at = now;
    this.writeStore(store);
    return { ...target };
  }
}

let cachedRepo: AdminRepository | null = null;

export function getAdminRepository(): AdminRepository {
  if (!cachedRepo) {
    cachedRepo = isFixtureModeEnabled()
      ? new FixtureAdminRepository()
      : new SupabaseAdminRepository();
  }
  return cachedRepo;
}
