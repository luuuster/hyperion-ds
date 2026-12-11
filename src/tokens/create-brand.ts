import {
  contrast,
  fitGamut,
  formatOklch,
  inGamut,
  luminance,
  type Oklch,
  parseColor,
  toHex,
} from "./color.ts";
import { checkPairs, PAIRS, type Pair, type PairResult } from "./contrast.ts";
import { dimensionValue } from "./dtcg-format.ts";
import { dtcgColors } from "./emit-dtcg.ts";
import { radius } from "./foundations.ts";
import { isLegacySemanticName } from "./legacy.ts";
import { isPaletteName } from "./palettes.ts";
import { BLACK, palette, resolveTheme, WHITE } from "./resolve.ts";
import { type Palette, type PaletteSource, STEPS, type Step } from "./scale.ts";
import {
  isSemanticName,
  isSlot,
  type Mode,
  type SemanticMap,
  type SemanticName,
} from "./semantic.ts";
import { defineTheme, slotPalette, type ThemeDefinition } from "./theme.ts";
import { themeIds } from "./themes/index.ts";

/**
 * CRIE SUA MARCA
 * Monta uma marca inteira a partir de até três cores, pelas mesmas regras das
 * marcas prontas. É o que roda no gerador da documentação (página "Crie sua
 * marca"). A divisão segue, de longe, a regra 60-30-10: os cinzas cobrem a
 * maior parte da tela (60), a secundária os fundos de seção e as formas (30)
 * e a primária as ações (10), com a terciária nos selos, nos realces e no
 * brilho decorativo.
 *
 *   1. cada cor vira uma paleta de 11 tons pela régua do Hyperion e entra
 *      EXATA no tom mais próximo;
 *   2. os 26 papéis seguem o mapa padrão (o mesmo de todas as marcas), então
 *      o texto, os links e os estados já nascem com o contraste certo;
 *   3. o botão principal (papel `brand`) usa a cor exata, com texto branco ou
 *      escuro, o que passar no contraste; no escuro também, quando ela
 *      aparece bem sobre o fundo;
 *   4. quando a cor exata não chega a 3:1 sobre a página, a seção e o cartão
 *      (um amarelo, um verde-limão), o título na cor da marca (papel
 *      `fg-brand`) anda na escala da própria marca até o primeiro tom que
 *      chega lá; o botão segue na cor exata. O realce da terciária faz o
 *      mesmo quando o texto, o link ou um controle some sobre ele;
 *   5. os pares de contraste da marca são conferidos nos dois modos.
 */

/**
 * Os grupos de tokens do Hyperion que não são paletas, pelo começo do nome
 * (--ds-shadow-md, --ds-radius-lg, --ds-text-body-md…). Uma paleta própria
 * chamada "shadow" sairia como --ds-shadow-500, no meio das sombras: hoje não
 * tapa nada, mas taparia em silêncio um token com número que entrasse depois
 * (auditoria de 2026-12-01). O teste de tokens confere esta lista contra todo
 * o CSS gerado: grupo novo sem entrada aqui faz o teste falhar.
 */
export const tokenGroups = [
  "badge",
  "border",
  "breakpoint",
  "button",
  "card",
  "color",
  "container",
  "control",
  "device",
  "dialog",
  "dots",
  "drawer",
  "duration",
  "ease",
  "field",
  "float",
  "focus",
  "font",
  "glow",
  "grid",
  "gutter",
  "header",
  "info",
  "inset",
  "intro",
  "layer",
  "leading",
  "list",
  "loop",
  "marquee",
  "measure",
  "menu",
  "opacity",
  "overlay",
  "popover",
  "radius",
  "rating",
  "reel",
  "scale",
  "scrim",
  "scroll",
  "section",
  "shadow",
  "skeleton",
  "space",
  "stage",
  "stagger",
  "target",
  "text",
  "toast",
  "tooltip",
  "tracking",
  "type",
  "weight",
] as const;

const isTokenGroup = (name: string) => tokenGroups.some((group) => group === name);

/**
 * Nome da paleta própria de uma marca criada aqui: o id da marca
 * ("minha-marca" vira --ds-minha-marca-500), e o cinza tingido ganha
 * "-neutral". Se o id já for nome de paleta da biblioteca, de papel ou de cor
 * do contrato, de hoje ou de antes da 0.8.0 ("coral", "accent", "brand", "white"), ou começar com o nome de
 * um grupo de tokens ("shadow", "text-forte"), ganha "brand-" na frente:
 * "shadow" vira --ds-brand-shadow-500, fora do grupo das sombras. (Antes
 * ganhava "-brand" no fim, e "shadow-brand" continuava no grupo das sombras.)
 */
