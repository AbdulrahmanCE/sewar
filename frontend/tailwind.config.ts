import type { Config } from "tailwindcss";
import sfPreset from "@solvfast/ui/tailwind-preset";

// The design system is @solvfast/ui: its preset carries the whole theme (colours, radius, fonts, shadows,
// animations) and tailwindcss-animate — don't register that plugin again here. Put app additions under
// `theme.extend`: a top-level `theme` key would replace the preset's.
export default {
  presets: [sfPreset],
  content: ["./index.html", "./src/**/*.{ts,tsx}", "./node_modules/@solvfast/ui/dist/**/*.js"],
} satisfies Config;
