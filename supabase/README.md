# MindCare Database Preparation — Draft Schema & Migration (`supabase/`)

> [!IMPORTANT]
> **Status Draft**: File SQL di folder ini merupakan **rancangan draft** berdasarkan analisis source code MindCare (`certaintyFactor.ts`, `database.ts`, `supabaseClient.ts`, `mockGejala.json`, `ConsultationPage.tsx`) sambil menunggu akses ke database Supabase existing milik anggota tim (Jek).
> **Jangan menganggap draft ini identik dengan skema produksi aktual** dan **jangan menjalankan SQL terhadap database produksi**. Setelah skema existing tersedia, seluruh migration wajib disesuaikan menjadi incremental dan non-destructive.

## Checklist Inspeksi Setelah Akses Supabase Existing Diberikan
1. Periksa daftar tabel aktual (`penyakit`, `gejala`, `aturan_cf`, `riwayat_konsultasi`, dan tabel lain bila ada).
2. Periksa tipe kolom, primary key, foreign key, unique constraint, dan check constraint existing.
3. Periksa status RLS (`relrowsecurity`) dan seluruh policy existing di `pg_policies`.
4. Periksa trigger dan function existing di schema `public`.
5. Sesuaikan migration menjadi incremental (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, tambah tabel `knowledge_versions`, `skala_jawaban`, `admin_memberships`, serta migrasi data `aturan_cf` existing ke versi `v1.0-baseline` tanpa menghapus data).

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
  penyakit ||--o{ aturan_cf : "memiliki aturan"
  gejala ||--o{ aturan_cf : "menjadi premis"
  knowledge_versions ||--o{ aturan_cf : "mengelompokkan"
  knowledge_versions ||--o{ riwayat_konsultasi : "versi saat skrining"
  auth_users ||--o| admin_memberships : "otorisasi admin"

  penyakit {
    varchar id PK "P01..P03"
    varchar nama_penyakit
    varchar istilah_medis
    text deskripsi
    text solusi_ringan
    text solusi_sedang
    text solusi_berat
  }

  gejala {
    varchar id PK "G01..G21"
    varchar nama_gejala
    varchar kategori_terkait
    text pertanyaan_kuesioner
  }

  skala_jawaban {
    numeric value PK "0.00, 0.33, 0.67, 1.00"
    varchar label UK
    text keterangan
    smallint urutan UK
  }

  knowledge_versions {
    bigserial id PK
    varchar version_code UK
    varchar status "draft | active | archived"
    text source_reference
    uuid created_by FK
    uuid activated_by FK
    timestamptz activated_at
  }

  aturan_cf {
    bigserial id PK
    bigint version_id FK
    varchar penyakit_id FK
    varchar gejala_id FK
    numeric cf_pakar "0 < cf <= 1"
    text source_note
  }

  admin_memberships {
    uuid user_id PK
    varchar role "admin"
    boolean active
    uuid granted_by FK
    timestamptz granted_at
  }

  riwayat_konsultasi {
    uuid id PK
    bigint version_id FK
    varchar nama_pengguna
    int usia "10..100"
    varchar jenis_kelamin
    varchar penyakit_tertinggi
    numeric nilai_cf_tertinggi "0..1"
    numeric persentase_cf "0..100"
    jsonb detail_perhitungan
    timestamptz tanggal_konsultasi
  }
```

## 2. Data Dictionary & Integrity Rules
- **`penyakit`**: 3 hipotesis (`P01`, `P02`, `P03`), `CHECK (id ~ '^P[0-9]{2}$')`.
- **`gejala`**: 21 gejala (`G01`–`G21`), `CHECK (id ~ '^G[0-9]{2}$')`.
- **`skala_jawaban`**: 4 nilai skala tetap (`0.00`, `0.33`, `0.67`, `1.00`), read-only via RLS.
- **`knowledge_versions`**: partial unique index `uq_knowledge_versions_single_active` menjamin maksimal 1 versi `active`; trigger `trg_guard_knowledge_version_update` melarang edit langsung versi `active`/`archived`.
- **`aturan_cf`**: `UNIQUE (version_id, penyakit_id, gejala_id)` mencegah duplikasi pasangan; `CHECK (cf_pakar > 0 AND cf_pakar <= 1)`; trigger `trg_guard_aturan_cf_draft_only` memastikan mutasi hanya terjadi pada versi `draft`.
- **`admin_memberships`**: memetakan `auth.users.id` ke role `'admin'`; hanya dapat diisi melalui Supabase Dashboard / SQL administrator (tidak ada `INSERT/UPDATE/DELETE` bagi `anon`/`authenticated`).
- **`riwayat_konsultasi`**: write-only (`INSERT` tervalidasi); tidak ada policy `SELECT`/`UPDATE`/`DELETE` bagi `anon`, `authenticated`, maupun admin.

## 3. Matriks Keamanan & RLS Policy
| Tabel | `anon` (Publik) | `authenticated` Non-Admin | `authenticated` Admin Aktif |
|---|---|---|---|
| `penyakit` | `SELECT` | `SELECT` | `SELECT`, `INSERT`, `UPDATE` |
| `gejala` | `SELECT` | `SELECT` | `SELECT`, `INSERT`, `UPDATE` |
| `skala_jawaban` | `SELECT` | `SELECT` | `SELECT` (read-only) |
| `knowledge_versions` | `SELECT` (`active` saja) | `SELECT` (`active` saja) | `SELECT` semua; `INSERT`/`UPDATE` (`draft` saja); aktivasi via RPC `activate_knowledge_version()` |
| `aturan_cf` | `SELECT` (`active` saja) | `SELECT` (`active` saja) | `SELECT` semua; `INSERT`/`UPDATE`/`DELETE` (`draft` saja) |
| `admin_memberships` | Deny | `SELECT` baris sendiri | `SELECT` baris sendiri (tidak bisa self-promote) |
| `riwayat_konsultasi` | `INSERT` saja | `INSERT` saja | `INSERT` saja (tidak bisa baca riwayat pasien) |

## 4. Urutan Eksekusi Setup (Setelah Approval G2)
1. Jalankan `supabase/migrations/202612300001_mindcare_core_schema.sql`.
2. Jalankan `supabase/migrations/202612300002_mindcare_auth_rls_and_atomic_activation.sql`.
3. Jalankan `supabase/seed/202612300001_mindcare_baseline_seed.sql`.
4. Provision akun admin pengujian melalui **Supabase Dashboard → Authentication → Users** (jangan simpan password di kode), lalu daftarkan UUID-nya di `public.admin_memberships`:
   ```sql
   INSERT INTO public.admin_memberships (user_id, role, active, notes)
   VALUES ('<UUID_ADMIN_PENGUJIAN>', 'admin', TRUE, 'Akun admin development mindcare-dev');
   ```
5. Rollback (hanya untuk dev): `supabase/migrations/202612300001_rollback.sql`.
