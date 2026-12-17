/**
 * FUNDAMENTOS DO HYPERION
 * As escalas que valem para todas as marcas: tipografia, cantos, espessura de
 * borda, opacidade, movimento, pontos de quebra e grid. Daqui saem o
 * foundations.css, o JSON e as tabelas da documentação, então os três nunca
 * divergem. Valores em rem (texto acompanha o zoom do navegador).
 *
 * Os tamanhos fluidos usam clamp(mínimo, meio, máximo): crescem do celular ao
 * computador sem pular de um tamanho para outro. Todos saem do mínimo em 320 px
 * de largura e chegam ao máximo só em 1920 px (o monitor grande). Antes chegavam
 * em cerca de 1300 px, e o notebook com escala de 125% no Windows (1536 px)
 * mostrava tudo no tamanho do monitor grande, numa tela bem menor (pedido do
 * Franklin, 2026-12-01: "pra mim fica tudo muito grandão", de quem visitou).
 * A conta de cada um: o meio é (mínimo − 0,2 × diferença) + (diferença ÷ 16) vw,
 * com a diferença entre máximo e mínimo em pixels (0,2 = 320 ÷ 1600 e
 * 16 = 1600 ÷ 100, com 1600 = 1920 − 320; a parte fixa dividida por 16 vira rem).
 */
export type Token = { name: string; value: string; pt: string; en: string };

const t = (name: string, value: string, pt: string, en: string): Token => ({ name, value, pt, en });

/* ---------- Tipografia ---------- */

/** Tamanhos de letra (a escala primitiva da tipografia). */
export const textSizes: Token[] = [
  t(
    "text-xs",
    "0.75rem",
    "só números e marcas pequenas, nunca texto corrido (12 px)",
    "only small numbers and marks, never body text (12 px)",
  ),
  t("text-sm", "0.875rem", "14 px", "14 px"),
  t("text-base", "1rem", "16 px", "16 px"),
  t("text-lg", "clamp(1.0625rem, 1.025rem + 0.1875vw, 1.25rem)", "17 a 20 px", "17 to 20 px"),
  t("text-xl", "clamp(1.25rem, 1.2rem + 0.25vw, 1.5rem)", "20 a 24 px", "20 to 24 px"),
  t("text-2xl", "clamp(1.5rem, 1.4rem + 0.5vw, 2rem)", "24 a 32 px", "24 to 32 px"),
  t("text-3xl", "clamp(1.875rem, 1.65rem + 1.125vw, 3rem)", "30 a 48 px", "30 to 48 px"),
  t("text-4xl", "clamp(2.375rem, 1.95rem + 2.125vw, 4.5rem)", "38 a 72 px", "38 to 72 px"),
  // mínimo 2,8rem: o máximo fica em 2,5 vezes o mínimo, para o texto dobrar com o
  // zoom (WCAG 1.4.4; decisão do Franklin, 2026-11-27; era 2,75rem)
  t("text-display", "clamp(2.8rem, 1.96rem + 4.2vw, 7rem)", "45 a 112 px", "45 to 112 px"),
  t("text-display-md", "clamp(2.125rem, 1.8rem + 1.625vw, 3.75rem)", "34 a 60 px", "34 to 60 px"),
  // máximo 8,125rem: 2,5 vezes o mínimo, para o texto dobrar com o zoom (WCAG
  // 1.4.4; decisão do Franklin, 2026-11-27; era 9,5rem)
  t(
    "text-display-2xl",
    "clamp(3.25rem, 2.275rem + 4.875vw, 8.125rem)",
    "52 a 130 px",
    "52 to 130 px",
  ),
];

