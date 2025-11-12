import type { Theme } from '@/types';

// Regal Minimalism Theme - Premium jewelry design inspired by Tiffany & Co, Cartier, Blue Nile
export const regalMinimalismTheme: Theme = {
  name: 'regalMinimalism',
  label: 'Regal Minimalism',
  colors: {
    background: '0 0% 98%', // Soft ivory white (#FAFAFA)
    foreground: '0 0% 10.2%', // Deep charcoal (#1A1A1A)
    card: '0 0% 100%',
    cardForeground: '0 0% 10.2%',
    popover: '0 0% 100%',
    popoverForeground: '0 0% 10.2%',
    primary: '0 0% 10.2%', // Deep charcoal (#1A1A1A)
    primaryForeground: '0 0% 100%',
    secondary: '35 15% 85%', // Light Beige
    secondaryForeground: '0 0% 10.2%',
    muted: '0 0% 96%',
    mutedForeground: '0 0% 45%',
    accent: '40 10% 92%', // Cream - warm, soft accent
    accentForeground: '0 0% 10.2%',
    destructive: '0 72% 51%',
    destructiveForeground: '0 0% 100%',
    border: '0 0% 92%',
    input: '0 0% 96%',
    ring: '0 0% 10.2%',
  },
};

export const availableThemes: Theme[] = [
    regalMinimalismTheme,
];
