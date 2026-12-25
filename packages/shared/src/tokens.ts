// Tasarım token'ları — taslaktaki "Marka ve tasarım dili" tablosu.
// Web (Tailwind) ve mobil (React Native) aynı kaynaktan beslenir.

export const colors = {
  primary: {
    50: '#E7F0FD',
    200: '#C3DBFB',
    300: '#87B6F6',
    500: '#418BF1',
    600: '#116EEE',
    700: '#0E58BE',
  },
  /** Rozet, seri, Premium vurgusu — metin rengi olarak kullanılmaz */
  accentTeal: '#6CE8CF',
  ink: '#252B2F',
  inkDark: '#151A1E',
  success: '#22C55E',
  error: '#EF4444',
  warning: '#F59E0B',
  premiumGold: '#F5B700',
  white: '#FFFFFF',
} as const;

export const radii = { card: 16, button: 12, pill: 999 } as const;

export const fonts = {
  heading: 'Nunito',
  body: 'Inter',
} as const;

export const themes = {
  light: { background: colors.white, surface: colors.primary[50], text: colors.ink, accent: colors.primary[600] },
  dark: { background: colors.inkDark, surface: colors.ink, text: colors.white, accent: colors.primary[500] },
} as const;
