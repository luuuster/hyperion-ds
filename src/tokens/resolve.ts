import { type Oklch, parseOklch } from "./color.ts";
import { currentOverrides, currentSemanticName } from "./legacy.ts";
import { isPaletteName, palettes } from "./palettes.ts";
import { createPalette, isStep, type Palette, type PaletteSource, type Step } from "./scale.ts";
import {
  isSemanticName,
  isSlot,
  type Mode,
  SEMANTIC_NAMES,
  type SemanticName,
  type Slot,
  STANDARD_MAP,
} from "./semantic.ts";
import { type PaletteRef, slotPalette, type ThemeDefinition } from "./theme.ts";

/** As paletas da biblioteca, calculadas uma vez. */
const cache = new Map<string, Palette>();
/** As paletas próprias de cada marca, calculadas uma vez por definição. */
const ownCache = new WeakMap<PaletteSource, Palette>();

/**
 * Uma paleta de 11 tons: uma da biblioteca ou, quando a marca é passada, uma
 * das paletas próprias dela (`theme.palettes`).
 */
export function palette(name: PaletteRef, theme?: Pick<ThemeDefinition, "palettes">): Palette {
  // só as paletas da própria marca: um nome como "constructor" não pode pegar
  // o que todo objeto herda (antes, pegava e a conta quebrava sem dizer por quê)
  const ownPalettes = theme?.palettes;
  const own = ownPalettes && Object.hasOwn(ownPalettes, name) ? ownPalettes[name] : undefined;
  if (own) {
    let p = ownCache.get(own);
    if (!p) {
      p = createPalette(own);
      ownCache.set(own, p);
    }
    return p;
  }
  if (!isPaletteName(name)) throw new Error(`Paleta desconhecida: "${name}"`);
  let p = cache.get(name);
  if (!p) {
    p = createPalette(palettes[name]);
    cache.set(name, p);
  }
  return p;
}

/**
 * Confere os nomes das paletas próprias de uma marca: letras minúsculas,
 * números e hífen, sem repetir uma paleta da biblioteca nem um papel
 * ("accent.600" sempre quer dizer o papel, nunca uma paleta).
 */
export function checkOwnPalettes(theme: Pick<ThemeDefinition, "id" | "palettes">): void {
  for (const name of Object.keys(theme.palettes ?? {})) {
    if (!/^[a-z][a-z0-9-]*$/.test(name))
      throw new Error(
        `Paleta "${name}" (tema ${theme.id}): use só letras minúsculas, números e hífen`,
      );
    if (isPaletteName(name) || isLegacyEdge(name))
      throw new Error(
        `Paleta "${name}" (tema ${theme.id}) já existe na biblioteca: escolha outro nome`,
      );
    if (isSlot(name) || isSemanticName(name))
      throw new Error(
        `Paleta "${name}" (tema ${theme.id}) tem o nome de um papel: escolha outro nome`,
      );
  }
}

export const WHITE: Oklch = { l: 1, c: 0, h: 0 };
export const BLACK: Oklch = { l: 0, c: 0, h: 0 };

/**
 * AS PONTAS DA RÉGUA DOS CINZAS (decisão do Franklin, 2026-12-10: "nunca use
 * white ou black diretamente no sistema de tokens"). O branco puro é o tom 0
 * e o preto puro é o tom 1000 do papel neutro: "neutral.0" e "neutral.1000".
 * São iguais em toda marca e em todo modo, e só o cinza tem essas pontas
 * (como o Neutral0 do Atlassian e o neutral.0 do Primer).
 */
export const NEUTRAL_EDGES = { white: "neutral.0", black: "neutral.1000" } as const;
type Edge = keyof typeof NEUTRAL_EDGES;
/** "white" e "black", os nomes de antes da 0.8.0: seguem lidos até a 1.0. */
const isLegacyEdge = (name: string): name is Edge => Object.hasOwn(NEUTRAL_EDGES, name);
/** A ponta que uma referência nomeia ("neutral.0", ou o antigo "white"). */
const edgeOf = (base: string): Edge | undefined => {
  if (isLegacyEdge(base)) return base;
  if (base === NEUTRAL_EDGES.white) return "white";
  if (base === NEUTRAL_EDGES.black) return "black";
  return undefined;
};

/** Uma referência já entendida (ver o formato em semantic.ts). */
export type Ref =
  | { kind: "slot"; slot: Slot; step: Step; alpha?: number }
  | { kind: "palette"; palette: PaletteRef; step: Step; alpha?: number }
  // as duas pontas da régua dos cinzas: "white" é o neutral.0 e "black", o neutral.1000
  | { kind: "white" | "black"; alpha?: number }
  | { kind: "alias"; name: SemanticName }
  | { kind: "literal"; value: string };

