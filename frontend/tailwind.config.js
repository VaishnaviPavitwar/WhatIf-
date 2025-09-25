// tailwind.config.js

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'brand-beige': {
          light: '#F3EBE0', // Lighter, warm beige for surfaces
          DEFAULT: '#EADDCA', // Main beige for gradients
          dark: '#D7C0AE',   // Darker, sandy beige for gradients
        },
        'brand-brown': {
          light: '#A1887F',   // A lighter shade for hovers/borders
          DEFAULT: '#6D4C41', // A rich, medium brown
          dark: '#3E2723',    // A dark brown for text
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      keyframes: {
        // For the main background gradient animation
        gradient: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        // For the "aurora" animated border on the input field
        aurora: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        // For the pulsing bot icon when loading
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 0 0px rgba(109, 76, 65, 0.3)' },
          '50%': { boxShadow: '0 0 0 10px rgba(109, 76, 65, 0)' },
        },
        // For the smooth entry of new chat messages
        'slide-in-up': {
          'from': { opacity: '0', transform: 'translateY(15px)' },
          'to': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        gradient: 'gradient 15s ease infinite',
        aurora: 'aurora 3s ease infinite',
        'pulse-glow': 'pulse-glow 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-in-up': 'slide-in-up 0.5s cubic-bezier(0.25, 1, 0.5, 1) forwards',
      },
    },
  },
  plugins: [],
}