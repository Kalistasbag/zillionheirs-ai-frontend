import type { Config } from "tailwindcss";

const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // iOS-inspired color palette
        ios: {
          blue: {
            50: "#e6f3ff",
            100: "#b3d9ff",
            500: "#007AFF",
            600: "#0056CC",
            700: "#003d99",
          },
          green: {
            50: "#e6f7ed",
            100: "#b3e6cc",
            500: "#34C759",
            600: "#28a745",
            700: "#1e7e34",
          },
          orange: {
            50: "#fff3e6",
            100: "#ffd9b3",
            500: "#FF9500",
            600: "#e6851a",
            700: "#cc7700",
          },
          red: {
            50: "#ffe6e6",
            100: "#ffb3b3",
            500: "#FF3B30",
            600: "#e6342a",
            700: "#cc2e24",
          },
          purple: {
            50: "#f3e6ff",
            100: "#d9b3ff",
            500: "#AF52DE",
            600: "#9c47c9",
            700: "#8a3cb5",
          },
          pink: {
            50: "#ffe6f7",
            100: "#ffb3e6",
            500: "#FF2D92",
            600: "#e6297f",
            700: "#cc246b",
          },
          indigo: {
            50: "#e6e9ff",
            100: "#b3bbff",
            500: "#5856D6",
            600: "#4f4dc2",
            700: "#4644ad",
          },
          teal: {
            50: "#e6f9f7",
            100: "#b3ede6",
            500: "#5AC8FA",
            600: "#51b4e1",
            700: "#48a0c8",
          },
          yellow: {
            50: "#fffce6",
            100: "#fff7b3",
            500: "#FFCC02",
            600: "#e6b802",
            700: "#cca302",
          },
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      boxShadow: {
        ios: "0 4px 20px rgba(0, 0, 0, 0.08)",
        "ios-lg": "0 8px 40px rgba(0, 0, 0, 0.12)",
        "ios-xl": "0 12px 60px rgba(0, 0, 0, 0.15)",
        "ios-card": "0 2px 16px rgba(0, 0, 0, 0.06)",
        "ios-button": "0 2px 8px rgba(0, 0, 0, 0.1)",
        "ios-hover": "0 6px 24px rgba(0, 0, 0, 0.15)",
      },
      backdropBlur: {
        ios: "20px",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.95)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "bounce-subtle": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-2px)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.5s ease-out",
        "scale-in": "scale-in 0.3s ease-out",
        "bounce-subtle": "bounce-subtle 2s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;

export default config;