export function brandPaletteName(id: string): string {
  const taken =
    isPaletteName(id) ||
    id === "white" ||
    id === "black" ||
    isSlot(id) ||
    isSemanticName(id) ||
    isLegacySemanticName(id) ||
    isTokenGroup(id.split("-")[0] ?? "");
  return taken ? `brand-${id}` : id;
}

/** Neutro: tingido pela cor da marca ou um dos cinzas da biblioteca. */
export const brandNeutrals = [
  "tinted",
  "warm-gray",
  "cool-gray",
  "violet-gray",
  "teal-gray",
] as const;
export type BrandNeutral = (typeof brandNeutrals)[number];

/**
 * Combinações sugeridas a partir da primária, pela roda de cores: análoga
 * (vizinhas, calma), complementar (a secundária oposta, contraste forte, e a
 * terciária ao lado da primária) e tríade (três pontos iguais na roda, mais
 * viva). Os graus são o giro do matiz da secundária e da terciária.
 * Na complementar, a terciária fica perto da primária, e não da oposta:
 * perto da oposta ela saía quase igual à secundária (decisão do Franklin,
 * 2026-11-28).
 */
export const harmonySchemes = ["analogous", "complementary", "triadic"] as const;
export type HarmonyScheme = (typeof harmonySchemes)[number];
const harmonyTurns: Record<HarmonyScheme, [secondary: number, tertiary: number]> = {
  analogous: [30, -30],
  complementary: [180, 30],
  triadic: [120, 240],
};

/**
 * Sugere a secundária e a terciária para uma primária, em hexadecimal. As
 * duas ficam no meio da régua (claridade do tom 500) e com saturação
 * moderada: elas aparecem em áreas maiores que a primária e não podem disputar
 * atenção com ela. Devolve undefined quando a primária não pode ser lida.
 */
export function suggestHarmony(
  color: string,
  scheme: HarmonyScheme,
): { secondary: string; tertiary: string } | undefined {
  const base = parseColor(color);
  if (!base) return undefined;
  const chroma = Math.min(0.14, Math.max(0.08, base.c));
  const turn = (degrees: number) =>
    toHex(fitGamut({ l: 0.62, c: chroma, h: (base.h + degrees + 360) % 360 }));
  const [secondary, tertiary] = harmonyTurns[scheme];
  return { secondary: turn(secondary), tertiary: turn(tertiary) };
}

/** Cantos: os de sempre, mais retos ou mais redondos. */
export const brandCorners = ["sharp", "default", "round"] as const;
export type BrandCorners = (typeof brandCorners)[number];
const cornerPresets: Record<BrandCorners, Record<string, string>> = {
  sharp: {
    "--ds-radius-sm": "0.125rem",
    "--ds-radius-md": "0.25rem",
    "--ds-radius-lg": "0.375rem",
    "--ds-radius-xl": "0.5rem",
  },
  default: {},
  // os mesmos do AdotaPet
  round: {
    "--ds-radius-sm": "0.5rem",
    "--ds-radius-md": "0.75rem",
    "--ds-radius-lg": "1.25rem",
    "--ds-radius-xl": "1.75rem",
  },
};

/**
 * Botões: mais retos (4 px), meio-termo (12 px) ou pílula (o padrão do
 * Hyperion). Os valores são fixos e não dependem dos Cantos: quem escolhe
 * "mais retos" vê botões retos, qualquer que seja o canto dos cartões.
 */
export const brandButtons = ["sharp", "soft", "pill"] as const;
export type BrandButtons = (typeof brandButtons)[number];
const buttonRadius: Record<BrandButtons, string | undefined> = {
  sharp: "0.25rem",
  soft: "0.75rem",
  // pílula é o padrão do pacote (--ds-button-radius): nada a trocar
  pill: undefined,
};

/** O cinza tingido pela cor da marca: um quarto da saturação dela, no máximo 0,02 (como o violet-gray). */
const tintedNeutral = (seed: Oklch): PaletteSource => ({
  kind: "neutral",
  hue: seed.h,
  chroma: Math.min(0.02, seed.c / 4),
});

/**
 * Os tons de um cinza para desenhar a amostra, de 50 a 950. O tingido sai da
 * cor da marca, qualquer que seja o cinza escolhido agora (a marca montada só
 * tem a paleta do cinza que está em uso).
 */
export function brandNeutralPalette(neutral: BrandNeutral, seed: Oklch): Palette {
  if (neutral !== "tinted") return palette(neutral);
  return palette("tinted", { palettes: { tinted: tintedNeutral(seed) } });
}

/** Um degrau dos cantos (sm, md, lg, xl) numa escolha de Cantos: para desenhar a amostra. */
export function brandCornerRadius(corners: BrandCorners, step: "sm" | "md" | "lg" | "xl"): string {
  const value =
    cornerPresets[corners][`--ds-radius-${step}`] ??
    radius.find((r) => r.name === `radius-${step}`)?.value;
  if (value === undefined) throw new Error(`Canto desconhecido: --ds-radius-${step}`);
  return value;
}

