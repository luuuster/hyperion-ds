import { contrast, type Oklch } from "./color.ts";
import { componentTokens } from "./components.ts";
import { colorFromCss } from "./dtcg-format.ts";
import { BLACK, palette, resolveTheme, WHITE } from "./resolve.ts";
import { isStep } from "./scale.ts";
import {
  isSemanticName,
  isSlot,
  type Mode,
  type SemanticName,
  SUPPORT_COLOR_NAMES,
  SUPPORT_COLORS,
  supportName,
} from "./semantic.ts";
import { slotPalette, type ThemeDefinition } from "./theme.ts";

/**
 * Cores da camada de componente que entram nos pares: o fundo do item das
 * listas (Select, Autocomplete, Menu, Combobox), que é uma mistura e não um
 * papel (auditoria de 2026-12-09).
 */
export type ComponentColorName = "list-item-highlight" | "list-item-pressed";

/** Um lado de um par: um papel de cor ou uma cor de componente. */
export type PairColor = SemanticName | ComponentColorName;

/**
 * OS PARES DE CONTRASTE DA MARCA (WCAG 2.2)
 * Cada par tem dois números:
 *   - o PISO (AA, obrigatório): texto 4,5:1; contornos, foco e ícones 3:1.
 *     Abaixo disso o teste falha.
 *   - a META (AAA, medida e mostrada): texto 7:1. As 4 marcas prontas chegam
 *     a ela no texto; uma marca nova pode ficar só no AA (decisão do Franklin,
 *     2026-11-27: "deixe pelo menos em AA").
 * São conferidos em toda marca e todo modo (o teste conta e mostra o total).
 */
export type Pair = [
  text: PairColor,
  background: PairColor,
  min: number,
  /** Para que serve o par, em português (é o nome que o teste mostra). */
  label: string,
  /** O mesmo, em inglês (para a documentação em inglês). */
  labelEn: string,
  /**
   * false: o par fica fora da meta AAA de propósito (o texto em gradiente,
   * que só aparece em títulos grandes). Sem ele, texto (4,5) busca 7.
   */
  aaa?: false,
];

/**
 * A meta AAA de um par: texto (4,5) busca 7; o resto não tem nível AAA na
 * WCAG. Fora da meta, só o par marcado (antes era quem tinha a palavra
 * "gradiente" no rótulo: reescrever o rótulo mudava a conta sem aviso;
 * auditoria de 2026-12-01).
 */
export const aaaTarget = (pair: Pair): number | null =>
  pair[2] >= 4.5 && pair[5] !== false ? 7 : null;

/**
 * O que pode estar embaixo de um fundo transparente (como o bg-brand-soft,
 * a 15%): a página, a seção e o cartão, os três fundos em que todo texto
 * (fg-strong, fg-mid e fg-soft) é conferido. O contraste de um par sobre um
 * fundo assim é o pior dos três (antes só a página contava, e um texto podia
 * passar na página e não no cartão; auditoria de 2026-12-01).
 */
const UNDER: SemanticName[] = ["bg-page", "bg-soft", "bg-surface"];

/**
 * OS FUNDOS QUE RECEBEM CONTROLE: a página, a seção, o cartão, a faixa e o
 * realce. Todos recebem o MESMO conjunto de pares de controle (CONTROL_COLORS),
 * montado aqui, para nenhum fundo ficar sem um deles. Antes a lista era
 * escrita à mão, fundo por fundo, e faltavam pares: o Slider do AdotaPet
 * ficava a 2,94:1 na faixa do escuro, e o link e a trilha no realce de uma
 * marca gerada ficavam abaixo do mínimo, sem o teste ver (auditoria de
 * 2026-12-09). A ideia é a do Carbon e do Primer (ADR-010): o controle é
 * conferido contra cada fundo em que pode morar, não só contra a página.
 */
export const CONTROL_BACKGROUNDS: [background: SemanticName, pt: string, en: string][] = [
  ["bg-page", "a página", "the page"],
  ["bg-soft", "a seção", "a section"],
  ["bg-surface", "o cartão", "a card"],
  ["bg-band", "a faixa de destaque", "the highlighted band"],
  ["bg-brand-tertiary", "o realce", "the highlight"],
];

