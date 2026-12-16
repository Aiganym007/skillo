/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#F4F1FC',
          100: '#EAE5F9',
          200: '#D5CBF2',
          300: '#BCA9E9',
          400: '#A78BFA',
          500: '#8B67E0',
          600: '#7254D5',
          700: '#5F43B8',
          800: '#4C3694',
          900: '#3B2A73',
          950: '#281C4E',
        },
        surface: '#F8F7FC',
        ink: {
          DEFAULT: '#1F2937',
          muted: '#6B7280',
          subtle: '#9CA3AF',
        },
        success: { DEFAULT: '#16A34A', light: '#EAF7EF' },
        warning: { DEFAULT: '#D97706', light: '#FDF3E7' },
        error: { DEFAULT: '#DC2626', light: '#FCEBEB' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 3px rgba(31, 41, 55, 0.06), 0 4px 16px rgba(31, 41, 55, 0.06)',
        card: '0 1px 2px rgba(31, 41, 55, 0.04), 0 8px 24px rgba(114, 84, 213, 0.08)',
        lift: '0 4px 8px rgba(31, 41, 55, 0.06), 0 12px 32px rgba(114, 84, 213, 0.14)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
