// The rAiads colours, the SAME as the website (rAiads/app/src/styles/theme.css): light and dark. Components never use
// raw colours: Tailwind classes (bg-surface, text-muted, bg-primary...) read these through CSS variables, and icons /
// native props read them with useTheme().colors.
export type Scheme = 'light' | 'dark';

const LIGHT = {
  bg: '#f4f6fa',
  surface: '#ffffff',
  'surface-muted': '#edf1f6',
  border: '#e0e5ed',
  'border-strong': '#cad2de',
  text: '#0b1220',
  'text-muted': '#586375',
  primary: '#1d65da',
  'primary-hover': '#1857bf',
  'primary-fg': '#ffffff',
  'primary-soft': '#e7f0fd',
  accent: '#d92638',
  'accent-hover': '#b81a2b',
  'accent-fg': '#ffffff',
  'accent-soft': '#fdecee',
  success: '#15803d',
  'success-soft': '#e3f6ea',
  warning: '#b45309',
  'warning-soft': '#fdf1dc',
  danger: '#c81f31',
  'danger-soft': '#fdecee',
  // Logo colours and the dark brand panel (the website's side menu): the same in both themes
  'brand-ink': '#070c16',
  'brand-panel': '#080e1a',
  'brand-panel-border': '#151e2e',
  'brand-panel-fg': '#b9c3d3',
  'brand-panel-muted': '#7c889c',
  'brand-sky': '#78d0ff',
  'brand-blue': '#38a1ff',
  'brand-deep': '#1d65da',
};

export type ColorName = keyof typeof LIGHT;

const DARK: Record<ColorName, string> = {
  ...LIGHT,
  bg: '#070c16',
  surface: '#0f1726',
  'surface-muted': '#152035',
  border: '#1f2b40',
  'border-strong': '#2c3b54',
  text: '#e6edf6',
  'text-muted': '#8f9cb1',
  primary: '#3aa4ff',
  'primary-hover': '#63b8ff',
  'primary-fg': '#04111f',
  'primary-soft': '#0e2644',
  'accent-soft': '#3a1419',
  success: '#4ade80',
  'success-soft': '#0f2a1a',
  warning: '#fbbf24',
  'warning-soft': '#33260a',
  danger: '#ff6b74',
  'danger-soft': '#3a1419',
  'brand-panel': '#050912',
  'brand-panel-border': '#111a29',
};

export const PALETTES: Record<Scheme, Record<ColorName, string>> = { light: LIGHT, dark: DARK };
export const COLOR_NAMES = Object.keys(LIGHT) as ColorName[];

// "#1d65da" -> "29 101 218", the form Tailwind's rgb(var(--x) / <alpha-value>) needs
const triplet = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');

// The CSS variables for one scheme: { "--bg": "244 246 250", ... }
export function cssVariables(scheme: Scheme): Record<string, string> {
  return Object.fromEntries(COLOR_NAMES.map((name) => [`--${name}`, triplet(PALETTES[scheme][name])]));
}
