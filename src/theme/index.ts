import { createContext, useContext } from 'react';
import { useColorScheme, type TextStyle } from 'react-native';

/**
 * ProBeauty tokens, built around the app logo: a lavender-violet "O" (#917AFF) on deep navy (#101828).
 * Soft lilac-tinted canvas, borderless white cards, violet primary and Plus Jakarta Sans.
 */
export type Palette = {
  background: string;
  surface: string;
  surfaceSoft: string;
  border: string;
  divider: string;
  primary: string;
  primaryStrong: string;
  primarySoft: string;
  onPrimary: string;
  secondary: string;
  text: string;
  muted: string;
  error: string;
  errorSoft: string;
  tabBar: string;
  /** Deep navy used for brand surfaces (hero cards, active tab pill). */
  ink: string;
  backdrop: string;
  dark: boolean;
};

const light: Palette = {
  background: '#F6F5FB',
  surface: '#FFFFFF',
  surfaceSoft: '#F1EFF8',
  border: '#E7E4F1',
  divider: '#F0EEF6',
  primary: '#6E56F7',
  primaryStrong: '#5B41E8',
  primarySoft: '#EFEBFF',
  onPrimary: '#FFFFFF',
  secondary: '#917AFF',
  text: '#101828',
  muted: '#667085',
  error: '#E11D48',
  errorSoft: '#FFF1F2',
  tabBar: '#101828',
  ink: '#101828',
  backdrop: 'rgba(16,24,40,0.55)',
  dark: false,
};

const dark: Palette = {
  background: '#0A0F1C',
  surface: '#141B2D',
  surfaceSoft: '#1A2238',
  border: '#232C44',
  divider: '#1E2740',
  primary: '#A190FF',
  primaryStrong: '#917AFF',
  primarySoft: '#231E47',
  onPrimary: '#FFFFFF',
  secondary: '#B9ABFF',
  text: '#F5F4FA',
  muted: '#98A2B3',
  error: '#FB7185',
  errorSoft: '#4C0519',
  tabBar: '#1A2238',
  ink: '#1A2238',
  backdrop: 'rgba(2,6,23,0.72)',
  dark: true,
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 24, xxl: 28, pill: 999 } as const;

/** Plus Jakarta Sans faces, loaded in the root layout. Android needs one family per weight. */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

/** Type scale from the web design system. */
export const type = {
  kpi: { fontFamily: fonts.extrabold, fontSize: 30, letterSpacing: -0.8, lineHeight: 34 },
  display: { fontFamily: fonts.extrabold, fontSize: 28, letterSpacing: -0.9, lineHeight: 34 },
  title: { fontFamily: fonts.extrabold, fontSize: 22, letterSpacing: -0.5 },
  section: { fontFamily: fonts.extrabold, fontSize: 17, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 15 },
  caption: { fontFamily: fonts.semibold, fontSize: 12 },
  overline: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
} satisfies Record<string, TextStyle>;

/** Brand gradients: violet for filled buttons, navy → violet for hero surfaces (matches the logo). */
export const gradients = {
  primary: ['#8B72FF', '#6247F0'] as const,
  hero: ['#101828', '#1F1B4D', '#4A35B8'] as const,
};

/** Logo colors, for brand marks drawn in code. */
export const brand = { violet: '#917AFF', navy: '#101828' } as const;

export type Tone = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'purple' | 'slate';

type ToneColors = { fg: string; bg: string; border: string };

const tonesLight: Record<Tone, ToneColors> = {
  indigo: { fg: '#5B41E8', bg: '#EFEBFF', border: '#D9D1FF' },
  emerald: { fg: '#047857', bg: '#ECFDF5', border: '#A7F3D0' },
  amber: { fg: '#B45309', bg: '#FFFBEB', border: '#FDE68A' },
  rose: { fg: '#BE123C', bg: '#FFF1F2', border: '#FECDD3' },
  sky: { fg: '#0369A1', bg: '#F0F9FF', border: '#BAE6FD' },
  purple: { fg: '#7E22CE', bg: '#FAF5FF', border: '#E9D5FF' },
  slate: { fg: '#475467', bg: '#F2F4F7', border: '#E4E7EC' },
};

const tonesDark: Record<Tone, ToneColors> = {
  indigo: { fg: '#B9ABFF', bg: 'rgba(145,122,255,0.14)', border: 'rgba(145,122,255,0.32)' },
  emerald: { fg: '#6EE7B7', bg: 'rgba(2,44,34,0.6)', border: 'rgba(16,185,129,0.35)' },
  amber: { fg: '#FCD34D', bg: 'rgba(69,26,3,0.6)', border: 'rgba(245,158,11,0.35)' },
  rose: { fg: '#FDA4AF', bg: 'rgba(76,5,25,0.6)', border: 'rgba(244,63,94,0.35)' },
  sky: { fg: '#7DD3FC', bg: 'rgba(8,47,73,0.6)', border: 'rgba(14,165,233,0.35)' },
  purple: { fg: '#D8B4FE', bg: 'rgba(59,7,100,0.6)', border: 'rgba(168,85,247,0.35)' },
  slate: { fg: '#CBD5E1', bg: 'rgba(51,65,85,0.5)', border: '#334155' },
};

/**
 * Forces a color scheme for a subtree (e.g. the always-dark sign-in screen).
 * `undefined` follows the system setting.
 */
export const SchemeOverride = createContext<'light' | 'dark' | undefined>(undefined);

function useScheme(): 'light' | 'dark' {
  const forced = useContext(SchemeOverride);
  const system = useColorScheme();
  return forced ?? (system === 'dark' ? 'dark' : 'light');
}

export function useTones(): Record<Tone, ToneColors> {
  return useScheme() === 'dark' ? tonesDark : tonesLight;
}

/** Appointment status → semantic tone, same mapping as the web calendar. */
export const statusTones: Record<string, Tone> = {
  pending: 'amber',
  confirmed: 'indigo',
  'checked-in': 'sky',
  'in-progress': 'purple',
  completed: 'emerald',
  cancelled: 'rose',
  'no-show': 'rose',
  rescheduled: 'slate',
  active: 'emerald',
  inactive: 'slate',
  frozen: 'sky',
};

export function usePalette(): Palette {
  return useScheme() === 'dark' ? dark : light;
}

/** Soft, wide card shadow; dark mode relies on the surface step instead. */
export function cardShadow(palette: Palette) {
  return palette.dark
    ? {}
    : {
        shadowColor: '#2A1F6B',
        shadowOpacity: 0.07,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 10 },
        elevation: 3,
      };
}

/** Appends an alpha channel (0..1) to a #RRGGBB color. */
export function withAlpha(hex: string, alpha: number): string {
  const value = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${value}`;
}
