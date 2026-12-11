import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

/** Superfície que agrupa um conteúdo relacionado. */
export const cardVariants = cva("border border-card-border bg-card", {
  variants: {
    /** Sombra: use só quando o cartão realmente flutua sobre outra coisa. */
    elevation: {
      flat: "",
      raised: "shadow-md",
      floating: "shadow-lg",
    },
    padding: {
      none: "",
      md: "p-6",
      lg: "p-6 sm:p-8",
    },
    radius: {
      lg: "rounded-card",
      xl: "rounded-(--ds-card-radius-xl)",
      "2xl": "rounded-(--ds-card-radius-2xl)",
    },
    /**
     * Cartão que leva a outro lugar (o cartão inteiro é um link): sobe um
     * pouco e ganha sombra com o mouse em cima, para mostrar que dá para clicar.
     * Com o teclado, quando o link de dentro recebe o foco, o cartão faz o
     * mesmo e ganha o contorno de foco em volta dele todo: quem navega com Tab
     * recebe o mesmo sinal de quem usa o mouse. Só o foco num link conta
     * (has-[a:focus-visible]), para um botão de dentro, como o de favoritar,
     * não levantar o cartão inteiro.
     */
    interactive: {
      true: [
        // a referência do link que cobre o cartão (cardLinkClassName)
        "relative",
        // anima só o deslocamento e a borda; a sombra troca sem transição (a
        // regra de movimento: transform e opacity, nunca sombra)
        "transition-[border-color,translate] duration-base ease-out",
        "hover:-translate-y-1 hover:border-card-border-hover hover:shadow-lg",
        "has-[a:focus-visible]:-translate-y-1 has-[a:focus-visible]:border-card-border-hover has-[a:focus-visible]:shadow-lg",
        // o contorno de foco é o do cartão (pelos tokens); o link de dentro não
        // desenha o dele (cardLinkClassName), para não haver dois anéis
        "has-[a:focus-visible]:focus-ring-on",
      ],
      false: "",
    },
  },
  defaultVariants: { elevation: "flat", padding: "lg", radius: "lg", interactive: false },
});

/**
 * O LINK QUE COBRE O CARTÃO INTEIRO. O link de verdade fica num texto de
 * dentro (o título, ou o botão do cartão), e esta classe estende a área de
 * clique dele por cima do cartão todo, com um ::after. Assim o leitor de tela
 * ouve só o nome do link ("Thor, link"), e não o cartão inteiro lido como um
 * link só.
 *
 * O cartão precisa ser a referência (position: relative): o Card interactive
 * já é. Um botão ou link que precisa continuar clicável por cima, como o de
 * favoritar, leva relative e z-raised.
 *
 *   <Card interactive>
 *     <Heading as="h3"><a href="/pets/thor" className={cardLinkClassName}>Thor</a></Heading>
 *   </Card>
 */
export const cardLinkClassName = "after:absolute after:inset-0 focus-visible:outline-hidden";

export type CardProps = ComponentProps<"div"> & VariantProps<typeof cardVariants>;

export function Card({ className, elevation, padding, radius, interactive, ...props }: CardProps) {
  return (
    <div
      className={cn(cardVariants({ elevation, padding, radius, interactive }), className)}
      {...props}
    />
  );
}
