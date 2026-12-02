/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        gold: "#D4AF37", // important buttons, icons, active items
        "gold-dark": "#B8962E", // hover shade of gold
        ink: "#111111", // black: headings and navigation
        mist: "#F3F4F6", // light gray backgrounds
        muted: "#6B7280", // dark gray: secondary text
      },
      fontFamily: {
        // Headings use a serif font, body text uses the phone/computer's own font (fast, no download)
        heading: ["Georgia", "Cambria", "Times New Roman", "serif"],
        sans: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};
