// DetourLoop design system — tokens. "Photo first, hot coral" (13 Dec 2026).
// Built for creators and a younger audience: big photos, near-black ink, one hot coral accent with amber as the
// warm second, heavy Roboto headlines, rounder corners. Token NAMES are unchanged from the old navy/sand skin so
// every screen picks the new look up: `ocean` is now ink, `sand` is now coral, `teal` is the coral used for text.

export const color = {
  ocean: '#14121F',          // ink: dark surfaces, primary text-on-light, icons
  teal: '#D93A44',           // coral for small text and links on white (≥ 4.6:1)
  sand: '#FF5A5F',           // hot coral: THE accent (buttons, icons and kickers on ink)
  cream: '#FFF0EE',          // warm blush fill
  charcoal: '#14121F',       // text on coral and amber
  white: '#FFFFFF',
  gray: '#8F8A99',
  // derived
  ink: '#1B1826',            // body text on light surfaces
  inkSoft: '#5E5A69',        // secondary text (≥ 5.5:1 on white)
  line: 'rgba(20,18,31,0.10)',
  oceanDeep: '#0B0A12',
  sandDeep: '#C2303A',       // accent text; dark enough to read on white
  amber: '#FFB84D',          // warm second accent (badges, highlights)
  danger: '#C4161C',
  success: '#1F8A5B',
  scrim: 'rgba(11,10,18,0.55)',
  // surfaces
  paper: '#FFFFFF',          // page background
  card: '#FFFFFF',
  tile: '#FAF4F3',           // quiet panels (warm)
  tileLine: 'rgba(20,18,31,0.09)',
  bar: '#FFFFFF',            // tab bar
} as const;

export const font = {
  display: 'Roboto_900Black',          // big headlines are heavy
  displayItalic: 'Roboto_300Light_Italic',
  light: 'Roboto_300Light',
  body: 'Roboto_400Regular',
  medium: 'Roboto_500Medium',
  semibold: 'Roboto_600SemiBold',
  bold: 'Roboto_700Bold',
  extra: 'Roboto_800ExtraBold',
  black: 'Roboto_900Black',
} as const;

export const size = {
  hero: 36,
  h1: 28,
  h2: 21,
  h3: 17,
  body: 15,
  small: 13,
  micro: 11.5,
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 8, md: 14, lg: 22, xl: 28, pill: 999 } as const;

export const shadow = {
  // Crisp, neutral, low shadows.
  card: {
    shadowColor: '#0B1A22',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  float: {
    shadowColor: '#0B1A22',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  soft: {
    shadowColor: '#0B1A22',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
} as const;

/** Minimum touch target (Apple HIG 44pt, Material 48dp). */
export const touch = 48;

export const motion = {
  quick: 160,
  base: 260,
  slow: 520,
  spring: { damping: 18, stiffness: 180, mass: 0.9 },
} as const;
