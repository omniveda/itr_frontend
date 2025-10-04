module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}', // Adjust based on your folder structure
  ],
  theme: {
    extend: {
      colors: {
        black: '#181818',
        black100: '#1e1e1e',
        customWhite: '#FFFFFF',
        customPrimary: '#1F2937',   
        customSecondary: '#3B82F6',
        white: '#ffffff',
        black300:'#3D3D3D',
        black200:'#1D1D1D',
      },
      keyframes: {
        'jump-move': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '10%': { transform: 'translateY(-20%) scale(1.1)' },
          '20%': { transform: 'translateY(-40%) scale(1.15)' },
          '30%': { transform: 'translateY(-20%) scale(1.1)' },
          '40%': { transform: 'translateY(0) scale(1)' },
          '50%': { transform: 'translateX(10%)' },
          '60%': { transform: 'translateX(-10%)' },
          '70%': { transform: 'translateX(10%)' },
          '80%': { transform: 'translateX(-10%)' },
          '90%': { transform: 'translateX(0)' },
        },
      },
      animation: {
        'jump-move': 'jump-move 1s cubic-bezier(0.4, 0, 0.2, 1)'
      },
    },
  },
  plugins: [],
}
