/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f1f6f3', 100: '#deede5', 200: '#b9d8c9',
          300: '#91bdab', 400: '#609b85', 500: '#326b57',
          600: '#285747', 700: '#20483a', 800: '#1a3c32',
          900: '#142f28', 950: '#10241f',
        },
        // Acento: dorado ámbar para contraste elegante
        accent: {
          50:  '#fdf8f0',
          100: '#faecd5',
          200: '#f4d4a0',
          300: '#ebb463',
          400: '#e09335',
          500: '#c97a1e',  // dorado principal
          600: '#a8621a',
          700: '#834c16',
        },
        neutral: {
          warm: '#f8faf8',
        }
      },
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        display: ['Instrument Serif', 'Georgia', 'serif'],
      },
      spacing: {
        'touch':    '44px',
        'touch-lg': '56px',
      },
      borderRadius: {
        'xl':  '1rem',
        '2xl': '1.5rem',
      },
      boxShadow: {
        'card':       '0 2px 8px rgba(16,36,31,.045)',
        'card-hover': '0 8px 24px rgba(16,36,31,.1)',
      },
      screens: {
        'xs':        '480px',
        'tablet':    '768px',
        'tablet-lg': '1024px',
      },
      minHeight: {
        'touch':    '44px',
        'touch-lg': '56px',
      }
    },
  },
  plugins: [],
}
