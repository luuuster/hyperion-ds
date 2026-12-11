import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

/**
 * LINK DE TEXTO — leva a outra página ou a outro ponto da página.
 *
 * O link é sempre sublinhado: a cor sozinha não pode ser o único sinal de que
 * um texto é clicável (WCAG 1.4.1). O traço usa a cor de destaque do tema.
 *
 * `standalone` é para o link que fica sozinho (num rodapé, numa lista de
 * links): ganha área de toque de 44 × 44 px. Dentro de uma frase, deixe sem.
 * A largura da área é invisível (target-area): o link continua com a
 * largura do texto, e os vãos entre os links de uma lista ficam iguais.
 *
 * Com o roteador do app (por exemplo o Link do Next), aplique `linkVariants()`
 * no className dele, do mesmo jeito que `buttonVariants()`.
 */
export const linkVariants = cva(
  [
    "underline decoration-2 underline-offset-4",
    "transition-colors duration-fast",
    // pressionado: fundo de destaque suave atrás do texto (contraste de 7:1 testado)
    "active:bg-brand-soft active:text-fg-strong",
  ],
  {
    variants: {
      tone: {
        /** Texto principal com traço na cor de destaque. */
        default: "text-fg-strong decoration-fg-brand-strong hover:text-fg-brand-strong",
        /** Mais discreto, para rodapés e textos de apoio. */
        muted: "text-fg-mid decoration-fg-soft hover:text-fg-strong hover:decoration-fg-strong",
      },
      standalone: {
        // a altura de 44 px continua na caixa (a lista respira igual); a
        // largura mínima vem da área invisível, sem alargar o link curto
        true: "target-area relative inline-flex min-h-target items-center",
        false: "",
      },
      /** Peso do texto. Negrito para marcas que pedem links mais fortes (AdotaPet). */
      weight: {
        medium: "font-medium",
        bold: "font-bold",
      },
    },
    defaultVariants: { tone: "default", standalone: false, weight: "medium" },
  },
);

export type TextLinkProps = ComponentProps<"a"> & VariantProps<typeof linkVariants>;

export function TextLink({ className, tone, standalone, weight, ...props }: TextLinkProps) {
  return <a className={cn(linkVariants({ tone, standalone, weight }), className)} {...props} />;
}
