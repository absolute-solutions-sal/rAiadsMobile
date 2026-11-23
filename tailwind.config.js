// Tailwind for the app through NativeWind 4 (Tailwind CSS v3). Every colour is a CSS variable set by ThemeProvider
// (src/theme/), with the SAME values as the rAiads website (light and dark). Use these names only, never raw colours.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  // The app chooses light or dark itself (ThemeProvider), so dark mode is by class, not the phone's media query
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: { DEFAULT: v('surface'), muted: v('surface-muted') },
        border: { DEFAULT: v('border'), strong: v('border-strong') },
        text: { DEFAULT: v('text'), muted: v('text-muted') },
        primary: { DEFAULT: v('primary'), hover: v('primary-hover'), fg: v('primary-fg'), soft: v('primary-soft') },
        accent: { DEFAULT: v('accent'), hover: v('accent-hover'), fg: v('accent-fg'), soft: v('accent-soft') },
        success: { DEFAULT: v('success'), soft: v('success-soft') },
        warning: { DEFAULT: v('warning'), soft: v('warning-soft') },
        danger: { DEFAULT: v('danger'), soft: v('danger-soft') },
        brand: {
          ink: v('brand-ink'),
          panel: v('brand-panel'),
          'panel-border': v('brand-panel-border'),
          'panel-fg': v('brand-panel-fg'),
          'panel-muted': v('brand-panel-muted'),
          sky: v('brand-sky'),
          blue: v('brand-blue'),
          deep: v('brand-deep'),
        },
      },
    },
  },
  plugins: [],
};