/** O que vai sobre cada fundo que recebe controle: o link (texto) e as formas (3:1). */
export const CONTROL_COLORS: [color: SemanticName, min: number, pt: string, en: string][] = [
  ["fg-brand-strong", 4.5, "link", "link"],
  ["border-focus", 3, "contorno de foco", "focus ring"],
  ["border-strong", 3, "contorno de campo", "field outline"],
  ["fg-danger", 3, "ícone e contorno de erro", "error icon and outline"],
  ["bg-track", 3, "trilha vazia do Slider", "Slider's empty track"],
  [
    "brand-secondary-strong",
    3,
    "cor de apoio num controle (alça, caixinha)",
    "support color on a control (handle, box)",
  ],
  ["bg-selected", 3, "controle escolhido", "selected control"],
  ["bg-selected-hover", 3, "controle escolhido (hover)", "selected control (hover)"],
];

const CONTROL_PAIRS: Pair[] = CONTROL_BACKGROUNDS.flatMap(([bg, bgPt, bgEn]) =>
  CONTROL_COLORS.map(
    ([fg, min, pt, en]): Pair => [fg, bg, min, `${pt} sobre ${bgPt}`, `${en} on ${bgEn}`],
  ),
);

export const PAIRS: Pair[] = [
  ["fg-strong", "bg-page", 4.5, "texto principal", "main text"],
  ["fg-strong", "bg-soft", 4.5, "texto principal", "main text"],
  ["fg-strong", "bg-surface", 4.5, "texto principal", "main text"],
  ["fg-strong", "bg-surface-soft", 4.5, "texto principal", "main text"],
  ["fg-mid", "bg-page", 4.5, "texto secundário", "secondary text"],
  ["fg-mid", "bg-soft", 4.5, "texto secundário", "secondary text"],
  ["fg-mid", "bg-surface", 4.5, "texto secundário", "secondary text"],
  ["fg-mid", "bg-surface-soft", 4.5, "texto secundário", "secondary text"],
  ["fg-soft", "bg-page", 4.5, "legendas", "captions"],
  ["fg-soft", "bg-soft", 4.5, "legendas", "captions"],
  ["fg-soft", "bg-surface", 4.5, "legendas", "captions"],
  ["fg-strong", "bg-band", 4.5, "texto sobre a faixa de destaque", "text on the highlighted band"],
  [
    "fg-strong",
    "bg-brand-mid",
    4.5,
    "texto sobre o fundo suave da marca",
    "text on the soft brand background",
  ],
  ["fg-mid", "bg-band", 4.5, "texto secundário sobre a faixa", "secondary text on the band"],
  // os controles e o link, iguais em todo fundo que recebe controle (a
  // página, a seção, o cartão, a faixa e o realce): ver CONTROL_BACKGROUNDS
  ...CONTROL_PAIRS,
  // O par fg-on-brand-strong sobre fg-brand-strong-hover saiu (auditoria de 2026-12-09):
  // nenhum componente põe esse texto nesse fundo (o botão principal usa
  // fg-on-brand sobre bg-brand, logo abaixo)
  [
    "fg-on-brand-strong",
    "fg-brand-strong",
    4.5,
    "texto sobre a cor de destaque (link de voltar, pular para o conteúdo)",
    "text on the accent color (back link, skip link)",
  ],
  // o título na cor da marca (Heading tone="brand") é letra grande: 3:1 sobre
  // a página, a seção e o cartão (WCAG 1.4.3). fg-brand nasce igual a
  // brand; numa marca clara (amarelo, verde-limão) o gerador anda na escala
  // da própria marca até chegar lá, e o botão continua na cor exata (erro 8,
  // auditoria de 2026-12-09)
  [
    "fg-brand",
    "bg-page",
    3,
    "título na cor da marca sobre a página (letra grande)",
    "brand-colored heading on the page (large text)",
  ],
  [
    "fg-brand",
    "bg-soft",
    3,
    "título na cor da marca sobre a seção (letra grande)",
    "brand-colored heading on a section (large text)",
  ],
  [
    "fg-brand",
    "bg-surface",
    3,
    "título na cor da marca sobre o cartão (letra grande)",
    "brand-colored heading on a card (large text)",
  ],
  [
    "fg-on-brand",
    "bg-brand",
    4.5,
    "texto sobre a cor de marca (botão principal)",
    "text on the brand color (primary button)",
  ],
  [
    "fg-on-brand",
    "bg-brand-hover",
    4.5,
    "texto sobre a cor de marca (hover)",
    "text on the brand color (hover)",
  ],
  // o texto ou o sinal sobre o controle escolhido (a forma dele, com 3:1, é
  // conferida em todo fundo que recebe controle, logo acima)
  ["fg-on-selected", "bg-selected", 4.5, "texto sobre o escolhido", "text on the selected control"],
  [
    "fg-on-selected",
    "bg-selected-hover",
    4.5,
    "texto sobre o escolhido (hover)",
    "text on the selected control (hover)",
  ],
  ["gradient-via", "bg-page", 4.5, "meio do texto em gradiente", "middle of gradient text", false],
  ["gradient-to", "bg-page", 4.5, "fim do texto em gradiente", "end of gradient text", false],
  [
    "fg-on-brand-strong",
    "gradient-via",
    4.5,
    "texto sobre o meio do fundo em gradiente",
    "text on the middle of a gradient background",
    false,
  ],
  [
    "fg-on-brand-strong",
    "gradient-to",
    4.5,
    "texto sobre o fim do fundo em gradiente",
    "text on the end of a gradient background",
    false,
  ],
  [
    "fg-strong",
    "bg-brand-soft",
    4.5,
    "texto sobre fundo de destaque suave",
    "text on a soft accent background",
  ],
  [
    "fg-strong",
    "bg-brand-tertiary",
    4.5,
    "texto sobre o realce (selos)",
    "text on the highlight (badges)",
  ],
  [
    "fg-mid",
    "bg-brand-tertiary",
    4.5,
    "texto secundário sobre o realce",
    "secondary text on the highlight",
  ],
  [
    "fg-mid",
    "bg-brand-soft",
    4.5,
    "texto secundário sobre fundo de destaque suave",
    "secondary text on a soft accent background",
  ],
  [
    "fg-soft",
    "bg-brand-soft",
    4.5,
    "legenda sobre fundo de destaque suave",
    "caption on a soft accent background",
  ],
  ["fg-soft", "bg-surface-soft", 4.5, "legendas", "captions"],
  // Texto de estado usa o tom -strong (7:1); o papel de base fica para ícone,
  // barra e contorno, que pedem 3:1 (proposta AAA de 09/12/2026)
  [
    "fg-info-strong",
    "bg-surface",
    4.5,
    "mensagem de informação em cartão",
    "info message on a card",
  ],
  [
    "fg-success-strong",
    "bg-surface",
    4.5,
    "mensagem de sucesso em cartão",
    "success message on a card",
  ],
  [
    "fg-warning-strong",
    "bg-surface",
    4.5,
    "mensagem de aviso em cartão",
    "warning message on a card",
  ],
  ["fg-danger-strong", "bg-surface", 4.5, "mensagem de erro em cartão", "error message on a card"],
  ["fg-info", "bg-surface", 3, "ícone de informação em cartão", "info icon on a card"],
  ["fg-success", "bg-surface", 3, "ícone de sucesso em cartão", "success icon on a card"],
  ["fg-warning", "bg-surface", 3, "ícone de aviso em cartão", "warning icon on a card"],
  ["fg-info", "bg-page", 3, "ícone de informação", "info icon"],
  ["fg-success", "bg-page", 3, "ícone de sucesso", "success icon"],
  ["fg-warning", "bg-page", 3, "ícone de aviso", "warning icon"],
  [
    "fg-strong",
    "bg-success-soft",
    4.5,
    "texto sobre o fundo de sucesso",
    "text on the success background",
  ],
  [
    "fg-strong",
    "bg-success-mid",
    4.5,
    "texto sobre a etiqueta de sucesso",
    "text on the success tag",
  ],
  [
    "fg-success-strong",
    "bg-page",
    4.5,
    "texto de sucesso sobre a página",
    "success text on the page",
  ],
  [
    "fg-success-strong",
    "bg-success-soft",
    4.5,
    "texto de sucesso sobre o fundo de sucesso",
    "success text on the success background",
  ],
  [
    "fg-success-strong",
    "bg-success-mid",
    4.5,
    "texto de sucesso sobre a etiqueta de sucesso",
    "success text on the success tag",
  ],
  [
    "fg-on-success",
    "bg-success",
    4.5,
    "texto sobre o cheio de sucesso",
    "text on the solid success",
  ],
  [
    "fg-strong",
    "bg-warning-soft",
    4.5,
    "texto sobre o fundo de aviso",
    "text on the warning background",
  ],
  [
    "fg-strong",
    "bg-warning-mid",
    4.5,
    "texto sobre a etiqueta de aviso",
    "text on the warning tag",
  ],
  [
    "fg-warning-strong",
    "bg-page",
    4.5,
    "texto de aviso sobre a página",
    "warning text on the page",
  ],
  [
    "fg-warning-strong",
    "bg-warning-soft",
    4.5,
    "texto de aviso sobre o fundo de aviso",
    "warning text on the warning background",
  ],
  [
    "fg-warning-strong",
    "bg-warning-mid",
    4.5,
    "texto de aviso sobre a etiqueta de aviso",
    "warning text on the warning tag",
  ],
  ["fg-on-warning", "bg-warning", 4.5, "texto sobre o cheio de aviso", "text on the solid warning"],
  [
    "fg-strong",
    "bg-info-soft",
    4.5,
    "texto sobre o fundo de informação",
    "text on the information background",
  ],
  [
    "fg-strong",
    "bg-info-mid",
    4.5,
    "texto sobre a etiqueta de informação",
    "text on the information tag",
  ],
  [
    "fg-info-strong",
    "bg-page",
    4.5,
    "texto de informação sobre a página",
    "information text on the page",
  ],
  [
    "fg-info-strong",
    "bg-info-soft",
    4.5,
    "texto de informação sobre o fundo de informação",
    "information text on the information background",
  ],
  [
    "fg-info-strong",
    "bg-info-mid",
    4.5,
    "texto de informação sobre a etiqueta de informação",
    "information text on the information tag",
  ],
  [
    "fg-on-info",
    "bg-info",
    4.5,
    "texto sobre o cheio de informação",
    "text on the solid information",
  ],
  [
    "fg-strong",
    "bg-danger-soft",
    4.5,
    "texto sobre o fundo de erro",
    "text on the error background",
  ],
  ["fg-strong", "bg-danger-mid", 4.5, "texto sobre a etiqueta de erro", "text on the error tag"],
  ["fg-danger-strong", "bg-page", 4.5, "texto de erro sobre a página", "error text on the page"],
  [
    "fg-danger-strong",
    "bg-danger-soft",
    4.5,
    "texto de erro sobre o fundo de erro",
    "error text on the error background",
  ],
  [
    "fg-danger-strong",
    "bg-danger-mid",
    4.5,
    "texto de erro sobre a etiqueta de erro",
    "error text on the error tag",
  ],
  // O par brand-secondary-strong sobre bg-surface-soft saiu (auditoria de
  // 2026-12-09): os controles com a cor de apoio (Slider, CodeField,
  // NumberField) ficam na página, na seção, no cartão, na faixa ou no
  // realce (conferidos acima), nunca na superfície elevada
  ["fg-info", "bg-soft", 3, "ícone e barra do alerta de informação", "info alert icon and bar"],
  ["fg-success", "bg-soft", 3, "ícone e barra do alerta de sucesso", "success alert icon and bar"],
  ["fg-warning", "bg-soft", 3, "ícone e barra do alerta de aviso", "warning alert icon and bar"],
  [
    "fg-info",
    "bg-info-soft",
    3,
    "ícone sobre o fundo de informação",
    "icon on the info background",
  ],
  [
    "fg-success",
    "bg-success-soft",
    3,
    "ícone sobre o fundo de sucesso",
    "icon on the success background",
  ],
  [
    "fg-warning",
    "bg-warning-soft",
    3,
    "ícone sobre o fundo de aviso",
    "icon on the warning background",
  ],
  ["fg-danger", "bg-danger-soft", 3, "ícone sobre o fundo de erro", "icon on the error background"],
  // A seta da coluna ordenada da Table sobre o cabeçalho com o mouse em cima
  // (bg-surface-soft) e apertado (bg-brand-soft), e o contorno do CodeField
  // preenchido. Antes o rótulo falava da opção das listas, que tem fundo
  // próprio (list-item-*), medido logo abaixo
  [
    "fg-brand-strong",
    "bg-surface-soft",
    3,
    "seta da coluna ordenada, com o mouse no cabeçalho",
    "sort arrow, with the pointer on the header",
  ],
  [
    "fg-brand-strong",
    "bg-brand-soft",
    3,
    "seta da coluna ordenada apertada; contorno do código preenchido",
    "pressed sort arrow; filled code field outline",
  ],
  [
    "border-focus",
    "bg-surface-soft",
    3,
    "contorno de foco sobre a superfície elevada (cabeçalho, aba)",
    "focus ring on a raised surface (header, tab)",
  ],
  // o cabeçalho da Table apertado: o contorno de foco é por dentro
  // (focus-ring-inset), encostado nesse fundo. O mapa de uso
  // (__tests__/pair-owners.ts) achou o par que faltava (2026-12-09)
  [
    "border-focus",
    "bg-brand-soft",
    3,
    "contorno de foco no cabeçalho apertado",
    "focus ring on a pressed header",
  ],
  // O ITEM DAS LISTAS (Select, Autocomplete, Menu, Combobox): o fundo do item
  // em destaque e do apertado é a cor do contorno misturada ao fundo da
  // lista (list-item-highlight, 10%; list-item-pressed, 20%). Por cima ficam
  // o texto, o contorno de foco e o sinal de escolhido. O item desativado só
  // fica apagado (opacidade) e a WCAG não pede contraste dele (1.4.3)
  ["fg-strong", "list-item-highlight", 4.5, "texto do item em destaque", "highlighted item text"],
  ["fg-strong", "list-item-pressed", 4.5, "texto do item apertado", "pressed item text"],
  [
    "border-focus",
    "list-item-highlight",
    3,
    "contorno de foco no item em destaque",
    "focus ring on the highlighted item",
  ],
  [
    "border-focus",
    "list-item-pressed",
    3,
    "contorno de foco no item apertado",
    "focus ring on the pressed item",
  ],
  [
    "bg-selected",
    "list-item-highlight",
    3,
    "sinal de escolhido no item em destaque",
    "selected mark on the highlighted item",
  ],
  [
    "bg-selected",
    "list-item-pressed",
    3,
    "sinal de escolhido no item apertado",
    "selected mark on the pressed item",
  ],
  [
    "bg-skeleton",
    "bg-page",
    1.5,
    "bloco do esqueleto sobre a página",
    "skeleton block on the page",
  ],
  [
    "bg-skeleton",
    "bg-surface",
    1.5,
    "bloco do esqueleto sobre o cartão",
    "skeleton block on a card",
  ],
  ["fg-on-danger", "bg-danger", 4.5, "texto do botão de perigo", "danger button text"],
  [
    "fg-on-danger",
    "bg-danger-hover",
    4.5,
    "texto do botão de perigo (hover)",
    "danger button text (hover)",
  ],
  ["bg-danger", "bg-page", 3, "botão de perigo contra a página", "danger button against the page"],
  ["bg-danger", "bg-surface", 3, "botão de perigo contra o cartão", "danger button against a card"],
];

