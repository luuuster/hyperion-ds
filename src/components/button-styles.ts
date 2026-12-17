/**
 * Estilos do botão, que também servem a uma página de servidor: um link com
 * cara de botão usa `buttonVariants()` no className. Moram fora do arquivo
 * do componente, que é "use client": tudo o que sai de um arquivo de
 * navegador vira, no servidor, uma referência e não a função.
 */
import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 text-center select-none",
    // Com a letra do navegador em 200% ou numa tela estreita, o texto que não
    // cabe desce para a linha de baixo, em vez de passar da borda (WCAG 1.4.4),
    // como no GOV.UK, no Spectrum e no Carbon (decisão do Franklin, 2026-12-02).
    // Com espaço, nada muda: uma linha só, na altura mínima do tamanho.
    // - flex-wrap: ícone, texto e selo também descem para a linha de baixo;
    // - wrap-anywhere: uma palavra maior que o botão quebra no meio (sem isso,
    //   ela sairia da borda). Efeito colateral: o botão "pede" a largura de uma
    //   letra; numa tabela ou numa caixa espremida, ele pode ficar estreito;
    // - max-w-full: o botão nunca fica mais largo que o lugar dele;
    // - shrink-0: numa fileira apertada, os vizinhos não espremem o botão. O
    //   outro lado: ele também não cede espaço. Numa fileira sem quebra, com
    //   um vizinho, use flex-wrap na fileira ou shrink no botão;
    // - py-2 (nos botões com texto, abaixo): com duas linhas ou mais, o texto
    //   não encosta na borda. Com uma linha, a altura mínima manda (o texto e
    //   o ícone somam menos que ela), e o botão fica com 36, 44, 48 ou 56 px.
    "max-w-full shrink-0 flex-wrap wrap-anywhere",
    "rounded-button font-medium",
    "transition-[background-color,border-color,color,scale] duration-fast ease-out",
    "active:scale-press",
    "disabled:opacity-disabled disabled:pointer-events-none",
    "aria-disabled:opacity-disabled aria-disabled:pointer-events-none",
    // Carregando (aria-busy com aria-disabled), o botão não esmaece nem afunda:
    // o foco do teclado continua nele, e a 50% o anel de foco e o texto
    // "Enviando" ficavam abaixo de 3:1 no modo claro (medido em 2026-12-10)
    "aria-disabled:active:scale-100 aria-busy:aria-disabled:opacity-100",
    // ícone sem tamanho escolhido segue o botão; com size no Icon, vale o dele
    "[&_svg]:shrink-0 [&_svg:not([data-icon-size])]:size-6",
    // Alto contraste do sistema: o fundo some, então todo botão ganha uma borda
    // na cor do sistema e continua parecendo botão (WCAG 1.4.11)
    "forced-colors:border",
  ],
  {
    variants: {
      variant: {
        primary: "bg-button-primary text-button-primary-fg hover:bg-button-primary-hover",
        secondary:
          "border border-button-secondary-border text-fg-strong hover:border-button-secondary-border-hover hover:bg-button-quiet-hover",
        ghost: "text-button-quiet-fg hover:bg-button-quiet-hover hover:text-fg-strong",
        /** Cores invertidas: destaque máximo sem usar a cor da marca. */
        inverse: "bg-fg-strong text-bg-page hover:bg-fg-mid",
        /** Ação que apaga ou não tem volta. Use com um texto que diga o que será apagado. */
        danger: "bg-button-danger text-button-danger-fg hover:bg-button-danger-hover",
      },
      // A altura e a letra de cada tamanho. A folga dos lados (botão com texto)
      // e a largura (botão só com ícone) ficam em compoundVariants, abaixo
      size: {
        /**
         * 36 px: para lugares apertados, como uma linha de tabela ou um cartão
         * pequeno. O que se vê tem 36 px; a área de toque continua com 44 px
         * (target-area, um ::before invisível em volta do botão).
         */
        xs: "target-area relative min-h-(--ds-button-height-xs) text-label-sm [&_svg:not([data-icon-size])]:size-5",
        sm: "min-h-(--ds-button-height-sm) text-label-sm [&_svg:not([data-icon-size])]:size-5",
        md: "min-h-(--ds-button-height-md) text-label-md",
        lg: "min-h-(--ds-button-height-lg) text-label-lg",
        /**
         * Nome antigo, que vale até a 1.0: o mesmo quadrado de 44 px que
         * `size="sm"` com `iconOnly`, com o ícone em 24 px (no `sm`, 20 px).
         */
        icon: "size-target p-0",
      },
      /**
       * Botão só com ícone: quadrado, do lado da altura do tamanho. Pede
       * `aria-label`. Não combina com `fullWidth`: um quadrado não ocupa a
       * largura toda.
       */
      iconOnly: { true: "", false: "" },
      /** Ocupa a largura toda do lugar onde está. */
      fullWidth: { true: "w-full", false: "" },
      /**
       * O canto de um botão só. Sem valor, vale o da marca (--ds-button-radius,
       * pílula nas marcas prontas). A classe troca o token só neste botão, e
       * por isso não disputa com rounded-button.
       */
      radius: {
        none: "[--ds-button-radius:var(--ds-radius-none)]",
        md: "[--ds-button-radius:var(--ds-radius-md)]",
        pill: "[--ds-button-radius:var(--ds-radius-pill)]",
      },
    },
    compoundVariants: [
      // Com texto: a folga dos lados vem de tokens em px. Ela não cresce com a
      // letra do navegador, e o espaço que sobra vai para o texto
      { size: "xs", iconOnly: false, class: "px-(--ds-button-padding-x-xs) py-2" },
      { size: "sm", iconOnly: false, class: "px-(--ds-button-padding-x-sm) py-2" },
      { size: "md", iconOnly: false, class: "px-(--ds-button-padding-x-md) py-2" },
      { size: "lg", iconOnly: false, class: "px-(--ds-button-padding-x-lg) py-2" },
      // Só com ícone: a largura é a altura do tamanho, e o botão fica quadrado
      { size: "xs", iconOnly: true, class: "w-(--ds-button-height-xs) p-0" },
      { size: "sm", iconOnly: true, class: "w-(--ds-button-height-sm) p-0" },
      { size: "md", iconOnly: true, class: "w-(--ds-button-height-md) p-0" },
      { size: "lg", iconOnly: true, class: "w-(--ds-button-height-lg) p-0" },
    ],
    defaultVariants: { variant: "primary", size: "md", iconOnly: false, fullWidth: false },
  },
);
