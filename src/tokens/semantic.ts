import type { Step } from "./scale.ts";

/**
 * CAMADA SEMÂNTICA: os papéis das cores
 * Componentes e telas só conhecem estes nomes (`bg-surface`, `text-fg-mid`).
 * Cada papel aponta para UM tom da régua, e o mapa é o mesmo para todas as
 * marcas. O modo (claro ou escuro) troca o tom; a marca troca a paleta.
 *
 * COMO SE LÊ UM NOME (0.8.0, decisões do Franklin de 2026-12-10). O nome
 * começa pela PARTE que a cor pinta, e a força vem no fim:
 *   bg-…      um fundo            bg-page, bg-soft, bg-surface, bg-danger-soft
 *   fg-…      o que vai por cima  fg-strong, fg-mid, fg-soft, fg-danger-strong
 *   fg-on-…   o texto em cima de um fundo de cor   fg-on-brand, fg-on-danger
 *   border-…  uma borda           border-soft, border-mid, border-strong
 * As três palavras de força são soft (suave), mid (meio) e strong (forte), e
 * valem para texto, fundo e borda. Numa cor (brand, danger, success, warning,
 * info e as de destaque), o nome sem força é a cor cheia no fundo (bg-danger)
 * e o tom do meio no que vai por cima (fg-danger: ícone, barra e título
 * grande; o texto corrido usa o strong, com 7:1).
 * Ficam sem parte as cores que pintam mais de uma: brand-secondary (fundo,
 * borda, ícone e linha), gradient-* (texto e fundo) e chart-* (as séries dos
 * gráficos). O brilho, o esqueleto, a trilha e o foco pintam uma parte só e
 * levam a parte no nome: bg-glow, bg-skeleton, bg-track e border-focus
 * (decisão do Franklin, 2026-12-11, olhando Atlassian, Polaris, Fluent e
 * Primer, que chamam o contorno de foco de "focus").
 * E há as cores de uma peça só (PIECE_COLORS, logo abaixo).
 * Os nomes de antes da 0.8.0 seguem valendo até a 1.0: ver legacy.ts.
 *
 * Como ler as referências:
 *   "neutral.900"     tom 900 da paleta que a marca pôs no papel "neutro"
 *   "accent.600/10"   o mesmo, com 10% de opacidade
 *   "neutral.0", "neutral.0/10", "neutral.1000/55"   as pontas da régua dos
 *                     cinzas: branco e preto puros, iguais em toda marca
 *                     (nunca "white" ou "black" soltos; ver resolve.ts)
 *   "=fg-brand-strong"   igual a outro papel
 *   "pink.600"        tom de uma paleta da biblioteca, direto (só em exceções)
 */

/** Os 6 papéis de paleta que toda marca preenche. */
export const SLOTS = ["neutral", "accent", "accent2", "success", "warning", "danger"] as const;
export type Slot = (typeof SLOTS)[number];
/** O texto é o nome de um papel de paleta? (confere antes de virar Slot) */
export const isSlot = (name: string): name is Slot => SLOTS.some((slot) => slot === name);

/** As 26 cores obrigatórias do contrato (as mesmas de antes da régua). */
export const REQUIRED = [
  "bg-page",
  "bg-soft",
  "bg-surface",
  "bg-surface-soft",
  "fg-strong",
  "fg-mid",
  "fg-soft",
  "border-soft",
  "border-mid",
  "fg-brand-strong",
  "fg-brand-strong-hover",
  "fg-on-brand-strong",
  "bg-brand-soft",
  "bg-brand",
  "bg-brand-hover",
  "fg-on-brand",
  "bg-brand-tertiary",
  "brand-secondary",
  "bg-glow",
  "border-focus",
  "fg-success",
  "fg-warning",
  "fg-danger",
  "bg-danger",
  "bg-danger-hover",
  "fg-on-danger",
] as const;