/** Entrelinha e espaçamento entre letras, por papel do texto. */
export const leading: Token[] = [
  t("leading-display", "1.08", "títulos grandes (display)", "large titles (display)"),
  t("leading-heading", "1.18", "títulos", "headings"),
  t("leading-subheading", "1.3", "títulos pequenos", "small headings"),
  t("leading-body", "1.625", "texto corrido", "body text"),
  t("leading-caption", "1.5", "legendas e textos curtos", "captions and short text"),
  t("leading-label", "1.25", "rótulos de botão, campo e aba", "button, field and tab labels"),
];
export const tracking: Token[] = [
  t(
    "tracking-display",
    "-0.025em",
    "letras levemente fechadas, para títulos grandes",
    "letters slightly tighter, for large titles",
  ),
  t("tracking-heading", "-0.02em", "títulos", "headings"),
  t("tracking-subheading", "-0.01em", "títulos pequenos", "small headings"),
  t("tracking-normal", "0em", "texto corrido e rótulos", "body text and labels"),
];
export const weights: Token[] = [
  t(
    "weight-light",
    "300",
    "títulos grandes de traço fino; nunca abaixo de 18 px",
    "large thin-stroke headings; never below 18 px",
  ),
  t("weight-regular", "400", "texto corrido", "body text"),
  t("weight-medium", "500", "rótulos e sobretítulos", "labels and eyebrows"),
  t(
    "weight-semibold",
    "600",
    "todos os títulos (a voz do sistema)",
    "all headings (the system voice)",
  ),
  t(
    "weight-bold",
    "700",
    "o título de maior impacto de uma página",
    "a page's highest-impact title",
  ),
  t(
    "weight-extrabold",
    "800",
    "números grandes e marcas de traço forte (o Pulo dos 365 dias)",
    "big numbers and heavy-stroke brands (Pulo in the 365 days)",
  ),
];

export type TypeRole = "display" | "heading" | "body" | "label" | "caption" | "eyebrow" | "code";
export type TypeStyle = {
  name: string;
  role: TypeRole;
  family: "display" | "body" | "mono";
  size: string;
  leading: string;
  tracking: string;
  weight: string;
  pt: string;
  en: string;
};

const style = (
  name: string,
  role: TypeRole,
  family: TypeStyle["family"],
  size: string,
  lead: string,
  track: string,
  weight: string,
  pt: string,
  en: string,
): TypeStyle => ({
  name,
  role,
  family,
  size: `var(--ds-${size})`,
  leading: `var(--ds-leading-${lead})`,
  tracking: `var(--ds-tracking-${track})`,
  weight: `var(--ds-weight-${weight})`,
  pt,
  en,
});

/**
 * ESTILOS DE TEXTO: tamanho, entrelinha, espaçamento e peso num nome só.
 * Classes prontas: text-display-xl, text-body-md, text-caption…
 */
export const typeStyles: TypeStyle[] = [
  style(
    "display-2xl",
    "display",
    "display",
    "text-display-2xl",
    "display",
    "display",
    "semibold",
    "frase de impacto em tela cheia",
    "full-screen impact statement",
  ),
  style(
    "display-xl",
    "display",
    "display",
    "text-display",
    "display",
    "display",
    "semibold",
    "título do topo da página",
    "page hero title",
  ),
  style(
    "display-lg",
    "display",
    "display",
    "text-4xl",
    "display",
    "display",
    "semibold",
    "título de página interna e de capítulo grande",
    "inner page and large chapter title",
  ),
  style(
    "display-md",
    "display",
    "display",
    "text-display-md",
    "display",
    "display",
    "semibold",
    "número ou frase em destaque dentro de uma seção",
    "highlighted number or phrase inside a section",
  ),
  style(
    "heading-xl",
    "heading",
    "display",
    "text-3xl",
    "heading",
    "heading",
    "semibold",
    "título de seção",
    "section heading",
  ),
  style(
    "heading-lg",
    "heading",
    "display",
    "text-2xl",
    "heading",
    "heading",
    "semibold",
    "título de bloco e de janela",
    "block and dialog heading",
  ),
  style(
    "heading-md",
    "heading",
    "display",
    "text-xl",
    "subheading",
    "subheading",
    "semibold",
    "título de cartão",
    "card heading",
  ),
  style(
    "heading-sm",
    "heading",
    "display",
    "text-lg",
    "subheading",
    "subheading",
    "semibold",
    "título pequeno, dentro de lista ou tabela",
    "small heading, inside a list or table",
  ),
  style(
    "heading-xs",
    "heading",
    "display",
    "text-base",
    "subheading",
    "normal",
    "semibold",
    "o menor título (agrupa itens de um menu)",
    "the smallest heading (groups menu items)",
  ),
  style(
    "body-lg",
    "body",
    "body",
    "text-lg",
    "body",
    "normal",
    "regular",
    "texto de abertura, logo abaixo do título",
    "lead paragraph, right below the title",
  ),
  style(
    "body-md",
    "body",
    "body",
    "text-base",
    "body",
    "normal",
    "regular",
    "texto corrido padrão",
    "default body text",
  ),
  style(
    "body-sm",
    "body",
    "body",
    "text-sm",
    "body",
    "normal",
    "regular",
    "texto corrido em espaço apertado (cartão, tabela)",
    "body text in tight space (card, table)",
  ),
  style(
    "label-lg",
    "label",
    "body",
    "text-lg",
    "label",
    "normal",
    "medium",
    "botão grande",
    "large button",
  ),
  style(
    "label-md",
    "label",
    "body",
    "text-base",
    "label",
    "normal",
    "medium",
    "botão, campo, aba, item de menu",
    "button, field, tab, menu item",
  ),
  style(
    "label-sm",
    "label",
    "body",
    "text-sm",
    "label",
    "normal",
    "medium",
    "botão pequeno, selo, filtro",
    "small button, badge, filter",
  ),
  style(
    "caption",
    "caption",
    "body",
    "text-sm",
    "caption",
    "normal",
    "regular",
    "legenda de imagem, ajuda de campo, data",
    "image caption, field hint, date",
  ),
  style(
    "eyebrow",
    "eyebrow",
    "body",
    "text-sm",
    "caption",
    "normal",
    "regular",
    "rótulo acima do título (frase normal, nunca maiúsculas)",
    "label above a heading (sentence case, never all caps)",
  ),
  style(
    "code",
    "code",
    "mono",
    "text-sm",
    "body",
    "normal",
    "regular",
    "trechos de código",
    "code snippets",
  ),
];

