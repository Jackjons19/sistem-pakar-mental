import { describe, expect, it } from 'vitest';
import {
  CF_RULES,
  GEJALA,
  KATEGORI,
  PENYAKIT,
  SKALA_PILIHAN,
  classifySeverity,
  combineCF,
  prosesDiagnosisCF,
  type GejalaInput,
} from '../src/lib/certaintyFactor';

const ALL_SYMPTOM_IDS = Object.keys(GEJALA);

function makeAllZeroInputs(): GejalaInput[] {
  return ALL_SYMPTOM_IDS.map((gejalaId) => ({ gejalaId, cfUser: 0 }));
}

function makeAllMaxInputs(): GejalaInput[] {
  return ALL_SYMPTOM_IDS.map((gejalaId) => ({ gejalaId, cfUser: 1.0 }));
}

describe('MindCare Certainty Factor Engine (MC-02)', () => {
  it('1. Mengalikan CF User dengan CF Rule secara eksak (presisi penuh)', () => {
    // G01 -> P01 (cfPakar = 0.50), G06 -> P01 (cfPakar = 0.20), G12 -> P01 (cfPakar = 0.30)
    const result = prosesDiagnosisCF([
      { gejalaId: 'G01', cfUser: 0.67 },
      { gejalaId: 'G06', cfUser: 0.33 },
      { gejalaId: 'G12', cfUser: 1.0 },
    ]);

    const p01 = result.semuaHasil.find((h) => h.penyakitId === 'P01')!;
    const g01 = p01.gejalaTerpilih.find((g) => g.gejalaId === 'G01')!;
    const g06 = p01.gejalaTerpilih.find((g) => g.gejalaId === 'G06')!;
    const g12 = p01.gejalaTerpilih.find((g) => g.gejalaId === 'G12')!;

    expect(g01.cfGejala).toBeCloseTo(0.335, 12);
    expect(g06.cfGejala).toBeCloseTo(0.066, 12);
    expect(g12.cfGejala).toBeCloseTo(0.3, 12);
  });

  it('2. Menggabungkan beberapa evidence positif sesuai expected value independen', () => {
    expect(combineCF(0.335, 0.066)).toBeCloseTo(0.37889, 12);
    expect(combineCF(0.37889, 0.3)).toBeCloseTo(0.565223, 12);
    expect(combineCF(0.6, 0.5)).toBeCloseTo(0.8, 12);

    // Uji end-to-end melalui prosesDiagnosisCF untuk P01 (G01=0.67*0.50, G06=0.33*0.20, G12=1.0*0.30)
    const result = prosesDiagnosisCF([
      { gejalaId: 'G01', cfUser: 0.67 },
      { gejalaId: 'G06', cfUser: 0.33 },
      { gejalaId: 'G12', cfUser: 1.0 },
    ]);

    const p01 = result.semuaHasil.find((h) => h.penyakitId === 'P01')!;
    expect(p01.langkahPerhitungan).toHaveLength(3);
    expect(p01.langkahPerhitungan[0].cfResult).toBeCloseTo(0.335, 12);
    expect(p01.langkahPerhitungan[1].cfResult).toBeCloseTo(0.37889, 12);
    expect(p01.langkahPerhitungan[2].cfResult).toBeCloseTo(0.565223, 12);
    expect(p01.cfAkhir).toBeCloseTo(0.565223, 12);
    expect(p01.persentase).toBe(56.52);
  });

  it('3. Memisahkan perhitungan kombinasi untuk setiap hipotesis (P01, P02, P03)', () => {
    // G02 hanya milik P02 (0.60); G10 milik P01 (0.90) & P03 (0.50)
    const result = prosesDiagnosisCF([
      { gejalaId: 'G02', cfUser: 1.0 },
      { gejalaId: 'G10', cfUser: 0.67 },
    ]);

    const p01 = result.semuaHasil.find((h) => h.penyakitId === 'P01')!;
    const p02 = result.semuaHasil.find((h) => h.penyakitId === 'P02')!;
    const p03 = result.semuaHasil.find((h) => h.penyakitId === 'P03')!;

    expect(p01.gejalaTerpilih.map((g) => g.gejalaId)).toEqual(['G10']);
    expect(p01.cfAkhir).toBeCloseTo(0.67 * 0.9, 12);

    expect(p02.gejalaTerpilih.map((g) => g.gejalaId)).toEqual(['G02']);
    expect(p02.cfAkhir).toBeCloseTo(1.0 * 0.6, 12);

    expect(p03.gejalaTerpilih.map((g) => g.gejalaId)).toEqual(['G10']);
    expect(p03.cfAkhir).toBeCloseTo(0.67 * 0.5, 12);

    expect(result.trace.stage5CombineByHypothesis.P01.cfFinal).toBeCloseTo(
      p01.cfAkhir,
      12
    );
    expect(result.trace.stage5CombineByHypothesis.P02.cfFinal).toBeCloseTo(
      p02.cfAkhir,
      12
    );
    expect(result.trace.stage5CombineByHypothesis.P03.cfFinal).toBeCloseTo(
      p03.cfAkhir,
      12
    );
  });

  it('4. Menangani kondisi seluruh jawaban nol tanpa memilih P01 secara default', () => {
    const result = prosesDiagnosisCF(makeAllZeroInputs());

    expect(result.hasSupportingEvidence).toBe(false);
    expect(result.penyakitUtama).toBeNull();
    expect(result.isSehat).toBe(false);
    expect(result.totalGejalaAktif).toBe(0);
    expect(result.semuaHasil).toHaveLength(3);

    for (const h of result.semuaHasil) {
      expect(h.cfAkhir).toBe(0);
      expect(h.persentase).toBe(0);
      expect(h.gejalaTerpilih).toHaveLength(0);
      expect(h.langkahPerhitungan).toHaveLength(0);
    }

    expect(result.trace.stage6Conclusion.status).toBe('NO_EVIDENCE');
    expect(result.trace.stage6Conclusion.primaryHypothesisId).toBeNull();
    expect(result.trace.stage6Conclusion.primaryHypothesisName).toBeNull();
    expect(result.trace.stage6Conclusion.summary).toContain(
      'Tidak ada evidence pendukung'
    );
    expect(result.trace.stage3CfEvidence).toHaveLength(0);
    expect(result.trace.stage4ApplyRule).toHaveLength(0);
  });

  it('5. Menolak input tidak valid (NaN, Infinity, negatif, > 1, gejalaId kosong)', () => {
    expect(() =>
      prosesDiagnosisCF([{ gejalaId: 'G01', cfUser: Number.NaN }])
    ).toThrow();
    expect(() =>
      prosesDiagnosisCF([{ gejalaId: 'G01', cfUser: Number.POSITIVE_INFINITY }])
    ).toThrow();
    expect(() =>
      prosesDiagnosisCF([{ gejalaId: 'G01', cfUser: -0.1 }])
    ).toThrow();
    expect(() =>
      prosesDiagnosisCF([{ gejalaId: 'G01', cfUser: 1.5 }])
    ).toThrow();
    expect(() =>
      prosesDiagnosisCF([{ gejalaId: '', cfUser: 0.33 }])
    ).toThrow();
    expect(() => combineCF(Number.NaN, 0.5)).toThrow();
    expect(() => combineCF(1.2, 0.5)).toThrow();
    expect(() => combineCF(-1.1, 0.5)).toThrow();
  });

  it('6. Menangani nilai minimum (0) dan maksimum (1.0 untuk semua 21 gejala) dengan aman', () => {
    const minRes = prosesDiagnosisCF([]);
    expect(minRes.penyakitUtama).toBeNull();
    expect(minRes.hasSupportingEvidence).toBe(false);
    // Semua aturan harus tercatat sebagai UNANSWERED, bukan ZERO_EVIDENCE
    expect(
      minRes.trace.stage2RuleMatching.every((r) => r.reason === 'UNANSWERED')
    ).toBe(true);

    const maxRes = prosesDiagnosisCF(makeAllMaxInputs());
    expect(maxRes.hasSupportingEvidence).toBe(true);
    expect(maxRes.penyakitUtama).not.toBeNull();
    expect(maxRes.totalGejalaAktif).toBe(21);
    for (const h of maxRes.semuaHasil) {
      expect(Number.isFinite(h.cfAkhir)).toBe(true);
      expect(h.cfAkhir).toBeGreaterThan(0.99);
      expect(h.cfAkhir).toBeLessThanOrEqual(1.0);
      expect(h.kategori.id).toBe('K3');
    }
  });

  it('7. Menjamin konsistensi calculation trace 6 tahap terhadap hasil akhir engine', () => {
    const input: GejalaInput[] = [
      { gejalaId: 'G01', cfUser: 0.67 },
      { gejalaId: 'G02', cfUser: 0 }, // dijawab eksplisit 0
      { gejalaId: 'G11', cfUser: 0.33 },
    ];
    const result = prosesDiagnosisCF(input);
    const { trace } = result;

    // Stage 1: 21 gejala terdaftar, membedakan answered vs unanswered
    expect(trace.stage1UserEvidence).toHaveLength(21);
    expect(
      trace.stage1UserEvidence.find((e) => e.gejalaId === 'G01')
    ).toMatchObject({ cfUser: 0.67, answered: true, isActive: true });
    expect(
      trace.stage1UserEvidence.find((e) => e.gejalaId === 'G02')
    ).toMatchObject({ cfUser: 0, answered: true, isActive: false });
    expect(
      trace.stage1UserEvidence.find((e) => e.gejalaId === 'G03')
    ).toMatchObject({ cfUser: 0, answered: false, isActive: false });

    // Stage 2: 53 aturan dievaluasi; G02 -> ZERO_EVIDENCE, G03 -> UNANSWERED, G01 -> MATCHED
    expect(trace.stage2RuleMatching).toHaveLength(53);
    expect(
      trace.stage2RuleMatching.find((r) => r.ruleId === 'R-P02-G02')?.reason
    ).toBe('ZERO_EVIDENCE');
    expect(
      trace.stage2RuleMatching.find((r) => r.ruleId === 'R-P01-G03')?.reason
    ).toBe('UNANSWERED');

    const matchedRules = trace.stage2RuleMatching.filter((r) => r.matched);
    // Stage 3 & Stage 4 harus berkorespondensi 1-ke-1 dengan matchedRules
    expect(trace.stage3CfEvidence).toHaveLength(matchedRules.length);
    expect(trace.stage4ApplyRule).toHaveLength(matchedRules.length);

    for (const applyItem of trace.stage4ApplyRule) {
      expect(applyItem.cfHypothesis).toBeCloseTo(
        applyItem.cfEvidence * applyItem.cfRule,
        12
      );
    }

    // Stage 5 & Stage 6 harus sama persis dengan semuaHasil & penyakitUtama
    for (const h of result.semuaHasil) {
      const combineTrace = trace.stage5CombineByHypothesis[h.penyakitId];
      expect(combineTrace.cfFinal).toBe(h.cfAkhir);
      expect(combineTrace.iterations).toHaveLength(h.langkahPerhitungan.length);
    }
    expect(trace.stage6Conclusion.primaryHypothesisId).toBe(
      result.penyakitUtama?.penyakitId
    );
  });

  it('8. Regresi terhadap hasil engine lama untuk kasus valid sintetis', () => {
    // Kasus sintetis: G01=0.67, G03=0.67, G10=0.33, G13=0.67
    // Simulasi engine lama (pembulatan 6 desimal di tiap langkah):
    const round6 = (v: number) => Math.round((v + Number.EPSILON) * 1e6) / 1e6;
    const legacyCombine = (a: number, b: number) => round6(a + b * (1 - a));

    const p01Terms = [
      round6(0.67 * 0.5),
      round6(0.67 * 0.6),
      round6(0.33 * 0.9),
      round6(0.67 * 0.8),
    ];
    let legacyP01 = p01Terms[0];
    for (let i = 1; i < p01Terms.length; i++) {
      legacyP01 = legacyCombine(legacyP01, p01Terms[i]);
    }

    const result = prosesDiagnosisCF([
      { gejalaId: 'G01', cfUser: 0.67 },
      { gejalaId: 'G03', cfUser: 0.67 },
      { gejalaId: 'G10', cfUser: 0.33 },
      { gejalaId: 'G13', cfUser: 0.67 },
    ]);
    const p01 = result.semuaHasil.find((h) => h.penyakitId === 'P01')!;

    expect(result.penyakitUtama?.penyakitId).toBe('P01');
    expect(p01.cfAkhir).toBeCloseTo(legacyP01, 5);
    expect(p01.persentase).toBe(Math.round(legacyP01 * 10000) / 100);
    expect(p01.kategori.id).toBe('K3');
  });

  it('9. Menjamin jumlah dan nilai basis pengetahuan tidak berubah', () => {
    expect(Object.keys(PENYAKIT)).toEqual(['P01', 'P02', 'P03']);
    expect(Object.keys(GEJALA)).toHaveLength(21);
    expect(CF_RULES).toHaveLength(53);
    expect(CF_RULES.every((r) => r.cfPakar > 0 && r.cfPakar <= 1)).toBe(true);
    expect(SKALA_PILIHAN.map((s) => s.value)).toEqual([0.0, 0.33, 0.67, 1.0]);
    expect(Object.keys(KATEGORI)).toEqual(['K0', 'K1', 'K2', 'K3']);

    // Checksum jumlah seluruh cfPakar dari 53 aturan asli (terverifikasi dari commit baseline 8891d94c = 25.0)
    const sumCfPakar = CF_RULES.reduce((acc, r) => acc + r.cfPakar, 0);
    expect(sumCfPakar).toBeCloseTo(25.0, 10);
  });

  it('10. Fixture matematis non-klinis terpisah: operator AND sesuai PPT Pertemuan 6 Slide 11 & 12', () => {
    // Non-klinis (Sistem Pendingin Komputer — Slide 12 / hlm. 13):
    // IF CPU_Temp_High (0.90) AND Fan_Noise_Abnormal (0.70) THEN Cooling_System_Problem (CF Rule = 0.85)
    const cfEvidenceSlide12 = Math.min(0.9, 0.7);
    const cfHypothesisSlide12 = cfEvidenceSlide12 * 0.85;
    expect(cfEvidenceSlide12).toBeCloseTo(0.7, 12);
    expect(cfHypothesisSlide12).toBeCloseTo(0.595, 12);

    // Non-klinis (Alur 6 Tahap — Slide 11 / hlm. 12, presisi penuh):
    const r1 = Math.min(0.8, 0.7) * 0.9; // 0.63
    const r2 = Math.min(0.7, 0.6) * 0.7; // 0.42
    const r3 = Math.min(0.8, 0.4) * 0.6; // 0.24
    const c12 = combineCF(r1, r2); // 0.7854
    const c123 = combineCF(c12, r3); // 0.836904
    expect(r1).toBeCloseTo(0.63, 12);
    expect(r2).toBeCloseTo(0.42, 12);
    expect(r3).toBeCloseTo(0.24, 12);
    expect(c12).toBeCloseTo(0.7854, 12);
    expect(c123).toBeCloseTo(0.836904, 12);
  });

  it('11. Satu evidence aktif hanya mengaktifkan hipotesis yang memiliki aturan terkait', () => {
    // G02 hanya terhubung ke P02 (cfPakar = 0.60)
    const result = prosesDiagnosisCF([{ gejalaId: 'G02', cfUser: 0.67 }]);
    const p01 = result.semuaHasil.find((h) => h.penyakitId === 'P01')!;
    const p02 = result.semuaHasil.find((h) => h.penyakitId === 'P02')!;
    const p03 = result.semuaHasil.find((h) => h.penyakitId === 'P03')!;

    expect(result.hasSupportingEvidence).toBe(true);
    expect(result.penyakitUtama?.penyakitId).toBe('P02');
    expect(p02.cfAkhir).toBeCloseTo(0.67 * 0.6, 12);
    expect(p01.cfAkhir).toBe(0);
    expect(p03.cfAkhir).toBe(0);
    expect(result.trace.stage4ApplyRule).toHaveLength(1);
  });

  it('12. Satu evidence yang mendukung 3 hipotesis menghitung tiap hipotesis secara independen', () => {
    // G03 mendukung P01 (0.60), P02 (0.30), P03 (0.30)
    const result = prosesDiagnosisCF([{ gejalaId: 'G03', cfUser: 0.67 }]);
    const p01 = result.semuaHasil.find((h) => h.penyakitId === 'P01')!;
    const p02 = result.semuaHasil.find((h) => h.penyakitId === 'P02')!;
    const p03 = result.semuaHasil.find((h) => h.penyakitId === 'P03')!;

    expect(p01.cfAkhir).toBeCloseTo(0.67 * 0.6, 12);
    expect(p02.cfAkhir).toBeCloseTo(0.67 * 0.3, 12);
    expect(p03.cfAkhir).toBeCloseTo(0.67 * 0.3, 12);
    expect(result.penyakitUtama?.penyakitId).toBe('P01');
  });

  it('13. Menguji batas kategori K0/K1/K2/K3 secara eksak', () => {
    expect(classifySeverity(0).id).toBe('K0');
    expect(classifySeverity(25.0).id).toBe('K0');
    expect(classifySeverity(25.01).id).toBe('K1');
    expect(classifySeverity(50.0).id).toBe('K1');
    expect(classifySeverity(50.01).id).toBe('K2');
    expect(classifySeverity(75.0).id).toBe('K2');
    expect(classifySeverity(75.01).id).toBe('K3');
    expect(classifySeverity(100.0).id).toBe('K3');

    // Batas nyata di engine: G01=0.33 pada P01 -> 0.33*0.50 = 0.165 (16.5% -> K0)
    const resK0 = prosesDiagnosisCF([{ gejalaId: 'G01', cfUser: 0.33 }]);
    expect(resK0.penyakitUtama?.kategori.id).toBe('K0');
    expect(resK0.isSehat).toBe(true);
    expect(resK0.hasSupportingEvidence).toBe(true);
  });

  it('14. Menangani tie (skor sama) dan near-tie antar hipotesis secara deterministik', () => {
    // G05 mendukung P01 (0.60) dan P03 (0.60) dengan bobot identik -> tie eksak 0.402
    const tieRes = prosesDiagnosisCF([{ gejalaId: 'G05', cfUser: 0.67 }]);
    const p01 = tieRes.semuaHasil.find((h) => h.penyakitId === 'P01')!;
    const p03 = tieRes.semuaHasil.find((h) => h.penyakitId === 'P03')!;

    expect(p01.cfAkhir).toBeCloseTo(p03.cfAkhir, 12);
    // Deterministic tie-break: urutan abjad penyakitId -> P01 sebelum P03
    expect(tieRes.semuaHasil[0].penyakitId).toBe('P01');
    expect(tieRes.semuaHasil[1].penyakitId).toBe('P03');

    // Near-tie dengan aturan sintetis terpisah (bukan basis pengetahuan produksi)
    const nearTie = prosesDiagnosisCF(
      [{ gejalaId: 'G01', cfUser: 1.0 }],
      [
        { penyakitId: 'P01', gejalaId: 'G01', cfPakar: 0.5 },
        { penyakitId: 'P03', gejalaId: 'G01', cfPakar: 0.500001 },
      ]
    );
    expect(nearTie.penyakitUtama?.penyakitId).toBe('P03');
  });

  it('15. Menangani evidence ID tidak dikenal, evidence duplikat, dan subset aturan kosong secara aman', () => {
    // Unknown symptom ID: tidak crash, tidak cocok aturan mana pun, tidak menghasilkan hipotesis utama
    const unknownRes = prosesDiagnosisCF([{ gejalaId: 'G99', cfUser: 0.67 }]);
    expect(unknownRes.hasSupportingEvidence).toBe(false);
    expect(unknownRes.penyakitUtama).toBeNull();
    expect(unknownRes.trace.stage4ApplyRule).toHaveLength(0);

    // Duplicate symptom ID: tidak terjadi double-counting pada combineCF (last-write-wins deterministik)
    const dupRes = prosesDiagnosisCF([
      { gejalaId: 'G02', cfUser: 0.33 },
      { gejalaId: 'G02', cfUser: 0.67 },
    ]);
    const p02 = dupRes.semuaHasil.find((h) => h.penyakitId === 'P02')!;
    expect(p02.gejalaTerpilih).toHaveLength(1);
    expect(p02.cfAkhir).toBeCloseTo(0.67 * 0.6, 12);

    // Model belum memiliki flag active pada aturan; simulasi aturan kosong/nonaktif mengembalikan NO_EVIDENCE
    const noActiveRules = prosesDiagnosisCF([{ gejalaId: 'G01', cfUser: 1.0 }], []);
    expect(noActiveRules.hasSupportingEvidence).toBe(false);
    expect(noActiveRules.penyakitUtama).toBeNull();
    expect(noActiveRules.trace.stage6Conclusion.status).toBe('NO_EVIDENCE');
  });
});
