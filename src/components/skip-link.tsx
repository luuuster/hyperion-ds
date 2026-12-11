import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn.ts";

/**
 * PULAR PARA O CONTEÚDO (SkipLink): o primeiro elemento focável de toda
 * página (WCAG 2.4.1). Fica escondido até receber o foco do teclado e leva
 * direto ao conteúdo principal, sem passar pelo menu inteiro a cada página.
 *
 * O alvo é o <main> (ou o bloco principal) com o id do href, como
 * `<main id="conteudo">`. `focus:` sozinho, e não `focus-visible:`, de
 * propósito: o link precisa aparecer com qualquer foco, inclusive o que um
 * leitor de tela põe nele.
 */
const skipLinkClassName =
  "sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-overlay focus:rounded-pill focus:bg-brand-strong focus:px-5 focus:py-3 focus:font-medium focus:text-fg-on-brand-strong";

export type SkipLinkProps = ComponentProps<"a"> & {
  /** Endereço do conteúdo principal na mesma página, como #conteudo. */
  href: `#${string}`;
  /** O texto do link, como Pular para o conteúdo. */
  children: ReactNode;
};

export function SkipLink({ className, ...props }: SkipLinkProps) {
  return <a className={cn(skipLinkClassName, className)} {...props} />;
}