/** As opcionais: têm valor padrão, e uma marca pode trocar. */
export const OPTIONAL = [
  "border-strong",
  "bg-skeleton",
  "dots",
  "device",
  "device-edge",
  "gradient-via",
  "gradient-to",
  // informação: o azul que toda plataforma usa para dica e aviso neutro
  // (pedido do Franklin, 2026-11-28). Antes o Alert de informação usava a cor
  // de destaque da marca, que no AdotaPet é vermelha e parecia erro
  "fg-info",
  // faixa de destaque COM TEXTO por cima (relatório de 2026-11-30, item 24).
  // A segunda cor (brand-secondary) é forma, nunca fundo de texto: no
  // AdotaPet ela era uma faixa clara com texto, e nas outras marcas uma cor
  // forte em que o texto caía para 2,2:1. O padrão é o fundo suave (bg-soft);
  // o AdotaPet põe o azul dele
  "bg-band",
  // fundo de etiqueta na cor do botão da marca, com texto fg-strong por cima
  // (o BackLink tone="brand"). Nas marcas em que o botão tem a cor do link, é
  // o bg-brand-soft; o AdotaPet, de botão coral, põe o coral dele
  "bg-brand-mid",
  // a cor da marca como TEXTO E ÍCONE: o título na cor da marca (Heading
  // tone="brand", sempre de 24 px para cima, então 3:1 sobre a página, a
  // seção e o cartão). O bg-brand pinta fundo (o botão) e pode ser claro
  // demais para letra, como um amarelo de 1,4:1. Padrão: o próprio bg-brand;
  // o gerador anda na régua da marca até um tom que passe (erro 8 da
  // auditoria de 2026-12-09). Para texto corrido e link, o fg-brand-strong
  "fg-brand",
  // a segunda cor da marca (brand-secondary) quando ela marca um CONTROLE: a
  // alça e a parte escolhida do Slider, a caixinha do CodeField, a caixa do
  // NumberField. A segunda cor é forma e enfeite, e numa marca pode ser clara
  // demais para isso (no Pet, um azul bebê de 1,4:1). Este papel tem 3:1
  // garantido no teste. Padrão: a própria brand-secondary, que já passa nas
  // outras
  "brand-secondary-strong",
  // a trilha vazia de um controle (a barra do Slider): o cinza mais claro que
  // ainda tem 3:1 sobre a página, a seção e o cartão, para se ver onde a barra
  // termina sem ficar mais forte que a parte escolhida (pedido do Franklin,
  // 2026-12-01, na barra do Pulo)
  "bg-track",
  // O ESCOLHIDO DOS CONTROLES (auditoria de 2026-12-01; decisão do Franklin:
  // uma cor só): chip ligado, caixa marcada, rádio, página atual, passo feito,
  // bolinha atual. Padrão: a cor do botão (bg-brand), com 3:1 sobre a página,
  // a seção e o cartão garantido no teste. Numa marca de botão claro (amarelo,
  // branco), o gerador troca para o tom forte, que sempre tem contraste
  "bg-selected",
  "bg-selected-hover",
  "fg-on-selected",
  // A COR DA MARCA NO TOM FORTE COMO FUNDO E BORDA (0.8.0): a mesma cor do
  // fg-brand-strong, com nome de fundo e de borda, para a classe dizer o que
  // pinta (bg-brand-strong, border-brand-strong). O texto por cima é o
  // fg-on-brand-strong. E a borda na cor da marca, a mesma do botão (bg-brand)
  "bg-brand-strong",
  "border-brand",
  "border-brand-strong",
  // AS CORES DE ESTADO EM TONS (relatório de 2026-11-30, item 87; nomes da
  // 0.8.0): sucesso, aviso, informação e erro com os mesmos tons das cores de
  // destaque. bg-…-soft é o fundo de área, bg-…-mid a etiqueta (texto
  // fg-strong por cima), fg-…-strong o texto e o ícone coloridos (7:1 sobre a
  // página) e bg-… o fundo cheio, com fg-on-… por cima. A borda de cada estado
  // (border-…) é o tom do meio, igual ao fg-…
  "bg-success-soft",
  "bg-success-mid",
  "fg-success-strong",
  "bg-success",
  "bg-warning-soft",
  "bg-warning-mid",
  "fg-warning-strong",
  "bg-warning",
  "bg-info-soft",
  "bg-info-mid",
  "fg-info-strong",
  "bg-info",
  "bg-danger-soft",
  "bg-danger-mid",
  "fg-danger-strong",
  "fg-on-success",
  "fg-on-warning",
  "fg-on-info",
  "border-success",
  "border-warning",
  "border-info",
  "border-danger",
] as const;

