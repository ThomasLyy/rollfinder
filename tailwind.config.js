/** @type {import('tailwindcss').Config} */
const c = (v) => `hsl(var(--${v}))`;

module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  // 'class' (not the default 'media'): the theme is chosen in Paramètres (hooks/useSettings.tsx). Also, Expo Router 58
  // on web sets the root color scheme, which NativeWind v4 refuses in 'media' mode (blank page).
  darkMode: "class",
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
        trait: { DEFAULT: c("trait"), foreground: c("trait-foreground") },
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
