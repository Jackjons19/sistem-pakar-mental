// src/lib/supabaseClient.ts
// Jembatan antara aplikasi web dan database Supabase (dipegang Jack).
// Frontend CUKUP memanggil fungsi di bawah, tidak perlu menulis query sendiri.

import { createClient } from '@supabase/supabase-js'
import type {
  AturanCF,
  Gejala,
  Penyakit,
  RiwayatKonsultasiInsert,
  RuleCFData,
} from '../types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Variabel VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diisi. ' +
      'Salin .env.example menjadi .env lalu isi nilainya, kemudian restart "npm run dev".',
  )
}

export const supabase = createClient(supabaseUrl, supabaseKey)

/** Ambil 3 penyakit (P01-P03) beserta deskripsi dan 3 tingkat solusi. */
export async function ambilPenyakit(): Promise<Penyakit[]> {
  const { data, error } = await supabase.from('penyakit').select('*').order('id')
  if (error) throw new Error(`Gagal mengambil data penyakit: ${error.message}`)
  return (data ?? []) as Penyakit[]
}

/** Ambil 21 gejala (G01-G21) beserta kalimat pertanyaan kuesioner. */
export async function ambilGejala(): Promise<Gejala[]> {
  const { data, error } = await supabase.from('gejala').select('*').order('id')
  if (error) throw new Error(`Gagal mengambil data gejala: ${error.message}`)
  return (data ?? []) as Gejala[]
}

/** Ambil semua aturan bobot pakar dalam bentuk mentah (nama kolom database). */
export async function ambilAturan(): Promise<AturanCF[]> {
  const { data, error } = await supabase
    .from('aturan_cf')
    .select('id, penyakit_id, gejala_id, cf_pakar')
    .order('penyakit_id')
    .order('gejala_id')
  if (error) throw new Error(`Gagal mengambil data aturan: ${error.message}`)
  return (data ?? []).map((r) => ({ ...r, cf_pakar: Number(r.cf_pakar) })) as AturanCF[]
}

/**
 * Ambil aturan dalam format yang langsung bisa dipakai prosesDiagnosisCF()
 * di certaintyFactor.ts: [{ penyakitId, gejalaId, cfPakar }]
 */
export async function ambilRuleCF(): Promise<RuleCFData[]> {
  const aturan = await ambilAturan()
  return aturan.map((a) => ({
    penyakitId: a.penyakit_id,
    gejalaId: a.gejala_id,
    cfPakar: a.cf_pakar,
  }))
}

/**
 * Simpan hasil konsultasi ke riwayat_konsultasi.
 * PENTING: tabel ini hanya boleh DIISI, tidak bisa dibaca dari browser.
 * Jadi JANGAN menambahkan .select() setelah .insert(), akan error "permission denied".
 */
export async function simpanRiwayat(data: RiwayatKonsultasiInsert): Promise<void> {
  const { error } = await supabase.from('riwayat_konsultasi').insert(data)
  if (error) throw new Error(`Gagal menyimpan riwayat: ${error.message}`)
}