/** Entende uma referência do mapa. `own` = as paletas próprias da marca. */
export function parseRef(ref: string, own?: Record<string, PaletteSource>): Ref {
  if (ref.startsWith("=")) {
    // aceita também o nome de antes da 0.8.0 ("=accent")
    const alias = currentSemanticName(ref.slice(1));
    if (!alias) throw new Error(`Apelido para uma cor que não existe em "${ref}"`);
    return { kind: "alias", name: alias };
  }
  if (ref.startsWith("oklch(")) return { kind: "literal", value: ref };
  const [base = "", pct, extra] = ref.split("/");
  // a transparência é uma porcentagem de 0 a 100 ("accent.400/12"); antes
  // "/150" ou "/abc" passavam e viravam uma cor impossível
  if (extra !== undefined || (pct !== undefined && !/^(\d{1,2}(\.\d+)?|100)$/.test(pct)))
    throw new Error(`Transparência inválida em "${ref}": use um número de 0 a 100`);
  const alpha = pct === undefined ? undefined : Number(pct) / 100;
  const withAlpha = alpha === undefined ? {} : { alpha };
  const edge = edgeOf(base);
  if (edge) return { kind: edge, ...withAlpha };
  const [name = "", stepText] = base.split(".");
  const step = Number(stepText);
  if (!isStep(step)) throw new Error(`Tom inválido em "${ref}"`);
  if (isSlot(name)) return { kind: "slot", slot: name, step, ...withAlpha };
  if (isPaletteName(name) || (own && Object.hasOwn(own, name)))
    return { kind: "palette", palette: name, step, ...withAlpha };
  throw new Error(`Paleta ou papel desconhecido em "${ref}"`);
}

/**
 * As exceções de uma marca num modo, já com os nomes de hoje (uma marca
 * escrita antes da 0.8.0 pode trazer os antigos).
 */
export const themeOverrides = (theme: Pick<ThemeDefinition, "overrides">, mode: Mode) =>
  currentOverrides(theme.overrides?.[mode]);

/** O mapa final de um tema num modo: o padrão com as exceções da marca. */
export function themeMap(theme: ThemeDefinition, mode: Mode): Record<SemanticName, string> {
  return { ...STANDARD_MAP[mode], ...themeOverrides(theme, mode) };
}

export type ResolvedColor = {
  /** A referência escrita no mapa ("neutral.900", "=bg-brand"…). */
  ref: string;
  /** A cor final. */
  value: Oklch;
  /** Primitiva de onde ela vem ("violet-gray.900"), quando houver. */
  primitive?: string | undefined;
};

/** Resolve todos os papéis de cor de um tema num modo. */
export function resolveTheme(
  theme: ThemeDefinition,
  mode: Mode,
): Record<SemanticName, ResolvedColor> {
  checkOwnPalettes(theme);
  const map = themeMap(theme, mode);
  // vai sendo preenchido aos poucos (um apelido resolve outro papel antes)
  const out: Partial<Record<SemanticName, ResolvedColor>> = {};
  const visit = (name: SemanticName, seen: SemanticName[]): ResolvedColor => {
    const done = out[name];
    if (done) return done;
    if (seen.includes(name)) throw new Error(`Apelido em círculo: ${[...seen, name].join(" → ")}`);
    const refText = map[name];
    if (!refText) throw new Error(`O tema "${theme.id}" (${mode}) não define --ds-color-${name}`);
    const ref = parseRef(refText, theme.palettes);
    let result: ResolvedColor;
    switch (ref.kind) {
      case "alias":
        result = { ...visit(ref.name, [...seen, name]), ref: refText };
        break;
      case "literal":
        result = { ref: refText, value: parseOklch(ref.value) };
        break;
      case "white":
      case "black": {
        const base = ref.kind === "white" ? WHITE : BLACK;
        result = {
          ref: refText,
          value: ref.alpha === undefined ? base : { ...base, alpha: ref.alpha },
          primitive: NEUTRAL_EDGES[ref.kind],
        };
        break;
      }
      default: {
        const name2 = ref.kind === "slot" ? slotPalette(theme.slots[ref.slot], mode) : ref.palette;
        const color = palette(name2, theme)[ref.step];
        result = {
          ref: refText,
          value: ref.alpha === undefined ? color : { ...color, alpha: ref.alpha },
          primitive: `${name2}.${ref.step}`,
        };
      }
    }
    out[name] = result;
    return result;
  };
  for (const name of SEMANTIC_NAMES) visit(name, []);
  if (!isComplete(out)) throw new Error(`O tema "${theme.id}" (${mode}) ficou sem alguma cor`);
  return out;
}

/** Todas as cores do contrato resolvidas? (confere antes de entregar o mapa inteiro) */
function isComplete(
  colors: Partial<Record<SemanticName, ResolvedColor>>,
): colors is Record<SemanticName, ResolvedColor> {
  return SEMANTIC_NAMES.every((name) => colors[name] !== undefined);
}
