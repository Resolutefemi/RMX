import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        rmx: {
          black: '#000000',
          surface: '#0e0e0e',
          social: '#111111',
          card: '#121212',
          amber: '#ffa41c',
          cyan: '#19f2ff',
          blue: '#3084ff',
          lime: '#71ff19',
          red: '#ff483c',
          magenta: '#f30058',
        },
      },
      fontFamily: {
        display: ['var(--font-orbitron)', 'Orbitron', 'sans-serif'],
        eyebrow: ['var(--font-tomorrow)', 'Tomorrow', 'sans-serif'],
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      maxWidth: {
        rn: '1200px',
      },
    },
  },
  plugins: [],
};

export default config;