/* ---------- Forma ---------- */

/** Cantos. Cada marca pode trocar sm, md, lg e xl (a personalidade dela). */
export const radius: Token[] = [
  t(
    "radius-none",
    "0",
    "sem canto, para tabelas e faixas de tela cheia",
    "no corner, for tables and full-width bands",
  ),
  t(
    "radius-sm",
    "0.375rem",
    "detalhes pequenos, como foco e marcações",
    "small details, like focus and marks",
  ),
  t("radius-md", "0.625rem", "campos e dicas", "fields and tooltips"),
  t("radius-lg", "1rem", "cartões e listas", "cards and lists"),
  t("radius-xl", "1.5rem", "janelas e painéis", "dialogs and panels"),
  t(
    "radius-pill",
    "999px",
    "pílula, para botões, selos e chips",
    "pill, for buttons, badges and chips",
  ),
];
/** Calculado a partir do xl, em :root e [data-theme] para seguir a marca. */
export const radiusDerived: Token[] = [
  t(
    "radius-2xl",
    "calc(var(--ds-radius-xl) * 1.6)",
    "molduras grandes (palcos de tela)",
    "large frames (screen stages)",
  ),
];

/** Espessura de borda. */
export const borderWidths: Token[] = [
  t(
    "border-width-default",
    "1px",
    "contornos e divisórias (classe border)",
    "outlines and dividers (border class)",
  ),
  t(
    "border-width-thick",
    "2px",
    "ênfase, como num campo com erro ou num item escolhido (classe border-thick)",
    "emphasis, as in a field with an error or a selected item (border-thick class)",
  ),
  t(
    "border-width-bar",
    "4px",
    "faixa de destaque na lateral ou no topo de um bloco, como num alerta ou num título de seção (classes border-l-bar, border-t-bar)",
    "highlight bar on the side or top of a block, as in an alert or a section heading (border-l-bar, border-t-bar classes)",
  ),
  t(
    "border-width-ring",
    "3px",
    "anel de ênfase em volta de uma região em destaque (classe spotlight)",
    "emphasis ring around a highlighted region (spotlight class)",
  ),
];

/** Opacidade. */
export const opacity: Token[] = [
  t(
    "opacity-disabled",
    "0.5",
    "controle desativado (WCAG não exige contraste dele)",
    "disabled control (WCAG does not require its contrast)",
  ),
  t(
    "opacity-veil",
    "0.72",
    "véu na cor da página em volta de um destaque, que deixa o resto à vista, apagado",
    "veil in the page color around a highlight, which keeps the rest in view, dimmed",
  ),
  t(
    "opacity-track",
    "0.25",
    "linha apagada na mesma cor da peça: o trilho do Spinner, por baixo do arco que gira, e a borda da tecla soft (Kbd)",
    "faded line in the same color as the piece: the Spinner's track, under the spinning arc, and the soft key (Kbd) border",
  ),
];

/* ---------- Acessibilidade ---------- */

/**
 * Anel de foco e área de toque: valem em todos os componentes e são
 * conferidos pelos testes (WCAG 2.4.7, 2.4.11 e 2.5.8). A cor do anel é o
 * papel semântico --ds-color-border-focus (3:1 com o fundo, testado em toda marca).
 */