/**
 * OS PARES DAS CORES DE APOIO: 8 por cor, em toda marca e todo modo.
 * Ficam fora dos pares de cima porque o gerador Crie sua marca mostra só os
 * pares da marca; o teste de contraste confere os dois grupos, em toda marca
 * (o texto, a página e o cinza mudam de uma marca para outra).
 */
export const SUPPORT_PAIRS: Pair[] = SUPPORT_COLOR_NAMES.flatMap((color): Pair[] => {
  const { pt, en } = SUPPORT_COLORS[color];
  const bg = supportName(color, "soft");
  const subtle = supportName(color, "mid");
  const base = supportName(color, "base");
  const strong = supportName(color, "strong");
  return [
    ["fg-strong", bg, 4.5, `texto sobre o fundo ${pt}`, `text on the ${en} background`],
    ["fg-strong", subtle, 4.5, `texto sobre a etiqueta ${pt}`, `text on the ${en} tag`],
    [strong, "bg-page", 4.5, `texto ${pt} sobre a página`, `${en} text on the page`],
    [strong, bg, 4.5, `texto ${pt} sobre o fundo ${pt}`, `${en} text on the ${en} background`],
    [strong, subtle, 4.5, `texto ${pt} sobre a etiqueta ${pt}`, `${en} text on the ${en} tag`],
    [base, "bg-page", 3, `forma ${pt} sobre a página`, `${en} shape on the page`],
    [base, bg, 3, `forma ${pt} sobre o fundo ${pt}`, `${en} shape on the ${en} background`],
    [
      "fg-on-accent",
      supportName(color, "solid"),
      4.5,
      `texto sobre o cheio ${pt}`,
      `text on the solid ${en}`,
    ],
  ];
});

