import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Deep navy brand accent used across buttons, headers, active states
        navy: {
          50: "#eef2f9",
          100: "#d6e0ee",
          200: "#adc1dd",
          300: "#7f9dc8",
          400: "#4f74ab",
          500: "#2d5490",
          600: "#1d3d73",
          700: "#152e59",
          750: "#122649",
          800: "#0f2140",
          900: "#0a1830",
          950: "#060f1f",
        },
        // Status colors for progress states
        success: {
          50: "#ecfdf5",
          500: "#10b981",
          600: "#059669",
        },
        warning: {
          50: "#fffbeb",
          500: "#f59e0b",
          600: "#d97706",
        },
        danger: {
          50: "#fef2f2",
          500: "#ef4444",
          600: "#dc2626",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      boxShadow: {
        card: "0 2px 8px -2px rgba(15, 33, 64, 0.08), 0 4px 16px -4px rgba(15, 33, 64, 0.06)",
        "card-hover": "0 8px 24px -4px rgba(15, 33, 64, 0.14), 0 4px 12px -4px rgba(15, 33, 64, 0.08)",
        fab: "0 8px 20px -4px rgba(15, 33, 64, 0.35)",
      },
      spacing: {
        18: "4.5rem",
        22: "5.5rem",
      },
      minHeight: {
        touch: "44px",
      },
      minWidth: {
        touch: "44px",
      },
      animation: {
        "fade-in": "fadeIn 0.2s ease-out",
        "slide-up": "slideUp 0.25s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
