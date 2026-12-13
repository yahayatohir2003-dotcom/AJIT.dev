/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#080B12',
        navy: '#101827',
        surface: '#151D2B',
        gold: {
          DEFAULT: '#C49A54',
          light: '#D7B272',
          dark: '#9E793D',
        },
        electric: {
          DEFAULT: '#579BFF',
          soft: '#7EB3FF',
        },
        ink: {
          primary: '#E8EAF0',
          secondary: '#929BAA',
        },
        line: '#283243',
      },
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 10px 30px -15px rgba(0, 0, 0, 0.7)',
        'gold-subtle': '0 0 40px -12px rgba(196, 154, 84, 0.25)',
      },
    },
  },
  plugins: [],
};
