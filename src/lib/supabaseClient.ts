// src/lib/supabaseClient.ts
// Klien Supabase MindCare (development: mindcare-dev) — hanya memakai anon/publishable key.
// JANGAN pernah memasukkan service-role key pada frontend.

import { createClient, type Session, type SupabaseClient, type User } from '@supabase/supabase-js';
import type {
  ActiveKnowledgeBundle,
  AturanCF,
  Gejala,
  KnowledgeVersion,
  Penyakit,
  RiwayatKonsultasiInsert,
  RuleCFData,
} from '../types/database';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

/**
 * Pure helper untuk mengevaluasi izin fixture mode.
 * Fixture mode HANYA diperbolehkan saat development/testing (isDev === true).
 * Pada production build (isDev === false), selalu bernilai false.
 */
export function resolveFixtureMode(isDev: boolean, flagValue: string | undefined): boolean {
  return Boolean(isDev) && flagValue === 'true';
}

export const isFixtureModeEnabled = (): boolean =>
  resolveFixtureMode(import.meta.env.DEV, import.meta.env.VITE_USE_FIXTURE_MODE as string | undefined);

export const hasSupabaseConfig = (): boolean =>
  Boolean(supabaseUrl && supabaseKey);

export type KnowledgeLoadErrorCode = 'DB_UNAVAILABLE' | 'KNOWLEDGE_INVALID';

export class KnowledgeLoadError extends Error {
  readonly code: KnowledgeLoadErrorCode;

  constructor(code: KnowledgeLoadErrorCode, message: string) {
    super(message);
    this.name = 'KnowledgeLoadError';
    this.code = code;
  }
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!supabaseUrl || !supabaseKey) {
    throw new KnowledgeLoadError(
      'DB_UNAVAILABLE',
      'Konfigurasi database Supabase belum tersedia (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diatur).'
    );
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedClient;
}

/** Ambil 3 penyakit (P01-P03). */
export async function ambilPenyakit(): Promise<Penyakit[]> {
  const client = getSupabaseClient();
  const { data, error } = await client.from('penyakit').select('*').order('id');
  if (error) {
    throw new KnowledgeLoadError(
      'DB_UNAVAILABLE',
      `Gagal mengambil master kondisi dari database: ${error.message}`
    );
  }
  return (data ?? []) as Penyakit[];
}

/** Ambil 21 gejala (G01-G21) beserta kalimat pertanyaan kuesioner. */
export async function ambilGejala(): Promise<Gejala[]> {
  const client = getSupabaseClient();
  const { data, error } = await client.from('gejala').select('*').order('id');
  if (error) {
    throw new KnowledgeLoadError(
      'DB_UNAVAILABLE',
      `Gagal mengambil master gejala dari database: ${error.message}`
    );
  }
  return (data ?? []) as Gejala[];
}

/** Ambil versi basis pengetahuan aktif saat ini (status = 'active'). */
export async function ambilVersiAktif(): Promise<KnowledgeVersion | null> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('knowledge_versions')
    .select('*')
    .eq('status', 'active')
    .maybeSingle();
  if (error) {
    throw new KnowledgeLoadError(
      'DB_UNAVAILABLE',
      `Gagal mengambil versi basis pengetahuan aktif: ${error.message}`
    );
  }
  return (data as KnowledgeVersion | null) ?? null;
}

/** Ambil seluruh aturan CF milik versi aktif tertentu. */
export async function ambilAturanByVersion(versionId: number): Promise<AturanCF[]> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('aturan_cf')
    .select('id, version_id, penyakit_id, gejala_id, cf_pakar, source_note, created_at')
    .eq('version_id', versionId)
    .order('penyakit_id')
    .order('gejala_id');
  if (error) {
    throw new KnowledgeLoadError(
      'DB_UNAVAILABLE',
      `Gagal mengambil aturan CF aktif dari database: ${error.message}`
    );
  }
  return (data ?? []).map((r) => ({
    ...r,
    cf_pakar: Number(r.cf_pakar),
  })) as AturanCF[];
}

