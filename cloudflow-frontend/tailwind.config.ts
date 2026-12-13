import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "var(--cf-brand-50)",
          100: "var(--cf-brand-100)",
          200: "var(--cf-brand-200)",
          500: "var(--cf-brand-500)",
          600: "var(--cf-brand-600)",
          700: "var(--cf-brand-700)",
          900: "var(--cf-brand-900)",
        },
        surface: {
          canvas: "var(--cf-bg-canvas)",
          card: "var(--cf-bg-surface)",
          subtle: "var(--cf-bg-subtle)",
          elevated: "var(--cf-bg-elevated)",
          border: "var(--cf-border-default)",
          "border-subtle": "var(--cf-border-subtle)",
          "border-strong": "var(--cf-border-strong)",
        },
        ink: {
          primary: "var(--cf-text-primary)",
          secondary: "var(--cf-text-secondary)",
          muted: "var(--cf-text-muted)",
          inverse: "var(--cf-text-inverse)",
        },
        status: {
          "success-bg": "var(--cf-success-bg)",
          "success-border": "var(--cf-success-border)",
          "success-text": "var(--cf-success-text)",
          "warning-bg": "var(--cf-warning-bg)",
          "warning-border": "var(--cf-warning-border)",
          "warning-text": "var(--cf-warning-text)",
          "danger-bg": "var(--cf-danger-bg)",
          "danger-border": "var(--cf-danger-border)",
          "danger-text": "var(--cf-danger-text)",
          "info-bg": "var(--cf-info-bg)",
          "info-border": "var(--cf-info-border)",
          "info-text": "var(--cf-info-text)",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      borderRadius: {
        sm: "0.375rem",
        md: "0.5rem",
        lg: "0.75rem",
        xl: "1rem",
      },
      boxShadow: {
        "cf-xs": "0 1px 2px 0 rgb(15 23 42 / 0.04)",
        "cf-sm": "0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.04)",
        "cf-md": "0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 6px -2px rgb(15 23 42 / 0.04)",
        "cf-lg": "0 16px 32px -8px rgb(15 23 42 / 0.14), 0 4px 12px -4px rgb(15 23 42 / 0.06)",
      },
      transitionDuration: {
        fast: "120ms",
        normal: "200ms",
      },
    },
  },
  plugins: [],
};

export default config;