/** O canto do botão em cada forma, para desenhar a amostra (a pílula é redonda de vez). */
export function brandButtonRadius(buttons: BrandButtons): string {
  const value = buttonRadius[buttons] ?? radius.find((r) => r.name === "radius-pill")?.value;
  if (value === undefined) throw new Error("Canto desconhecido: --ds-radius-pill");
  return value;
}

/**
 * Fontes que o gerador oferece: todas do Google Fonts, com licença livre para
 * uso comercial (SIL Open Font License). "system" é o padrão do Hyperion, a
 * fonte do sistema, e não muda nada no arquivo. `weights` só nas fontes que
 * não são variáveis: são os pesos que o Hyperion usa (texto, rótulo, título).
 */
export const brandFonts = [
  "system",
  "bricolage-grotesque",
  "hanken-grotesk",
  "poppins",
  "figtree",
  "inter",
  "dm-sans",
  "manrope",
  "space-grotesk",
  "unbounded",
  "rubik",
  "sora",
  "instrument-sans",
  "plus-jakarta-sans",
  "fraunces",
  "lora",
] as const;
export type BrandFont = (typeof brandFonts)[number];
export type BrandFontInfo = { family: string; serif?: true; weights?: string[] };
export const brandFontInfo: Record<Exclude<BrandFont, "system">, BrandFontInfo> = {
  "bricolage-grotesque": { family: "Bricolage Grotesque" },
  "hanken-grotesk": { family: "Hanken Grotesk" },
  poppins: { family: "Poppins", weights: ["400", "500", "600", "700"] },
  figtree: { family: "Figtree" },
  inter: { family: "Inter" },
  "dm-sans": { family: "DM Sans" },
  manrope: { family: "Manrope" },
  "space-grotesk": { family: "Space Grotesk" },
  // larga e arredondada, com cara de cartaz de festa (a do Carnaval do Daily UI, Dia 3)
  unbounded: { family: "Unbounded" },
  // arredondada como a Unbounded, para o texto corrido e os botões
  rubik: { family: "Rubik" },
  // geométrica e larga, com números fáceis de ler de longe (a da calculadora do Daily UI, Dia 4)
  sora: { family: "Sora" },
  // firme e compacta, para títulos pesados e números grandes (a do app de fotos do Daily UI, Dia 6)
  "instrument-sans": { family: "Instrument Sans" },
  // geométrica e calma, com números retos e claros (a do banco do Daily UI, Dia 7)
  "plus-jakarta-sans": { family: "Plus Jakarta Sans" },
  fraunces: { family: "Fraunces", serif: true },
  lora: { family: "Lora", serif: true },
};

/**
 * As fontes do sistema, usadas quando a fonte escolhida não carrega e na
 * opção "system". São as mesmas de --ds-font-display e --ds-font-body em
 * styles/tokens.css: se uma mudar, a outra muda junto.
 */
export const systemFontStacks = {
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "ui-serif, Georgia, serif",
} as const;

/** Onde cada fonte entra: nos títulos (display) ou no texto corrido (body). */
export const brandFontRoles = ["display", "body"] as const;
export type BrandFontRole = (typeof brandFontRoles)[number];

/**
 * A pilha de uma fonte no CSS da marca. A primeira opção é a variável que o
 * projeto liga ao carregar a fonte pelo next/font (--font-brand-display ou
 * --font-brand-body); sem ela, vale o nome da fonte (carregada pelo Google
 * Fonts, por exemplo); sem a fonte, as do sistema.
 */
function brandFontStack(font: Exclude<BrandFont, "system">, role: BrandFontRole): string {
  const { family, serif } = brandFontInfo[font];
  const fallback = serif ? systemFontStacks.serif : systemFontStacks.sans;
  return `var(--font-brand-${role}, "${family}"), ${fallback}`;
}

export type BrandInput = {
  /** Valor do data-theme ("minha-marca"). Use brandId() para tirar do nome. */
  id: string;
  name: string;
  /** A cor primária (10%: botão principal, links, foco), em hexadecimal, rgb() ou oklch(). */
  color: string;
  /**
   * A cor secundária (30%: fundos de seção e formas decorativas). Sem ela, os
   * fundos ficam cinza e as formas usam o azul da biblioteca.
   */
  secondary?: string | undefined;
  /** A cor terciária, opcional (selos, realces e o brilho decorativo). */
  tertiary?: string | undefined;
  neutral?: BrandNeutral | undefined;
  corners?: BrandCorners | undefined;
  /** Forma dos botões. Padrão: pílula. */
  buttons?: BrandButtons | undefined;
  /** Fonte dos títulos. Padrão: a do sistema (a do Hyperion). */
  displayFont?: BrandFont | undefined;
  /** Fonte do texto corrido, dos campos e dos botões. Padrão: a do sistema. */
  bodyFont?: BrandFont | undefined;
};

