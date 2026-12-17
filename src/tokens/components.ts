import type { SemanticName } from "./semantic.ts";

/**
 * CAMADA DE COMPONENTE
 * Tokens de um componente só (o fundo do botão principal, o canto do campo…).
 * Por padrão cada um aponta para um papel semântico ou um token base, então
 * nada muda de aparência. Uma marca pode trocar um deles sem mexer no resto:
 * por exemplo, deixar só os campos mais redondos com `--ds-field-radius`.
 *
 * Ficam em `:root, [data-theme]`: assim acompanham a troca de marca e de modo.
 * Componentes usam estes tokens pelas classes ligadas em styles/index.css
 * (bg-button-primary, rounded-field…), nunca escrevendo o valor à mão.
 */
export type ComponentToken = {
  /** Nome sem o prefixo: "button-primary-bg" vira --ds-button-primary-bg. */
  name: string;
  /**
   * Valor padrão: um papel semântico, um token base ou uma medida. Uma
   * primitiva só quando a cor é a mesma em toda marca e modo (a estrela do
   * Rating, na paleta gold).
   */
  value: string;
  /** O tipo do formato W3C (DTCG): cor, medida, sombra, tempo ou número puro. */
  type: "color" | "dimension" | "shadow" | "duration" | "number";
  pt: string;
  en: string;
  /**
   * Token que já existia em styles/tokens.css: só documentado aqui (não é
   * gerado de novo). Um teste confere que o valor bate com o de lá.
   */
  external?: true | undefined;
  /**
   * O valor escrito no CSS, quando é outro: a ponte com um nome antigo, que
   * leva ao mesmo valor documentado em `value`.
   */
  cssValue?: string | undefined;
};

export type ComponentTokenGroup = {
  /** Componentes que usam o grupo (o primeiro dá o nome). */
  components: string[];
  /** Páginas da documentação que mostram o grupo (seção "Tokens do componente"). */
  docs: string[];
  tokens: ComponentToken[];
};

const color = (name: string, role: SemanticName, pt: string, en: string): ComponentToken => ({
  name,
  value: `var(--ds-color-${role})`,
  type: "color",
  pt,
  en,
});

/**
 * As distâncias de todo flutuante (menu, lista, dica, seletor), em px: a
 * Base UI pede um número, e não uma variável de CSS. Moram aqui, na fonte
 * única, e viram também os tokens overlay-offset e overlay-inset (antes eram
 * números escritos no componente, fora do JSON; revisão de 2026-12-02).
 */
/** Do que flutua até quem o abriu. */
export const overlayOffsetPx = 8;
/** O mínimo até a borda da tela: o mesmo espaço da janela e do aviso. */
export const overlayInsetPx = 16;

