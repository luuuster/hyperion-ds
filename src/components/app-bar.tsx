import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode, Ref } from "react";
import { cn } from "../lib/cn.ts";
import { Heading } from "./typography.tsx";

/**
 * BARRA DO APP (AppBar) — a barra no alto de uma tela de aplicativo: o botão
 * de voltar (ou de fechar) à esquerda, o título da tela e até duas ações à
 * direita. É o Top app bar do Material 3 e o AppBar do MUI.
 *
 * Para o cabeçalho de um site, com a logo e os links das páginas, use o
 * Header.
 *
 * As peças de cada lado vêm prontas de quem usa, como botões só com ícone
 * (Button com iconOnly e aria-label). A barra cuida do lugar de cada uma, do
 * título curto centralizado mesmo com um botão a mais de um lado e do título
 * longo, que desce para a linha de baixo em vez de ser cortado.
 *
 * A barra mede o próprio espaço (@container), em rem: abaixo de 16rem (256
 * px com a letra normal), o título vai para uma linha só dele, embaixo dos
 * botões, como na barra média do Material 3. Com a letra normal, isso não
 * acontece em celular nenhum (o menor tem 320 px); com a letra do navegador
 * em 200% num celular, acontece, e o título continua legível em vez de virar
 * uma letra por linha (WCAG 1.4.4). Medido com a letra em 200%: o voltar e
 * duas ações cabem lado a lado num celular de 360 px; no de 320, as ações
 * ficam uma embaixo da outra.
 *
 * É um <header>: no alto da página, vira o cabeçalho dela para o leitor de
 * tela; dentro de uma seção (a tela de um celular desenhada na página), vale
 * como o topo daquela parte.
 *
 *   <AppBar
 *     title="Pix"
 *     navigation={
 *       <Button iconOnly variant="ghost" aria-label="Voltar" onClick={voltar}>
 *         <Icon name="arrow-left" />
 *       </Button>
 *     }
 *   />
 */
/** A faixa da barra: o fundo e, se pedir, presa no alto. */
export const appBarVariants = cva("bg-page @container", {
  variants: {
    /**
     * Fica presa no alto ao rolar a tela. Declare a altura dela no <html>
     * (scroll-padding-top), para o foco do teclado não ficar escondido
     * embaixo dela (WCAG 2.4.11). Na barra estreita, com o título embaixo,
     * ela fica mais alta: confira essa altura com a letra em 200%.
     */
    sticky: { true: "sticky top-0 z-header", false: "" },
  },
  defaultVariants: { sticky: false },
});

/** A fileira de dentro: o lugar do voltar, do título e das ações. */
const rowVariants = cva(
  // abaixo de 16rem, duas linhas: os botões em cima e o título embaixo
  "min-h-16 items-center gap-2 px-2 py-2 @max-3xs:grid @max-3xs:grid-cols-[auto_minmax(0,1fr)_auto] @max-3xs:text-start",
  {
    variants: {
      /**
       * center: o título no meio, como no iPhone e na tela de um passo.
       * start: o título logo depois do botão de voltar, como no Android.
       */
      titleAlign: {
        // os lados crescem juntos (1fr), e o título fica no meio da barra; um
        // lado nunca fica mais estreito que as peças dele (max-content)
        center:
          "grid grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] text-center",
        start: "flex",
      },
    },
    defaultVariants: { titleAlign: "center" },
  },
);

export type AppBarProps = Omit<ComponentProps<"header">, "title" | "children"> &
  VariantProps<typeof appBarVariants> &
  VariantProps<typeof rowVariants> & {
    /** O título da tela, curto: o mesmo nome do botão ou do item que trouxe a pessoa até aqui. */
    title: ReactNode;
    /** O nível do título. Padrão h1: numa tela de app, ele é o título da página. */
    titleAs?: "h1" | "h2" | "h3" | undefined;
    /**
     * Para levar o foco ao título quando a tela troca, sem recarregar (o
     * leitor de tela lê onde a pessoa chegou). Com ele, o título aceita foco
     * por código (tabIndex -1), mas não entra na ordem do Tab.
     */
    titleRef?: Ref<HTMLHeadingElement> | undefined;
    /** À esquerda: o botão de voltar, de fechar ou de abrir o menu. */
    navigation?: ReactNode | undefined;
    /** À direita: até duas ações, como buscar e o Menu de mais opções. Mais que isso vai para o Menu. */
    actions?: ReactNode | undefined;
  };

export function AppBar({
  title,
  titleAs = "h1",
  titleRef,
  navigation,
  actions,
  titleAlign = "center",
  sticky,
  className,
  ...props
}: AppBarProps) {
  const centered = titleAlign === "center";
  return (
    <header className={cn(appBarVariants({ sticky }), className)} {...props}>
      <div className={rowVariants({ titleAlign })}>
        {/* No meio, os três lugares existem sempre (vazios também), para o
            título ficar no centro mesmo sem botão de voltar */}
        {navigation || centered ? (
          <div className="flex items-center justify-self-start @max-3xs:col-start-1 @max-3xs:row-start-1">
            {navigation}
          </div>
        ) : null}
        <Heading
          as={titleAs}
          size="heading-sm"
          ref={titleRef}
          tabIndex={titleRef ? -1 : undefined}
          className={cn(
            // wrap-anywhere, e não wrap-break-word: na barra estreita o título
            // ocupa as três colunas, e uma palavra longa ("Mensagens" com a letra
            // em 200%) alargava as colunas e empurrava as ações para fora
            "min-w-0 text-balance wrap-anywhere",
            // com o foco levado por código, o título não ganha anel: ele não é
            // um controle, e o leitor de tela já anuncia a chegada
            titleRef && "outline-hidden",
            // sem botão de voltar, o título no começo ganha a folga do lado
            !centered && "flex-1",
            !centered && !navigation && "pl-2",
            // na barra estreita, a linha de baixo inteira, com a folga do lado
            "@max-3xs:col-span-3 @max-3xs:row-start-2 @max-3xs:px-2",
          )}
        >
          {title}
        </Heading>
        {actions || centered ? (
          // flex-wrap: com a letra em 200% num celular de 320 px, o voltar e
          // duas ações não cabem lado a lado, e as ações ficam uma embaixo da
          // outra em vez de sair da tela
          <div className="flex flex-wrap items-center justify-end gap-1 justify-self-end @max-3xs:col-start-3 @max-3xs:row-start-1">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