export const a11yTokens: Token[] = [
  t("focus-width", "2px", "espessura do anel de foco (teclado)", "focus ring width (keyboard)"),
  t(
    "focus-offset",
    "3px",
    "distância entre o anel e o elemento",
    "gap between the ring and the element",
  ),
  t(
    "focus-radius",
    "var(--ds-radius-sm)",
    "canto do anel de foco num link de texto (os outros seguem o próprio canto)",
    "focus ring corner on a text link (others follow their own corner)",
  ),
  t(
    "target-min",
    "2.75rem",
    "área de toque mínima do Hyperion, de 44 × 44 px (a WCAG pede 24)",
    "Hyperion minimum touch target, 44 × 44 px (WCAG asks for 24)",
  ),
];

/* ---------- Movimento ---------- */

export const durations: Token[] = [
  t(
    "duration-instant",
    "75ms",
    "troca quase imediata, como a cor ao passar o mouse em listas longas",
    "near-instant change, like the hover color in long lists",
  ),
  t("duration-fast", "150ms", "resposta ao toque e ao mouse", "response to touch and pointer"),
  t(
    "duration-base",
    "250ms",
    "troca de estado, como abrir, fechar e marcar",
    "state change, like opening, closing and checking",
  ),
  t("duration-slow", "500ms", "entradas e trocas grandes", "entrances and large changes"),
  t(
    "duration-slower",
    "700ms",
    "troca de modo claro e escuro, cenas",
    "light/dark mode switch, scenes",
  ),
];
export const easings: Token[] = [
  t(
    "ease-out",
    "cubic-bezier(0.16, 1, 0.3, 1)",
    "para entrar, começa rápido e assenta (o padrão)",
    "for entering, starts fast and settles (the default)",
  ),
  t(
    "ease-in-out",
    "cubic-bezier(0.65, 0, 0.35, 1)",
    "para mudar de lugar, sai e chega devagar",
    "for moving, leaves and arrives slowly",
  ),
  t(
    "ease-in",
    "cubic-bezier(0.7, 0, 0.84, 0)",
    "para sair, começa devagar e some rápido",
    "for exiting, starts slow and leaves fast",
  ),
];

/** Os tempos das peças (faixa, cenas, carregamento, movimento ao rolar). */
export const motionDurations: Token[] = [
  t(
    "marquee-duration",
    "45s",
    "uma volta completa da faixa rolante (maior = mais devagar)",
    "one full loop of the marquee (longer = slower)",
  ),
  t(
    "loop-duration",
    "9s",
    "uma volta das cenas em laço dentro dos cartões (motion-loop-*)",
    "one loop of the scenes inside cards (motion-loop-*)",
  ),
  t(
    "loop-step",
    "0.7s",
    "o intervalo entre um passo e o seguinte das cenas (em laço ou de uma vez)",
    "the interval between steps in scenes (looping or one-shot)",
  ),
  t(
    "duration-showcase",
    "4.5s",
    "quanto cada foto fica na tela numa vitrine que troca sozinha",
    "how long each photo stays in a self-changing showcase",
  ),
  t(
    "duration-mode",
    "700ms",
    "o círculo que revela o modo novo, na troca de claro e escuro",
    "the circle revealing the new mode, on light/dark switch",
  ),
  t(
    "duration-spin",
    "800ms",
    "uma volta do indicador de carregamento (Spinner)",
    "one turn of the loading indicator (Spinner)",
  ),
  t(
    "duration-pulse",
    "1.6s",
    "um ciclo do brilho do esqueleto (Skeleton), devagar para não chamar atenção",
    "one cycle of the Skeleton shimmer, slow so it doesn't draw attention",
  ),
  t(
    "duration-indeterminate",
    "1.4s",
    "uma passada do pedaço da barra de progresso sem valor",
    "one pass of the progress bar piece with no value",
  ),
  t(
    "duration-reveal",
    "900ms",
    "bloco e item de lista que sobem e aparecem ao rolar (GSAP)",
    "block and list item rising into view on scroll (GSAP)",
  ),
  t(
    "duration-reveal-text",
    "1.1s",
    "cada linha de um título revelado linha a linha (GSAP)",
    "each line of a heading revealed line by line (GSAP)",
  ),
  t(
    "duration-count",
    "1.6s",
    "número que conta de zero até o valor (GSAP)",
    "number counting from zero to its value (GSAP)",
  ),
  t(
    "duration-follow",
    "1.4s",
    "enfeite que segue o cursor, com atraso de propósito (GSAP)",
    "decoration following the cursor, on purpose with a delay (GSAP)",
  ),
  t(
    "duration-hue",
    "900ms",
    "troca de cor do brilho que segue o cursor (GSAP)",
    "color change of the glow following the cursor (GSAP)",
  ),
];

