/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        graphite: {
          DEFAULT: '#202124',
          hover: '#2A2C30',
          elevated: '#282A2E',
          border: '#32353B',
          deep: '#161719',
        },
        ivory: {
          DEFAULT: '#F5F5F2',
          subtle: '#FAFAF8',
          muted: '#EFEFE9',
        },
        terracotta: {
          DEFAULT: '#D97745',
          hover: '#C46636',
          soft: '#FAF1EC',
          border: '#EBD2C4',
        },
        sage: {
          DEFAULT: '#758579',
          soft: '#F1F4F2',
          border: '#D3DDD6',
        },
        borderStone: '#E8E7E2',
      },
    },
  },
  plugins: [],
};
