/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        carbon: '#090B0E',
        charcoal: '#11141A',
        panel: '#151921',
        borderline: '#1F242D',
        mint: '#34D399',
        cyanaccent: '#22D3EE',
        amberwarn: '#F59E0B',
        crimson: '#DC2626',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
