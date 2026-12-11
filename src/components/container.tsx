import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

/** Limita a largura do conteúdo e aplica o respiro lateral padrão. */
export const containerVariants = cva("mx-auto w-full px-gutter", {
  variants: {
    size: {
      /** Largura padrão de leitura e seções. */
      content: "max-w-content",
      /** Mais larga: para vitrines e blocos visuais grandes. */
      wide: "max-w-wide",
      /** Mais estreita: um bloco centrado, como o título e a frase de uma seção. */
      narrow: "max-w-narrow",
      /** A largura de uma imagem ou de um bloco de mídia dentro do texto, como a captura de um estudo. */
      media: "max-w-media",
    },
  },
  defaultVariants: { size: "content" },
});

export type ContainerProps = ComponentProps<"div"> & VariantProps<typeof containerVariants>;

export function Container({ className, size, ...props }: ContainerProps) {
  return <div className={cn(containerVariants({ size }), className)} {...props} />;
}

/** Bloco vertical de página com o espaçamento padrão entre seções. */
export const sectionVariants = cva("py-section", {
  variants: {
    /** O fundo da seção. */
    tone: {
      /** O da página. O padrão. */
      default: "",
      /** Um tom acima da página (bg-soft), para separar uma seção da vizinha. */
      subtle: "bg-soft",
      /** A faixa de destaque com texto por cima (band), como as Dúvidas do AdotaPet. */
      band: "bg-band",
    },
    /** Uma linha fina em cima, quando duas seções de mesmo fundo ficam juntas. */
    divider: {
      true: "border-soft border-t",
      false: "",
    },
  },
  defaultVariants: { tone: "default", divider: false },
});

export type SectionProps = ComponentProps<"section"> & VariantProps<typeof sectionVariants>;

export function Section({ className, tone, divider, ...props }: SectionProps) {
  return <section className={cn(sectionVariants({ tone, divider }), className)} {...props} />;
}
