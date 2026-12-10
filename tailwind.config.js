/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Prompt', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Kanit', 'Prompt', 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#07070b',
          900: '#0b0b11',
          850: '#101018',
          800: '#15151f',
          700: '#1d1d2a',
          600: '#2a2a3a',
          500: '#3b3b50',
          400: '#5b5b75',
          300: '#8a8aa3',
          200: '#b4b4c8',
          100: '#dcdce8',
        },
        gold: {
          300: '#f3d28f',
          400: '#ecbf63',
          500: '#e2a93b',
          600: '#c68a22',
        },
        iris: {
          300: '#b3a9ff',
          400: '#9588fb',
          500: '#7a6cf0',
          600: '#6153d6',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(236,191,99,.25), 0 8px 40px -8px rgba(236,191,99,.25)',
        card: '0 1px 0 0 rgba(255,255,255,.04) inset, 0 12px 32px -16px rgba(0,0,0,.8)',
      },
    },
  },
  plugins: [],
}