/**
 * Exceções aprovadas pelo Franklin (ver .claude/rules/acessibilidade.md).
 * São conferidas à parte, com o mínimo combinado, para nunca piorarem.
 */
export const EXCEPTIONS: { theme: string; mode: Mode; pair: Pair; why: string }[] = [
  {
    theme: "pet",
    mode: "light",
    pair: [
      "bg-brand",
      "bg-page",
      4.5,
      "títulos coral do estudo do AdotaPet (letra grande)",
      "coral headings in the AdotaPet case study (large text)",
    ],
    why: "AAA de letra grande (4,5:1) no claro",
  },
  {
    theme: "pet",
    mode: "dark",
    pair: [
      "bg-brand",
      "bg-page",
      3,
      "títulos coral do estudo do AdotaPet (letra grande)",
      "coral headings in the AdotaPet case study (large text)",
    ],
    why: "AA de letra grande (3:1) no escuro",
  },
];

export type PairResult = {
  pair: Pair;
  ratio: number;
  /** Passou no piso (AA). */
  ok: boolean;
  /** Chegou à meta AAA (null quando o par não tem nível AAA). */
  aaa: boolean | null;
};

/** O valor padrão de cada token de cor de componente (o que vai no components.css). */
const componentColorDefaults = new Map(
  Object.values(componentTokens).flatMap(({ tokens }) =>
    tokens.filter((t) => t.type === "color").map((t) => [t.name, t.cssValue ?? t.value] as const),
  ),
);

