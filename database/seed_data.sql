-- ============================================================
-- SEED DATA Sistem Pakar Kesehatan Mental (sumber: Dokumen 07 Basis Pengetahuan)
-- Jalankan di Supabase SQL Editor SETELAH 4 tabel dibuat. Aman dijalankan ulang.
-- ============================================================

-- 1. penyakit (3 baris)
INSERT INTO penyakit (id, nama_penyakit, deskripsi, solusi_ringan, solusi_sedang, solusi_berat) VALUES
  ('P01', 'Depresi', 'Merasa hampa berkepanjangan, kehilangan motivasi kuliah total, merasa tidak ada gunanya berusaha, dan menganggap diri hanya menjadi beban orang tua.',
   'Kondisi: Kamu mulai mengalami sedikit kelelahan mental atau cemas akibat deadline tugas/ujian, tetapi kondisi ini masih bisa kamu kendalikan sendiri secara mandiri (self-care).
• Teknik Pomodoro: Belajar/ngetik tugas 25 menit fokus, lalu istirahat 5 menit untuk menyegarkan otak.
• Hindari Begadang: Usahakan tidur 6–7 jam sehari agar konsentrasi saat kuliah pagi tetap tajam.
• Nongkrong Santai: Luangkan waktu ngopi atau jalan bersama teman kos untuk melepas penat.
• Olahraga Ringan: Jalan santai atau jogging 20 menit sehari untuk memicu hormon endorfin bahagia.',
   'Kondisi: Beban pikiranmu sudah mulai mengganggu konsentrasi belajar, kualitas tidur, dan hubungan sosialmu. Kamu disarankan mencari bantuan pendampingan konseling.
• Konseling Kampus: Manfaatkan Unit Pelayanan Bimbingan & Konseling (UPT-BK) kampus atau psikolog di Puskesmas terdekat (gratis dengan BPJS Kesehatan).
• Bicara ke Dosen: Diskusikan kendala tugas/skripsi dengan Dosen Pembimbing untuk menata ulang jadwal yang lebih realistis.
• Detoks Medsos: Kurangi scrolling medsos agar tidak merasa minder (FOMO) melihat pencapaian orang lain.
• Latihan Napas 4-7-8: Tarik napas 4 detik, tahan 7 detik, hembuskan 8 detik saat merasa cemas/gemetar.',
   'Kondisi: Gejala yang kamu alami sudah tergolong intens dan berat. Kondisi ini tidak boleh dipendam sendirian dan membutuhkan pertolongan medis profesional segera.
• Segera ke Psikiater: Jadwalkan konsultasi dengan dokter spesialis kedokteran jiwa (Psikiater) di Rumah Sakit Umum / RS Jiwa terdekat untuk pemeriksaan klinis.
• Pertimbangkan Cuti Studi: Diskusikan dengan orang tua dan pihak prodi untuk mengambil dispensasi/cuti akademik 1 semester agar fokus pada pemulihan kesehatan mental.
• Jangan Menyendiri di Kos: Pulanglah ke rumah keluarga atau minta sahabat terbaik menginap menemani keseharianmu.
• Hotline Krisis Kemenkes: Hubungi nomor darurat Kemenkes di 119 ext 8 jika muncul perasaan putus asa berat atau dorongan membahayakan diri.'),
  ('P02', 'Anxiety', 'Khawatir dan panik berlebihan tanpa sebab pasti, disertai respon fisik nyata (tangan gemetar, jantung berdebar kencang, napas sesak pendek).',
   'Kondisi: Kamu mulai mengalami sedikit kelelahan mental atau cemas akibat deadline tugas/ujian, tetapi kondisi ini masih bisa kamu kendalikan sendiri secara mandiri (self-care).
• Teknik Pomodoro: Belajar/ngetik tugas 25 menit fokus, lalu istirahat 5 menit untuk menyegarkan otak.
• Hindari Begadang: Usahakan tidur 6–7 jam sehari agar konsentrasi saat kuliah pagi tetap tajam.
• Nongkrong Santai: Luangkan waktu ngopi atau jalan bersama teman kos untuk melepas penat.
• Olahraga Ringan: Jalan santai atau jogging 20 menit sehari untuk memicu hormon endorfin bahagia.',
   'Kondisi: Beban pikiranmu sudah mulai mengganggu konsentrasi belajar, kualitas tidur, dan hubungan sosialmu. Kamu disarankan mencari bantuan pendampingan konseling.
• Konseling Kampus: Manfaatkan Unit Pelayanan Bimbingan & Konseling (UPT-BK) kampus atau psikolog di Puskesmas terdekat (gratis dengan BPJS Kesehatan).
• Bicara ke Dosen: Diskusikan kendala tugas/skripsi dengan Dosen Pembimbing untuk menata ulang jadwal yang lebih realistis.
• Detoks Medsos: Kurangi scrolling medsos agar tidak merasa minder (FOMO) melihat pencapaian orang lain.
• Latihan Napas 4-7-8: Tarik napas 4 detik, tahan 7 detik, hembuskan 8 detik saat merasa cemas/gemetar.',
   'Kondisi: Gejala yang kamu alami sudah tergolong intens dan berat. Kondisi ini tidak boleh dipendam sendirian dan membutuhkan pertolongan medis profesional segera.
• Segera ke Psikiater: Jadwalkan konsultasi dengan dokter spesialis kedokteran jiwa (Psikiater) di Rumah Sakit Umum / RS Jiwa terdekat untuk pemeriksaan klinis.
• Pertimbangkan Cuti Studi: Diskusikan dengan orang tua dan pihak prodi untuk mengambil dispensasi/cuti akademik 1 semester agar fokus pada pemulihan kesehatan mental.
• Jangan Menyendiri di Kos: Pulanglah ke rumah keluarga atau minta sahabat terbaik menginap menemani keseharianmu.
• Hotline Krisis Kemenkes: Hubungi nomor darurat Kemenkes di 119 ext 8 jika muncul perasaan putus asa berat atau dorongan membahayakan diri.'),
  ('P03', 'Stres', 'Ketegangan mental dan emosional karena beban tugas/deadline yang menumpuk melebihi kapasitas diri, membuat seseorang mudah marah dan sulit istirahat.',
   'Kondisi: Kamu mulai mengalami sedikit kelelahan mental atau cemas akibat deadline tugas/ujian, tetapi kondisi ini masih bisa kamu kendalikan sendiri secara mandiri (self-care).
• Teknik Pomodoro: Belajar/ngetik tugas 25 menit fokus, lalu istirahat 5 menit untuk menyegarkan otak.
• Hindari Begadang: Usahakan tidur 6–7 jam sehari agar konsentrasi saat kuliah pagi tetap tajam.
• Nongkrong Santai: Luangkan waktu ngopi atau jalan bersama teman kos untuk melepas penat.
• Olahraga Ringan: Jalan santai atau jogging 20 menit sehari untuk memicu hormon endorfin bahagia.',
   'Kondisi: Beban pikiranmu sudah mulai mengganggu konsentrasi belajar, kualitas tidur, dan hubungan sosialmu. Kamu disarankan mencari bantuan pendampingan konseling.
• Konseling Kampus: Manfaatkan Unit Pelayanan Bimbingan & Konseling (UPT-BK) kampus atau psikolog di Puskesmas terdekat (gratis dengan BPJS Kesehatan).
• Bicara ke Dosen: Diskusikan kendala tugas/skripsi dengan Dosen Pembimbing untuk menata ulang jadwal yang lebih realistis.
• Detoks Medsos: Kurangi scrolling medsos agar tidak merasa minder (FOMO) melihat pencapaian orang lain.
• Latihan Napas 4-7-8: Tarik napas 4 detik, tahan 7 detik, hembuskan 8 detik saat merasa cemas/gemetar.',
   'Kondisi: Gejala yang kamu alami sudah tergolong intens dan berat. Kondisi ini tidak boleh dipendam sendirian dan membutuhkan pertolongan medis profesional segera.
• Segera ke Psikiater: Jadwalkan konsultasi dengan dokter spesialis kedokteran jiwa (Psikiater) di Rumah Sakit Umum / RS Jiwa terdekat untuk pemeriksaan klinis.
• Pertimbangkan Cuti Studi: Diskusikan dengan orang tua dan pihak prodi untuk mengambil dispensasi/cuti akademik 1 semester agar fokus pada pemulihan kesehatan mental.
• Jangan Menyendiri di Kos: Pulanglah ke rumah keluarga atau minta sahabat terbaik menginap menemani keseharianmu.
• Hotline Krisis Kemenkes: Hubungi nomor darurat Kemenkes di 119 ext 8 jika muncul perasaan putus asa berat atau dorongan membahayakan diri.')
ON CONFLICT (id) DO UPDATE SET nama_penyakit = EXCLUDED.nama_penyakit, deskripsi = EXCLUDED.deskripsi,
  solusi_ringan = EXCLUDED.solusi_ringan, solusi_sedang = EXCLUDED.solusi_sedang, solusi_berat = EXCLUDED.solusi_berat;

-- 2. gejala (21 baris). kategori_terkait diisi di langkah 3b setelah aturan_cf terisi
INSERT INTO gejala (id, nama_gejala, pertanyaan_kuesioner) VALUES
  ('G01', 'Sering Marah', 'Apakah akhir-akhir ini kamu gampang marah atau emosi meledak-ledak karena hal sepele?'),
  ('G02', 'Mulut Kering', 'Apakah mulut atau tenggorokanmu sering terasa kering saat kamu sedang tegang?'),
  ('G03', 'Hilang Rasa Senang', 'Apakah kamu merasa susah untuk merasa gembira, santai, atau puas terhadap hal-hal kecil?'),
  ('G04', 'Susah Bernapas', 'Apakah napasmu terasa sesak, cepat, atau pendek saat kamu merasa cemas?'),
  ('G05', 'Badan Lemas / Tak Bertenaga', 'Apakah tubuhmu terasa lemas banget dan tidak punya tenaga untuk memulai tugas kuliah?'),
  ('G06', 'Panik / Reaksi Berlebihan', 'Apakah kamu gampang panik atau bereaksi berlebihan saat menghadapi kendala kecil?'),
  ('G07', 'Tangan / Tubuh Gemetar', 'Apakah tangan atau bagian tubuhmu terasa gemetar saat kamu berada di situasi menekan?'),
  ('G08', 'Energi Cepat Terkuras', 'Apakah energimu langsung habis dan drop setiap kali pikiran cemasmu muncul?'),
  ('G09', 'Takut Panik di Depan Umum', 'Apakah kamu sangat takut merasa panik atau malu saat tampil/bicara di depan kelas?'),
  ('G10', 'Merasa Masa Depan Suram', 'Apakah kamu merasa masa depanmu gelap dan tidak ada hal baik yang bisa diharapkan?'),
  ('G11', 'Merasa Gelisah & Resah', 'Apakah kamu sering merasa gelisah, resah, dan tidak bisa diam dengan tenang?'),
  ('G12', 'Sangat Sulit Bersantai', 'Apakah pikiranmu terus tegang dan rasanya sangat sulit untuk beristirahat atau santai?'),
  ('G13', 'Sedih, Murung, & Tertekan', 'Apakah kamu merasa sedih, murung, dan tertekan secara berkepanjangan?'),
  ('G14', 'Tidak Sabaran', 'Apakah kamu mudah jengkel atau tidak sabaran saat menghadapi revisi tugas atau antrean?'),
  ('G15', 'Hampir Panik Luar Biasa', 'Apakah kamu pernah merasa hampir diserang kepanikan hebat tanpa sebab yang jelas?'),
  ('G16', 'Hilang Antusias / Hobi', 'Apakah kamu sama sekali tidak bersemangat menjalani kuliah atau hobi yang biasanya kamu sukai?'),
  ('G17', 'Merasa Diri Tidak Berharga', 'Apakah kamu merasa dirimu tidak berguna, gagal, atau hanya menjadi beban orang lain?'),
  ('G18', 'Mudah Tersinggung / Baper', 'Apakah kamu merasa sangat sensitif dan mudah tersinggung dengan perkataan teman?'),
  ('G19', 'Jantung Berdebar Kencang', 'Apakah denyut jantungmu berdebar kencang padahal sedang tidak beraktivitas fisik?'),
  ('G20', 'Takut Tanpa Alasan Nyata', 'Apakah kamu sering tiba-tiba merasa takut tanpa tahu apa yang sebenarnya kamu takuti?'),
  ('G21', 'Merasa Hidup Tidak Berarti', 'Apakah pernah terlintas di pikiranmu bahwa hidup ini sia-sia atau tidak ada gunanya lagi?')
ON CONFLICT (id) DO UPDATE SET nama_gejala = EXCLUDED.nama_gejala, pertanyaan_kuesioner = EXCLUDED.pertanyaan_kuesioner;

-- 3. aturan_cf (53 baris: bobot pakar per pasangan penyakit-gejala; tanda '-' di dokumen = tidak dimasukkan)
INSERT INTO aturan_cf (penyakit_id, gejala_id, cf_pakar) VALUES
  ('P01', 'G01', 0.50),
  ('P01', 'G03', 0.60),
  ('P01', 'G04', 0.10),
  ('P01', 'G05', 0.60),
  ('P01', 'G06', 0.20),
  ('P01', 'G07', 0.10),
  ('P01', 'G08', 0.10),
  ('P01', 'G09', 0.10),
  ('P01', 'G10', 0.90),
  ('P01', 'G11', 0.50),
  ('P01', 'G12', 0.30),
  ('P01', 'G13', 0.80),
  ('P01', 'G14', 0.20),
  ('P01', 'G15', 0.30),
  ('P01', 'G16', 0.80),
  ('P01', 'G17', 0.80),
  ('P01', 'G18', 0.40),
  ('P01', 'G20', 0.20),
  ('P01', 'G21', 0.90),
  ('P02', 'G02', 0.60),
  ('P02', 'G03', 0.30),
  ('P02', 'G04', 0.70),
  ('P02', 'G05', 0.20),
  ('P02', 'G07', 0.70),
  ('P02', 'G08', 0.70),
  ('P02', 'G09', 0.70),
  ('P02', 'G11', 0.80),
  ('P02', 'G12', 0.50),
  ('P02', 'G15', 0.80),
  ('P02', 'G16', 0.30),
  ('P02', 'G17', 0.20),
  ('P02', 'G19', 0.70),
  ('P02', 'G20', 0.70),
  ('P03', 'G01', 0.40),
  ('P03', 'G03', 0.30),
  ('P03', 'G04', 0.20),
  ('P03', 'G05', 0.60),
  ('P03', 'G06', 0.60),
  ('P03', 'G07', 0.30),
  ('P03', 'G08', 0.40),
  ('P03', 'G09', 0.30),
  ('P03', 'G10', 0.50),
  ('P03', 'G11', 0.60),
  ('P03', 'G12', 0.80),
  ('P03', 'G13', 0.40),
  ('P03', 'G14', 0.70),
  ('P03', 'G15', 0.30),
  ('P03', 'G16', 0.30),
  ('P03', 'G17', 0.30),
  ('P03', 'G18', 0.60),
  ('P03', 'G19', 0.30),
  ('P03', 'G20', 0.40),
  ('P03', 'G21', 0.40)
ON CONFLICT (penyakit_id, gejala_id) DO UPDATE SET cf_pakar = EXCLUDED.cf_pakar;

-- 3b. Isi gejala.kategori_terkait dari aturan_cf (penyakit dengan bobot tertinggi lebih dulu).
-- Hasilnya identik dengan kolom kategori_terkait di mockGejala.json (dicek 21 dari 21 gejala).
UPDATE gejala g
SET kategori_terkait = sub.kategori
FROM (
  SELECT a.gejala_id,
         string_agg(p.nama_penyakit, ', ' ORDER BY a.cf_pakar DESC, a.penyakit_id) AS kategori
  FROM aturan_cf a
  JOIN penyakit p ON p.id = a.penyakit_id
  GROUP BY a.gejala_id
) sub
WHERE g.id = sub.gejala_id;

-- 4. Cek hasil. Harusnya: penyakit=3, gejala=21, aturan_cf=53 (P01=19, P02=14, P03=20)
SELECT (SELECT count(*) FROM penyakit) AS jumlah_penyakit,
       (SELECT count(*) FROM gejala) AS jumlah_gejala,
       (SELECT count(*) FROM aturan_cf) AS jumlah_aturan;
SELECT penyakit_id, count(*) AS jumlah_gejala FROM aturan_cf GROUP BY penyakit_id ORDER BY penyakit_id;
