/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: "rgb(var(--bg-rgb) / <alpha-value>)",
          secondary: "rgb(var(--bg-secondary-rgb) / <alpha-value>)",
          tertiary: "rgb(var(--bg-tertiary-rgb) / <alpha-value>)",
        },
        surface: {
          DEFAULT: "rgb(var(--surface-rgb) / <alpha-value>)",
          raised: "rgb(var(--surface-raised-rgb) / <alpha-value>)",
          elevated: "rgb(var(--surface-elevated-rgb) / <alpha-value>)",
          glass: "var(--glass-surface)",
        },
        border: {
          glass: "var(--glass-border)",
          subtle: "var(--subtle-border)",
          cyber: "var(--cyber-border)",
          "cyber-violet": "var(--cyber-secondary-border)",
          "cyber-crimson": "rgba(244, 63, 94, 0.35)",
        },
        primary: {
          DEFAULT: "rgb(var(--primary-rgb) / <alpha-value>)",
          hover: "rgb(var(--primary-hover-rgb) / <alpha-value>)",
          muted: "rgb(var(--primary-rgb) / 0.14)",
          bright: "rgb(var(--primary-bright-rgb) / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "rgb(var(--secondary-rgb) / <alpha-value>)",
          hover: "rgb(var(--secondary-hover-rgb) / <alpha-value>)",
          muted: "rgb(var(--secondary-rgb) / 0.14)",
        },
        text: {
          primary: "rgb(var(--text-primary-rgb) / <alpha-value>)",
          secondary: "rgb(var(--text-secondary-rgb) / <alpha-value>)",
          muted: "rgb(var(--text-muted-rgb) / <alpha-value>)",
        },
        risk: {
          low: "rgb(var(--risk-low-rgb) / <alpha-value>)",
          medium: "rgb(var(--risk-medium-rgb) / <alpha-value>)",
          high: "rgb(var(--risk-high-rgb) / <alpha-value>)",
          inconclusive: "rgb(var(--risk-inconclusive-rgb) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
      },
      boxShadow: {
        glass: "var(--shadow-glass)",
        "glass-sm": "var(--shadow-glass-sm)",
        glow: "0 0 24px -2px rgb(var(--primary-rgb) / 0.35)",
        "glow-lg": "0 0 50px -4px rgb(var(--primary-rgb) / 0.45)",
        "glow-violet": "0 0 30px -4px rgb(var(--secondary-rgb) / 0.35)",
        "glow-crimson": "0 0 30px -4px rgb(var(--risk-high-rgb) / 0.42)",
        "glow-emerald": "0 0 30px -4px rgb(var(--risk-low-rgb) / 0.38)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(20px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "fade-down": {
          from: { opacity: "0", transform: "translateY(-10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-right": {
          from: { opacity: "0", transform: "translateX(-20px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "slide-left": {
          from: { opacity: "0", transform: "translateX(20px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-12px)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-18px) rotate(1.5deg)" },
        },
        "glow-pulse": {
          "0%, 100%": {
            boxShadow: "0 0 15px rgb(var(--primary-rgb) / 0.25), 0 0 30px rgb(var(--primary-rgb) / 0.1)",
          },
          "50%": {
            boxShadow: "0 0 35px rgb(var(--primary-rgb) / 0.55), 0 0 60px rgb(var(--primary-rgb) / 0.25)",
          },
        },
        "rotate-slow": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        "rotate-reverse": {
          from: { transform: "rotate(360deg)" },
          to: { transform: "rotate(0deg)" },
        },
        "scan-beam": {
          "0%": { transform: "translateY(-100%)", opacity: "0" },
          "5%": { opacity: "1" },
          "95%": { opacity: "1" },
          "100%": { transform: "translateY(600px)", opacity: "0" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        blink: {
          "0%, 49%": { opacity: "1" },
          "50%, 100%": { opacity: "0" },
        },
        "ping-slow": {
          "0%": { transform: "scale(1)", opacity: "0.8" },
          "70%, 100%": { transform: "scale(2.4)", opacity: "0" },
        },
        "ping-medium": {
          "0%": { transform: "scale(1)", opacity: "0.7" },
          "70%, 100%": { transform: "scale(2)", opacity: "0" },
        },
        "orb-drift": {
          "0%, 100%": { transform: "translate(0,0) scale(1)" },
          "33%": { transform: "translate(30px,-30px) scale(1.08)" },
          "66%": { transform: "translate(-20px,20px) scale(0.95)" },
        },
        "grid-scan": {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(60px)" },
        },
        "ticker-slide": {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "fade-in": "fade-in 0.4s ease-out forwards",
        "fade-down": "fade-down 0.4s ease-out forwards",
        "slide-right": "slide-right 0.5s ease-out forwards",
        "slide-left": "slide-left 0.5s ease-out forwards",
        float: "float 3s ease-in-out infinite",
        "float-slow": "float-slow 6s ease-in-out infinite",
        "glow-pulse": "glow-pulse 2.5s ease-in-out infinite",
        "rotate-slow": "rotate-slow 22s linear infinite",
        "rotate-reverse": "rotate-reverse 18s linear infinite",
        "scan-beam": "scan-beam 3s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
        blink: "blink 1s step-end infinite",
        "ping-slow": "ping-slow 2.2s cubic-bezier(0,0,0.2,1) infinite",
        "ping-medium": "ping-medium 1.8s cubic-bezier(0,0,0.2,1) infinite",
        "orb-drift": "orb-drift 10s ease-in-out infinite",
        "grid-scan": "grid-scan 2.5s linear infinite",
        "ticker-slide": "ticker-slide 25s linear infinite",
      },
    },
  },
  plugins: [],
};
