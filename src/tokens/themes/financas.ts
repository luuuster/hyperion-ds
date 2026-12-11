import { defineTheme } from "../theme.ts";

/** Finanças: verde-azulado sóbrio, apoio azul e cantos discretos. */
export default defineTheme({
  id: "financas",
  name: { pt: "Finanças", en: "Finance" },
  note: "FINANÇAS: verde-azulado sóbrio, apoio azul, cantos discretos.",
  slots: {
    neutral: "teal-gray",
    accent: "teal",
    accent2: "blue",
    success: "green",
    warning: "amber",
    danger: "red",
  },
  extra: {
    both: {
      "--ds-radius-sm": "0.25rem",
      "--ds-radius-md": "0.375rem",
      "--ds-radius-lg": "0.625rem",
      "--ds-radius-xl": "0.875rem",
    },
  },
});