/**
 * As cores de um tema num modo, também as de componente. Um token de
 * componente vale o que a marca escreveu nos tokens extras dela, senão o
 * padrão. No escuro, o que a marca escreveu só para o claro também vale
 * (o bloco claro do tema pega nos dois modos), a não ser que o escuro troque.
 */
function pairColors(theme: ThemeDefinition, mode: Mode) {
  const colors = resolveTheme(theme, mode);
  const extra = theme.extra ?? {};
  const own: Record<string, string> = {
    ...extra.both,
    ...extra.light,
    ...(mode === "dark" ? extra.dark : {}),
  };
  const resolveVar = (css: string): Oklch | undefined => {
    const name = css.match(/^var\(--ds-([\w-]+)\)$/)?.[1];
    if (!name) return undefined;
    const role = name.startsWith("color-") ? name.slice("color-".length) : undefined;
    if (role !== undefined) return isSemanticName(role) ? colors[role].value : undefined;
    // as pontas da régua dos cinzas (e os nomes de antes da 0.8.0)
    if (name === "neutral-0" || name === "white") return WHITE;
    if (name === "neutral-1000" || name === "black") return BLACK;
    const component = own[`--ds-${name}`] ?? componentColorDefaults.get(name);
    if (component !== undefined) return colorFromCss(component, resolveVar);
    // um tom de paleta: --ds-<papel ou paleta>-<tom>
    const tone = name.match(/^(.+)-(\d+)$/);
    const step = Number(tone?.[2]);
    const source = tone?.[1];
    if (!source || !isStep(step)) return undefined;
    return palette(isSlot(source) ? slotPalette(theme.slots[source], mode) : source, theme)[step];
  };
  return {
    colors,
    get(name: PairColor): Oklch {
      if (isSemanticName(name)) return colors[name].value;
      const value = resolveVar(`var(--ds-${name})`);
      if (!value) throw new Error(`O tema "${theme.id}" (${mode}) não resolve --ds-${name}`);
      return value;
    },
  };
}

/** Confere uma lista de pares num tema e modo. */
export function checkPairs(
  theme: ThemeDefinition,
  mode: Mode,
  pairs: Pair[] = PAIRS,
): PairResult[] {
  const { colors, get } = pairColors(theme, mode);
  return pairs.map((pair) => {
    const [fg, bg, min] = pair;
    const background = get(bg);
    // fundo opaco: a página por baixo não muda nada; transparente: o pior caso
    const unders =
      (background.alpha ?? 1) < 1
        ? UNDER.map((under) => colors[under].value)
        : [colors["bg-page"].value];
    const r = Math.min(...unders.map((under) => contrast(get(fg), background, under)));
    const target = aaaTarget(pair);
    return { pair, ratio: r, ok: r >= min, aaa: target === null ? null : r >= target };
  });
}