/**
 * AS CORES DE UMA PEÇA SÓ (decisão do Franklin, 2026-12-11): os pontinhos do
 * fundo pontilhado (bg-dots) e o corpo e o contorno do celular do
 * DeviceFrame. Não pintam uma parte da interface, e sim uma peça inteira. A
 * documentação chama cada uma de color- mais a peça (color-dots,
 * color-device, color-device-edge), que é a própria variável sem o --ds-
 * (--ds-color-dots). Continuam opcionais: uma marca pode trocar.
 */
export const PIECE_COLORS = ["dots", "device", "device-edge"] as const satisfies ReadonlyArray<
  (typeof OPTIONAL)[number]
>;

export type Mode = "light" | "dark";

/**
 * CORES DE DESTAQUE (paleta categórica, 2026-11-28; até a 0.7.0 se chamavam
 * "de apoio", com o começo support-)
 * Cores que não são da marca e não dizem "certo", "atenção" ou "erro" (isso
 * é success, warning e danger). Servem para separar categorias: etiquetas,
 * passos numerados, avatares, ilustrações e as séries de um gráfico.
 *
 * Exceção consciente à regra dos nomes (decisão do Franklin): aqui a cor é o
 * próprio significado ("a etiqueta azul"), então o papel leva o nome da
 * aparência, depois da palavra accent (decisão dele, 2026-12-10:
 * "accent-roxo, accent-ciano"). Uma marca troca o tom de qualquer uma pelo
 * `overrides`, como faz com os outros papéis. O cinza usa a paleta neutra da
 * marca.
 *
 * Há uma para cada paleta de cor da biblioteca, com o nome da paleta
 * (decisão do Franklin, 2026-12-10: "coloque todas as cores das paletas da
 * biblioteca"; antes eram 11, e quatro tinham nome diferente da paleta). O
 * cinza é um só e segue a marca. Vermelho, âmbar e verde também estão aqui,
 * como cor de etiqueta: para dizer erro, atenção ou certo, os papéis de estado.
 *
 * A ordem é a dos gráficos: duas vizinhas são sempre bem diferentes. As dez
 * primeiras são as de antes, para as séries não mudarem de cor.
 *
 * No código, as listas guardam o nome antigo (SUPPORT_*), que também é o
 * nome dos papéis de paleta ("accent" é a paleta da marca): trocam juntos.
 */
export const SUPPORT_COLORS = {
  sky: { palette: "sky", pt: "azul-céu", en: "sky" },
  peach: { palette: "peach", pt: "pêssego", en: "peach" },
  aqua: { palette: "aqua", pt: "verde-água", en: "aqua" },
  fuchsia: { palette: "fuchsia", pt: "fúcsia", en: "fuchsia" },
  yellow: { palette: "yellow", pt: "amarelo", en: "yellow" },
  indigo: { palette: "indigo", pt: "índigo", en: "indigo" },
  green: { palette: "green", pt: "verde", en: "green" },
  rose: { palette: "rose", pt: "rosé", en: "rose" },
  lime: { palette: "lime", pt: "lima", en: "lime" },
  lilac: { palette: "lilac", pt: "lilás", en: "lilac" },
  blue: { palette: "blue", pt: "azul", en: "blue" },
  coral: { palette: "coral", pt: "coral", en: "coral" },
  teal: { palette: "teal", pt: "verde-azulado", en: "teal" },
  magenta: { palette: "magenta", pt: "magenta", en: "magenta" },
  amber: { palette: "amber", pt: "âmbar", en: "amber" },
  violet: { palette: "violet", pt: "violeta", en: "violet" },
  red: { palette: "red", pt: "vermelho", en: "red" },
  pink: { palette: "pink", pt: "rosa", en: "pink" },
  gold: { palette: "gold", pt: "dourado", en: "gold" },
  gray: { palette: "neutral", pt: "cinza", en: "gray" },
} as const;
export type SupportColor = keyof typeof SUPPORT_COLORS;
const isSupportColor = (name: string): name is SupportColor => Object.hasOwn(SUPPORT_COLORS, name);
export const SUPPORT_COLOR_NAMES = Object.keys(SUPPORT_COLORS).filter(isSupportColor);

