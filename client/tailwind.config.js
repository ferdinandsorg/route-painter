/**
 * Farben als color-mix, damit Deckkraft-Klassen wie `bg-primary/90` oder
 * `ring-ring/50` erzeugt werden; mit reinem var() lässt Tailwind 3 sie weg.
 */
const c = (name) =>
  `color-mix(in oklch, var(${name}) calc(<alpha-value> * 100%), transparent)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [c("--font-sans")],
      },
      fontWeight: {
        normal: c("--font-weight-body"),
        semibold: c("--font-weight-strong"),
      },
      // Kleinste Stufe 13 statt 12 px; kleine Größen mit etwas mehr Luft.
      fontSize: {
        xs: ["0.8125rem", { lineHeight: "1.125rem", letterSpacing: "0.02em" }],
        sm: ["0.875rem", { lineHeight: "1.25rem", letterSpacing: "0.015em" }],
        base: ["1rem", { lineHeight: "1.5rem", letterSpacing: "0.01em" }],
      },
      colors: {
        border: c("--border"),
        input: c("--input"),
        ring: c("--ring"),
        strava: c("--strava"),
        background: c("--background"),
        foreground: c("--foreground"),
        primary: {
          DEFAULT: c("--primary"),
          foreground: c("--primary-foreground"),
        },
        secondary: {
          DEFAULT: c("--secondary"),
          foreground: c("--secondary-foreground"),
        },
        destructive: {
          DEFAULT: c("--destructive"),
          foreground: c("--destructive-foreground"),
        },
        muted: {
          DEFAULT: c("--muted"),
          foreground: c("--muted-foreground"),
        },
        accent: {
          DEFAULT: c("--accent"),
          foreground: c("--accent-foreground"),
        },
        popover: {
          DEFAULT: c("--popover"),
          foreground: c("--popover-foreground"),
        },
        card: {
          DEFAULT: c("--card"),
          foreground: c("--card-foreground"),
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};
