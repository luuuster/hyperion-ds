import { formatOklch, toHex } from "./color.ts";
import { componentTokens } from "./components.ts";
import {
  foundationGroups,
  glowOpacity,
  gridColumns,
  radiusDerived,
  shadows,
  typeStyles,
} from "./foundations.ts";
import { LEGACY_SEMANTIC_NAMES } from "./legacy.ts";
import { paletteNames } from "./palettes.ts";
import { checkOwnPalettes, NEUTRAL_EDGES, palette, parseRef, themeOverrides } from "./resolve.ts";
import { type PaletteSource, STEPS } from "./scale.ts";
import {
  type Mode,
  SEMANTIC_DESCRIPTIONS,
  SEMANTIC_NAMES,
  SLOTS,
  type Slot,
  STANDARD_MAP,
} from "./semantic.ts";
import { slotPalette, type ThemeDefinition } from "./theme.ts";

/**
 * ESCREVE O CSS A PARTIR DA FONTE ÚNICA
 * Os arquivos gerados nunca são editados à mão: mude os arquivos em
 * src/tokens e rode `pnpm --filter hyperion-ds tokens:build`.
 */
/**
 * Texto seguro dentro de um comentário do CSS. Um "*" seguido de "/" no meio
 * (no nome de uma marca, por exemplo) fecharia o comentário, e o resto viraria
 * CSS (relatório de 2026-11-30, item 227).
 */
export const cssCommentText = (text: string) => text.replaceAll("*/", "* /");

export const BANNER = (what: string) =>
  `/*\n * ${cssCommentText(what)}\n * ARQUIVO GERADO por \`pnpm --filter hyperion-ds tokens:build\` a partir de\n * src/tokens/. Não edite à mão: a mudança se perde na próxima geração.\n */\n`;

const block = (selectors: string[], lines: string[]) =>
  `${selectors.join(",\n")} {\n${lines.map((l) => (l ? `  ${l}` : "")).join("\n")}\n}\n`;

/** Uma referência do mapa ("neutral.900/12") em CSS. `own` = paletas próprias da marca. */
export function refToCss(ref: string, own?: Record<string, PaletteSource>): string {
  const r = parseRef(ref, own);
  const mix = (v: string, alpha?: number) =>
    alpha === undefined ? v : `color-mix(in oklch, ${v} ${Math.round(alpha * 100)}%, transparent)`;
  switch (r.kind) {
    case "alias":
      return `var(--ds-color-${r.name})`;
    case "literal":
      return r.value;
    case "white":
    case "black":
      // as pontas da régua dos cinzas: --ds-neutral-0 e --ds-neutral-1000
      return mix(`var(--ds-${NEUTRAL_EDGES[r.kind].replace(".", "-")})`, r.alpha);
    case "slot":
      return mix(`var(--ds-${r.slot}-${r.step})`, r.alpha);
    case "palette":
      return mix(`var(--ds-${r.palette}-${r.step})`, r.alpha);
  }
}

/* ---------- Seletores: tema e modo, em qualquer combinação ---------- */

/** O elemento usa o tema (marca). O tema padrão vale no <html> sem data-theme. */
export const themeSelectors = (theme: ThemeDefinition) =>
  theme.isDefault
    ? [":root:where(:not([data-theme]))", `[data-theme="${theme.id}"]`]
    : [`[data-theme="${theme.id}"]`];

/*
 * Herdado do escuro: um [data-theme] dentro de um trecho escuro, menos o que
 * está dentro de uma ilha clara (antes, um tema dentro de uma ilha clara numa
 * página escura saía escuro; relatório de 2026-11-30, item 232). Ilha clara é
 * um data-mode="light" DENTRO de um escuro: o <html data-mode="light"> de uma
 * página clara não conta, senão o trecho escuro dela (o "Como eu trabalho"
 * do Sobre mim) sairia claro. É a ideia da variante dark: do index.css, com
 * uma diferença: um bloco com data-theme e data-mode próprios fica com o modo
 * dele em qualquer nível (as cores e as sombras); o dark: do Tailwind cobre
 * dois níveis (página e trecho), e um terceiro nível com classes dark: segue
 * o trecho de fora.
 */
const NOT_IN_LIGHT = ':not([data-mode="light"], [data-mode="dark"] [data-mode="light"] *)';
/** O elemento usa o tema no modo escuro (no <html>, no próprio elemento ou herdado). */
export const themeDarkSelectors = (theme: ThemeDefinition) => [
  ...(theme.isDefault ? [':root:where(:not([data-theme]))[data-mode="dark"]'] : []),
  `[data-theme="${theme.id}"][data-mode="dark"]`,
  `[data-mode="dark"] [data-theme="${theme.id}"]${NOT_IN_LIGHT}`,
];

