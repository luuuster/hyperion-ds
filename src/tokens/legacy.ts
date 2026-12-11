import {
  isSemanticName,
  SEMANTIC_NAMES,
  type SemanticMap,
  type SemanticName,
  type SupportColor,
  supportName,
} from "./semantic.ts";

/**
 * OS NOMES DE ANTES DA 0.8.0
 * Na 0.8.0 as cores ganharam nomes que começam pela parte (bg-, fg-,
 * border-) e usam três palavras de força (soft, mid, strong). Os nomes
 * antigos seguem valendo até a 1.0, para ninguém ter de trocar tudo no mesmo
 * dia: cada um é um apelido do novo, na variável do CSS (--ds-color-fg), na
 * classe (text-fg) e nas exceções de uma marca (`overrides`).
 *
 * UM NOME MUDOU DE SENTIDO e por isso não está na lista: `border-strong`.
 * Antes era a borda do meio; agora é a mais forte (o contorno de campo, que
 * se chamava border-control). A do meio passou a ser `border-mid`. A classe
 * antiga `border-border-strong` continua dando a borda do meio; a variável
 * --ds-color-border-strong e as classes `bg-border-strong` e
 * `ring-border-strong` já dão a mais forte.
 */
const FIXED = {
  bg: "bg-page",
  "bg-subtle": "bg-soft",
  surface: "bg-surface",
  "surface-raised": "bg-surface-soft",
  band: "bg-band",
  fg: "fg-strong",
  "fg-muted": "fg-mid",
  "fg-subtle": "fg-soft",
  border: "border-soft",
  "border-control": "border-strong",
  accent: "fg-brand-strong",
  "accent-hover": "fg-brand-strong-hover",
  "accent-fg": "fg-on-brand-strong",
  "accent-subtle": "bg-brand-soft",
  brand: "bg-brand",
  "brand-hover": "bg-brand-hover",
  "brand-fg": "fg-on-brand",
  "brand-subtle": "bg-brand-mid",
  "brand-strong": "fg-brand",
  highlight: "bg-brand-tertiary",
  "accent-2": "brand-secondary",
  "accent-2-strong": "brand-secondary-strong",
  selected: "bg-selected",
  "selected-hover": "bg-selected-hover",
  "selected-fg": "fg-on-selected",
  success: "fg-success",
  "success-bg": "bg-success-soft",
  "success-subtle": "bg-success-mid",
  "success-strong": "fg-success-strong",
  "success-solid": "bg-success",
  warning: "fg-warning",
  "warning-bg": "bg-warning-soft",
  "warning-subtle": "bg-warning-mid",
  "warning-strong": "fg-warning-strong",
  "warning-solid": "bg-warning",
  info: "fg-info",
  "info-bg": "bg-info-soft",
  "info-subtle": "bg-info-mid",
  "info-strong": "fg-info-strong",
  "info-solid": "bg-info",
  danger: "fg-danger",
  "danger-bg": "bg-danger-soft",
  "danger-subtle": "bg-danger-mid",
  "danger-strong": "fg-danger-strong",
  "danger-solid": "bg-danger",
  "danger-solid-hover": "bg-danger-hover",
  "danger-solid-fg": "fg-on-danger",
  // um nome só para os três estados: como variável e classe, aponta para o do
  // sucesso (no mapa padrão os três são iguais); nas exceções de uma marca,
  // vale para os três (currentOverrides)
  "status-solid-fg": "fg-on-success",
  "support-solid-fg": "fg-on-accent",
  // o brilho, o esqueleto, a trilha e o foco ganharam a parte no nome
  // (decisão do Franklin, 2026-12-11). As classes bg-glow, bg-skeleton e
  // bg-track ficam iguais; a do contorno de foco passa de outline-ring a
  // outline-focus
  glow: "bg-glow",
  skeleton: "bg-skeleton",
  track: "bg-track",
  ring: "border-focus",
} as const satisfies Record<string, SemanticName>;

/** Os tons antigos das cores de apoio (support-blue-bg…) e o tom de hoje. */
const SUPPORT_SUFFIXES = {
  "": "base",
  "-bg": "soft",
  "-subtle": "mid",
  "-strong": "strong",
  "-solid": "solid",
} as const;
type SupportSuffix = keyof typeof SUPPORT_SUFFIXES;

/**
 * As 11 cores de apoio de antes da 0.8.0 e a cor de destaque de hoje. Quatro
 * mudaram de nome quando o destaque passou a ter o nome da paleta: o
 * support-blue sempre foi a paleta sky, e por isso hoje é o accent-sky (o
 * accent-blue de hoje é outra cor, a paleta blue).
 */
const OLD_SUPPORT_COLORS = {
  blue: "sky",
  orange: "peach",
  aqua: "aqua",
  magenta: "fuchsia",
  yellow: "yellow",
  indigo: "indigo",
  green: "green",
  pink: "rose",
  lime: "lime",
  lilac: "lilac",
  gray: "gray",
} as const satisfies Record<string, SupportColor>;
type OldSupportColor = keyof typeof OLD_SUPPORT_COLORS;

/** Um nome de cor de antes da 0.8.0. */
export type LegacySemanticName = keyof typeof FIXED | `support-${OldSupportColor}${SupportSuffix}`;

