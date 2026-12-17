import { CONTROL_BACKGROUNDS, type PairColor } from "../tokens/contrast";

/**
 * QUEM USA CADA PAR DE CONTRASTE (o mapa de uso)
 *
 * A lista de pares (PAIRS, em tokens/contrast.ts) continua escrita à mão. Este
 * mapa diz quem usa cada par: quem pinta a cor, o trecho do código que prova,
 * e os fundos em que ela pode ficar. O fundo é decisão de design (um selo pode
 * estar no cartão ou na faixa), por isso é escrito à mão e não lido das
 * classes. O teste contrast-gaps.test.ts cruza o mapa com a lista:
 *   - todo par da lista tem pelo menos um dono aqui. Par sem dono é par
 *     morto: sai da lista ou ganha um dono;
 *   - todo par que um dono declara está na lista: um uso novo sem par falha;
 *   - o trecho citado existe no arquivo, para o mapa não envelhecer calado.
 * A ideia vem do relatório de pesquisa c-cores-e-contraste.md, problema 3 (o
 * Primer escreve o uso no token, o Material põe o par no papel). O código é
 * nosso. Fica fora do pacote do npm (pasta de testes).
 *
 * Uma classe de componente (bg-control-selected, bg-button-primary) chega ao
 * papel pelo components.css; quando ajuda, a prova cita a linha de lá.
 */
export type PairUse = {
  /** Quem pinta, em palavras simples. */
  who: string;
  /** As provas: o arquivo (a partir de src/) e um trecho que está nele. */
  proof: [file: string, snippet: string][];
  /** As cores que ficam por cima... */
  colors: PairColor[];
  /** ...e os fundos onde elas podem ficar. */
  on: PairColor[];
  /**
   * Nenhum componente do pacote usa: é uma classe pública do tema (text-*,
   * bg-*), para quem instala o pacote. A prova é o registro dela no @theme.
   */
  public?: true;
};

/** A prova de uma classe pública: o registro de cada cor no @theme. */
const registered = (...names: PairColor[]): PairUse["proof"] =>
  names.map((name) => ["styles/index.css", `--color-${name}:`]);

/** Os fundos que recebem controle (a página, a seção, o cartão, a faixa, o realce). */
const CONTROL_ON: PairColor[] = CONTROL_BACKGROUNDS.map(([background]) => background);

/** As classes públicas de um estado (informação, sucesso, aviso). */
const statusUses = (tone: "info" | "success" | "warning"): PairUse[] => [
  {
    who: `texto e fundo de ${tone} (classes públicas)`,
    proof: registered(`fg-${tone}-strong`, `bg-${tone}-soft`, `bg-${tone}-mid`),
    colors: [`fg-${tone}-strong`],
    on: ["bg-page", "bg-surface", `bg-${tone}-soft`, `bg-${tone}-mid`],
    public: true,
  },
  {
    who: `texto comum sobre o fundo de ${tone} (classes públicas)`,
    proof: registered(`bg-${tone}-soft`, `bg-${tone}-mid`),
    colors: ["fg-strong"],
    on: [`bg-${tone}-soft`, `bg-${tone}-mid`],
    public: true,
  },
  {
    who: `ícone de ${tone} (classe pública)`,
    proof: registered(`fg-${tone}`, `bg-${tone}-soft`),
    colors: [`fg-${tone}`],
    on: ["bg-page", "bg-surface", `bg-${tone}-soft`],
    public: true,
  },
  {
    who: `texto sobre o cheio de ${tone} (classes públicas)`,
    proof: registered(`fg-on-${tone}`, `bg-${tone}`),
    colors: [`fg-on-${tone}`],
    on: [`bg-${tone}`],
    public: true,
  },
];