const SHARED_LIGHT = [":root", "[data-theme]"];
const SHARED_DARK = [
  ':root[data-mode="dark"]',
  '[data-theme][data-mode="dark"]',
  `[data-mode="dark"] [data-theme]${NOT_IN_LIGHT}`,
];

/* ---------- primitives.css ---------- */

export function primitivesCss(): string {
  const lines = [
    "/* As pontas da régua dos cinzas: branco e preto puros, iguais em toda marca */",
    "--ds-neutral-0: oklch(1 0 0);",
    "--ds-neutral-1000: oklch(0 0 0);",
    "/* Nomes de antes da 0.8.0: valem até a 1.0 */",
    "--ds-white: var(--ds-neutral-0);",
    "--ds-black: var(--ds-neutral-1000);",
  ];
  for (const name of paletteNames) {
    const p = palette(name);
    lines.push("", `/* ${name}${p.seedStep ? ` (cor da marca no tom ${p.seedStep})` : ""} */`);
    for (const step of STEPS) lines.push(`--ds-${name}-${step}: ${formatOklch(p[step])};`);
  }
  return `${BANNER("CAMADA PRIMITIVA: as paletas de 50 a 950 e as duas pontas da régua dos\n * cinzas (neutral-0, o branco puro, e neutral-1000, o preto puro). Nomes de\n * aparência só aqui (e,\n * de propósito, nas cores de apoio); componentes e telas nunca usam estes\n * tokens, só os papéis (--ds-color-*).")}
${block([":root"], lines)}`;
}

/* ---------- semantic.css ---------- */

const slotLines = (theme: ThemeDefinition, mode: Mode, only?: Slot[]) => {
  const lines: string[] = [];
  for (const slot of only ?? SLOTS) {
    const name = slotPalette(theme.slots[slot], mode);
    for (const step of STEPS) lines.push(`--ds-${slot}-${step}: var(--ds-${name}-${step});`);
  }
  return lines;
};

const semanticLines = (
  map: Record<string, string>,
  describe = true,
  own?: Record<string, PaletteSource>,
) =>
  // só os papéis que o mapa define (o de uma marca traz só as exceções)
  SEMANTIC_NAMES.flatMap((n) => {
    const ref = map[n];
    if (ref === undefined) return [];
    return [
      `--ds-color-${n}: ${refToCss(ref, own)};${describe ? ` /* ${SEMANTIC_DESCRIPTIONS[n].pt} */` : ""}`,
    ];
  });

/**
 * Os nomes de antes da 0.8.0, cada um como apelido do nome de hoje. Valem até
 * a 1.0. Ficam no mesmo bloco das cores (:root e [data-theme]), para seguirem
 * a marca e o modo de cada trecho.
 */
const legacyLines = () =>
  Object.entries(LEGACY_SEMANTIC_NAMES).map(
    ([old, current]) => `--ds-color-${old}: var(--ds-color-${current});`,
  );

/** As paletas próprias da marca, tom a tom. A cor da marca sai normalizada (#rrggbb ou oklch). */
const ownPaletteLines = (theme: ThemeDefinition, words: ThemeCssWords) => {
  const lines: string[] = [];
  for (const [name, source] of Object.entries(theme.palettes ?? {})) {
    const p = palette(name, theme);
    lines.push(`/* ${name}${p.seedStep ? ` (${words.seedAt(p.seedStep)})` : ""} */`);
    for (const step of STEPS)
      lines.push(
        `--ds-${name}-${step}: ${p.seedStep === step && source.seed && !source.seed.trim().toLowerCase().startsWith("oklch(") ? toHex(p[step]) : formatOklch(p[step])};`,
      );
  }
  return lines;
};

export function semanticCss(defaultTheme: ThemeDefinition): string {
  return `${BANNER(
    "CAMADA SEMÂNTICA: os papéis das cores (bg-page, fg-strong, bg-brand…), o mesmo\n * mapa para todas as marcas. O TEMA (data-theme) escolhe as paletas; o MODO (data-mode)\n * escolhe o tom da régua que cada papel usa.",
  )}
/* Paletas padrão dos 6 papéis (as do tema ${defaultTheme.id}). Um tema que não
   preenche um papel herda daqui. :where() deixa o peso zero, para qualquer
   tema passar por cima. */
${block([":where(:root)"], slotLines(defaultTheme, "light"))}
/* ---------- MODO CLARO ---------- */
${block(SHARED_LIGHT, ["color-scheme: light;", "", ...semanticLines(STANDARD_MAP.light)])}
/* ---------- NOMES DE ANTES DA 0.8.0 ----------
   Apelidos dos nomes de hoje, até a 1.0. O border-strong não está aqui: ele
   mudou de sentido (era a borda do meio, hoje border-mid). */
${block(SHARED_LIGHT, legacyLines())}
/* ---------- MODO ESCURO ----------
   No <html>, no próprio elemento com o tema ou dentro de um bloco escuro.
   Um bloco com data-mode="light" dentro de página escura fica claro (:not). */
${block(SHARED_DARK, ["color-scheme: dark;", "", ...semanticLines(STANDARD_MAP.dark, false)])}`;
}

