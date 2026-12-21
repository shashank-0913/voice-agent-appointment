/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      animation: {
        'orb-breathe': 'orbBreathe 5.5s ease-in-out infinite',
        'orb-listen': 'orbListen 2.2s ease-in-out infinite',
        'orb-spin-slow': 'spin 5s linear infinite',
        'orb-spin-reverse': 'orbSpinReverse 7s linear infinite',
        'orb-speak': 'orbSpeak 1.3s ease-in-out infinite',
        'ripple': 'ripple 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite',
        'fade-in': 'fadeIn 220ms ease-out',
      },
      keyframes: {
        orbBreathe: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.045)' },
        },
        orbListen: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.075)' },
        },
        orbSpinReverse: {
          from: { transform: 'rotate(360deg)' },
          to: { transform: 'rotate(0deg)' },
        },
        orbSpeak: {
          '0%, 100%': { transform: 'scale(1)' },
          '25%': { transform: 'scale(1.08)' },
          '50%': { transform: 'scale(0.98)' },
          '75%': { transform: 'scale(1.06)' },
        },
        ripple: {
          '0%': { transform: 'scale(0.92)', opacity: '0.55' },
          '100%': { transform: 'scale(1.55)', opacity: '0' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