export type BrandResult = {
  theme: ThemeDefinition;
  /** A cor como ela entrou na paleta. */
  seed: Oklch;
  /** A cor estava fora do que uma tela comum mostra e teve a saturação reduzida. */
  fitted: boolean;
  /** A paleta da cor da marca, de 50 a 950. */
  palette: Palette;
  /** O nome dela nos tokens (--ds-<nome>-500). */
  paletteName: string;
  /** O tom em que a cor exata entrou. */
  seedStep: Step;
  /** A secundária e a terciária, quando a marca tem: nome da paleta e tons. */
  secondary?: ExtraColor | undefined;
  tertiary?: ExtraColor | undefined;
  /** O texto do botão principal: branco ou escuro. */
  brandText: "light" | "dark";
  /** No escuro, o botão usa a cor exata (true) ou o tom 400 da paleta (false). */
  darkUsesSeed: boolean;
  /** Contraste da cor da marca contra o fundo da página, em cada modo. */
  brandOnPage: Record<Mode, number>;
  /**
   * Quando o escolhido dos controles (chip ligado, caixa marcada) deixou a
   * cor do botão e foi para a cor de destaque, em cada modo: o que não
   * passou e o contraste medido. null: o escolhido segue a cor do botão.
   */
  selectedOnAccent: Record<Mode, SelectedSwap | null>;
  /**
   * Quando o título na cor da marca (papel fg-brand, o do Heading
   * tone="brand") deixou a cor do botão e foi para um tom mais legível da
   * mesma paleta, em cada modo. O botão segue na cor dele. null: o título
   * usa a própria cor do botão.
   */
  brandStrong: Record<Mode, StepSwap | null>;
  /**
   * Quando o realce (highlight, na terciária) mudou de tom para o texto, o
   * link e os controles passarem por cima dele, em cada modo. null: ficou no
   * tom de sempre (200 no claro, 800 no escuro) ou a marca não tem terciária.
   */
  highlightStep: Record<Mode, StepSwap | null>;
  /** Os pares de contraste da marca, em cada modo. */
  checks: Record<Mode, PairResult[]>;
  /** Todos os pares passam no piso (AA). */
  passed: boolean;
};

/**
 * Por que o escolhido foi para a cor de destaque: a forma do botão (ou dela
 * com o mouse em cima) não chega a 3:1 sobre a página, a seção ou o cartão,
 * ou o texto por cima dela não chega a 4,5:1. `ratio` é o pior medido.
 */
export type SelectedSwap = {
  /** shape: a forma do controle; text: o texto ou o sinal por cima. */
  reason: "shape" | "text";
  /** hover: o problema está na cor com o mouse em cima. */
  hover: boolean;
  /** O contraste medido. */
  ratio: number;
  /** O mínimo pedido (3 para forma, 4,5 para texto). */
  min: number;
};

/**
 * Um papel que mudou de tom, na mesma paleta, para passar no contraste: o
 * tom de antes, o escolhido e o par que não passava (o pior), com o
 * contraste antes e depois.
 */
export type StepSwap = {
  from: Step;
  to: Step;
  pair: Pair;
  before: number;
  after: number;
};

/**
 * O tom mais perto de `from`, na mesma paleta, andando para o escuro (+1) ou
 * para o claro (-1), em que `passes` dá certo; undefined se nenhum der.
 *
 * É a ideia que o Adobe Leonardo e o Material Color Utilities usam para
 * achar uma versão legível de uma cor: manter o matiz e andar na claridade
 * até o contraste pedido. Aqui o passo é a régua de 11 tons (como no Radix
 * Colors e no Primer, em que o texto usa um tom mais escuro da mesma
 * escala), então a cor escolhida é sempre um token que já existe. Só a
 * ideia veio deles; o código é do Hyperion.
 */
function nearestStep(
  from: Step,
  direction: 1 | -1,
  passes: (step: Step) => boolean,
): Step | undefined {
  for (let i = STEPS.indexOf(from); i >= 0 && i < STEPS.length; i += direction) {
    const step = STEPS[i];
    if (step !== undefined && passes(step)) return step;
  }
  return undefined;
}

/** Os pares do título na cor da marca (3:1 sobre a página, a seção e o cartão). */
const brandStrongPairs = PAIRS.filter(([fg]) => fg === "fg-brand");
/** Os pares que têm o realce como fundo (texto, link e controles). */
const highlightPairs = PAIRS.filter(([, bg]) => bg === "bg-brand-tertiary");