export const componentTokens: Record<string, ComponentTokenGroup> = {
  button: {
    components: ["Button", "ToggleButton"],
    docs: ["components/button", "components/pagination", "components/toggle-button"],
    tokens: [
      {
        name: "button-radius",
        value: "var(--ds-radius-pill)",
        // no CSS, a pílula chega pelo nome antigo, que ainda vale até a 1.0
        cssValue: "var(--ds-radius-button)",
        type: "dimension",
        pt: "canto do botão (e da paginação), pílula por padrão; uma marca pode trocar",
        en: "button (and pagination) corner, a pill by default; a brand can override it",
        external: true,
      },
      color(
        "button-primary-bg",
        "bg-brand",
        "fundo do botão principal",
        "primary button background",
      ),
      color(
        "button-primary-bg-hover",
        "bg-brand-hover",
        "fundo do botão principal ao passar o mouse",
        "primary button background on hover",
      ),
      color("button-primary-fg", "fg-on-brand", "texto do botão principal", "primary button text"),
      color(
        "button-secondary-border",
        "border-mid",
        "borda do botão de contorno (secondary)",
        "outline (secondary) button border",
      ),
      color(
        "button-secondary-border-hover",
        "fg-soft",
        "borda do botão de contorno ao passar o mouse",
        "outline button border on hover",
      ),
      color(
        "button-quiet-fg",
        "fg-mid",
        "texto e ícone do botão sem fundo (ghost), parado",
        "ghost button text and icon at rest",
      ),
      color(
        "button-quiet-bg-hover",
        "bg-surface-soft",
        "fundo dos botões de contorno e sem fundo (ghost) ao passar o mouse",
        "outline and ghost button background on hover",
      ),
      {
        // Usado pela classe on-image (botões sobre uma foto com véu escuro):
        // a cor da marca, transparente, no lugar de um bloco opaco por cima
        // da foto (pedido do Franklin, 2026-11-30)
        name: "button-on-image-bg-hover",
        value: "color-mix(in oklch, var(--ds-color-bg-brand) 50%, transparent)",
        type: "color",
        pt: "fundo dos botões de contorno e sem fundo ao passar o mouse, numa área on-image",
        en: "outline and ghost button background on hover, in an on-image area",
      },
      color(
        "button-danger-bg",
        "bg-danger",
        "fundo do botão de perigo",
        "danger button background",
      ),
      color(
        "button-danger-bg-hover",
        "bg-danger-hover",
        "fundo do botão de perigo ao passar o mouse",
        "danger button background on hover",
      ),
      color("button-danger-fg", "fg-on-danger", "texto do botão de perigo", "danger button text"),
      // O xs tem 36 px à vista, abaixo dos 44 px de toque do projeto. Por isso
      // o Button xs leva a classe target-area, que mantém 44 px de área de toque
      {
        name: "button-height-xs",
        value: "2.25rem",
        type: "dimension",
        pt: "altura mínima do botão extra pequeno (36 px); a área de toque continua com 44 px",
        en: "extra small button minimum height (36 px); the touch area stays at 44 px",
      },
      {
        name: "button-height-sm",
        value: "2.75rem",
        type: "dimension",
        pt: "altura mínima do botão pequeno (44 px)",
        en: "small button minimum height (44 px)",
      },
      {
        name: "button-height-md",
        value: "3rem",
        type: "dimension",
        pt: "altura mínima do botão médio (48 px)",
        en: "medium button minimum height (48 px)",
      },
      {
        name: "button-height-lg",
        value: "3.5rem",
        type: "dimension",
        pt: "altura mínima do botão grande (56 px)",
        en: "large button minimum height (56 px)",
      },
      // A folga dos lados fica em px de propósito (decisão do Franklin,
      // 2026-12-02): com a letra do navegador em 200%, o texto dobra e a
      // folga não, e o espaço que sobra vai para o texto. Em rem, a folga
      // dobrava junto e, num celular de 320 px, até "pets" quebrava no meio.
      {
        name: "button-padding-x-xs",
        value: "12px",
        type: "dimension",
        pt: "folga dos lados do botão extra pequeno; não cresce com a letra do navegador",
        en: "extra small button side padding; does not grow with the browser text size",
      },
      {
        name: "button-padding-x-sm",
        value: "16px",
        type: "dimension",
        pt: "folga dos lados do botão pequeno; não cresce com a letra do navegador",
        en: "small button side padding; does not grow with the browser text size",
      },
      {
        name: "button-padding-x-md",
        value: "24px",
        type: "dimension",
        pt: "folga dos lados do botão médio; não cresce com a letra do navegador",
        en: "medium button side padding; does not grow with the browser text size",
      },
      {
        name: "button-padding-x-lg",
        value: "32px",
        type: "dimension",
        pt: "folga dos lados do botão grande; não cresce com a letra do navegador",
        en: "large button side padding; does not grow with the browser text size",
      },
    ],
  },
  field: {
    components: [
      "Input",
      "Textarea",
      "TextField",
      "Select",
      "Autocomplete",
      "ColorField",
      "NumberField",
      "CodeField",
      "PasswordField",
    ],
    docs: [
      "components/text-field",
      "components/password-field",
      "components/autocomplete",
      "components/color-field",
      "components/number-field",
      "components/code-field",
    ],
    tokens: [
      color("field-bg", "bg-surface", "fundo da caixa do campo", "field box background"),
      color(
        "field-border",
        "border-strong",
        "contorno do campo (3:1 com o fundo)",
        "field outline (3:1 against the background)",
      ),
      color(
        "field-border-hover",
        "fg-strong",
        "contorno ao passar o mouse e com a lista aberta",
        "outline on hover and with the list open",
      ),
      color(
        "field-border-invalid",
        "fg-danger",
        "contorno do campo com erro",
        "outline of a field with an error",
      ),
      {
        name: "field-radius",
        value: "var(--ds-radius-md)",
        type: "dimension",
        pt: "canto da caixa do campo",
        en: "field box corner",
      },
      {
        name: "field-height",
        value: "3rem",
        type: "dimension",
        pt: "altura mínima do campo (48 px), o tamanho md de todos os campos",
        en: "field minimum height (48 px), the md size of every field",
      },
      {
        name: "field-height-lg",
        value: "4.5rem",
        type: "dimension",
        pt: "altura do campo grande (72 px), o tamanho lg do NumberField e do CodeField",
        en: "large field height (72 px), the lg size of NumberField and CodeField",
      },
      {
        name: "field-width-lg",
        value: "13rem",
        type: "dimension",
        pt: "largura da caixa do número grande (208 px), o tamanho lg do NumberField",
        en: "width of the large number box (208 px), the lg size of NumberField",
      },
    ],
  },
  control: {
    components: [
      "ToggleChip",
      "ToggleButton",
      "Checkbox",
      "Switch",
      "RadioGroup",
      "Pagination",
      "Stepper",
      "Carousel",
      "Slider",
      "Tabs",
      "Select",
      "BottomNavigation",
    ],
    docs: [
      "components/toggle-chip",
      "components/toggle-button",
      "components/text-field",
      "components/pagination",
      "components/stepper",
      "components/carousel",
      "components/slider",
      "components/tabs",
      "components/bottom-navigation",
    ],
    tokens: [
      color(
        "control-selected-bg",
        "bg-selected",
        "o escolhido: chip ligado, caixa marcada, página atual, passo feito, bolinha atual, destino aberto da barra de baixo",
        "the selected state: chip on, box checked, current page, done step, current dot, open destination of the bottom navigation",
      ),
      color(
        "control-selected-bg-hover",
        "bg-selected-hover",
        "o escolhido ao passar o mouse",
        "the selected state on hover",
      ),
      color(
        "control-selected-fg",
        "fg-on-selected",
        "texto e sinal sobre o escolhido (o visto da caixa e do chip, o número da página, o ícone do destino aberto)",
        "text and mark on the selected state (the checkbox and chip check mark, the page number, the open destination icon)",
      ),
    ],
  },
  card: {
    components: ["Card"],
    docs: ["components/card"],
    tokens: [
      color("card-bg", "bg-surface", "fundo do cartão", "card background"),
      color("card-border", "border-soft", "contorno do cartão", "card outline"),
      color(
        "card-border-hover",
        "border-mid",
        "contorno do cartão clicável ao passar o mouse",
        "clickable card outline on hover",
      ),
      {
        name: "card-radius",
        value: "var(--ds-radius-lg)",
        type: "dimension",
        pt: "canto padrão do cartão",
        en: "default card corner",
      },
      {
        name: "card-radius-xl",
        value: "var(--ds-radius-xl)",
        type: "dimension",
        pt: "canto do cartão grande (radius=xl)",
        en: "large card corner (radius=xl)",
      },
      {
        name: "card-radius-2xl",
        value: "var(--ds-radius-2xl)",
        type: "dimension",
        pt: "canto do cartão muito grande (radius=2xl)",
        en: "extra-large card corner (radius=2xl)",
      },
    ],
  },
  badge: {
    components: ["Badge"],
    docs: ["components/badge"],
    tokens: [
      {
        name: "badge-radius",
        value: "var(--ds-radius-pill)",
        type: "dimension",
        pt: "canto do selo",
        en: "badge corner",
      },
    ],
  },
  overlay: {
    components: [
      "Dialog",
      "Drawer",
      "Menu",
      "Select",
      "Autocomplete",
      "ColorField",
      "Toast",
      "Tooltip",
      "InfoTip",
    ],
    docs: [
      "components/dialog",
      "components/drawer",
      "components/menu",
      "components/toast",
      "components/autocomplete",
      "components/color-field",
      "components/tooltip",
      "components/info-tip",
      // o Select mora na página dos campos de formulário
      "components/text-field",
    ],
    tokens: [
      color(
        "overlay-bg",
        "bg-surface",
        "fundo do que abre por cima da página",
        "background of what opens over the page",
      ),
      color(
        "overlay-border",
        "border-soft",
        "contorno do que abre por cima",
        "outline of what opens over the page",
      ),
      {
        name: "list-item-highlight",
        value: "color-mix(in oklab, var(--ds-color-border-focus) 10%, var(--ds-overlay-bg))",
        type: "color",
        pt: "fundo do item em destaque nas listas (menu, select, autocomplete): a cor do contorno bem clarinha",
        en: "highlighted list item background (menu, select, autocomplete): a very light tone of the outline color",
      },
      {
        name: "list-item-pressed",
        value: "color-mix(in oklab, var(--ds-color-border-focus) 20%, var(--ds-overlay-bg))",
        type: "color",
        pt: "fundo do item da lista ao ser apertado",
        en: "list item background while pressed",
      },
      {
        name: "overlay-shadow",
        value: "var(--ds-shadow-lg)",
        type: "shadow",
        pt: "sombra do que abre por cima",
        en: "shadow of what opens over the page",
      },
      {
        name: "dialog-radius",
        value: "var(--ds-radius-xl)",
        type: "dimension",
        pt: "canto da janela e do painel lateral",
        en: "dialog and drawer corner",
      },
      {
        name: "popover-radius",
        value: "var(--ds-radius-lg)",
        type: "dimension",
        pt: "canto das listas e dos avisos (menu, select, toast)",
        en: "corner of lists and notices (menu, select, toast)",
      },
      {
        name: "dialog-width-sm",
        value: "24rem",
        type: "dimension",
        pt: "largura da janela pequena (size=sm): uma pergunta curta",
        en: "small dialog width (size=sm): a short question",
      },
      {
        name: "dialog-width-md",
        value: "32rem",
        type: "dimension",
        pt: "largura da janela média, o padrão (size=md)",
        en: "medium dialog width, the default (size=md)",
      },
      {
        name: "dialog-width-lg",
        value: "42rem",
        type: "dimension",
        pt: "largura da janela grande (size=lg): um formulário ou uma lista",
        en: "large dialog width (size=lg): a form or a list",
      },
      {
        name: "drawer-width-sm",
        value: "24rem",
        type: "dimension",
        pt: "largura do painel lateral pequeno",
        en: "small drawer width",
      },
      {
        name: "drawer-width-md",
        value: "28rem",
        type: "dimension",
        pt: "largura do painel lateral médio",
        en: "medium drawer width",
      },
      {
        name: "drawer-width-lg",
        value: "42rem",
        type: "dimension",
        pt: "largura do painel lateral grande",
        en: "large drawer width",
      },
      {
        name: "overlay-inset",
        value: `${overlayInsetPx / 16}rem`,
        type: "dimension",
        pt: "espaço entre o que abre por cima e a borda da tela (ou da área, com container), de cada lado (na janela e no aviso; no menu, na lista e na dica o componente lê o número da fonte, e trocar no CSS não muda)",
        en: "space between what opens on top and the screen edge (or the area's, with container), on each side (in dialogs and toasts; menus, lists and tooltips read the number from the source, so changing the CSS does not move them)",
      },
      {
        name: "overlay-offset",
        value: `${overlayOffsetPx / 16}rem`,
        type: "dimension",
        pt: "distância do menu, da lista e da dica até quem os abriu (o componente lê o número da fonte; trocar no CSS não muda)",
        en: "distance from a menu, list or tooltip to what opened it (the component reads the number from the source; changing the CSS does not move it)",
      },
      {
        name: "drawer-max-height",
        value: "85dvh",
        type: "dimension",
        pt: "altura máxima do painel que sobe de baixo, com a página ainda à vista em cima (dentro de uma área, com container, vale a faixa do drawer-gap)",
        en: "maximum height of the drawer that comes up from the bottom, with the page still in view above (inside an area, with container, the drawer-gap strip applies)",
        // dvh não tem tradução no formato W3C: mora no tokens.css (sai no JSON como só CSS)
        external: true,
      },
      {
        name: "drawer-gap",
        value: "3rem",
        type: "dimension",
        pt: "faixa da página que fica à vista ao lado do painel lateral (e em cima do painel de baixo, quando ele abre numa área), para tocar fora e fechar",
        en: "strip of the page left in view beside the side drawer (and above the bottom one, when it opens in an area), to tap outside and close",
      },
      {
        name: "menu-min-width",
        value: "12rem",
        type: "dimension",
        pt: "largura mínima do menu",
        en: "menu minimum width",
      },
      {
        name: "list-max-height",
        value: "22rem",
        type: "dimension",
        pt: "altura máxima de uma lista aberta (Menu, Select, Autocomplete); rola por dentro",
        en: "maximum height of an open list (Menu, Select, Autocomplete); scrolls inside",
      },
      {
        name: "color-picker-width",
        value: "18rem",
        type: "dimension",
        pt: "largura do seletor do campo de cor",
        en: "color field picker width",
      },
    ],
  },
  toast: {
    components: ["Toast"],
    docs: ["components/toast"],
    tokens: [
      {
        // Verde bem clarinho, que acompanha o modo: mistura o verde de
        // sucesso com o fundo dos avisos (pedido do Franklin, 2026-11-28:
        // "um verde bonito e fofo"). O texto continua fg-strong e fg-mid
        name: "toast-success-bg",
        value: "color-mix(in oklab, var(--ds-color-fg-success) 12%, var(--ds-overlay-bg))",
        type: "color",
        pt: "fundo do aviso de sucesso: o verde de sucesso bem clarinho",
        en: "success toast background: a very light success green",
      },
      {
        name: "toast-success-border",
        value: "color-mix(in oklab, var(--ds-color-fg-success) 40%, var(--ds-overlay-bg))",
        type: "color",
        pt: "contorno do aviso de sucesso",
        en: "success toast outline",
      },
      {
        name: "toast-width",
        value: "24rem",
        type: "dimension",
        pt: "largura dos avisos rápidos",
        en: "toast width",
      },
    ],
  },
  tooltip: {
    components: ["Tooltip", "InfoTip"],
    docs: ["components/tooltip", "components/info-tip"],
    tokens: [
      {
        name: "tooltip-width",
        value: "20rem",
        type: "dimension",
        pt: "largura máxima da dica",
        en: "tooltip maximum width",
      },
      {
        name: "info-tip-width",
        value: "15rem",
        type: "dimension",
        pt: "largura máxima do balão da dica que abre com o toque",
        en: "info tip bubble maximum width",
      },
      color(
        "tooltip-bg",
        "fg-strong",
        "fundo da dica (o inverso da página)",
        "tooltip background (the page inverted)",
      ),
      color("tooltip-fg", "bg-page", "texto da dica", "tooltip text"),
      {
        name: "tooltip-radius",
        value: "var(--ds-radius-md)",
        type: "dimension",
        pt: "canto da dica",
        en: "tooltip corner",
      },
    ],
  },
  "device-frame": {
    components: ["DeviceFrame"],
    docs: ["components/device-frame"],
    tokens: [
      {
        name: "device-radius",
        value: "2.75rem",
        type: "dimension",
        pt: "canto de fora da moldura de celular",
        en: "outer corner of the phone frame",
        external: true,
      },
      {
        name: "device-bezel",
        value: "0.625rem",
        type: "dimension",
        pt: "espessura da borda da moldura",
        en: "frame bezel thickness",
        external: true,
      },
      {
        name: "device-screen-radius",
        value: "calc(var(--ds-device-radius) - var(--ds-device-bezel))",
        type: "dimension",
        pt: "canto da tela dentro da moldura",
        en: "screen corner inside the frame",
        external: true,
      },
      {
        name: "device-status-height",
        value: "2rem",
        type: "dimension",
        pt: "altura da barra de status no alto da tela do celular; o conteúdo começa logo abaixo",
        en: "height of the status bar at the top of the phone screen; the content starts right below it",
      },
      {
        // Branco em toda marca e modo, como no iPhone: a barra é do aparelho,
        // não da marca (por isso a primitiva, e não um papel semântico)
        name: "device-status-light",
        value: "var(--ds-neutral-0)",
        type: "color",
        pt: 'figuras claras da barra de status (statusBar="light"), para um alto de tela escuro: brancas, em toda marca e modo',
        en: 'light status bar glyphs (statusBar="light"), for a dark screen top: white, in every brand and mode',
      },
      color(
        "device-status-dark",
        "device",
        'figuras escuras da barra de status (statusBar="dark"), para um alto de tela claro: a cor do corpo do aparelho',
        'dark status bar glyphs (statusBar="dark"), for a light screen top: the color of the device body',
      ),
    ],
  },
  skeleton: {
    components: ["Skeleton"],
    docs: ["components/skeleton"],
    tokens: [
      {
        name: "skeleton-dim",
        value: "0.6",
        type: "number",
        pt: "até onde o brilho apaga o bloco (1 = não apaga)",
        en: "how far the pulse dims the block (1 = no dimming)",
        external: true,
      },
    ],
  },
  marquee: {
    components: ["Marquee"],
    docs: ["components/marquee"],
    tokens: [
      {
        name: "marquee-duration",
        value: "45s",
        type: "duration",
        pt: "tempo de uma volta da faixa",
        en: "time for one loop of the strip",
        external: true,
      },
      {
        name: "marquee-gap",
        value: "4rem",
        type: "dimension",
        pt: "espaço entre as palavras",
        en: "space between words",
        external: true,
      },
      {
        name: "marquee-gap-still",
        value: "clamp(1.5rem, 2.5vw, var(--ds-marquee-gap))",
        type: "dimension",
        pt: "espaço entre as palavras com a faixa parada",
        en: "space between words when the strip is still",
        external: true,
      },
    ],
  },
  rating: {
    components: ["Rating"],
    docs: ["components/rating"],
    tokens: [
      {
        // Dourado vivo por dentro e mais fundo no contorno, igual nos dois
        // modos e em qualquer fundo (pedido do Franklin, 2026-11-28): o
        // contorno garante os 3:1; o miolo dá o brilho
        name: "rating-star",
        value: "var(--ds-gold-300)",
        type: "color",
        pt: "miolo da estrela cheia: dourado vivo, igual nos dois modos",
        en: "filled star fill: vivid gold, the same in both modes",
      },
      {
        name: "rating-star-edge",
        value: "var(--ds-gold-600)",
        type: "color",
        pt: "contorno da estrela cheia: dourado fundo, 3:1 ou mais em fundo claro e escuro",
        en: "filled star outline: deep gold, 3:1 or more on light and dark backgrounds",
      },
      color(
        "rating-star-empty",
        "border-strong",
        "contorno da estrela vazia (o mesmo dos campos, 3:1 ou mais)",
        "empty star outline (same as fields, 3:1 or more)",
      ),
    ],
  },
  reel: {
    components: ["Reel"],
    docs: ["components/reel"],
    tokens: [
      {
        name: "reel-height",
        value: "clamp(20rem, 12rem + 26vw, 40rem)",
        type: "dimension",
        pt: "altura da faixa de telas",
        en: "screen strip height",
        external: true,
      },
      {
        name: "reel-sm",
        value: "min(72vw, 20rem)",
        type: "dimension",
        pt: "largura do cartão pequeno (celular)",
        en: "small card width (phone)",
        external: true,
      },
      {
        name: "reel-md",
        value: "min(80vw, 30rem)",
        type: "dimension",
        pt: "largura do cartão médio",
        en: "medium card width",
        external: true,
      },
      {
        name: "reel-lg",
        value: "min(86vw, 44rem)",
        type: "dimension",
        pt: "largura do cartão grande",
        en: "large card width",
        external: true,
      },
      {
        name: "reel-xl",
        value: "min(90vw, 60rem)",
        type: "dimension",
        pt: "largura do cartão extra grande (computador)",
        en: "extra large card width (desktop)",
        external: true,
      },
      {
        name: "reel-gap",
        value: "clamp(0.75rem, 0.5rem + 0.6vw, 1.25rem)",
        type: "dimension",
        pt: "espaço entre os cartões",
        en: "space between cards",
        external: true,
      },
    ],
  },
};
