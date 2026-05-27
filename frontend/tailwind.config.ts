import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cinegen: {
          primary:   "#7C3AED",   // violet-600
          secondary: "#06B6D4",  // cyan-500
          accent:    "#F59E0B",  // amber-500
          dark:      "#0A0A0F",  // near black
          card:      "#12121A",  // dark card bg
          border:    "#1E1E2E",  // subtle border
          muted:     "#6B7280",  // muted text
        },
      },
      fontFamily: {
        cinematic: ["'Orbitron'", "sans-serif"],
        body:      ["'Inter'", "sans-serif"],
      },
      backgroundImage: {
        "hero-gradient":     "linear-gradient(135deg, #0A0A0F 0%, #1a0533 50%, #0A0A0F 100%)",
        "card-gradient":     "linear-gradient(145deg, rgba(124,58,237,0.1) 0%, rgba(6,182,212,0.05) 100%)",
        "glass-gradient":    "linear-gradient(145deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)",
        "cinematic-radial":  "radial-gradient(ellipse at center, #1a0533 0%, #0A0A0F 70%)",
      },
      boxShadow: {
        "glow-violet": "0 0 20px rgba(124,58,237,0.4)",
        "glow-cyan":   "0 0 20px rgba(6,182,212,0.4)",
        "glow-amber":  "0 0 20px rgba(245,158,11,0.4)",
        "glass":       "0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
      },
      animation: {
        "pulse-slow":   "pulse 3s cubic-bezier(0.4,0,0.6,1) infinite",
        "float":        "float 6s ease-in-out infinite",
        "glow-pulse":   "glow-pulse 2s ease-in-out infinite alternate",
        "scan-line":    "scan-line 3s linear infinite",
        "particle":     "particle 8s linear infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%":       { transform: "translateY(-12px)" },
        },
        "glow-pulse": {
          "0%":   { boxShadow: "0 0 5px rgba(124,58,237,0.3)" },
          "100%": { boxShadow: "0 0 25px rgba(124,58,237,0.8)" },
        },
        "scan-line": {
          "0%":   { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
        "particle": {
          "0%":   { transform: "translateY(100vh) translateX(0) scale(0)", opacity: "0" },
          "10%":  { opacity: "1" },
          "90%":  { opacity: "1" },
          "100%": { transform: "translateY(-100px) translateX(50px) scale(1)", opacity: "0" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

export default config;
