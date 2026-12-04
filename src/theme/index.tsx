import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Palette {
  primary: string;      // bazaar orange
  primaryText: string;
  secondary: string;    // deep teal
  gold: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  danger: string;
}

const sunnyPalette: Palette = {
  primary: '#F2762E',
  primaryText: '#FFFFFF',
  secondary: '#0F6E75',
  gold: '#F5B301',
  background: '#FFF6EA',
  surface: '#FFFFFF',
  text: '#2B1B0E',
  textMuted: '#7A6A5A',
  border: '#F0DFC8',
  success: '#2E9E5B',
  danger: '#D6453D',
};

const nightPalette: Palette = {
  primary: '#FF8A47',
  primaryText: '#1E1208',
  secondary: '#2AB3BD',
  gold: '#FFC933',
  background: '#14100C',
  surface: '#221B14',
  text: '#FBEFE0',
  textMuted: '#B8A692',
  border: '#3A2E22',
  success: '#4CC47F',
  danger: '#FF6B61',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;

const oceanPalette: Palette = {
  primary: '#1E88E5',
  primaryText: '#FFFFFF',
  secondary: '#00A99D',
  gold: '#FFB300',
  background: '#E8F4FD',
  surface: '#FFFFFF',
  text: '#0B2540',
  textMuted: '#52708C',
  border: '#C5DEF2',
  success: '#2E9E5B',
  danger: '#D6453D',
};

export type ThemeName = 'sunny' | 'night' | 'ocean';

export const THEMES: { name: ThemeName; label: string; emoji: string; palette: Palette; dark: boolean }[] = [
  { name: 'sunny', label: 'Sunny', emoji: '☀️', palette: sunnyPalette, dark: false },
  { name: 'night', label: 'Night', emoji: '🌙', palette: nightPalette, dark: true },
  { name: 'ocean', label: 'Ocean', emoji: '🌊', palette: oceanPalette, dark: false },
];

const KEY = 'quizbazaar:theme';

interface ThemeCtx { name: ThemeName; setName: (n: ThemeName) => void }
const Ctx = createContext<ThemeCtx>({ name: 'sunny', setName: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [name, setNameState] = useState<ThemeName>('sunny');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => { if (THEMES.some((t) => t.name === v)) setNameState(v as ThemeName); })
      .catch(() => {});
  }, []);

  const setName = useCallback((n: ThemeName) => {
    setNameState(n);
    AsyncStorage.setItem(KEY, n).catch(() => {});
  }, []);

  const value = useMemo(() => ({ name, setName }), [name, setName]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useThemeChoice(): ThemeCtx & { dark: boolean } {
  const c = useContext(Ctx);
  return { ...c, dark: THEMES.find((t) => t.name === c.name)?.dark ?? false };
}

export function useTheme(): Palette {
  const { name } = useContext(Ctx);
  return (THEMES.find((t) => t.name === name) ?? THEMES[0]).palette;
}