/** Os intervalos entre uma peça e a próxima numa entrada em sequência (GSAP). */
export const staggers: Token[] = [
  t(
    "stagger-line",
    "90ms",
    "entre uma linha e a próxima de um título revelado linha a linha",
    "between lines of a heading revealed line by line",
  ),
  t(
    "stagger-reveal",
    "80ms",
    "entre blocos que entram juntos ao rolar (os intervalos encurtam ao longo do grupo)",
    "between blocks entering together on scroll (the gaps shorten along the group)",
  ),
  t(
    "stagger",
    "100ms",
    "o intervalo médio de motion-stagger (data-stagger troca)",
    "the average interval of motion-stagger (data-stagger overrides it)",
  ),
];

/**
 * A cortina de abertura (motion-intro). O app tira a cortina de cena depois de
 * hold + exit (introTotalMs, logo abaixo); o hold precisa passar do fim do
 * símbolo: desenhado traço a traço, o ponto final termina em duration-fast +
 * 2 × draw + 3 × stagger (1125 ms); em fios, o último fio termina em
 * 4 × thread-stagger + thread-lag + thread-tail (1300 ms) e o ponto em
 * 4 × thread-stagger + 0,75 × thread + draw (cerca de 1293 ms).
 * A cortina inteira dura 1,95 s. Decisão do Franklin (2026-12-10): a auditoria
 * de SEO de 2026-12-05 tinha encurtado para 0,75 s sem perguntar e ele pediu
 * a volta. O ritmo da abertura é decisão de marca: não mudar sem o OK dele.
 */
export const introTimings: Token[] = [
  t(
    "intro-draw",
    "300ms",
    "na cortina, cada traço se desenhando e o ponto crescendo",
    "in the curtain, each stroke drawing and the dot growing",
  ),
  t(
    "intro-stagger",
    "125ms",
    "na cortina, o intervalo entre um traço e o próximo",
    "in the curtain, the interval between strokes",
  ),
  t(
    "intro-hold",
    "1350ms",
    "quanto tempo a cortina fica parada na tela (precisa passar do fim do símbolo)",
    "how long the curtain stays still (must outlast the mark)",
  ),
  t(
    "intro-exit",
    "600ms",
    "a cortina subindo e revelando a página",
    "the curtain rising and revealing the page",
  ),
  t(
    "intro-enter",
    "450ms",
    "a cortina na reprise, subindo da base da tela",
    "the curtain on replay, rising from the bottom",
  ),
  t(
    "intro-thread",
    "950ms",
    "na cortina em fios, a ponta do fio, do começo do trajeto ao fim da letra",
    "in the thread curtain, the thread tip, from the start to the end of the letter",
  ),
  t(
    "intro-thread-ease",
    "cubic-bezier(0.2, 0.55, 0.15, 1)",
    "na cortina em fios, a ponta entra rápido e freia, e o ponto cresce a 75% desse tempo",
    "in the thread curtain, the tip enters fast and brakes, and the dot grows at 75% of it",
  ),
  t(
    "intro-thread-lag",
    "260ms",
    "na cortina em fios, quanto a cauda espera antes de ser recolhida",
    "in the thread curtain, how long the tail waits before being pulled in",
  ),
  t(
    "intro-thread-tail",
    "760ms",
    "na cortina em fios, a cauda sendo recolhida para dentro da letra",
    "in the thread curtain, the tail being pulled into the letter",
  ),
  t(
    "intro-thread-stagger",
    "70ms",
    "na cortina em fios, o intervalo entre um fio e o próximo",
    "in the thread curtain, the interval between threads",
  ),
];

