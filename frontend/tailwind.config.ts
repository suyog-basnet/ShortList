import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#12151C',
        canvas: '#F7F7F5',
        panel: '#FFFFFF',
        border: '#E4E4E0',
        muted: '#6B7078',
        signal: {
          DEFAULT: '#1FA37A',
          soft: '#E4F5EF',
        },
        warn: {
          DEFAULT: '#E7A33E',
          soft: '#FBF0DE',
        },
        alert: {
          DEFAULT: '#E15252',
          soft: '#FBE7E7',
        },
        accent: {
          DEFAULT: '#3654F4',
          soft: '#E9EDFE',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(18,21,28,0.04), 0 8px 24px rgba(18,21,28,0.04)',
      },
    },
  },
  plugins: [],
} satisfies Config;
