-- ============================================================================
-- MindCare Development Database — Baseline Seed (Verified vs commit 8891d94c)
-- Isi: 3 Hipotesis (P01-P03), 21 Gejala (G01-G21), 4 Skala Jawaban,
--      1 Versi Aktif (v1.0-baseline), dan 53 Aturan CF Positif.
-- Tidak memuat kredensial admin atau data pribadi pengguna.
-- ============================================================================

BEGIN;

-- 1. Master Kondisi / Hipotesis (3 baris)
INSERT INTO public.penyakit (id, nama_penyakit, istilah_medis, deskripsi, solusi_ringan, solusi_sedang, solusi_berat)
VALUES
  (
    'P01',
    'Depresi Akademik',
    'Major Depressive Disorder (Academic Context)',
    'Penurunan suasana hati menetap, anhedonia (hilang minat), pesimisme kognitif, dan keputusasaan menghadapi studi.',
    'Gunakan teknik Pomodoro, jaga tidur 7-8 jam, dan lakukan olahraga aerobik ringan 20 menit.',
    'Manfaatkan layanan konseling UPT-BK kampus atau psikolog Puskesmas, dan diskusikan target studi bersama dosen pembimbing.',
    'Jadwalkan evaluasi klinis segera dengan psikiater/psikolog klinis dan hubungi layanan krisis 119 ext 8 jika diperlukan.'
  ),
  (
    'P02',
    'Kecemasan Akademik (Anxiety)',
    'Generalized Anxiety Disorder (Academic Context)',
    'Kekhawatiran berlebihan dan kecemasan antisipatoris disertai gejala otonom (tremor, takikardia, hiperventilasi).',
    'Praktikkan relaksasi pernapasan, batasi kafein, dan pecah beban tugas menjadi langkah kecil.',
    'Manfaatkan layanan konseling UPT-BK kampus atau psikolog, serta praktikkan latihan napas diafragma 4-7-8.',
    'Jadwalkan evaluasi klinis segera dengan psikiater/psikolog klinis dan pastikan ada pendampingan keluarga atau rekan dekat.'
  ),
  (
    'P03',
    'Stres Akademik',
    'Academic Distress & Burnout Syndrome',
    'Reaksi fisik dan mental akibat beban kerja, tuntutan deadline, serta konflik peran yang melampaui kapasitas adaptasi.',
    'Atur prioritas jadwal belajar, hindari begadang menjelang deadline, dan sisihkan waktu istirahat teratur.',
    'Diskusikan penyesuaian target akademik secara objektif dan manfaatkan layanan konseling kampus.',
    'Jadwalkan evaluasi klinis dengan tenaga profesional dan diskusikan opsi dispensasi akademik bersama keluarga dan prodi.'
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Master Gejala (21 baris, G01-G21)
INSERT INTO public.gejala (id, nama_gejala, kategori_terkait, pertanyaan_kuesioner)
VALUES
  ('G01', 'Sering Marah', 'Depresi, Stres', 'Apakah akhir-akhir ini emosimu mudah meledak atau cepat marah karena hal kecil?'),
  ('G02', 'Mulut Kering', 'Anxiety', 'Apakah mulut atau tenggorokanmu terasa kering saat menghadapi situasi tegang?'),
  ('G03', 'Hilang Rasa Senang', 'Depresi, Anxiety, Stres', 'Apakah kamu sulit merasakan kepuasan, kegembiraan, atau kesenangan pada aktivitas sehari-hari?'),
  ('G04', 'Susah Bernapas', 'Anxiety, Stres, Depresi', 'Apakah napasmu terasa pendek atau sesak saat merasa cemas tanpa beban fisik berat?'),
  ('G05', 'Badan Lemas', 'Depresi, Stres, Anxiety', 'Apakah tubuhmu terasa lemas dan kehilangan tenaga untuk memulai tugas atau kuliah?'),
  ('G06', 'Reaksi Berlebihan', 'Stres, Depresi', 'Apakah kamu cenderung panik atau bereaksi berlebihan terhadap hambatan kecil?'),
  ('G07', 'Tubuh Gemetar', 'Anxiety, Stres, Depresi', 'Apakah tangan atau bagian tubuhmu gemetar saat berada dalam situasi menekan?'),
  ('G08', 'Energi Cepat Habis', 'Anxiety, Stres, Depresi', 'Apakah energimu langsung drop begitu rasa khawatir atau cemas mulai muncul?'),
  ('G09', 'Takut Panik di Depan Umum', 'Anxiety, Stres, Depresi', 'Apakah kamu sangat cemas akan mengalami serangan panik atau mempermalukan diri saat tampil di depan kelas?'),
  ('G10', 'Masa Depan Suram', 'Depresi, Stres', 'Apakah kamu merasa masa depanmu gelap dan tidak ada harapan baik yang bisa dicapai?'),
  ('G11', 'Gelisah & Resah', 'Anxiety, Stres, Depresi', 'Apakah kamu merasa gelisah terus-menerus dan sulit duduk diam dengan tenang?'),
  ('G12', 'Sulit Bersantai', 'Stres, Anxiety, Depresi', 'Apakah pikiranmu terus tegang hingga sangat sulit untuk rileks atau beristirahat?'),
  ('G13', 'Sedih & Tertekan', 'Depresi, Stres', 'Apakah kamu merasa murung, sedih mendalam, dan tertekan secara berkepanjangan?'),
  ('G14', 'Tidak Sabaran', 'Stres, Depresi', 'Apakah kamu mudah jengkel atau tidak sabar menghadapi antrean atau revisi dosen?'),
  ('G15', 'Hampir Panik Luar Biasa', 'Anxiety, Depresi, Stres', 'Apakah kamu pernah merasakan dorongan panik yang sangat hebat tanpa sebab objektif?'),
  ('G16', 'Hilang Antusiasme', 'Depresi, Anxiety, Stres', 'Apakah kamu kehilangan motivasi terhadap perkuliahan atau hobi yang biasa kamu nikmati?'),
  ('G17', 'Merasa Tidak Berharga', 'Depresi, Stres, Anxiety', 'Apakah kamu merasa dirimu gagal, tidak berguna, atau hanya menjadi beban bagi orang lain?'),
  ('G18', 'Mudah Tersinggung', 'Stres, Depresi', 'Apakah kamu merasa sangat sensitif dan mudah tersinggung oleh komentar teman?'),
  ('G19', 'Jantung Berdebar', 'Anxiety, Stres', 'Apakah detak jantungmu berpacu cepat padahal sedang tidak melakukan aktivitas fisik?'),
  ('G20', 'Takut Tanpa Alasan', 'Anxiety, Stres, Depresi', 'Apakah kamu sering didera rasa takut yang mengambang tanpa alasan yang jelas?'),
  ('G21', 'Hidup Terasa Sia-sia', 'Depresi, Stres', 'Apakah pernah terlintas dalam pikiran bahwa hidupmu tidak lagi memiliki arti?')
ON CONFLICT (id) DO NOTHING;

-- 3. Skala Jawaban Pengguna (4 baris)
INSERT INTO public.skala_jawaban (value, label, keterangan, urutan)
VALUES
  (0.00, 'Tidak Pernah', 'Tidak dialami sama sekali dalam 2 minggu terakhir', 1),
  (0.33, 'Kadang-Kadang', 'Dialami 1-2 kali seminggu pada situasi tertentu', 2),
  (0.67, 'Lumayan Sering', 'Dialami 3-4 kali seminggu dan mengganggu fokus', 3),
  (1.00, 'Sering Sekali', 'Dialami hampir setiap hari dengan intensitas tinggi', 4)
ON CONFLICT (value) DO NOTHING;

-- 4. Versi Basis Pengetahuan Baseline (dibuat sebagai draft terlebih dahulu, isi 53 aturan, lalu aktifkan)
INSERT INTO public.knowledge_versions (version_code, status, source_reference, notes)
VALUES (
  'v1.0-baseline',
  'draft',
  'MindCare baseline commit 8891d94c8238c6c2eb9b4da2eb3fc6e0415b8a0f (src/lib/certaintyFactor.ts — 53 single-premise positive CF rules)',
  'Seed awal terverifikasi identik 1-ke-1 dengan baseline MC-00/MC-02R.'
)
ON CONFLICT (version_code) DO NOTHING;

-- 5. 53 Aturan CF Positif (identik dengan CF_RULES pada commit 8891d94c)
WITH v AS (
  SELECT id FROM public.knowledge_versions WHERE version_code = 'v1.0-baseline'
)
INSERT INTO public.aturan_cf (version_id, penyakit_id, gejala_id, cf_pakar, source_note)
SELECT v.id, r.penyakit_id, r.gejala_id, r.cf_pakar, 'Baseline commit 8891d94c'
FROM v
CROSS JOIN (
  VALUES
    ('P01', 'G01', 0.50::NUMERIC(5,4)),
    ('P03', 'G01', 0.40::NUMERIC(5,4)),
    ('P02', 'G02', 0.60::NUMERIC(5,4)),
    ('P01', 'G03', 0.60::NUMERIC(5,4)),
    ('P02', 'G03', 0.30::NUMERIC(5,4)),
    ('P03', 'G03', 0.30::NUMERIC(5,4)),
    ('P01', 'G04', 0.10::NUMERIC(5,4)),
    ('P02', 'G04', 0.70::NUMERIC(5,4)),
    ('P03', 'G04', 0.20::NUMERIC(5,4)),
    ('P01', 'G05', 0.60::NUMERIC(5,4)),
    ('P02', 'G05', 0.20::NUMERIC(5,4)),
    ('P03', 'G05', 0.60::NUMERIC(5,4)),
    ('P01', 'G06', 0.20::NUMERIC(5,4)),
    ('P03', 'G06', 0.60::NUMERIC(5,4)),
    ('P01', 'G07', 0.10::NUMERIC(5,4)),
    ('P02', 'G07', 0.70::NUMERIC(5,4)),
    ('P03', 'G07', 0.30::NUMERIC(5,4)),
    ('P01', 'G08', 0.10::NUMERIC(5,4)),
    ('P02', 'G08', 0.70::NUMERIC(5,4)),
    ('P03', 'G08', 0.40::NUMERIC(5,4)),
    ('P01', 'G09', 0.10::NUMERIC(5,4)),
    ('P02', 'G09', 0.70::NUMERIC(5,4)),
    ('P03', 'G09', 0.30::NUMERIC(5,4)),
    ('P01', 'G10', 0.90::NUMERIC(5,4)),
    ('P03', 'G10', 0.50::NUMERIC(5,4)),
    ('P01', 'G11', 0.50::NUMERIC(5,4)),
    ('P02', 'G11', 0.80::NUMERIC(5,4)),
    ('P03', 'G11', 0.60::NUMERIC(5,4)),
    ('P01', 'G12', 0.30::NUMERIC(5,4)),
    ('P02', 'G12', 0.50::NUMERIC(5,4)),
    ('P03', 'G12', 0.80::NUMERIC(5,4)),
    ('P01', 'G13', 0.80::NUMERIC(5,4)),
    ('P03', 'G13', 0.40::NUMERIC(5,4)),
    ('P01', 'G14', 0.20::NUMERIC(5,4)),
    ('P03', 'G14', 0.70::NUMERIC(5,4)),
    ('P01', 'G15', 0.30::NUMERIC(5,4)),
    ('P02', 'G15', 0.80::NUMERIC(5,4)),
    ('P03', 'G15', 0.30::NUMERIC(5,4)),
    ('P01', 'G16', 0.80::NUMERIC(5,4)),
    ('P02', 'G16', 0.30::NUMERIC(5,4)),
    ('P03', 'G16', 0.30::NUMERIC(5,4)),
    ('P01', 'G17', 0.80::NUMERIC(5,4)),
    ('P02', 'G17', 0.20::NUMERIC(5,4)),
    ('P03', 'G17', 0.30::NUMERIC(5,4)),
    ('P01', 'G18', 0.40::NUMERIC(5,4)),
    ('P03', 'G18', 0.60::NUMERIC(5,4)),
    ('P02', 'G19', 0.70::NUMERIC(5,4)),
    ('P03', 'G19', 0.30::NUMERIC(5,4)),
    ('P01', 'G20', 0.20::NUMERIC(5,4)),
    ('P02', 'G20', 0.70::NUMERIC(5,4)),
    ('P03', 'G20', 0.40::NUMERIC(5,4)),
    ('P01', 'G21', 0.90::NUMERIC(5,4)),
    ('P03', 'G21', 0.40::NUMERIC(5,4))
) AS r(penyakit_id, gejala_id, cf_pakar)
ON CONFLICT (version_id, penyakit_id, gejala_id) DO NOTHING;

-- 6. Aktifkan versi baseline secara atomik (hanya jika belum ada versi aktif)
SELECT set_config('mindcare.allow_version_activation', 'on', TRUE);

UPDATE public.knowledge_versions
SET status = 'active',
    activated_at = NOW(),
    updated_at = NOW()
WHERE version_code = 'v1.0-baseline'
  AND status = 'draft'
  AND NOT EXISTS (SELECT 1 FROM public.knowledge_versions WHERE status = 'active');

COMMIT;
