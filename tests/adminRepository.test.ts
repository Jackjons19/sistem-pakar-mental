import { describe, expect, it } from 'vitest';
import { FixtureAdminRepository } from '../src/lib/adminRepository';
import { resolveFixtureMode } from '../src/lib/supabaseClient';

describe('MindCare Admin Repository & Fixture Security Guard (MC-03)', () => {
  it('1. Memblokir fixture mode pada production build meskipun VITE_USE_FIXTURE_MODE=true', () => {
    expect(resolveFixtureMode(false, 'true')).toBe(false);
    expect(resolveFixtureMode(false, 'false')).toBe(false);
    expect(resolveFixtureMode(false, undefined)).toBe(false);
    expect(resolveFixtureMode(true, 'false')).toBe(false);
    expect(resolveFixtureMode(true, undefined)).toBe(false);
    expect(resolveFixtureMode(true, 'true')).toBe(true);
  });

  it('2. Memuat data baseline 3 kondisi, 21 gejala, 4 skala, dan 53 aturan aktif tanpa mengubah bobot', async () => {
    const repo = new FixtureAdminRepository();
    const [conditions, symptoms, scales, versions] = await Promise.all([
      repo.listConditions(),
      repo.listSymptoms(),
      repo.listResponseScale(),
      repo.listVersions(),
    ]);

    expect(conditions).toHaveLength(3);
    expect(symptoms).toHaveLength(21);
    expect(scales.map((s) => s.value)).toEqual([0, 0.33, 0.67, 1]);
    expect(versions).toHaveLength(1);
    expect(versions[0].status).toBe('active');

    const rules = await repo.listRulesByVersion(versions[0].id);
    expect(rules).toHaveLength(53);
    const sum = rules.reduce((acc, r) => acc + r.cf_pakar, 0);
    expect(sum).toBeCloseTo(25.0, 10);
  });

  it('3. Menolak login tidak valid & akun non-admin, lalu mengizinkan login/logout admin fixture', async () => {
    const repo = new FixtureAdminRepository();
    await expect(repo.login('bukan-email', '123456')).rejects.toThrow();
    await expect(repo.login('admin@dev.local', '123')).rejects.toThrow();
    await expect(repo.login('nonadmin@dev.local', '123456')).rejects.toThrow(
      'tidak memiliki hak administrator'
    );

    const session = await repo.login('admin@dev.local', '123456');
    expect(session.isAdmin).toBe(true);
    expect(session.mode).toBe('fixture');
    expect(await repo.getSession()).toMatchObject({ email: 'admin@dev.local' });

    await repo.logout();
    expect(await repo.getSession()).toBeNull();
  });

  it('4. Melindungi versi aktif dari edit/hapus langsung dan mendukung draft + aktivasi atomik', async () => {
    const repo = new FixtureAdminRepository();

    // Edit langsung versi aktif (id=1) wajib ditolak
    await expect(
      repo.upsertDraftRule(1, 'P01', 'G01', 0.75)
    ).rejects.toThrow('immutable');
    await expect(repo.deleteDraftRule(1, 'P01', 'G01')).rejects.toThrow(
      'versi draft'
    );

    // Buat draft dari versi aktif
    const draft = await repo.createDraftVersion(
      'v1.1-draft-test',
      'Uji akademik lokal',
      'Draft pengujian unit test',
      1
    );
    expect(draft.status).toBe('draft');
    const draftRules = await repo.listRulesByVersion(draft.id);
    expect(draftRules).toHaveLength(53);

    // Validasi nilai CF di luar (0, 1] ditolak
    await expect(
      repo.upsertDraftRule(draft.id, 'P01', 'G01', 0)
    ).rejects.toThrow();
    await expect(
      repo.upsertDraftRule(draft.id, 'P01', 'G01', 1.2)
    ).rejects.toThrow();

    // Edit valid di draft tidak mengubah versi aktif
    await repo.upsertDraftRule(draft.id, 'P01', 'G01', 0.55, 'Uji draft');
    const activeRuleBefore = (await repo.listRulesByVersion(1)).find(
      (r) => r.penyakit_id === 'P01' && r.gejala_id === 'G01'
    );
    expect(activeRuleBefore?.cf_pakar).toBe(0.5);

    // Aktivasi eksplisit secara atomik
    const activated = await repo.activateVersion(draft.id);
    expect(activated.status).toBe('active');
    const versionsAfter = await repo.listVersions();
    const oldVersion = versionsAfter.find((v) => v.id === 1);
    expect(oldVersion?.status).toBe('archived');
  });
});
