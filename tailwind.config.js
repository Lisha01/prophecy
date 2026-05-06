import defaultTheme from 'tailwindcss/defaultTheme'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        primary: {
          50: '#EEEEFC',
          100: '#DCDDFA',
          200: '#B9BAF5',
          300: '#9697EF',
          400: '#7374EA',
          500: '#4C4DDC',
          600: '#3D3EB0',
          700: '#2E2F84',
          800: '#1F2058',
          900: '#10112C',
        },
        ink: {
          900: '#0C111D',
          800: '#232532',
        },
        muted: {
          DEFAULT: '#757A97',
          soft: '#ADB2CE',
          line: '#8E93AF',
        },
        line: {
          100: '#EEF0F7',
          200: '#D4D9EA',
        },
      },
    },
  },
  plugins: [],
}
