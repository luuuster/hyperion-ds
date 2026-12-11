import { defineTheme } from "../theme.ts";

/** Viagens: magenta intenso, apoio coral e cantos amplos. */
export default defineTheme({
  id: "viagens",
  name: { pt: "Viagens", en: "Travel" },
  note: "VIAGENS: magenta intenso, apoio coral, cantos amplos.",
  slots: {
    neutral: "magenta-gray",
    accent: "magenta",
    accent2: "coral",
    success: "green",
    warning: "amber",
    danger: "red",
  },
  extra: {
    both: {
      "--ds-radius-sm": "0.5rem",
      "--ds-radius-md": "0.75rem",
      "--ds-radius-lg": "1.25rem",
      "--ds-radius-xl": "1.75rem",
    },
  },
});