/* ---------- themes/<id>.css ---------- */

/**
 * Os comentários do CSS de uma marca, nos dois idiomas: o gerador "Crie sua
 * marca" entrega o arquivo no idioma da página (antes, a página em inglês
 * entregava os comentários em português; revisão de 2026-12-01).
 */
const THEME_CSS_WORDS = {
  pt: {
    light: "MODO CLARO",
    dark: "MODO ESCURO",
    ownPalettes: "paletas próprias da marca (camada primitiva)",
    slots: "paletas dos 6 papéis",
    lightOverrides: "papéis que fogem do mapa padrão (decisões da marca)",
    darkSlots: "paletas que mudam no escuro",
    darkOverrides: "papéis que fogem do mapa padrão no escuro",
    notColor: (kinds: string) => `o que não é cor: ${kinds} da marca`,
    kinds: { radius: "cantos", shadow: "sombras", font: "fontes", other: "outros tokens" },
    and: "e",
    seedAt: (step: number) => `cor da marca no tom ${step}`,
  },
  en: {
    light: "LIGHT MODE",
    dark: "DARK MODE",
    ownPalettes: "the brand's own palettes (primitive layer)",
    slots: "palettes of the 6 roles",
    lightOverrides: "roles that differ from the standard map (brand decisions)",
    darkSlots: "palettes that change in dark mode",
    darkOverrides: "roles that differ from the standard map in dark mode",
    notColor: (kinds: string) => `what isn't color: the brand's ${kinds}`,
    kinds: { radius: "corners", shadow: "shadows", font: "fonts", other: "other tokens" },
    and: "and",
    seedAt: (step: number) => `brand color at step ${step}`,
  },
} as const;
type ThemeCssWords = (typeof THEME_CSS_WORDS)[keyof typeof THEME_CSS_WORDS];

/** O que a marca troca além das cores (cantos, sombras, fontes), para o comentário do CSS. */
function notColorKinds(names: string[], words: ThemeCssWords): string {
  const kinds = (
    [
      ["radius", "--ds-radius-", "--ds-button-radius"],
      ["shadow", "--ds-shadow-"],
      ["font", "--ds-font-"],
    ] as const
  ).filter(([, ...prefixes]) =>
    names.some((name) => prefixes.some((prefix) => name.startsWith(prefix))),
  );
  const found = kinds.map(([kind]) => words.kinds[kind]);
  if (found.length === 0) return words.kinds.other;
  return found.length === 1
    ? (found[0] ?? "")
    : `${found.slice(0, -1).join(", ")} ${words.and} ${found.at(-1)}`;
}

/** Opções do CSS de uma marca. */
export type ThemeCssOptions = {
  /** Troca o comentário do topo (o gerador usa o dele). */
  banner?: string | undefined;
  /** O idioma dos comentários: "pt" (padrão) ou "en". */
  lang?: "pt" | "en" | undefined;
};

/** O CSS de uma marca. */
export function themeCss(theme: ThemeDefinition, options: ThemeCssOptions = {}): string {
  checkOwnPalettes(theme);
  const words = THEME_CSS_WORDS[options.lang ?? "pt"];
  const own = ownPaletteLines(theme, words);
  const light: string[] = [
    ...(own.length ? [`/* ${words.ownPalettes} */`, ...own, ""] : []),
    `/* ${words.slots} */`,
    ...slotLines(theme, "light"),
  ];
  const lightOverrides = themeOverrides(theme, "light");
  if (Object.keys(lightOverrides).length)
    light.push(
      "",
      `/* ${words.lightOverrides} */`,
      ...semanticLines(lightOverrides, false, theme.palettes),
    );
  const both = { ...(theme.extra?.both ?? {}), ...(theme.extra?.light ?? {}) };
  if (Object.keys(both).length)
    light.push(
      "",
      `/* ${words.notColor(notColorKinds(Object.keys(both), words))} */`,
      ...Object.entries(both).map(([k, v]) => `${k}: ${v};`),
    );

  const dark: string[] = [];
  const changedSlots = SLOTS.filter(
    (s) => slotPalette(theme.slots[s], "dark") !== slotPalette(theme.slots[s], "light"),
  );
  if (changedSlots.length)
    dark.push(`/* ${words.darkSlots} */`, ...slotLines(theme, "dark", changedSlots));
  // No escuro, o que a marca mudou só no claro volta sozinho ao mapa padrão:
  // o bloco escuro compartilhado tem peso maior que o bloco claro da marca.
  const darkOverrides = themeOverrides(theme, "dark");
  if (Object.keys(darkOverrides).length) {
    if (dark.length) dark.push("");
    dark.push(
      `/* ${words.darkOverrides} */`,
      ...semanticLines(darkOverrides, false, theme.palettes),
    );
  }
  const darkExtra = theme.extra?.dark ?? {};
  if (Object.keys(darkExtra).length)
    dark.push("", ...Object.entries(darkExtra).map(([k, v]) => `${k}: ${v};`));

  return `${options.banner ?? BANNER(`TEMA: ${theme.note ?? theme.id}`)}
/* ---------- ${words.light} ---------- */
${block(themeSelectors(theme), light)}${
  dark.length
    ? `
/* ---------- ${words.dark} ---------- */
${block(themeDarkSelectors(theme), dark)}`
    : ""
}`;
}

