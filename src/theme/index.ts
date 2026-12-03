import { useColorScheme } from 'react-native';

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

export const lightPalette: Palette = {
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

export const darkPalette: Palette = {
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

export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? darkPalette : lightPalette;
}