/** Helper kompatibilitas: ambil aturan CF versi aktif dalam format mesin CF. */
export async function ambilRuleCF(): Promise<RuleCFData[]> {
  const activeVersion = await ambilVersiAktif();
  if (!activeVersion) {
    throw new KnowledgeLoadError(
      'KNOWLEDGE_INVALID',
      'Tidak ditemukan versi basis pengetahuan berstatus aktif di database.'
    );
  }
  const aturan = await ambilAturanByVersion(activeVersion.id);
  return aturan.map((a) => ({
    penyakitId: a.penyakit_id,
    gejalaId: a.gejala_id,
    cfPakar: a.cf_pakar,
  }));
}

/**
 * Validasi dan muat bundel basis pengetahuan aktif dari Supabase.
 * Membedakan kegagalan koneksi DB ('DB_UNAVAILABLE') dari data kosong/tidak valid ('KNOWLEDGE_INVALID').
 */
export async function ambilBasisPengetahuanAktif(): Promise<ActiveKnowledgeBundle> {
  const [version, penyakit, gejala] = await Promise.all([
    ambilVersiAktif(),
    ambilPenyakit(),
    ambilGejala(),
  ]);

  if (!version) {
    throw new KnowledgeLoadError(
      'KNOWLEDGE_INVALID',
      'Basis pengetahuan belum memiliki versi berstatus aktif.'
    );
  }

  const aturan = await ambilAturanByVersion(version.id);
  if (penyakit.length < 3 || gejala.length === 0 || aturan.length === 0) {
    throw new KnowledgeLoadError(
      'KNOWLEDGE_INVALID',
      `Basis pengetahuan aktif (${version.version_code}) tidak lengkap (kondisi: ${penyakit.length}, gejala: ${gejala.length}, aturan: ${aturan.length}).`
    );
  }

  const invalidRule = aturan.find(
    (r) => !Number.isFinite(r.cf_pakar) || r.cf_pakar <= 0 || r.cf_pakar > 1
  );
  if (invalidRule) {
    throw new KnowledgeLoadError(
      'KNOWLEDGE_INVALID',
      `Ditemukan bobot CF Pakar tidak valid pada aturan ${invalidRule.penyakit_id}-${invalidRule.gejala_id}.`
    );
  }

  return {
    source: 'supabase',
    version,
    penyakit,
    gejala,
    rules: aturan.map((a) => ({
      penyakitId: a.penyakit_id,
      gejalaId: a.gejala_id,
      cfPakar: a.cf_pakar,
    })),
  };
}

/**
 * Simpan hasil konsultasi ke riwayat_konsultasi (write-only).
 * Jangan menambahkan .select() setelah .insert().
 */
export async function simpanRiwayat(data: RiwayatKonsultasiInsert): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.from('riwayat_konsultasi').insert(data);
  if (error) {
    throw new Error(`Gagal menyimpan riwayat konsultasi: ${error.message}`);
  }
}

// ============================================================================
// Fondasi Autentikasi & Otorisasi Admin (Supabase Auth + admin_memberships)
// ============================================================================

export interface AdminSessionStatus {
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<AdminSessionStatus> {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(error.message);
  }
  const isAdmin = await checkIsActiveAdmin();
  if (!isAdmin) {
    await client.auth.signOut();
    throw new Error('Akun berhasil masuk tetapi tidak memiliki hak administrator aktif.');
  }
  return {
    session: data.session,
    user: data.user,
    isAdmin: true,
  };
}

export async function signOutAdmin(): Promise<void> {
  if (!hasSupabaseConfig()) return;
  const client = getSupabaseClient();
  const { error } = await client.auth.signOut();
  if (error) {
    throw new Error(`Gagal keluar sesi admin: ${error.message}`);
  }
}

export async function checkIsActiveAdmin(): Promise<boolean> {
  const client = getSupabaseClient();
  const { data, error } = await client.rpc('is_active_admin');
  if (error) return false;
  return Boolean(data);
}

export async function getAdminSessionStatus(): Promise<AdminSessionStatus> {
  if (!hasSupabaseConfig()) {
    return { session: null, user: null, isAdmin: false };
  }
  const client = getSupabaseClient();
  const { data, error } = await client.auth.getSession();
  if (error || !data.session) {
    return { session: null, user: null, isAdmin: false };
  }
  const isAdmin = await checkIsActiveAdmin();
  return {
    session: data.session,
    user: data.session.user,
    isAdmin,
  };
}
