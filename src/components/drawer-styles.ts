/**
 * Estilos e funções do drawer que também servem a uma página de servidor.
 * Moram fora do arquivo do componente, que é "use client": tudo o que sai
 * de um arquivo de navegador vira, no servidor, uma referência e não a
 * função, e chamar um deles numa página de servidor derrubava a montagem
 * (auditoria de 2026-12-01).
 */
import { cva } from "class-variance-authority";

export const drawerVariants = cva(
  [
    // o painel recebe o foco quando não há o que focar dentro (tela baixa):
    // aí o contorno aparece por dentro, pelos tokens
    "z-overlay flex flex-col border-overlay-border bg-overlay text-fg-strong shadow-overlay outline-hidden focus-ring-inset",
    // A gaveta desliza (só translate, que não custa para o navegador). Com
    // movimento reduzido, o sistema zera as transições e ela aparece pronta.
    "transition-[translate] duration-base ease-out",
  ],
  {
    variants: {
      side: {
        /** Entra pela direita: o padrão, para filtros e detalhes. */
        right:
          "inset-y-0 right-0 border-l data-ending-style:translate-x-full data-starting-style:translate-x-full",
        /** Entra pela esquerda: para navegação, onde o menu costuma ficar. */
        left: "inset-y-0 left-0 border-r data-ending-style:-translate-x-full data-starting-style:-translate-x-full",
        /** Sobe pela parte de baixo: no celular, perto do polegar. */
        bottom:
          "inset-x-0 bottom-0 w-full rounded-t-dialog border-t data-ending-style:translate-y-full data-starting-style:translate-y-full",
      },
      size: {
        /** 24rem (384 px): uma lista curta de opções. */
        sm: "",
        /** 28rem (448 px): o padrão, para filtros ou um formulário curto. */
        md: "",
        /** 42rem (672 px): detalhes de um item, com imagem ou tabela. */
        lg: "",
        /** A tela toda: o menu do celular. */
        full: "",
      },
      /**
       * Dentro de uma área (o `container` do DrawerContent, como a tela de um
       * celular desenhada na página): a gaveta se mede pela área (100%), e
       * não pela tela (vw, dvh).
       */
      contained: {
        false: "fixed",
        true: "absolute",
      },
    },
    // A largura só vale para as gavetas laterais. A de baixo sempre ocupa a
    // largura toda; no celular, as laterais deixam uma faixa da página à
    // vista (drawer-gap), para a pessoa ver que ainda está no mesmo lugar.
    // A de baixo deixa a mesma faixa em cima, quando está numa área. A faixa
    // é maior que a margem da janela (overlay-inset, 1rem) de propósito: ela
    // é onde o dedo toca para fechar, e a margem da janela só a afasta da
    // borda (auditoria de 2026-12-09, C15).
    compoundVariants: [
      { side: ["left", "right"], contained: false, className: "h-dvh" },
      {
        side: ["left", "right"],
        size: ["sm", "md", "lg"],
        contained: false,
        className: "w-[calc(100vw-var(--ds-drawer-gap))]",
      },
      {
        side: ["left", "right"],
        size: ["sm", "md", "lg"],
        contained: true,
        className: "w-[calc(100%-var(--ds-drawer-gap))]",
      },
      { side: ["left", "right"], size: "sm", className: "max-w-(--ds-drawer-width-sm)" },
      { side: ["left", "right"], size: "md", className: "max-w-(--ds-drawer-width-md)" },
      { side: ["left", "right"], size: "lg", className: "max-w-(--ds-drawer-width-lg)" },
      {
        side: ["left", "right"],
        size: "full",
        contained: false,
        className: "w-screen max-w-none border-0",
      },
      {
        side: ["left", "right"],
        size: "full",
        contained: true,
        className: "w-full max-w-none border-0",
      },
      { side: "bottom", contained: false, className: "max-h-(--ds-drawer-max-height)" },
      {
        side: "bottom",
        contained: true,
        // nunca mais alta que a janela do navegador: com zoom alto, a área pode ser maior que ela
        className: "max-h-[min(calc(100%-var(--ds-drawer-gap)),calc(100dvh-var(--ds-drawer-gap)))]",
      },
    ],
    defaultVariants: { side: "right", size: "md", contained: false },
  },
);
