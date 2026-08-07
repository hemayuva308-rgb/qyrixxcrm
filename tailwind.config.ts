import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#FFFFFF",
        offwhite: "#FAFAFA",
        ink: "#111111",
        charcoal: "#2B2B2B",
        grey: {
          100: "#F5F5F5",
          200: "#EAEAEA",
          300: "#D8D8D8",
          400: "#B3B3B3",
          500: "#8A8A8A",
          600: "#666666",
          700: "#4D4D4D",
        },
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.25rem",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