/**
 * Os tons de cada cor de destaque, com o nome do token de cada um (azul):
 *   soft    bg-accent-blue-soft    fundo de área grande; texto fg-strong por cima
 *   mid     bg-accent-blue-mid     etiqueta, círculo, selo; texto fg-strong por cima
 *   base    fg-accent-blue         forma, barra e linha de gráfico, borda, ícone
 *                                  grande; nunca texto
 *   strong  fg-accent-blue-strong  texto e ícone coloridos
 *   solid   bg-accent-blue         fundo cheio (avatar, selo cheio), com
 *                                  fg-on-accent por cima
 */
export const SUPPORT_TONES = ["soft", "mid", "base", "strong", "solid"] as const;
export type SupportTone = (typeof SUPPORT_TONES)[number];

/**
 * Tom da régua de cada tom de destaque. A régua trava o contraste, então vale
 * para todas as cores: o forte (800 no claro) passa de 7:1 até sobre o suave;
 * o cheio (700) dá 7,4:1 com texto branco.
 */
const SUPPORT_STEPS: Record<Mode, Record<SupportTone, Step>> = {
  light: { soft: 50, mid: 200, base: 500, strong: 800, solid: 700 },
  dark: { soft: 950, mid: 800, base: 400, strong: 200, solid: 400 },
};
/**
 * O fundo do cinza foge da régua: o 50 e o 950 do cinza são o próprio fundo da
 * página (bg-page) em várias marcas. Ele usa o 100 no claro e o 900 no escuro.
 */
const GRAY_SOFT: Record<Mode, Step> = { light: 100, dark: 900 };
const supportStep = (color: SupportColor, tone: SupportTone, mode: Mode): Step =>
  color === "gray" && tone === "soft" ? GRAY_SOFT[mode] : SUPPORT_STEPS[mode][tone];

export type SupportName =
  | `bg-accent-${SupportColor}`
  | `bg-accent-${SupportColor}-${"soft" | "mid"}`
  | `fg-accent-${SupportColor}`
  | `fg-accent-${SupportColor}-strong`
  | "fg-on-accent";

/**
 * O nome do token de um tom de destaque. Os fundos começam com bg- (o cheio
 * não tem palavra de força: bg-accent-blue) e o que vai por cima, com fg-.
 */
export function supportName(color: SupportColor, tone: SupportTone): SupportName {
  switch (tone) {
    case "soft":
    case "mid":
      return `bg-accent-${color}-${tone}`;
    case "solid":
      return `bg-accent-${color}`;
    case "base":
      return `fg-accent-${color}`;
    case "strong":
      return `fg-accent-${color}-strong`;
    default: {
      const unknown: never = tone;
      throw new Error(`Tom de destaque desconhecido: ${String(unknown)}`);
    }
  }
}

export const SUPPORT_NAMES: SupportName[] = [
  ...SUPPORT_COLOR_NAMES.flatMap((color) => SUPPORT_TONES.map((tone) => supportName(color, tone))),
  "fg-on-accent",
];

/** As séries de um gráfico, na ordem: as 8 primeiras cores de destaque, no tom base. */
export const CHART_NAMES = [
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
  "chart-6",
  "chart-7",
  "chart-8",
] as const;
export type ChartName = (typeof CHART_NAMES)[number];
export const CHART_COLORS: Record<ChartName, SupportColor> = {
  "chart-1": "sky",
  "chart-2": "peach",
  "chart-3": "aqua",
  "chart-4": "fuchsia",
  "chart-5": "yellow",
  "chart-6": "indigo",
  "chart-7": "green",
  "chart-8": "rose",
};

