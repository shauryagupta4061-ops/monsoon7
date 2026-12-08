/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        civic: {
          paper: '#F6F7F5',
          ink: '#0F172A',
          muted: '#475569',
          teal: '#0F766E',
          border: '#E2E8F0',
        },
        shield: {
          navy: '#0B1320',
          surface: '#111C2E',
          card: '#18263C',
          teal: '#0F766E',
          cyan: '#0891B2',
        },
      },
      fontFamily: {
        sans: ['Inter', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', '"Noto Sans Devanagari"', 'Georgia', 'serif'],
      },
      animation: {
        'pulse-fast': 'pulse 1.4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
