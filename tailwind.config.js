/** @type {import('tailwindcss').Config} */
const c = (v) => `hsl(var(--${v}))`;

module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        border: c("border"),
        input: c("input"),
        ring: c("ring"),
        background: c("background"),
        foreground: c("foreground"),
        primary: { DEFAULT: c("primary"), foreground: c("primary-foreground") },
        secondary: { DEFAULT: c("secondary"), foreground: c("secondary-foreground") },
        muted: { DEFAULT: c("muted"), foreground: c("muted-foreground") },
        accent: { DEFAULT: c("accent"), foreground: c("accent-foreground") },
        destructive: { DEFAULT: c("destructive") },
        card: { DEFAULT: c("card"), foreground: c("card-foreground") },
        success: c("success"),
        trait: c("trait"),
      },
      fontFamily: {
        serif: ["Spectral_600SemiBold"],
        "serif-bold": ["Spectral_700Bold"],
        "serif-xbold": ["Spectral_800ExtraBold"],
      },
    },
  },
  plugins: [],
};