export const PAIR_USES: PairUse[] = [
  // A PÁGINA E O TEXTO
  {
    who: "a página (estilo de base)",
    proof: [
      ["styles/index.css", "background-color: var(--ds-color-bg-page);"],
      ["styles/index.css", "color: var(--ds-color-fg-strong);"],
    ],
    colors: ["fg-strong"],
    on: ["bg-page"],
  },
  {
    who: "Text e Heading: texto principal, secundário e legenda",
    proof: [
      ["components/typography.tsx", 'default: "text-fg-strong"'],
      ["components/typography.tsx", 'muted: "text-fg-mid"'],
      ["components/typography.tsx", 'subtle: "text-fg-soft"'],
    ],
    colors: ["fg-strong", "fg-mid", "fg-soft"],
    on: ["bg-page", "bg-soft", "bg-surface"],
  },
  {
    who: "Container na seção e na faixa",
    proof: [
      ["components/container.tsx", 'subtle: "bg-soft"'],
      ["components/container.tsx", 'band: "bg-band"'],
    ],
    colors: ["fg-strong", "fg-mid"],
    on: ["bg-soft", "bg-band"],
  },
  {
    who: 'Heading na cor da marca (tone="brand", letra grande)',
    proof: [["components/typography.tsx", 'brand: "text-fg-brand"']],
    colors: ["fg-brand"],
    on: ["bg-page", "bg-soft", "bg-surface"],
  },

  // OS CONTROLES, EM TODO FUNDO QUE RECEBE CONTROLE
  {
    who: "link: Link com o mouse em cima e Heading accent",
    proof: [
      ["components/link.tsx", "hover:text-fg-brand-strong"],
      ["components/typography.tsx", 'accent: "text-fg-brand-strong"'],
    ],
    colors: ["fg-brand-strong"],
    on: CONTROL_ON,
  },
  {
    who: "contorno de foco de todo controle (por fora, sobre o fundo de baixo)",
    proof: [
      ["styles/index.css", "outline: var(--ds-focus-width) solid var(--ds-color-border-focus);"],
    ],
    colors: ["border-focus"],
    on: CONTROL_ON,
  },
  {
    who: "contorno de campo: Input, Checkbox, Switch, Calendar",
    proof: [
      ["components/field.tsx", "border-strong relative h-7 w-12"],
      ["components/checkbox.tsx", "peer border-strong absolute inset-0"],
      [
        "components/calendar.tsx",
        "border-strong flex items-center justify-center rounded-pill border",
      ],
    ],
    colors: ["border-strong"],
    on: CONTROL_ON,
  },
  {
    who: "erro: a barra da mensagem do campo e a do Alert",
    proof: [
      ["components/field-parts.tsx", "border-l-thick border-danger"],
      ["components/alert.tsx", 'danger: "border-danger"'],
    ],
    colors: ["fg-danger"],
    on: CONTROL_ON,
  },
  {
    who: "Slider: trilha vazia, parte cheia e alça na cor de apoio",
    proof: [
      ["components/slider.tsx", "bg-track"],
      ["components/slider.tsx", 'default: "bg-control-selected"'],
      ["components/slider.tsx", '"accent-2": "bg-brand-secondary-strong"'],
      ["styles/components.css", "--ds-control-selected-bg: var(--ds-color-bg-selected);"],
    ],
    colors: ["bg-track", "bg-selected", "brand-secondary-strong"],
    on: CONTROL_ON,
  },
  {
    who: "Checkbox, Switch e ToggleButton ligados, com e sem o mouse em cima",
    proof: [
      ["components/checkbox.tsx", "checked:bg-control-selected"],
      ["components/toggle-button.tsx", "aria-pressed:bg-control-selected"],
      ["components/toggle-button.tsx", "aria-pressed:hover:bg-control-selected-hover"],
      ["components/checkbox.tsx", "checked:hover:bg-control-selected-hover"],
      ["components/field.tsx", "checked:hover:bg-control-selected-hover"],
      [
        "styles/components.css",
        "--ds-control-selected-bg-hover: var(--ds-color-bg-selected-hover);",
      ],
    ],
    colors: ["bg-selected", "bg-selected-hover"],
    on: CONTROL_ON,
  },
  {
    who: "o sinal sobre o escolhido: Checkbox, Switch, ToggleButton ligado, página atual da Pagination",
    proof: [
      ["components/checkbox.tsx", "text-control-selected-fg"],
      ["components/toggle-button.tsx", "aria-pressed:text-control-selected-fg"],
      ["components/pagination.tsx", "bg-control-selected font-semibold text-control-selected-fg"],
      ["styles/components.css", "--ds-control-selected-fg: var(--ds-color-fg-on-selected);"],
    ],
    colors: ["fg-on-selected"],
    on: ["bg-selected", "bg-selected-hover"],
  },
  {
    who: "Progress: a barra sobre a trilha",
    proof: [
      ["components/progress-styles.ts", "border-strong bg-soft relative w-full"],
      ["components/progress-styles.ts", 'accent: "bg-brand-strong"'],
      ["components/progress-styles.ts", 'success: "bg-fg-success"'],
      ["components/progress-styles.ts", 'danger: "bg-fg-danger"'],
    ],
    colors: ["fg-brand-strong", "fg-success", "fg-danger"],
    on: ["bg-soft"],
  },

  // SUPERFÍCIE ELEVADA E O QUE ESTÁ APERTADO
  {
    who: "Tabs: aba com o mouse em cima e apertada (contorno de foco por dentro)",
    proof: [
      ["components/tabs.tsx", "whitespace-nowrap text-fg-mid"],
      [
        "components/tabs.tsx",
        "active:bg-surface-soft transition-colors duration-fast hover:text-fg-strong",
      ],
      ["components/tabs.tsx", "focus-ring-inset"],
    ],
    colors: ["fg-strong", "fg-mid", "border-focus"],
    on: ["bg-surface-soft"],
  },
  {
    who: "Pagination: página com o mouse em cima e apertada",
    proof: [
      [
        "components/pagination.tsx",
        "hover:bg-surface-soft active:bg-brand-soft text-fg-mid hover:text-fg-strong",
      ],
    ],
    colors: ["fg-strong", "fg-mid"],
    on: ["bg-surface-soft", "bg-brand-soft"],
  },
  {
    who: "Calendar: dia com o mouse em cima, do mês e de fora dele",
    proof: [
      ["components/calendar.tsx", "hover:bg-surface-soft"],
      ["components/calendar.tsx", "[&>button]:text-fg-soft"],
    ],
    colors: ["fg-strong", "fg-soft"],
    on: ["bg-surface-soft"],
  },
  {
    who: "Table: cabeçalho que ordena (seta, contorno de foco por dentro)",
    proof: [
      ["components/table.tsx", "hover:bg-surface-soft active:bg-brand-soft"],
      ["components/table.tsx", '"text-fg-soft" : "text-fg-brand-strong"'],
      ["components/table.tsx", "focus-ring-inset"],
    ],
    colors: ["fg-soft", "fg-brand-strong", "border-focus"],
    on: ["bg-surface-soft", "bg-brand-soft"],
  },

  // O FUNDO SUAVE DO DESTAQUE
  {
    who: "Badge accent, Avatar com iniciais e Link apertado",
    proof: [
      ["components/badge.tsx", "bg-brand-soft border border-transparent text-fg-strong"],
      ["components/avatar-styles.ts", "bg-brand-soft font-semibold text-fg-strong"],
      ["components/link.tsx", "active:bg-brand-soft active:text-fg-strong"],
    ],
    colors: ["fg-strong"],
    on: ["bg-brand-soft"],
  },
  {
    who: "FileUpload com um arquivo arrastado por cima",
    proof: [
      [
        "components/file-upload-styles.ts",
        "data-dragging:bg-brand-soft data-dragging:border-solid data-dragging:border-brand-strong",
      ],
      ["components/file-upload.tsx", 'className="text-caption text-fg-mid"'],
    ],
    colors: ["fg-brand-strong", "fg-strong", "fg-mid"],
    on: ["bg-brand-soft"],
  },
  {
    who: "CodeField preenchido",
    proof: [["components/code-field.tsx", "bg-brand-soft border-brand-strong"]],
    colors: ["fg-brand-strong"],
    on: ["bg-brand-soft"],
  },

  // A ETIQUETA DE ESTADO (Badge color="success" e as outras três)
  {
    who: "Badge com cor de estado: o texto e o ícone sobre o fundo suave",
    proof: [
      [
        "components/badge.tsx",
        "bg-success-soft border-transparent text-fg-strong [&_svg]:text-fg-success",
      ],
      [
        "components/badge.tsx",
        "bg-warning-soft border-transparent text-fg-strong [&_svg]:text-fg-warning",
      ],
      [
        "components/badge.tsx",
        "bg-danger-soft border-transparent text-fg-strong [&_svg]:text-fg-danger",
      ],
      [
        "components/badge.tsx",
        "bg-info-soft border-transparent text-fg-strong [&_svg]:text-fg-info",
      ],
    ],
    colors: ["fg-strong"],
    on: ["bg-success-soft", "bg-warning-soft", "bg-danger-soft", "bg-info-soft"],
  },
  ...(["success", "warning", "danger", "info"] as const).map(
    (tone): PairUse => ({
      who: `Badge color="${tone}": o ícone na cor do estado`,
      proof: [["components/badge.tsx", `[&_svg]:text-fg-${tone}`]],
      colors: [`fg-${tone}`],
      on: [`bg-${tone}-soft`],
    }),
  ),

  // O REALCE E O FUNDO SUAVE DA MARCA
  {
    who: "Badge highlight",
    proof: [["components/badge.tsx", "bg-brand-tertiary border border-transparent text-fg-strong"]],
    colors: ["fg-strong"],
    on: ["bg-brand-tertiary"],
  },
  {
    who: "bloco com bg-brand-tertiary e texto secundário (o AdotaPet usa com texto e link)",
    proof: registered("bg-brand-tertiary", "fg-mid"),
    colors: ["fg-mid"],
    on: ["bg-brand-tertiary"],
    public: true,
  },
  {
    who: "BackLink na cor da marca, com o mouse em cima",
    proof: [
      ["components/back-link.tsx", "hover:bg-brand-mid"],
      ["components/back-link.tsx", "text-label-md text-fg-strong"],
    ],
    colors: ["fg-strong"],
    on: ["bg-brand-mid"],
  },

  // TEXTO SOBRE UMA COR CHEIA
  {
    who: "SkipLink, a seta do BackLink e o texto selecionado",
    proof: [
      ["components/skip-link.tsx", "focus:bg-brand-strong"],
      ["components/skip-link.tsx", "focus:text-fg-on-brand-strong"],
      ["components/back-link.tsx", "bg-brand-strong text-fg-on-brand-strong"],
      ["styles/index.css", "color: var(--ds-color-fg-on-brand-strong);"],
    ],
    colors: ["fg-on-brand-strong"],
    on: ["fg-brand-strong"],
  },
  {
    who: "Button primary, com e sem o mouse em cima",
    proof: [
      [
        "components/button-styles.ts",
        "bg-button-primary text-button-primary-fg hover:bg-button-primary-hover",
      ],
      ["styles/components.css", "--ds-button-primary-bg: var(--ds-color-bg-brand);"],
      ["styles/components.css", "--ds-button-primary-bg-hover: var(--ds-color-bg-brand-hover);"],
      ["styles/components.css", "--ds-button-primary-fg: var(--ds-color-fg-on-brand);"],
    ],
    colors: ["fg-on-brand"],
    on: ["bg-brand", "bg-brand-hover"],
  },
  {
    who: "Button ghost parado: o texto e o ícone no cinza do meio",
    proof: [
      ["components/button-styles.ts", 'ghost: "text-button-quiet-fg'],
      ["styles/components.css", "--ds-button-quiet-fg: var(--ds-color-fg-mid);"],
    ],
    colors: ["fg-mid"],
    on: ["bg-page", "bg-surface"],
  },
  {
    who: "Button danger: o texto",
    proof: [
      [
        "components/button-styles.ts",
        "bg-button-danger text-button-danger-fg hover:bg-button-danger-hover",
      ],
      ["styles/components.css", "--ds-button-danger-bg: var(--ds-color-bg-danger);"],
      ["styles/components.css", "--ds-button-danger-bg-hover: var(--ds-color-bg-danger-hover);"],
      ["styles/components.css", "--ds-button-danger-fg: var(--ds-color-fg-on-danger);"],
    ],
    colors: ["fg-on-danger"],
    on: ["bg-danger", "bg-danger-hover"],
  },
  {
    who: "Button danger: a forma contra a página e o cartão",
    proof: [["components/button-styles.ts", "bg-button-danger"]],
    colors: ["bg-danger"],
    on: ["bg-page", "bg-surface"],
  },
  {
    who: "texto em gradiente (classe text-gradient, títulos grandes)",
    proof: [
      ["styles/index.css", "@utility text-gradient"],
      ["styles/index.css", "var(--ds-color-gradient-via),"],
    ],
    colors: ["gradient-via", "gradient-to"],
    on: ["bg-page"],
  },
  {
    who: "fundo em gradiente (classe bg-gradient, botões de contato)",
    proof: [["styles/index.css", "@utility bg-gradient"]],
    colors: ["fg-on-brand-strong"],
    on: ["gradient-via", "gradient-to"],
  },

  // O ITEM DAS LISTAS (Select, Autocomplete, Menu, Combobox)
  {
    who: "item das listas em destaque e apertado (contorno de foco por dentro)",
    proof: [
      ["components/overlay-parts.tsx", "rounded-md px-3 text-body-md text-fg-strong"],
      [
        "components/overlay-parts.tsx",
        "data-highlighted:bg-list-item-highlight data-highlighted:focus-ring-on-inset",
      ],
      ["components/overlay-parts.tsx", "data-highlighted:active:bg-list-item-pressed"],
    ],
    colors: ["fg-strong", "border-focus"],
    on: ["list-item-highlight", "list-item-pressed"],
  },
  {
    who: "sinal de escolhido no item do Select",
    proof: [["components/select.tsx", "shrink-0 text-control-selected"]],
    colors: ["bg-selected"],
    on: ["list-item-highlight", "list-item-pressed"],
  },

  // AVISOS E ESTADOS
  {
    who: "Alert: fundo da seção, texto, ícone e barra",
    proof: [
      ["components/alert.tsx", "border-l-bar bg-soft flex gap-3 rounded-md p-4 text-fg-strong"],
      ["components/alert.tsx", 'info: "text-fg-info"'],
      ["components/alert.tsx", 'success: "text-fg-success"'],
      ["components/alert.tsx", 'warning: "text-fg-warning"'],
    ],
    colors: ["fg-strong", "fg-info", "fg-success", "fg-warning", "fg-danger"],
    on: ["bg-soft"],
  },
  {
    who: "Toast de sucesso: o ícone no círculo cheio",
    proof: [["components/toast.tsx", "bg-success text-fg-on-success"]],
    colors: ["fg-on-success"],
    on: ["bg-success"],
  },
  {
    who: "Skeleton",
    proof: [["components/skeleton.tsx", "bg-skeleton"]],
    colors: ["bg-skeleton"],
    on: ["bg-page", "bg-surface"],
  },
  ...statusUses("info"),
  ...statusUses("success"),
  ...statusUses("warning"),
  {
    who: "texto e fundo de erro (classes públicas)",
    proof: registered("fg-danger-strong", "bg-danger-soft", "bg-danger-mid"),
    colors: ["fg-danger-strong"],
    on: ["bg-page", "bg-surface", "bg-danger-soft", "bg-danger-mid"],
    public: true,
  },
  {
    who: "texto comum e ícone sobre o fundo de erro (classes públicas)",
    proof: registered("fg-danger", "bg-danger-soft", "bg-danger-mid"),
    colors: ["fg-strong", "fg-danger"],
    on: ["bg-danger-soft"],
    public: true,
  },
  {
    who: "texto comum sobre a etiqueta de erro (classe pública)",
    proof: registered("bg-danger-mid"),
    colors: ["fg-strong"],
    on: ["bg-danger-mid"],
    public: true,
  },
];