/**
 * Anda um papel na escala de uma paleta, a partir de `from`, até o primeiro
 * tom em que todos os `pairs` passam, e devolve a troca (null quando o tom
 * de partida já passa). Sem nenhum tom que passe, fica no fim da escala, o
 * mais longe que dá, e o gerador mostra o par que não passou.
 */
function walkRole(
  theme: ThemeDefinition,
  mode: Mode,
  role: SemanticName,
  paletteOf: string,
  from: Step,
  direction: 1 | -1,
  pairs: Pair[],
): StepSwap | null {
  const at = (step: Step) =>
    checkPairs(withRole(theme, mode, role, `${paletteOf}.${step}`), mode, pairs);
  const worst = at(from)
    .filter((r) => !r.ok)
    .reduce<PairResult | undefined>(
      (w, r) => (!w || r.ratio / r.pair[2] < w.ratio / w.pair[2] ? r : w),
      undefined,
    );
  if (!worst) return null;
  const to =
    nearestStep(from, direction, (step) => at(step).every((r) => r.ok)) ??
    (direction === 1 ? 950 : 50);
  const after = at(to).find((r) => r.pair === worst.pair)?.ratio ?? worst.ratio;
  return { from, to, pair: worst.pair, before: worst.ratio, after };
}

/** O tema com um papel trocado num modo. */
function withRole(
  theme: ThemeDefinition,
  mode: Mode,
  role: SemanticName,
  ref: string,
): ThemeDefinition {
  return defineTheme({
    ...theme,
    overrides: { ...theme.overrides, [mode]: { ...theme.overrides?.[mode], [role]: ref } },
  });
}

/** Uma cor extra da marca (secundária ou terciária), já como paleta. */
export type ExtraColor = { paletteName: string; palette: Palette; seed: Oklch };

/** Ids que já são das marcas prontas (não podem ser reusados). */
export const reservedBrandIds: readonly string[] = themeIds;

/** "Minha Marca" → "minha-marca" (o valor do data-theme). */
export function brandId(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^[^a-z]+/, "")
    .replace(/-+$/, "");
}

/**
 * Entre as opções, o primeiro texto que chega a 7:1 (AAA); senão o primeiro
 * que chega a 4,5:1 (AA); senão o de maior contraste.
 */
function pickText(background: Oklch, page: Oklch, options: [string, Oklch][]) {
  const scored = options.map(([ref, color]) => ({
    ref,
    color,
    r: contrast(color, background, page),
  }));
  const highest = scored.reduce((best, o) => (o.r > best.r ? o : best));
  return scored.find((o) => o.r >= 7) ?? scored.find((o) => o.r >= 4.5) ?? highest;
}

/**
 * Lê uma cor da marca: opaca (a transparência de um rgba() ou oklch(… / 40%)
 * sai) e dentro do que uma tela comum mostra. O CSS nunca leva o texto
 * digitado: hexadecimal e rgb() saem como #rrggbb (exato), oklch() sai
 * reescrito pelo próprio sistema.
 */
function readSeed(text: string) {
  const parsed = parseColor(text);
  if (!parsed) return undefined;
  const read: Oklch = { l: parsed.l, c: parsed.c, h: parsed.h };
  const fitted = !inGamut(read);
  const seed = fitted ? fitGamut(read) : read;
  const isOklch = text.trim().toLowerCase().startsWith("oklch(");
  const source: PaletteSource = {
    kind: "color",
    hue: seed.h,
    seed: isOklch ? formatOklch(seed) : toHex(seed),
  };
  return { seed, fitted, source };
}

/**
 * O id serve para uma marca nova? Precisa ser como o brandId() devolve
 * (letras minúsculas, números e hífens, começando com letra) e não pode ser o
 * de uma marca pronta: o CSS da marca nova passaria por cima dela.
 */
export function isBrandIdAvailable(id: string): boolean {
  return /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id) && !reservedBrandIds.includes(id);
}

/**
 * Monta a marca. Devolve undefined quando o id não serve (vazio, fora do
 * formato ou de uma marca pronta; ver isBrandIdAvailable) ou quando alguma
 * cor informada não pode ser lida (uma secundária ou terciária vazia vale
 * como "sem essa cor"). Nunca lança erro.
 */
