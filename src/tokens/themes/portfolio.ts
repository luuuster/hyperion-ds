import { defineTheme } from "../theme.ts";

/** Portfolio: destaque violeta, apoio azul. É o tema padrão. */
export default defineTheme({
  id: "portfolio",
  name: { pt: "Portfolio", en: "Portfolio" },
  isDefault: true,
  note: "PORTFOLIO: destaque violeta e apoio azul. Tema padrão (vale no :root).",
  slots: {
    neutral: "violet-gray",
    accent: "violet",
    accent2: "blue",
    success: "green",
    warning: "amber",
    danger: "red",
  },
  overrides: {
    // texto em gradiente do topo da página inicial (roxo, rosa e azul): cada
    // cor com 4,5:1 sobre o fundo (decisão do Franklin, 2026-11-26)
    light: { "gradient-via": "pink.600", "gradient-to": "blue.700" },
    dark: { "gradient-via": "pink.400", "gradient-to": "blue.400" },
  },
});