/** Quanto as peças encolhem ao apertar e de onde crescem ao abrir. */
export const scales: Token[] = [
  t(
    "scale-press",
    "0.97",
    "quanto um botão afunda ao ser apertado",
    "how much a button sinks when pressed",
  ),
  t(
    "scale-pop",
    "0.95",
    "o tamanho de onde menus, janelas e sinais como o visto da caixa e do chip partem ao aparecer (crescem até 100%)",
    "the size menus, dialogs and marks like the checkbox and chip check mark start from when they appear (they grow to 100%)",
  ),
  t(
    "scale-lift",
    "1.05",
    "o que cresce de leve ao ser preenchido, como a caixinha do CodeField",
    "what grows slightly when filled, like a CodeField box",
  ),
  t(
    "scale-grab",
    "1.1",
    "a alça que está sendo arrastada (Slider)",
    "the handle being dragged (Slider)",
  ),
  t(
    "scale-hint",
    "1.25",
    "o ponto pequeno sob o mouse, como as bolinhas do Carousel",
    "a small dot under the mouse, like the Carousel dots",
  ),
  t(
    "scale-knob",
    "0.7",
    "a bolinha do Switch desligado (menor que a ligada)",
    "the knob of an off Switch (smaller than when on)",
  ),
  t("scale-knob-press", "0.9", "a bolinha do Switch apertada", "the Switch knob while pressed"),
];

/**
 * As sombras, nos dois modos: no escuro precisam ser mais fortes para aparecer.
 * A cor é o preto da régua (neutral.1000) com transparência, nunca um preto
 * escrito à mão (2026-12-11).
 */
export const shadows: Record<"light" | "dark", Token[]> = {
  light: [
    t(
      "shadow-sm",
      "0 1px 2px color-mix(in oklch, var(--ds-neutral-1000) 6%, transparent), 0 2px 8px color-mix(in oklch, var(--ds-neutral-1000) 5%, transparent)",
      "elevação baixa, como um cartão em destaque",
      "low elevation, like a highlighted card",
    ),
    t(
      "shadow-md",
      "0 1px 2px color-mix(in oklch, var(--ds-neutral-1000) 6%, transparent), 0 8px 24px color-mix(in oklch, var(--ds-neutral-1000) 8%, transparent)",
      "elevação média, para o que flutua sobre a página",
      "medium elevation, for what floats over the page",
    ),
    t(
      "shadow-lg",
      "0 2px 4px color-mix(in oklch, var(--ds-neutral-1000) 6%, transparent), 0 24px 48px color-mix(in oklch, var(--ds-neutral-1000) 12%, transparent)",
      "elevação alta, como janela, menu e aviso",
      "high elevation, like a dialog, menu or toast",
    ),
  ],
  dark: [
    t(
      "shadow-sm",
      "0 1px 2px color-mix(in oklch, var(--ds-neutral-1000) 40%, transparent), 0 2px 8px color-mix(in oklch, var(--ds-neutral-1000) 30%, transparent)",
      "elevação baixa (escuro)",
      "low elevation (dark)",
    ),
    t(
      "shadow-md",
      "0 1px 2px color-mix(in oklch, var(--ds-neutral-1000) 40%, transparent), 0 8px 24px color-mix(in oklch, var(--ds-neutral-1000) 40%, transparent)",
      "elevação média (escuro)",
      "medium elevation (dark)",
    ),
    t(
      "shadow-lg",
      "0 2px 4px color-mix(in oklch, var(--ds-neutral-1000) 40%, transparent), 0 24px 48px color-mix(in oklch, var(--ds-neutral-1000) 50%, transparent)",
      "elevação alta (escuro)",
      "high elevation (dark)",
    ),
  ],
};

/**
 * A força do brilho do Backdrop, nos dois modos: no escuro ele precisa ser
 * mais fraco para não ofuscar. Antes a troca estava escrita dentro do
 * componente (dark:), e uma marca não podia mudar (auditoria de 2026-12-01).
 */
export const glowOpacity: Record<"light" | "dark", Token[]> = {
  light: [
    t(
      "glow-opacity",
      "0.7",
      "força do brilho do Backdrop (claro)",
      "Backdrop glow strength (light)",
    ),
  ],
  dark: [
    t(
      "glow-opacity",
      "0.45",
      "força do brilho do Backdrop (escuro)",
      "Backdrop glow strength (dark)",
    ),
  ],
};

/**
 * O véu escuro atrás das janelas (modal): escurece a página nos dois modos.
 * Antes era escrito à mão no tokens.css, a última cor fora da fonte única
 * (revisão do guardião, 2026-12-01). Também é o preto da régua com
 * transparência (2026-12-11).
 */
export const scrim: Token[] = [
  t(
    "scrim",
    "color-mix(in oklch, var(--ds-neutral-1000) 55%, transparent)",
    "véu escuro atrás das janelas (modal), o mesmo nos dois modos",
    "dark veil behind dialogs (modal), the same in both modes",
  ),
];

