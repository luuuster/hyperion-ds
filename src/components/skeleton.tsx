import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

/**
 * ESQUELETO (skeleton) — blocos neutros no lugar do conteúdo que ainda está
 * chegando: no lugar do texto, da foto e do título. A pessoa já vê como a tela
 * vai ficar, e nada pula de lugar quando o conteúdo chega.
 *
 * Acessibilidade:
 * - O esqueleto é só desenho: fica escondido de leitores de tela.
 * - Dê aria-busy="true" ao bloco que guarda os esqueletos, e deixe FORA dele
 *   um Spinner (ou um texto com role="status") dizendo o que carrega. Dentro de
 *   uma área ocupada, leitores de tela podem ignorar o anúncio.
 * - Para quem pediu menos movimento, o brilho não pulsa: o bloco fica parado.
 *
 *   <Spinner label="Carregando projetos" />
 *   <div aria-busy="true">
 *     <Skeleton shape="block" className="h-40" />
 *     <Skeleton className="w-2/3" />
 *   </div>
 */
export const skeletonVariants = cva("motion-pulse block bg-skeleton", {
  variants: {
    shape: {
      /** Uma linha de texto: a barra ocupa a altura de uma linha (1lh), com um
       *  respiro em cima e embaixo, para nada pular quando o texto chegar. */
      text: "my-[0.2lh] h-[0.6lh] w-full rounded-sm",
      /** Uma foto, um cartão ou um bloco: dê a altura pelo className. */
      // o lugar de um cartão: o canto do cartão
      block: "h-24 w-full rounded-card",
      /** Um avatar ou ícone redondo: 40 px, ou o tamanho do className (ex.: size-12). */
      circle: "size-10 rounded-pill",
    },
  },
  defaultVariants: { shape: "text" },
});

export type SkeletonProps = Omit<ComponentProps<"span">, "children"> &
  VariantProps<typeof skeletonVariants>;

export function Skeleton({ shape, className, ...props }: SkeletonProps) {
  return (
    <span aria-hidden="true" className={cn(skeletonVariants({ shape }), className)} {...props} />
  );
}
