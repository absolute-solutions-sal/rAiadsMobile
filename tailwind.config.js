// Tailwind for the app through NativeWind 4 (Tailwind CSS v3). The colours match the rAiads website
// (rAiads/app/src/styles/theme.css), so the brand looks the same on the phone.
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  // The app is light-only for now (app.json userInterfaceStyle). 'class' lets the app set the scheme itself.
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: '#f4f6fa',
        surface: { DEFAULT: '#ffffff', muted: '#edf1f6' },
        border: { DEFAULT: '#e0e5ed', strong: '#cad2de' },
        text: { DEFAULT: '#0b1220', muted: '#586375' },
        primary: { DEFAULT: '#1d65da', hover: '#1857bf', soft: '#e7f0fd' },
        success: { DEFAULT: '#15803d', soft: '#e3f6ea' },
        warning: { DEFAULT: '#b45309', soft: '#fdf1dc' },
        danger: { DEFAULT: '#c81f31', soft: '#fdecee' },
      },
    },
  },
  plugins: [],
};