/** Um tempo da lista em milissegundos ("1350ms" vira 1350, "1.6s" vira 1600). */
export function tokenMs(list: Token[], name: string): number {
  const value = list.find((token) => token.name === name)?.value;
  if (!value) throw new Error(`Tempo ${name} não existe`);
  return value.endsWith("ms") ? Number.parseFloat(value) : Number.parseFloat(value) * 1000;
}

/** Quanto a cortina de abertura fica na tela: parada (hold) mais a subida (exit). */
export const introTotalMs =
  tokenMs(introTimings, "intro-hold") + tokenMs(introTimings, "intro-exit");

/**
 * Quando o símbolo da cortina termina de se montar, contado do começo dela: o
 * maior entre o desenho traço a traço (o ponto final) e os fios (a última
 * cauda e o ponto do último fio; cinco fios, do 0 ao 4). As mesmas contas do
 * comentário de introTimings, acima; o hold precisa passar deste número.
 */
export const introMarkMs = Math.max(
  tokenMs(durations, "duration-fast") +
    2 * tokenMs(introTimings, "intro-draw") +
    3 * tokenMs(introTimings, "intro-stagger"),
  4 * tokenMs(introTimings, "intro-thread-stagger") +
    tokenMs(introTimings, "intro-thread-lag") +
    tokenMs(introTimings, "intro-thread-tail"),
  4 * tokenMs(introTimings, "intro-thread-stagger") +
    0.75 * tokenMs(introTimings, "intro-thread") +
    tokenMs(introTimings, "intro-draw"),
);

/**
 * Quanto dura a reprise da cortina (ao clicar no nome do cabeçalho): ela
 * sobe da base (enter), fica parada (hold, menos a folga do começo,
 * duration-fast) e sai (exit). O mesmo cálculo do motion-intro no CSS.
 */
export const introReplayMs =
  tokenMs(introTimings, "intro-hold") +
  tokenMs(introTimings, "intro-enter") -
  tokenMs(durations, "duration-fast") +
  tokenMs(introTimings, "intro-exit");

/* ---------- Espaço ---------- */

/**
 * A ESCALA DE ESPAÇO: múltiplos de 4 px. A unidade (--ds-space) é a mesma do
 * Tailwind (--spacing, ligada no index.css): p-4 = 4 × 4 px = 16 px, gap-6 =
 * 24 px. Os passos com nome são os que o sistema usa; outro múltiplo da
 * unidade (p-7, gap-14) também funciona, e o meio passo (p-0.5, gap-1.5, de
 * 2 em 2 px) é só para ajuste fino, em volta de ícone e de borda. Antes a
 * régua existia só no Tailwind e faltava no JSON, no Figma e na documentação
 * (versão 0.6.0). Para uma página mais compacta ou mais espaçosa, troque só a
 * unidade, no :root: numa marca só ([data-theme]) a escala não muda, porque o
 * --spacing e os passos já chegam calculados do :root.
 */
export const spaceUnit: Token = t(
  "space",
  "0.25rem",
  "a unidade do espaço, 4 px (p-1). Todo passo é um múltiplo dela",
  "the space unit, 4 px (p-1). Every step is a multiple of it",
);
const spaceStep = (n: number, pt: string, en: string): Token =>
  t(`space-${n}`, `calc(var(--ds-space) * ${n})`, `${pt} (${n * 4} px)`, `${en} (${n * 4} px)`);
export const spaceScale: Token[] = [
  spaceStep(0, "sem espaço", "no space"),
  spaceStep(1, "entre um ícone e o texto dele", "between an icon and its text"),
  spaceStep(
    2,
    "entre itens bem próximos (selos, chips)",
    "between very close items (badges, chips)",
  ),
  spaceStep(3, "dentro de controles pequenos", "inside small controls"),
  spaceStep(
    4,
    "o passo padrão, dentro de campos e entre itens de lista",
    "the default step, inside fields and between list items",
  ),
  spaceStep(5, "entre os campos de um formulário", "between form fields"),
  spaceStep(
    6,
    "dentro de cartões e entre blocos pequenos",
    "inside cards and between small blocks",
  ),
  spaceStep(8, "entre blocos de um cartão ou de uma janela", "between blocks of a card or dialog"),
  spaceStep(10, "entre grupos dentro de uma seção", "between groups inside a section"),
  spaceStep(
    12,
    "entre o título de uma seção e o conteúdo",
    "between a section heading and its content",
  ),
  spaceStep(16, "entre partes grandes de uma página", "between large parts of a page"),
  spaceStep(
    20,
    "respiro grande em volta de um destaque",
    "large breathing room around a highlight",
  ),
  spaceStep(
    24,
    "o maior passo fixo (entre seções, use --ds-section, que acompanha a tela)",
    "the largest fixed step (between sections, use --ds-section, which follows the screen)",
  ),
];