/** O mapa das cores de destaque e dos gráficos num modo (entra no STANDARD_MAP). */
function supportMap(mode: Mode): Record<SupportName | ChartName, string> {
  const entries = [
    ...SUPPORT_COLOR_NAMES.flatMap((color) =>
      SUPPORT_TONES.map((tone) => [
        supportName(color, tone),
        `${SUPPORT_COLORS[color].palette}.${supportStep(color, tone, mode)}`,
      ]),
    ),
    // no claro o cheio leva texto branco; no escuro, a cor do fundo da página
    ["fg-on-accent", mode === "light" ? "neutral.0" : "neutral.950"],
    ...CHART_NAMES.map((name) => [name, `=${supportName(CHART_COLORS[name], "base")}`]),
  ];
  // Object.fromEntries devolve chaves `string`; a lista acima cobre todos os
  // nomes (o teste "resolve todas as cores" confere em todas as marcas)
  return Object.fromEntries(entries) as Record<SupportName | ChartName, string>;
}

const TONE_DESCRIPTIONS: Record<SupportTone, { pt: string; en: string }> = {
  soft: { pt: "fundo de área", en: "area background" },
  mid: { pt: "etiqueta e círculo", en: "tag and circle" },
  base: { pt: "forma e gráfico, nunca texto", en: "shape and chart, never text" },
  strong: { pt: "texto e ícone", en: "text and icon" },
  solid: { pt: "fundo cheio", en: "solid fill" },
};

function supportDescriptions(): Record<SupportName | ChartName, { pt: string; en: string }> {
  const entries = [
    ...SUPPORT_COLOR_NAMES.flatMap((color) =>
      SUPPORT_TONES.map((tone) => {
        const { pt, en } = SUPPORT_COLORS[color];
        const what = TONE_DESCRIPTIONS[tone];
        return [
          supportName(color, tone),
          { pt: `destaque ${pt}: ${what.pt}`, en: `${en} accent: ${what.en}` },
        ];
      }),
    ),
    [
      "fg-on-accent",
      { pt: "texto sobre o fundo cheio de destaque", en: "text on a solid accent fill" },
    ],
    ...CHART_NAMES.map((name, i) => {
      const { pt, en } = SUPPORT_COLORS[CHART_COLORS[name]];
      return [
        name,
        { pt: `gráfico, série ${i + 1} (${pt})`, en: `chart, series ${i + 1} (${en})` },
      ];
    }),
  ];
  // mesmo motivo do supportMap: Object.fromEntries não guarda os nomes no tipo
  return Object.fromEntries(entries) as Record<SupportName | ChartName, { pt: string; en: string }>;
}

export type SemanticName =
  | (typeof REQUIRED)[number]
  | (typeof OPTIONAL)[number]
  | SupportName
  | ChartName;
export const SEMANTIC_NAMES: SemanticName[] = [
  ...REQUIRED,
  ...OPTIONAL,
  ...SUPPORT_NAMES,
  ...CHART_NAMES,
];
/** O texto é o nome de uma cor do contrato? (confere antes de virar SemanticName) */
export const isSemanticName = (name: string): name is SemanticName =>
  SEMANTIC_NAMES.some((semantic) => semantic === name);

export type SemanticMap = Record<SemanticName, string>;

