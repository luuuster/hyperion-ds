import type { PaletteSource } from "./scale.ts";

/**
 * BIBLIOTECA DE PALETAS (camada primitiva)
 * Cada paleta vira 11 tons (50 a 950) pela régua do Hyperion. É o único lugar
 * do sistema onde cor tem nome de aparência (violeta, coral, cinza-quente),
 * fora as cores de apoio (semantic.ts), de propósito: componentes e telas
 * nunca usam estes nomes, só os papéis (fg-strong, bg-brand, fg-accent-blue…).
 *
 * `seed` = a cor exata de uma marca. Ela entra sem nenhuma mudança no tom mais
 * próximo da régua; os outros tons seguem a régua com a saturação dela.
 */
export const palettes = {
  /* ---------- Neutros (cinzas levemente tingidos pela cor da marca) ---------- */
  "violet-gray": { kind: "neutral", hue: 285, chroma: 0.02 },
  "magenta-gray": { kind: "neutral", hue: 335, chroma: 0.04 },
  "warm-gray": { kind: "neutral", hue: 60, chroma: 0.012 },
  "cool-gray": { kind: "neutral", hue: 250, chroma: 0.008 },
  "teal-gray": { kind: "neutral", hue: 168, chroma: 0.025 },

  /* ---------- Cores das marcas (com a semente exata) ---------- */
  /** Portfolio: o violeta do botão principal. */
  violet: { kind: "color", hue: 285, seed: "oklch(0.46 0.22 285)", hueShift: 7 },
  /**
   * Viagens: o magenta do botão principal. Saturação 0.192, o máximo que a
   * tela comum (sRGB) mostra nessa claridade (antes 0.2, que o navegador
   * cortava sem avisar).
   */
  magenta: { kind: "color", hue: 345, seed: "oklch(0.45 0.192 345)" },
  /** AdotaPet: o coral do botão principal. */
  coral: { kind: "color", hue: 29, seed: "oklch(0.575 0.2 29)" },
  /** Finanças: o verde-azulado do botão principal (0.088, o máximo do sRGB; antes 0.1). */
  teal: { kind: "color", hue: 165, seed: "oklch(0.42 0.088 165)", chroma: 0.14 },

  /* ---------- Cores de apoio e de estado ---------- */
  blue: { kind: "color", hue: 255, chroma: 0.19 },
  pink: { kind: "color", hue: 350, chroma: 0.2 },
  green: { kind: "color", hue: 155, chroma: 0.14 },
  amber: { kind: "color", hue: 70, chroma: 0.13, hueShift: 12 },
  red: { kind: "color", hue: 25, chroma: 0.2 },
  peach: { kind: "color", hue: 58, chroma: 0.16 },
  lilac: { kind: "color", hue: 300, chroma: 0.1 },
  sky: { kind: "color", hue: 235, chroma: 0.1 },
  rose: { kind: "color", hue: 355, chroma: 0.11 },
  // Nasceram para as cores de destaque (semantic.ts). O amarelo e a lima levam
  // saturação alta: com pouca, o tom claro deles vira creme (bege).
  yellow: { kind: "color", hue: 100, chroma: 0.19 },
  lime: { kind: "color", hue: 128, chroma: 0.17 },
  aqua: { kind: "color", hue: 195, chroma: 0.12 },
  indigo: { kind: "color", hue: 272, chroma: 0.16 },
  fuchsia: { kind: "color", hue: 328, chroma: 0.2 },
  /**
   * Nasceu para a estrela da nota (Rating) e hoje é também cor de destaque
   * (accent-gold): um dourado vivo no tom 300 (o miolo)
   * e um dourado mais fundo no 600 (o contorno, que passa de 3:1 em fundo
   * claro e escuro). Pedido do Franklin (2026-11-28): "viva e bonita".
   */
  gold: { kind: "color", hue: 80, seed: "oklch(0.82 0.17 80)" },
} satisfies Record<string, PaletteSource>;

export type PaletteName = keyof typeof palettes;
/**
 * O texto é o nome de uma paleta da biblioteca? Só as chaves do próprio
 * objeto contam: "toString" ou "constructor" não são paletas.
 */
export const isPaletteName = (name: string): name is PaletteName => Object.hasOwn(palettes, name);
export const paletteNames = Object.keys(palettes).filter(isPaletteName);