export function createBrand(input: BrandInput): BrandResult | undefined {
  if (!isBrandIdAvailable(input.id)) return undefined;
  const primary = readSeed(input.color);
  if (!primary) return undefined;
  const { seed, fitted } = primary;
  const secondaryText = input.secondary?.trim() || undefined;
  const tertiaryText = input.tertiary?.trim() || undefined;
  const secondaryRead = secondaryText ? readSeed(secondaryText) : undefined;
  const tertiaryRead = tertiaryText ? readSeed(tertiaryText) : undefined;
  if ((secondaryText && !secondaryRead) || (tertiaryText && !tertiaryRead)) return undefined;

  const paletteName = brandPaletteName(input.id);
  const neutralName = `${paletteName}-neutral`;
  const secondaryName = `${paletteName}-secondary`;
  const tertiaryName = `${paletteName}-tertiary`;
  const neutral = input.neutral ?? "tinted";
  const ownPalettes: Record<string, PaletteSource> = { [paletteName]: primary.source };
  if (neutral === "tinted") ownPalettes[neutralName] = tintedNeutral(seed);
  if (secondaryRead) ownPalettes[secondaryName] = secondaryRead.source;
  if (tertiaryRead) ownPalettes[tertiaryName] = tertiaryRead.source;

  const base = {
    id: input.id,
    name: { pt: input.name, en: input.name },
    note: `${input.name}: marca criada no gerador do Hyperion.`,
    palettes: ownPalettes,
    slots: {
      neutral: neutral === "tinted" ? neutralName : neutral,
      accent: paletteName,
      accent2: secondaryRead ? secondaryName : "blue",
      success: "green",
      warning: "amber",
      danger: "red",
    },
  } satisfies ThemeDefinition;

  const brand = palette(paletteName, base);
  const seedStep: Step = brand.seedStep ?? 600;
  const exact = brand[seedStep];
  const neutralOf = (mode: Mode) => palette(slotPalette(base.slots.neutral, mode), base);

  // botão principal no claro: a cor exata, com o texto que passar
  const lightPage = neutralOf("light")[50];
  const text = pickText(exact, lightPage, [
    ["neutral.0", WHITE],
    ["neutral.950", neutralOf("light")[950]],
    ["neutral.1000", BLACK],
  ]);
  const textIsLight = luminance(text.color) > luminance(exact);
  // ao passar o mouse: o tom vizinho mais escuro, em que o texto continua
  // legível (4,5:1); só se ele não passar, o mais claro. Mais escuro é o que se
  // espera de um botão apertado, também numa cor clara (decisão do Franklin,
  // 2026-11-28, no verde-limão do Pulo)
  const index = STEPS.indexOf(seedStep);
  const neighbours = [index + 1, index - 1];
  const hoverStep =
    neighbours
      .map((i) => STEPS[i])
      .find(
        (step): step is Step =>
          step !== undefined && contrast(text.color, brand[step], lightPage) >= 4.5,
      ) ?? seedStep;
  // Destaque (links, foco, opções marcadas): sai da primária. Mas uma primária
  // clara, com texto escuro no botão (como um verde-limão), precisa escurecer
  // muito para ter contraste e vira um tom apagado (oliva). Aí, se a marca tem
  // secundária, o destaque vem dela, e a primária fica no botão e no brilho
  // (decisão do Franklin, 2026-11-29, no Pulo do 365 dias de interface).
  // "clara" é a cor que fica nos tons de cima da régua (até o 300), como um
  // verde-limão ou um amarelo; cores médias com texto escuro (um laranja, um
  // coral) seguem com o destaque na primária
  const accentFromSecondary = Boolean(secondaryRead) && !textIsLight && seedStep <= 300;
  // o botão cita a paleta da primária pelo nome: assim ele fica nela mesmo
  // quando o destaque vem da secundária
  const brandRoles: Partial<SemanticMap> = {
    "bg-brand": `${paletteName}.${seedStep}`,
    "bg-brand-hover": `${paletteName}.${hoverStep}`,
    "fg-on-brand": text.ref,
  };

  // No claro, a cor exata fica sempre: é nele que o manual da marca define a
  // cor, e o texto do botão já passa no contraste. No escuro, a cor não foi
  // pensada para fundo escuro: ela só fica quando aparece sobre o fundo (3:1,
  // como um componente de interface); senão o botão segue a régua (tom 400)
  const darkPage = neutralOf("dark")[950];
  const brandOnPage = {
    light: contrast(exact, lightPage, lightPage),
    dark: contrast(exact, darkPage, darkPage),
  };
  const darkUsesSeed = brandOnPage.dark >= 3;

  // Secundária (30%): o fundo das seções alternadas, num tom bem claro (no
  // escuro, bem escuro), e as formas decorativas (brand-secondary, pelo mapa padrão).
  // Terciária: selos e realces (highlight) e o brilho decorativo (bg-glow).
  const colorRoles = (mode: Mode): Partial<SemanticMap> => ({
    ...(secondaryRead ? { "bg-soft": mode === "light" ? "accent2.100" : "accent2.950" } : {}),
    // com o destaque na secundária, o brilho continua na primária
    ...(accentFromSecondary && !tertiaryRead
      ? { "bg-glow": `${paletteName}.${mode === "light" ? 300 : 500}` }
      : {}),
    ...(tertiaryRead
      ? {
          "bg-brand-tertiary": `${tertiaryName}.${mode === "light" ? 200 : 800}`,
          "bg-glow": `${tertiaryName}.${mode === "light" ? 300 : 700}`,
        }
      : {}),
  });
  const extraColor = (read: typeof secondaryRead, name: string): ExtraColor | undefined =>
    read ? { paletteName: name, palette: palette(name, base), seed: read.seed } : undefined;

  const button = buttonRadius[input.buttons ?? "pill"];
  const fontLine = (role: BrandFontRole, font: BrandFont | undefined) =>
    font && font !== "system" ? { [`--ds-font-${role}`]: brandFontStack(font, role) } : {};
  const extra = {
    ...cornerPresets[input.corners ?? "default"],
    ...(button ? { "--ds-button-radius": button } : {}),
    ...fontLine("display", input.displayFont),
    ...fontLine("body", input.bodyFont),
  };
  // no escuro, quando a primária some no fundo, o botão usa o tom 400 dela
  // (o mapa padrão faria isso pelo destaque, que aqui pode ser a secundária)
  const darkBrand: Partial<SemanticMap> = darkUsesSeed
    ? brandRoles
    : {
        "bg-brand": `${paletteName}.400`,
        "bg-brand-hover": `${paletteName}.300`,
        "fg-on-brand": "neutral.950",
      };
  let theme = defineTheme({
    ...base,
    slots: accentFromSecondary ? { ...base.slots, accent: secondaryName } : base.slots,
    overrides: {
      light: { ...brandRoles, ...colorRoles("light") },
      dark: { ...darkBrand, ...colorRoles("dark") },
    },
    ...(Object.keys(extra).length ? { extra: { both: extra } } : {}),
  });

  // O escolhido dos controles (chip ligado, caixa marcada) é a cor do botão.
  // Num botão claro (amarelo, branco), ela some sobre a página: o escolhido
  // vai para o destaque, que sempre tem contraste (auditoria de 2026-12-01)
  const selectedOnAccent: Partial<SemanticMap> = {
    "bg-selected": "=fg-brand-strong",
    "bg-selected-hover": "=fg-brand-strong-hover",
    "fg-on-selected": "=fg-on-brand-strong",
  };
  // fraco: a cor do botão, ou a dela com o mouse em cima, fica abaixo de 3:1
  // sobre a página, a seção ou o cartão, ou o texto dela por cima, de 4,5:1.
  // Devolve o pior caso medido (para o gerador explicar a troca) ou null.
  const weakSelected = (mode: Mode): SelectedSwap | null => {
    const colors = resolveTheme(theme, mode);
    const page = colors["bg-page"].value;
    const measured: SelectedSwap[] = [];
    for (const fill of ["bg-brand", "bg-brand-hover"] as const) {
      for (const under of ["bg-page", "bg-soft", "bg-surface"] as const)
        measured.push({
          reason: "shape",
          hover: fill === "bg-brand-hover",
          ratio: contrast(colors[fill].value, colors[under].value, page),
          min: 3,
        });
      measured.push({
        reason: "text",
        hover: fill === "bg-brand-hover",
        ratio: contrast(colors["fg-on-brand"].value, colors[fill].value, page),
        min: 4.5,
      });
    }
    const failing = measured.filter((m) => m.ratio < m.min);
    if (failing.length === 0) return null;
    // o que mais falta para chegar ao mínimo
    return failing.reduce((worst, m) => (m.ratio / m.min < worst.ratio / worst.min ? m : worst));
  };
  const weak = { light: weakSelected("light"), dark: weakSelected("dark") };
  if (weak.light || weak.dark)
    theme = defineTheme({
      ...theme,
      overrides: {
        light: { ...theme.overrides?.light, ...(weak.light ? selectedOnAccent : {}) },
        dark: { ...theme.overrides?.dark, ...(weak.dark ? selectedOnAccent : {}) },
      },
    });

  // O TÍTULO NA COR DA MARCA (Heading tone="brand", papel fg-brand) é
  // letra grande e pede 3:1 sobre a página, a seção e o cartão. Ele nasce
  // igual à cor do botão; numa cor clara (amarelo, verde-limão) ela fica
  // abaixo, e o título anda na escala da própria marca até o primeiro tom que
  // chega lá: para o escuro no modo claro, para o claro no escuro. O botão
  // não muda (erro 8, auditoria de 2026-12-09)
  const brandStrong = {
    light: walkRole(theme, "light", "fg-brand", paletteName, seedStep, 1, brandStrongPairs),
    dark: walkRole(
      theme,
      "dark",
      "fg-brand",
      paletteName,
      darkUsesSeed ? seedStep : 400,
      -1,
      brandStrongPairs,
    ),
  };

  // O REALCE DA TERCIÁRIA (selos, cartões de resumo) recebe texto, link e
  // controles. No tom de sempre, o link e a trilha do Slider ficavam abaixo
  // do mínimo no escuro: o realce anda para longe da cor (para o claro no
  // modo claro, para o escuro no escuro) até todos os pares dele passarem
  // (auditoria de 2026-12-09)
  const highlightStep = {
    light: tertiaryRead
      ? walkRole(theme, "light", "bg-brand-tertiary", tertiaryName, 200, -1, highlightPairs)
      : null,
    dark: tertiaryRead
      ? walkRole(theme, "dark", "bg-brand-tertiary", tertiaryName, 800, 1, highlightPairs)
      : null,
  };
  for (const mode of ["light", "dark"] as const) {
    const strong = brandStrong[mode];
    if (strong) theme = withRole(theme, mode, "fg-brand", `${paletteName}.${strong.to}`);
    const highlight = highlightStep[mode];
    if (highlight)
      theme = withRole(theme, mode, "bg-brand-tertiary", `${tertiaryName}.${highlight.to}`);
  }

  const checks = { light: checkPairs(theme, "light"), dark: checkPairs(theme, "dark") };
  return {
    theme,
    seed,
    fitted,
    palette: brand,
    paletteName,
    seedStep,
    secondary: extraColor(secondaryRead, secondaryName),
    tertiary: extraColor(tertiaryRead, tertiaryName),
    brandText: textIsLight ? "light" : "dark",
    darkUsesSeed,
    brandOnPage,
    selectedOnAccent: weak,
    brandStrong,
    highlightStep,
    checks,
    passed: [...checks.light, ...checks.dark].every((r) => r.ok),
  };
}

