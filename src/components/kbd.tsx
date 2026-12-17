import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn.ts";

/*
 * O desenho das duas formas. As duas têm a mesma medida (24 px de altura no
 * mínimo, a letra pequena em negrito) e uma borda.
 *   outline: a tecla de verdade, com borda e o fundo do cartão, para um
 *     atalho escrito no meio de um texto ou de uma ajuda.
 *   soft: sem fundo, só a borda na cor do texto em volta, bem apagada (o
 *     token opacity-track), para a tecla dentro de um botão, que segue a cor
 *     dele. Sem fundo de propósito: um fundo na cor do texto aproxima as
 *     duas cores e derrubava o contraste abaixo do AA no botão coral da
 *     marca Pet (de 4,83 para 4,24:1). A borda não mexe no texto.
 * Uma tecla com ícone (o Enter de seta) usa o <Icon size="sm" />, de 20 px,
 * que cabe na altura da tecla.
 */
export const kbdVariants = cva(
  [
    "inline-flex min-h-6 min-w-6 items-center justify-center gap-1 rounded-sm border px-1.5",
    "align-middle font-sans text-xs font-semibold whitespace-nowrap",
  ],
  {
    variants: {
      /** A forma: outline (com borda, no meio do texto) ou soft (dentro de um botão). */
      variant: {
        outline: "border-mid bg-surface text-fg-strong",
        soft: "border-current/[calc(var(--ds-opacity-track)*100%)]",
      },
    },
    defaultVariants: { variant: "outline" },
  },
);

export type KbdProps = Omit<ComponentProps<"kbd">, "children"> &
  VariantProps<typeof kbdVariants> & {
    /** A tecla como ela aparece: um texto curto ("Ctrl", "Enter") ou um símbolo com ícone. */
    children: ReactNode;
    /**
     * Como o leitor de tela diz a tecla, quando ela aparece como símbolo
     * (↑ vira "seta para cima"; ⌘, "Command"). Sem ele, o leitor lê o que
     * está escrito.
     */
    label?: string | undefined;
    /** Classes extras. Em conflito, a sua classe vence. */
    className?: string | undefined;
  };

/**
 * TECLA (Kbd): uma tecla desenhada, para mostrar um atalho de teclado, como
 * o Ctrl + K da busca ou o Enter que envia um formulário. É o Kbd do shadcn,
 * do Mantine e do Chakra, e vira a etiqueta <kbd> do HTML, a que diz "isto
 * se digita".
 *
 * Uma tecla por Kbd. Numa combinação, uma para cada tecla, com o "+" fora
 * delas: <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>.
 *
 * A tecla só mostra o atalho; quem faz o atalho funcionar é a tela. Dentro
 * de um botão, ela é desenho: esconda (aria-hidden) e diga o atalho ao
 * leitor de tela com aria-keyshortcuts no próprio botão.
 *
 *   <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
 *   <Kbd label="seta para cima">↑</Kbd>
 *   <Button aria-keyshortcuts="Enter">
 *     Continuar <Kbd variant="soft" aria-hidden="true">Enter</Kbd>
 *   </Button>
 */
export function Kbd({ variant, label, className, children, ...props }: KbdProps) {
  return (
    <kbd className={cn(kbdVariants({ variant }), className)} {...props}>
      {label ? (
        <>
          <span className="sr-only">{label}</span>
          <span aria-hidden="true" className="inline-flex items-center gap-1">
            {children}
          </span>
        </>
      ) : (
        children
      )}
    </kbd>
  );
}