/* ---------- components.css ---------- */

export function componentsCss(): string {
  const lines: string[] = [];
  for (const [group, { components, tokens: all }] of Object.entries(componentTokens)) {
    const tokens = all.filter((t) => !t.external);
    if (!tokens.length) continue;
    if (lines.length) lines.push("");
    lines.push(`/* ${group}: ${components.join(", ")} */`);
    for (const t of tokens) lines.push(`/* ${t.pt} */`, `--ds-${t.name}: ${t.value};`);
  }
  return `${BANNER(
    "CAMADA DE COMPONENTE: tokens de um componente só. Por padrão apontam para os\n * papéis e os tokens base; uma marca pode trocar um sem mexer no resto.",
  )}
/* Em :root e em [data-theme], para acompanhar a troca de marca e de modo */
${block([":root", "[data-theme]"], lines)}`;
}

/* ---------- foundations.css ---------- */

export function foundationsCss(): string {
  const lines: string[] = [];
  for (const group of foundationGroups) {
    if (lines.length) lines.push("");
    lines.push(`/* ${group.pt} */`);
    for (const t of group.tokens) lines.push(`/* ${t.pt} */`, `--ds-${t.name}: ${t.value};`);
  }
  lines.push("", "/* Estilos de texto: tamanho, entrelinha, espaço entre letras e peso */");
  for (const s of typeStyles)
    lines.push(
      `/* ${s.name}: ${s.pt} */`,
      `--ds-type-${s.name}-size: ${s.size};`,
      `--ds-type-${s.name}-leading: ${s.leading};`,
      `--ds-type-${s.name}-tracking: ${s.tracking};`,
      `--ds-type-${s.name}-weight: ${s.weight};`,
    );
  const [first, ...rest] = gridColumns;
  lines.push(
    "",
    "/* Grid: colunas no celular (muda nos pontos de quebra abaixo) */",
    `--ds-grid-columns: ${first?.columns};`,
  );
  const media = rest
    .map(
      (g) => `@media (width >= ${g.from}) {
  :root {
    --ds-grid-columns: ${g.columns}; /* ${g.pt} */
  }
}
`,
    )
    .join("\n");
  return `${BANNER(
    "FUNDAMENTOS: tipografia, espaço, cantos, borda, opacidade, movimento, pontos de\n * quebra e grid. Valem para todas as marcas (os cantos sm a xl cada marca pode\n * trocar).",
  )}
${block([":root"], lines)}
/* No modo escuro a sombra precisa ser mais forte para aparecer, e o brilho, mais fraco */
${block(
  [
    '[data-mode="dark"]:not([data-mode="dark"] [data-mode="light"] *)',
    // um bloco escuro dentro de uma ilha clara, como as cores (NOT_IN_LIGHT)
    '[data-mode="dark"] [data-mode="light"] [data-mode="dark"]',
  ],
  [...shadows.dark, ...glowOpacity.dark].map((t) => `--ds-${t.name}: ${t.value};`),
)}
/* Ilha clara (data-mode="light" dentro de uma página escura): as sombras e o brilho do claro */
${block(
  ['[data-mode="dark"] [data-mode="light"]'],
  [...shadows.light, ...glowOpacity.light].map((t) => `--ds-${t.name}: ${t.value};`),
)}
/* Calculados a partir de outro token: também em [data-theme], para seguir a marca */
${block(
  [":root", "[data-theme]"],
  radiusDerived.flatMap((t) => [`/* ${t.pt} */`, `--ds-${t.name}: ${t.value};`]),
)}
${media}`;
}
