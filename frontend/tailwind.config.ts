import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#142b32",
        muted: "#6f8388",
        canvas: "#f5f8f6",
        panel: "#ffffff",
        mint: { 50: "#edf9f4", 100: "#d8f2e6", 500: "#2dbb89", 600: "#159b6c", 700: "#147a59" },
        coral: { 50: "#fff3ef", 100: "#ffe4dc", 500: "#f27c5d" },
        line: "#e4ece9",
      },
      fontFamily: {
        sans: ["DM Sans Variable", "DM Sans", "sans-serif"],
        display: ["Manrope Variable", "Manrope", "sans-serif"],
      },
      boxShadow: {
        soft: "0 16px 48px rgba(33, 74, 63, 0.08)",
        card: "0 4px 16px rgba(30, 63, 54, 0.045)",
      },
      borderRadius: { xl: "1.1rem", "2xl": "1.5rem", "3xl": "2rem" },
    },
  },
  plugins: [],
} satisfies Config;
