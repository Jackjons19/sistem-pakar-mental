import type { KategoriId, PenyakitId, SkalaUser } from '../../lib/certaintyFactor';

export interface DisorderTheme {
  readonly color: string;
  readonly softBg: string;
  readonly border: string;
  readonly textAccent: string;
  readonly label: string;
}

export const DISORDER_THEME: Readonly<Record<PenyakitId, DisorderTheme>> = {
  P01: {
    color: '#FF91AD',
    softBg: '#FFF0F4',
    border: '#FF91AD',
    textAccent: '#9D294A',
    label: 'Depresi',
  },
  P02: {
    color: '#9362BE',
    softBg: '#F6F0FC',
    border: '#9362BE',
    textAccent: '#5B3282',
    label: 'Kecemasan (Anxiety)',
  },
  P03: {
    color: '#FFBD4A',
    softBg: '#FFF8E8',
    border: '#FFBD4A',
    textAccent: '#8C5800',
    label: 'Stres',
  },
};

export interface SeverityBadgeStyle {
  readonly bg: string;
  readonly text: string;
  readonly border: string;
}

export const SEVERITY_STYLE: Readonly<Record<KategoriId, SeverityBadgeStyle>> = {
  K0: {
    bg: '#E5F3E8',
    text: '#064E3B',
    border: '#A7D7B8',
  },
  K1: {
    bg: '#FEF9C3',
    text: '#854D0E',
    border: '#FDE047',
  },
  K2: {
    bg: '#FFEDD5',
    text: '#9A3412',
    border: '#FDBA74',
  },
  K3: {
    bg: '#FFE4E6',
    text: '#9F1239',
    border: '#FDA4AF',
  },
};

export function toSkalaUser(value: number): SkalaUser {
  if (value >= 0.85) return 1.0;
  if (value >= 0.5) return 0.67;
  if (value >= 0.15) return 0.33;
  return 0.0;
}

export function getSkalaLabel(value: number): string {
  const normalized = toSkalaUser(value);
  if (normalized === 1.0) return 'Sering Sekali';
  if (normalized === 0.67) return 'Lumayan Sering';
  if (normalized === 0.33) return 'Kadang-Kadang';
  return 'Tidak Pernah';
}