/** O mapa padrão: o mesmo para todas as marcas. */
export const STANDARD_MAP: Record<Mode, SemanticMap> = {
  light: {
    "bg-page": "neutral.50",
    "bg-soft": "neutral.100",
    "bg-surface": "neutral.0",
    "bg-surface-soft": "neutral.100",
    "fg-strong": "neutral.900",
    "fg-mid": "neutral.700",
    "fg-soft": "neutral.600",
    "border-soft": "neutral.900/12",
    "border-mid": "neutral.900/28",
    "fg-brand-strong": "accent.700",
    "fg-brand-strong-hover": "accent.800",
    "fg-on-brand-strong": "neutral.50",
    "bg-brand-soft": "accent.700/10",
    "bg-brand": "=fg-brand-strong",
    "bg-brand-hover": "=fg-brand-strong-hover",
    "fg-on-brand": "=fg-on-brand-strong",
    "bg-brand-tertiary": "=bg-brand-soft",
    "brand-secondary": "accent2.600",
    "bg-glow": "accent.300",
    "border-focus": "accent.700",
    "fg-success": "success.600",
    "fg-warning": "warning.600",
    "fg-danger": "danger.600",
    "bg-danger": "danger.700",
    "bg-danger-hover": "danger.800",
    "fg-on-danger": "neutral.0",
    "border-strong": "=fg-soft",
    "bg-skeleton": "=border-mid",
    dots: "=border-mid",
    // o grafite do celular: um tom fixo da biblioteca, o mesmo em toda marca
    // (antes escrito à mão, oklch(0.17 0.01 285); decisão de 2026-12-11)
    device: "violet-gray.950",
    "device-edge": "neutral.0/22",
    "gradient-via": "=fg-brand-strong",
    "gradient-to": "=fg-brand-strong",
    "fg-info": "blue.600",
    "bg-band": "=bg-soft",
    "bg-brand-mid": "=bg-brand-soft",
    "fg-brand": "=bg-brand",
    "brand-secondary-strong": "=brand-secondary",
    "bg-track": "neutral.500",
    "bg-selected": "=bg-brand",
    "bg-selected-hover": "=bg-brand-hover",
    "fg-on-selected": "=fg-on-brand",
    "bg-brand-strong": "=fg-brand-strong",
    "border-brand": "=bg-brand",
    "border-brand-strong": "=fg-brand-strong",
    "bg-success-soft": "success.50",
    "bg-success-mid": "success.200",
    "fg-success-strong": "success.800",
    "bg-success": "success.700",
    "bg-warning-soft": "warning.50",
    "bg-warning-mid": "warning.200",
    "fg-warning-strong": "warning.800",
    "bg-warning": "warning.700",
    "bg-info-soft": "blue.50",
    "bg-info-mid": "blue.200",
    "fg-info-strong": "blue.800",
    "bg-info": "blue.700",
    "bg-danger-soft": "danger.50",
    "bg-danger-mid": "danger.200",
    "fg-danger-strong": "danger.800",
    "fg-on-success": "neutral.0",
    "fg-on-warning": "neutral.0",
    "fg-on-info": "neutral.0",
    "border-success": "=fg-success",
    "border-warning": "=fg-warning",
    "border-info": "=fg-info",
    "border-danger": "=fg-danger",
    ...supportMap("light"),
  },
  dark: {
    "bg-page": "neutral.950",
    "bg-soft": "neutral.900",
    "bg-surface": "neutral.900",
    "bg-surface-soft": "neutral.800",
    "fg-strong": "neutral.100",
    "fg-mid": "neutral.300",
    "fg-soft": "neutral.400",
    "border-soft": "neutral.0/10",
    "border-mid": "neutral.0/22",
    "fg-brand-strong": "accent.400",
    "fg-brand-strong-hover": "accent.300",
    "fg-on-brand-strong": "neutral.950",
    // 12% (era 15%): medido sobre o cartão, e não só sobre a página, o texto
    // de legenda (fg-soft) ficava em 6:1 a 15%; a 12% volta a passar de
    // 7:1 em toda marca (auditoria de 2026-12-01)
    "bg-brand-soft": "accent.400/12",
    "bg-brand": "=fg-brand-strong",
    "bg-brand-hover": "=fg-brand-strong-hover",
    "fg-on-brand": "=fg-on-brand-strong",
    "bg-brand-tertiary": "=bg-brand-soft",
    "brand-secondary": "accent2.400",
    "bg-glow": "accent.500",
    "border-focus": "accent.300",
    "fg-success": "success.300",
    "fg-warning": "warning.300",
    "fg-danger": "danger.400",
    "bg-danger": "danger.400",
    "bg-danger-hover": "danger.300",
    "fg-on-danger": "neutral.950",
    "border-strong": "=fg-soft",
    "bg-skeleton": "=border-mid",
    dots: "=border-mid",
    device: "violet-gray.950",
    "device-edge": "neutral.0/22",
    "gradient-via": "=fg-brand-strong",
    "gradient-to": "=fg-brand-strong",
    "fg-info": "blue.300",
    "bg-band": "=bg-soft",
    "bg-brand-mid": "=bg-brand-soft",
    "fg-brand": "=bg-brand",
    "brand-secondary-strong": "=brand-secondary",
    "bg-track": "neutral.500",
    "bg-selected": "=bg-brand",
    "bg-selected-hover": "=bg-brand-hover",
    "fg-on-selected": "=fg-on-brand",
    "bg-brand-strong": "=fg-brand-strong",
    "border-brand": "=bg-brand",
    "border-brand-strong": "=fg-brand-strong",
    "bg-success-soft": "success.950",
    "bg-success-mid": "success.800",
    "fg-success-strong": "success.200",
    "bg-success": "success.400",
    "bg-warning-soft": "warning.950",
    "bg-warning-mid": "warning.800",
    "fg-warning-strong": "warning.200",
    "bg-warning": "warning.400",
    "bg-info-soft": "blue.950",
    "bg-info-mid": "blue.800",
    "fg-info-strong": "blue.200",
    "bg-info": "blue.400",
    "bg-danger-soft": "danger.950",
    "bg-danger-mid": "danger.800",
    "fg-danger-strong": "danger.200",
    "fg-on-success": "neutral.950",
    "fg-on-warning": "neutral.950",
    "fg-on-info": "neutral.950",
    "border-success": "=fg-success",
    "border-warning": "=fg-warning",
    "border-info": "=fg-info",
    "border-danger": "=fg-danger",
    ...supportMap("dark"),
  },
};