/** O arquivo do tema em TypeScript, para entrar em src/tokens/themes/ do Hyperion. */
export function brandThemeSource(theme: ThemeDefinition): string {
  const { note: _note, ...rest } = theme;
  return `import { defineTheme } from "../theme.ts";

export default defineTheme(${JSON.stringify(rest, null, 2)});
`;
}

/**
 * Os tokens da marca em JSON no formato DTCG (W3C), com os apelidos entre as
 * camadas (primitiva → tema → semântica): só as paletas que a marca usa, mais
 * os cantos e as fontes que ela trocou.
 */
export function brandTokensJson(theme: ThemeDefinition, description: string) {
  const colors = dtcgColors([theme], { onlyUsed: true });
  const own = theme.extra?.both ?? {};
  // fontes: a lista do DTCG (fontFamily) leva o nome da fonte e as do sistema;
  // a variável do next/font é coisa do CSS e fica de fora
  const fonts: Record<string, { $type: string; $value: string[] }> = {};
  for (const role of brandFontRoles) {
    const stack = own[`--ds-font-${role}`];
    if (!stack) continue;
    const names = stack
      .replace(/^var\(--font-brand-\w+,\s*("[^"]+")\)/, "$1")
      .split(",")
      .map((name) => name.trim().replace(/^"|"$/g, ""));
    fonts[role] = { $type: "fontFamily", $value: names };
  }
  const radii: Record<string, { $type: string; $value: { value: number; unit: string } }> = {};
  // um canto que aponta para outro (var(--ds-radius-md)) sai com o valor final
  const finalRadius = (name: string): string => {
    const value =
      own[`--ds-radius-${name}`] ?? radius.find((r) => r.name === `radius-${name}`)?.value;
    const alias = value?.match(/^var\(--ds-radius-([\w-]+)\)$/)?.[1];
    if (value === undefined) throw new Error(`Canto desconhecido: --ds-radius-${name}`);
    return alias ? finalRadius(alias) : value;
  };
  for (const name of Object.keys(own)) {
    const key = name.match(/^--ds-radius-(.+)$/)?.[1];
    const size = key ? dimensionValue(finalRadius(key)) : undefined;
    if (key && size) radii[key] = { $type: "dimension", $value: size };
  }
  // o canto do botão, com o nome de componente primeiro (button.radius)
  const buttonCss = own["--ds-button-radius"];
  const buttonAlias = buttonCss?.match(/^var\(--ds-radius-([\w-]+)\)$/)?.[1];
  const buttonSize = buttonCss
    ? dimensionValue(buttonAlias ? finalRadius(buttonAlias) : buttonCss)
    : undefined;
  const modes = colors.theme[theme.id];
  for (const tree of [modes?.light, modes?.dark]) {
    if (!tree) continue;
    // Object.assign: a árvore é de chaves livres (cada marca tem os seus grupos)
    if (Object.keys(radii).length) Object.assign(tree, { radius: radii });
    if (buttonSize)
      Object.assign(tree, { button: { radius: { $type: "dimension", $value: buttonSize } } });
    if (Object.keys(fonts).length) Object.assign(tree, { font: fonts });
  }
  return { $description: description, ...colors };
}
