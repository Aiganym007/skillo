
const color = (name, fallback) =>
  `rgb(var(--sk-${name}, ${fallback}) / <alpha-value>)`;

const gray = {
  'gray-50': color('gray-50', '249 250 251'),
  'gray-100': color('gray-100', '243 244 246'),
  'gray-200': color('gray-200', '229 231 235'),
  'gray-300': color('gray-300', '209 213 219'),
};

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',

  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],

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

        surface: color('surface', '248 247 252'),

        ink: {
          DEFAULT: color('ink', '31 41 55'),
          muted: color('muted', '107 114 128'),
          subtle: color('subtle', '156 163 175'),
        },

        success: {
          DEFAULT: '#16A34A',
          light: color('green-bg', '234 247 239'),
        },

        warning: {
          DEFAULT: '#D97706',
          light: color('amber-bg', '253 243 231'),
        },

        error: {
          DEFAULT: '#DC2626',
          light: color('red-bg', '252 235 235'),
        },
      },

      backgroundColor: {
        white: color('panel', '255 255 255'),
        ...gray,

        'primary-50': color('purple-bg', '244 241 252'),
        'primary-100': color('purple-hover', '234 229 249'),
        'primary-200': color('purple-border', '213 203 242'),

        'emerald-50': color('green-bg', '236 253 245'),
        'emerald-100': color('green-bg', '209 250 229'),
        'green-50': color('green-bg', '240 253 244'),
        'green-100': color('green-bg', '220 252 231'),

        'rose-50': color('rose-bg', '255 241 242'),
        'rose-100': color('rose-bg', '255 228 230'),
        'red-50': color('red-bg', '254 242 242'),
        'red-100': color('red-bg', '254 226 226'),

        'amber-50': color('amber-bg', '255 251 235'),
        'amber-100': color('amber-bg', '254 243 199'),

        'sky-50': color('blue-bg', '240 249 255'),
        'sky-100': color('blue-bg', '224 242 254'),
        'blue-50': color('blue-bg', '239 246 255'),
        'blue-100': color('blue-bg', '219 234 254'),

        'purple-50': color('purple-bg', '250 245 255'),
        'purple-100': color('purple-bg', '243 232 255'),
      },

      textColor: {
        'gray-400': color('muted', '156 163 175'),
        'gray-500': color('muted', '107 114 128'),
        'gray-600': color('muted', '75 85 99'),
        'gray-700': color('ink', '55 65 81'),
        'gray-800': color('ink', '31 41 55'),
        'gray-900': color('ink', '17 24 39'),

        'primary-500': color('purple-text', '139 103 224'),
        'primary-600': color('purple-text', '114 84 213'),
        'primary-700': color('purple-text', '95 67 184'),
        'primary-800': color('purple-text', '76 54 148'),
        'primary-900': color('purple-text', '59 42 115'),

        success: color('green-text', '22 163 74'),
        warning: color('amber-text', '217 119 6'),
        error: color('red-text', '220 38 38'),

        'emerald-500': color('green-text', '16 185 129'),
        'emerald-600': color('green-text', '5 150 105'),
        'emerald-700': color('green-text', '4 120 87'),
        'green-600': color('green-text', '22 163 74'),
        'green-700': color('green-text', '21 128 61'),

        'rose-500': color('rose-text', '244 63 94'),
        'rose-600': color('rose-text', '225 29 72'),
        'rose-700': color('rose-text', '190 18 60'),

        'red-500': color('red-text', '239 68 68'),
        'red-600': color('red-text', '220 38 38'),
        'red-700': color('red-text', '185 28 28'),

        'amber-500': color('amber-text', '245 158 11'),
        'amber-600': color('amber-text', '217 119 6'),
        'amber-700': color('amber-text', '180 83 9'),
        'amber-800': color('amber-text', '146 64 14'),

        'sky-600': color('blue-text', '2 132 199'),
        'sky-700': color('blue-text', '3 105 161'),
        'blue-600': color('blue-text', '37 99 235'),
        'blue-700': color('blue-text', '29 78 216'),
        'purple-600': color('purple-text', '147 51 234'),
        'purple-700': color('purple-text', '126 34 206'),
      },

      borderColor: {
        ...gray,
        white: color('panel', '255 255 255'),
        'primary-200': color('purple-border', '213 203 242'),
      },

      divideColor: gray,

      ringColor: {
        white: color('panel', '255 255 255'),
        'primary-200': color('purple-border', '213 203 242'),
      },

      ringOffsetColor: {
        white: color('panel', '255 255 255'),
      },

      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },

      boxShadow: {
        soft: 'var(--sk-shadow-soft)',
        card: 'var(--sk-shadow-card)',
        lift: 'var(--sk-shadow-lift)',
      },

      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
      },
    },
  },

  plugins: [],
};
