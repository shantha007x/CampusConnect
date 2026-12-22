export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(
        ['primary', 'accent', 'secondary', 'surface', 'text', 'muted', 'success', 'warning', 'error'].map(
          (key) => [key, 'var(--' + key + ')'],
        ),
      ),
      fontFamily: { sans: ['var(--font)'] },
    },
  },
}
