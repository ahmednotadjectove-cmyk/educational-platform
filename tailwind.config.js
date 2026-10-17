/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        nexora: {
          dark: '#090A0F',
          darker: '#06070A',
          card: '#12141C',
          cardHover: '#181B26',
          charcoal: '#1A1D27',
          gray: '#282C3A',
          border: 'rgba(255, 255, 255, 0.08)',
          borderHover: 'rgba(255, 107, 0, 0.35)',
          orange: {
            DEFAULT: '#FF6B00',
            50: '#FFF4ED',
            100: '#FFE6D5',
            200: '#FFCAA8',
            300: '#FFAA70',
            400: '#FF8838',
            500: '#FF6B00',
            600: '#E65600',
            700: '#BD4000',
            800: '#943100',
            900: '#752600',
          },
          subtext: '#9CA3AF',
          muted: '#6B7280',
        },
      },
      boxShadow: {
        'glow-sm': '0 0 15px rgba(255, 107, 0, 0.15)',
        'glow-md': '0 0 25px rgba(255, 107, 0, 0.22)',
        'glow-lg': '0 0 40px rgba(255, 107, 0, 0.30)',
        'card': '0 4px 20px -2px rgba(0, 0, 0, 0.5)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
};
