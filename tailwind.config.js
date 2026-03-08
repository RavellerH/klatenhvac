/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f4ff",
          100: "#dce8ff",
          200: "#bdd4ff",
          300: "#90b6ff",
          400: "#608eff",
          500: "#3d66ff",
          600: "#2044f5",
          700: "#1832e1",
          800: "#1a2cb6",
          900: "#1b2b8f",
          950: "#131d57",
        },
      },
    },
  },
  plugins: [],
};