/** Para que serve cada papel (vai para a documentação e o JSON). */
export const SEMANTIC_DESCRIPTIONS: Record<SemanticName, { pt: string; en: string }> = {
  "bg-page": { pt: "fundo da página", en: "page background" },
  "bg-soft": { pt: "fundo suave, de seção", en: "soft background, for sections" },
  "bg-surface": { pt: "cartões e campos", en: "cards and fields" },
  "bg-surface-soft": {
    pt: "superfície suave, item em foco",
    en: "soft surface, hovered item",
  },
  "fg-strong": { pt: "texto principal", en: "main text" },
  "fg-mid": { pt: "texto secundário", en: "secondary text" },
  "fg-soft": { pt: "legendas e dicas", en: "captions and hints" },
  "border-soft": { pt: "divisórias", en: "dividers" },
  "border-mid": { pt: "contornos visíveis", en: "visible outlines" },
  "fg-brand-strong": {
    pt: "cor da marca no tom forte: links e texto",
    en: "brand color, strong shade: links and text",
  },
  "fg-brand-strong-hover": {
    pt: "tom forte da marca ao passar o mouse",
    en: "strong brand shade on hover",
  },
  "fg-on-brand-strong": {
    pt: "texto sobre o tom forte da marca",
    en: "text on the strong brand shade",
  },
  "bg-brand-soft": { pt: "fundo suave da marca", en: "soft brand background" },
  "bg-brand": { pt: "cor da marca (botão principal)", en: "brand color (primary button)" },
  "bg-brand-hover": { pt: "cor da marca ao passar o mouse", en: "brand color on hover" },
  "fg-on-brand": { pt: "texto sobre a cor da marca", en: "text on brand color" },
  "bg-brand-tertiary": {
    pt: "terceira cor: realce de selos e marcações",
    en: "third color: badge and mark highlight",
  },
  "brand-secondary": {
    pt: "segunda cor, para formas (nunca texto)",
    en: "second color, for shapes (never text)",
  },
  "bg-glow": { pt: "brilho decorativo (nunca texto)", en: "decorative glow (never text)" },
  "border-focus": { pt: "contorno de foco", en: "focus ring" },
  "fg-success": { pt: "sucesso: ícone e barra", en: "success: icon and bar" },
  "fg-warning": { pt: "aviso: ícone e barra", en: "warning: icon and bar" },
  "fg-danger": { pt: "erro: ícone e barra", en: "error: icon and bar" },
  "bg-danger": {
    pt: "erro: fundo cheio (botão de perigo), com fg-on-danger",
    en: "error: solid fill (danger button), with fg-on-danger",
  },
  "bg-danger-hover": { pt: "botão de perigo ao passar o mouse", en: "danger button on hover" },
  "fg-on-danger": {
    pt: "texto sobre o fundo cheio de erro",
    en: "text on the solid error fill",
  },
  "border-strong": { pt: "contorno de campo", en: "field outline" },
  "bg-skeleton": { pt: "bloco do esqueleto de carregamento", en: "loading skeleton block" },
  dots: { pt: "pontinhos do fundo", en: "background dots" },
  device: { pt: "corpo do celular da moldura", en: "body of the frame's phone" },
  "device-edge": { pt: "contorno do celular da moldura", en: "outline of the frame's phone" },
  "gradient-via": { pt: "meio do gradiente", en: "gradient middle" },
  "gradient-to": { pt: "fim do gradiente", en: "gradient end" },
  "fg-info": { pt: "informação (azul): ícone e barra", en: "information (blue): icon and bar" },
  "bg-band": {
    pt: "faixa de destaque com texto por cima",
    en: "highlighted band with text on top",
  },
  "bg-brand-mid": {
    pt: "fundo de etiqueta na cor da marca",
    en: "brand-colored tag background",
  },
  "fg-brand": {
    pt: "cor da marca como texto: título grande e ícone (3:1)",
    en: "brand color as text: large heading and icon (3:1)",
  },
  "brand-secondary-strong": {
    pt: "segunda cor num controle (3:1)",
    en: "second color on a control (3:1)",
  },
  "bg-track": {
    pt: "trilha vazia de um controle (3:1)",
    en: "empty track of a control (3:1)",
  },
  "bg-selected": {
    pt: "controle escolhido, como o chip ligado (3:1)",
    en: "selected control, like a chip that is on (3:1)",
  },
  "bg-selected-hover": {
    pt: "controle escolhido ao passar o mouse",
    en: "selected control on hover",
  },
  "fg-on-selected": {
    pt: "texto e sinal sobre o controle escolhido",
    en: "text and mark on the selected control",
  },
  "bg-brand-strong": {
    pt: "tom forte da marca como fundo, com fg-on-brand-strong",
    en: "strong brand shade as a fill, with fg-on-brand-strong",
  },
  "border-brand": { pt: "borda na cor da marca", en: "brand-colored border" },
  "border-brand-strong": {
    pt: "borda no tom forte da marca",
    en: "border in the strong brand shade",
  },
  "bg-success-soft": { pt: "sucesso: fundo de área", en: "success: area background" },
  "bg-success-mid": {
    pt: "sucesso: etiqueta, com texto fg-strong",
    en: "success: tag, with fg-strong text",
  },
  "fg-success-strong": { pt: "sucesso: texto e ícone", en: "success: text and icon" },
  "bg-success": {
    pt: "sucesso: fundo cheio, com fg-on-success",
    en: "success: solid fill, with fg-on-success",
  },
  "bg-warning-soft": { pt: "aviso: fundo de área", en: "warning: area background" },
  "bg-warning-mid": {
    pt: "aviso: etiqueta, com texto fg-strong",
    en: "warning: tag, with fg-strong text",
  },
  "fg-warning-strong": { pt: "aviso: texto e ícone", en: "warning: text and icon" },
  "bg-warning": {
    pt: "aviso: fundo cheio, com fg-on-warning",
    en: "warning: solid fill, with fg-on-warning",
  },
  "bg-info-soft": { pt: "informação: fundo de área", en: "information: area background" },
  "bg-info-mid": {
    pt: "informação: etiqueta, com texto fg-strong",
    en: "information: tag, with fg-strong text",
  },
  "fg-info-strong": { pt: "informação: texto e ícone", en: "information: text and icon" },
  "bg-info": {
    pt: "informação: fundo cheio, com fg-on-info",
    en: "information: solid fill, with fg-on-info",
  },
  "bg-danger-soft": { pt: "erro: fundo de área", en: "error: area background" },
  "bg-danger-mid": {
    pt: "erro: etiqueta, com texto fg-strong",
    en: "error: tag, with fg-strong text",
  },
  "fg-danger-strong": { pt: "erro: texto e ícone", en: "error: text and icon" },
  "fg-on-success": {
    pt: "texto sobre o fundo cheio de sucesso",
    en: "text on the solid success fill",
  },
  "border-success": { pt: "borda de sucesso", en: "success border" },
  "fg-on-warning": {
    pt: "texto sobre o fundo cheio de aviso",
    en: "text on the solid warning fill",
  },
  "border-warning": { pt: "borda de aviso", en: "warning border" },
  "fg-on-info": {
    pt: "texto sobre o fundo cheio de informação",
    en: "text on the solid information fill",
  },
  "border-info": { pt: "borda de informação", en: "information border" },
  "border-danger": { pt: "borda de erro", en: "error border" },
  ...supportDescriptions(),
};
