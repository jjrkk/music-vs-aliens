/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        retro: ['"Press Start 2P"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        ui: ['"VT323"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        ink: '#1e1b2e',
        cream: '#fef9ef',
        sun: '#f59e0b',
        vinyl: '#252136',
        mint: '#34d399',
        coral: '#f43f5e',
      },
    },
  },
  plugins: [],
};