const supportEntries = Object.entries(OLD_SUPPORT_COLORS).flatMap(([old, color]) =>
  Object.entries(SUPPORT_SUFFIXES).map(
    ([suffix, tone]) => [`support-${old}${suffix}`, supportName(color, tone)] as const,
  ),
);

/** Cada nome antigo e o nome de hoje. */
export const LEGACY_SEMANTIC_NAMES: Readonly<Record<string, SemanticName>> = {
  ...FIXED,
  ...Object.fromEntries(supportEntries),
};

/** O texto é um nome de cor de antes da 0.8.0? */
export const isLegacySemanticName = (name: string): name is LegacySemanticName =>
  Object.hasOwn(LEGACY_SEMANTIC_NAMES, name);

/**
 * O nome de hoje de uma cor: o próprio nome, ou o novo de um nome antigo.
 * `border-strong` já é um nome de hoje e fica como está.
 */
export function currentSemanticName(name: string): SemanticName | undefined {
  if (isSemanticName(name)) return name;
  return isLegacySemanticName(name) ? LEGACY_SEMANTIC_NAMES[name] : undefined;
}

/** As exceções de uma marca, que ainda podem vir com nomes antigos. */
export type ThemeOverrides = Partial<Record<SemanticName | LegacySemanticName, string>>;

// O texto sobre os três fundos cheios de estado, que antes tinha um nome só
const STATUS_SOLID_FG = ["fg-on-success", "fg-on-warning", "fg-on-info"] as const;

/**
 * As exceções de uma marca com os nomes de hoje: troca o nome antigo de cada
 * papel e o de cada apelido ("=accent" vira "=fg-brand-strong"). Se a marca
 * escreveu o mesmo papel com os dois nomes, vale o de hoje.
 */
export function currentOverrides(overrides: ThemeOverrides | undefined): Partial<SemanticMap> {
  const out: Partial<SemanticMap> = {};
  const entries = Object.entries(overrides ?? {});
  // os nomes antigos primeiro, para o de hoje passar por cima
  const ordered = [
    ...entries.filter(([name]) => !isSemanticName(name)),
    ...entries.filter(([name]) => isSemanticName(name)),
  ];
  for (const [name, ref] of ordered) {
    const current = currentSemanticName(name);
    if (!current) throw new Error(`Cor desconhecida nas exceções da marca: "${name}"`);
    if (ref === undefined) continue;
    const alias = ref.startsWith("=") ? currentSemanticName(ref.slice(1)) : undefined;
    const value = alias ? `=${alias}` : ref;
    for (const target of name === "status-solid-fg" ? STATUS_SOLID_FG : [current])
      out[target] = value;
  }
  return out;
}

// Os utilitários do Tailwind que recebem cor (shadow- e accent- ficam de fora:
// shadow-brand é uma sombra, e accent- pinta controle nativo)
const BORDER_UTILITIES = [
  "border",
  "border-t",
  "border-r",
  "border-b",
  "border-l",
  "border-x",
  "border-y",
  "border-s",
  "border-e",
  "divide",
];
const COLOR_UTILITIES = [
  ...BORDER_UTILITIES,
  "bg",
  "text",
  "ring",
  "ring-offset",
  "inset-ring",
  "outline",
  "fill",
  "stroke",
  "from",
  "via",
  "to",
  "decoration",
  "caret",
  "placeholder",
];
const alternatives = (names: readonly string[]) =>
  names.toSorted((a, b) => b.length - a.length).join("|");

/**
 * Os nomes de cor de antes da 0.8.0 que aparecem num texto de código: a
 * variável (--ds-color-fg) e a classe (text-fg-muted, bg-bg). Serve para achar
 * o que falta trocar num projeto, e os testes do Hyperion usam para nenhum
 * nome antigo voltar. Uma classe que também existe hoje (bg-danger,
 * border-strong) não entra: pelo texto não dá para saber qual das duas é.
 * A exceção é border-border-strong, que é sempre a antiga (a borda do meio):
 * hoje se escreve border-mid, e na 1.0 ela passaria a dar a borda mais forte.
 */
export function findLegacyColorNames(code: string): string[] {
  const today = new Set<string>();
  for (const name of SEMANTIC_NAMES) {
    for (const utility of COLOR_UTILITIES) today.add(`${utility}-${name}`);
    // o atalho: o utilitário já diz a parte (bg-page, border-soft)
    if (name.startsWith("bg-")) today.add(name);
    if (name.startsWith("border-"))
      for (const utility of BORDER_UTILITIES) today.add(`${utility}-${name.slice(7)}`);
  }
  const old = alternatives(Object.keys(LEGACY_SEMANTIC_NAMES));
  const variable = new RegExp(`--ds-color-(?:${old})(?![\\w-])`, "g");
  const className = new RegExp(
    `(?<![\\w-])(?:${alternatives(COLOR_UTILITIES)})-(?:${old})(?![\\w-])`,
    "g",
  );
  const oldMidBorder = new RegExp(
    `(?<![\\w-])(?:${alternatives(BORDER_UTILITIES)})-border-strong(?![\\w-])`,
    "g",
  );
  const found = [
    ...(code.match(variable) ?? []),
    ...(code.match(className) ?? []).filter((name) => !today.has(name)),
    ...(code.match(oldMidBorder) ?? []),
  ];
  return [...new Set(found)];
}