/* ---------- Layout ---------- */

/** Pontos de quebra (os mesmos do Tailwind: classes sm:, md:, lg:…). */
export const breakpoints: Token[] = [
  t("breakpoint-sm", "40rem", "celular grande deitado (640 px)", "large phone, landscape (640 px)"),
  t("breakpoint-md", "48rem", "tablet (768 px)", "tablet (768 px)"),
  t("breakpoint-lg", "64rem", "notebook (1024 px)", "laptop (1024 px)"),
  t("breakpoint-xl", "80rem", "computador (1280 px)", "desktop (1280 px)"),
  t("breakpoint-2xl", "96rem", "tela grande (1536 px)", "large screen (1536 px)"),
];

/**
 * Grid: colunas por tamanho de tela. O espaço entre as colunas é o --ds-grid-gap
 * (logo abaixo); o respiro dos lados da página é o --ds-gutter (tokens.css).
 */
export const gridColumns: { from: string | null; columns: number; pt: string; en: string }[] = [
  { from: null, columns: 4, pt: "celular", en: "phone" },
  { from: "48rem", columns: 8, pt: "tablet", en: "tablet" },
  { from: "64rem", columns: 12, pt: "notebook e computador", en: "laptop and desktop" },
];
// Mesma curva das letras fluidas (do mínimo em 320 px ao máximo em 1920 px), para o
// espaço encolher junto com a letra no notebook (pedido do Franklin, 2026-12-02).
export const gridGap: Token = t(
  "grid-gap",
  "clamp(1rem, 0.8rem + 1vw, 2rem)",
  "espaço entre as colunas do grid",
  "space between grid columns",
);

/** Todos os grupos de tokens simples (vão para o :root do foundations.css). */
export const foundationGroups: { id: string; pt: string; en: string; tokens: Token[] }[] = [
  { id: "text", pt: "Tamanhos de letra", en: "Font sizes", tokens: textSizes },
  { id: "leading", pt: "Entrelinha", en: "Line height", tokens: leading },
  { id: "tracking", pt: "Espaço entre letras", en: "Letter spacing", tokens: tracking },
  { id: "weight", pt: "Pesos", en: "Weights", tokens: weights },
  { id: "radius", pt: "Cantos", en: "Corners", tokens: radius },
  { id: "border", pt: "Espessura de borda", en: "Border width", tokens: borderWidths },
  { id: "opacity", pt: "Opacidade", en: "Opacity", tokens: opacity },
  { id: "a11y", pt: "Acessibilidade", en: "Accessibility", tokens: a11yTokens },
  { id: "duration", pt: "Tempos", en: "Durations", tokens: durations },
  { id: "ease", pt: "Curvas", en: "Easings", tokens: easings },
  { id: "motion", pt: "Tempos das peças", en: "Component timings", tokens: motionDurations },
  { id: "stagger", pt: "Intervalos em sequência", en: "Stagger intervals", tokens: staggers },
  { id: "intro", pt: "Cortina de abertura", en: "Opening curtain", tokens: introTimings },
  { id: "scale", pt: "Escalas", en: "Scales", tokens: scales },
  {
    id: "shadow",
    pt: "Sombras (claro; o escuro sai em [data-mode=dark])",
    en: "Shadows (light; dark goes in [data-mode=dark])",
    tokens: shadows.light,
  },
  {
    id: "glow",
    pt: "Brilho (claro; o escuro sai em [data-mode=dark])",
    en: "Glow (light; dark goes in [data-mode=dark])",
    tokens: glowOpacity.light,
  },
  // grupo "color": as cores que não dependem da marca nem do modo (o véu).
  // Sai no JSON como base.color.scrim (antes, base.scrim.scrim)
  { id: "color", pt: "Cores fixas", en: "Fixed colors", tokens: scrim },
  { id: "space", pt: "Espaço", en: "Space", tokens: [spaceUnit, ...spaceScale] },
  { id: "breakpoint", pt: "Pontos de quebra", en: "Breakpoints", tokens: breakpoints },
  { id: "grid", pt: "Grid", en: "Grid", tokens: [gridGap] },
];
