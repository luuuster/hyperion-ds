import { cva, type VariantProps } from "class-variance-authority";
import { type ComponentProps, createElement } from "react";
import { cn } from "../lib/cn.ts";

/**
 * Título. `as` define a tag HTML (h1–h4: importa para leitores de tela e SEO);
 * `size` define só a aparência. Os dois são independentes de propósito.
 *
 * Os tamanhos são os ESTILOS DE TEXTO do Hyperion (foundations.ts): cada um já
 * traz tamanho, entrelinha, espaço entre letras e peso.
 *
 * Voz tipográfica do sistema: todo título é semibold, do maior ao menor
 * (decisão do Franklin, 2026-11-26; antes os grandes eram leves). `weight`
 * permite fugir disso quando houver motivo: "bold" para o título de maior
 * impacto de uma página, compacto, com o final em gradiente.
 */
export const headingVariants = cva("font-display", {
  variants: {
    size: {
      "display-2xl": "text-display-2xl",
      "display-xl": "text-display-xl",
      "display-lg": "text-display-lg",
      "display-md": "text-display-md",
      "heading-xl": "text-heading-xl",
      "heading-lg": "text-heading-lg",
      "heading-md": "text-heading-md",
      "heading-sm": "text-heading-sm",
      "heading-xs": "text-heading-xs",
      // Obsoletos: os nomes de antes da versão 0.3, com a mesma aparência dos
      // novos. Ainda valem para quem já usa, mas saem na 1.0
      /** @deprecated Use "display-xl". Sai na versão 1.0. */
      display: "text-display-xl",
      /** @deprecated Use "display-lg". Sai na versão 1.0. */
      xl: "text-display-lg",
      /** @deprecated Use "heading-xl". Sai na versão 1.0. */
      lg: "text-heading-xl",
      /** @deprecated Use "heading-lg". Sai na versão 1.0. */
      md: "text-heading-lg",
      /** @deprecated Use "heading-md". Sai na versão 1.0. */
      sm: "text-heading-md",
    },
    weight: {
      light: "font-light",
      regular: "font-regular",
      semibold: "font-semibold",
      bold: "font-bold",
    },
    /**
     * `accent` pinta o título com a cor de destaque (frases-manifesto);
     * `brand`, com a cor da marca em texto (papel fg-brand: igual à do
     * botão da marca nas 4 marcas prontas; numa marca do createBrand, o
     * primeiro tom da escala com 3:1). Usado nos capítulos do estudo do
     * AdotaPet, só de 24 px para cima. `inverse`, com a cor da página, para
     * um título sobre um bloco de cores invertidas (bg-fg-strong).
     */
    tone: {
      default: "text-fg-strong",
      accent: "text-fg-brand-strong",
      brand: "text-fg-brand",
      inverse: "text-bg-page",
    },
  },
  defaultVariants: { size: "heading-xl", tone: "default" },
});

type HeadingSize = NonNullable<VariantProps<typeof headingVariants>["size"]>;

/**
 * Os tamanhos de 24 px para cima (letra grande na WCAG). Só neles o tom brand
 * é aceito: a cor da marca em texto (fg-brand) passa no contraste de
 * letra grande (3:1), mas não no de texto (no Pet escuro, 4,1:1; exceção
 * aprovada só para títulos de 24 px ou mais).
 */
export type LargeHeadingSize = Extract<
  HeadingSize,
  | "display-2xl"
  | "display-xl"
  | "display-lg"
  | "display-md"
  | "heading-xl"
  | "heading-lg"
  | "display"
  | "xl"
  | "lg"
  | "md"
>;

export type HeadingProps = ComponentProps<"h2"> &
  Omit<VariantProps<typeof headingVariants>, "tone" | "size"> & {
    /** A tag do título (h1 a h4): a estrutura da página. O padrão é h2. */
    as?: "h1" | "h2" | "h3" | "h4" | undefined;
  } & (
    | {
        /** A cor do título: default, accent (frase-manifesto) ou inverse (sobre bg-fg-strong). */
        tone?: "default" | "accent" | "inverse" | null | undefined;
        /** A aparência (o estilo de texto), independente da tag. */
        size?: HeadingSize | null | undefined;
      }
    | {
        /**
         * A cor da marca em texto (fg-brand), só em título grande: o TypeScript recusa
         * tone="brand" com um tamanho abaixo de 24 px (revisão de 2026-12-01).
         */
        tone: "brand";
        size?: LargeHeadingSize | null | undefined;
      }
  );

export function Heading({ as: Tag = "h2", size, weight, tone, className, ...props }: HeadingProps) {
  return <Tag className={cn(headingVariants({ size, weight, tone }), className)} {...props} />;
}

/** Texto: corrido, rótulo ou legenda, pelos estilos de texto do Hyperion. */
export const textVariants = cva("", {
  variants: {
    size: {
      "body-lg": "text-body-lg",
      "body-md": "text-body-md",
      "body-sm": "text-body-sm",
      "label-lg": "text-label-lg",
      "label-md": "text-label-md",
      "label-sm": "text-label-sm",
      caption: "text-caption",
      code: "font-mono text-code",
      // Obsoletos: os nomes de antes da versão 0.3, com a mesma aparência dos
      // novos. Ainda valem para quem já usa, mas saem na 1.0
      /** @deprecated Use "body-lg". Sai na versão 1.0. */
      lg: "text-body-lg",
      /** @deprecated Use "body-md". Sai na versão 1.0. */
      md: "text-body-md",
      /** @deprecated Use "caption". Sai na versão 1.0. */
      sm: "text-caption",
    },
    tone: {
      default: "text-fg-strong",
      muted: "text-fg-mid",
      subtle: "text-fg-soft",
    },
  },
  defaultVariants: { size: "body-md", tone: "muted" },
});

/** As tags de texto que o Text desenha. */
export type TextTag =
  | "p"
  | "span"
  | "div"
  | "label"
  | "small"
  | "strong"
  | "em"
  | "li"
  | "dt"
  | "dd"
  | "figcaption"
  | "blockquote"
  | "legend";

export type TextProps = ComponentProps<"p"> &
  VariantProps<typeof textVariants> & {
    /** A tag do texto (padrão: p). Com "label", use htmlFor para ligar ao campo. */
    as?: TextTag | undefined;
    /** O campo que este texto nomeia (só com as="label"). */
    htmlFor?: string | undefined;
  };

export function Text({ as = "p", size, tone, className, ...props }: TextProps) {
  // createElement com a tag em texto: as props são as de texto, comuns a todas
  // as tags da lista (o JSX pediria o tipo exato do ref de cada uma)
  return createElement(as, { className: cn(textVariants({ size, tone }), className), ...props });
}

export type EyebrowProps = ComponentProps<"p"> & { as?: "p" | "span" };

/**
 * Rótulo pequeno que introduz uma seção ou nomeia um dado (estilo eyebrow).
 * De propósito: fonte do texto, caixa normal e sem espaçamento extra entre as
 * letras. Rótulo em MAIÚSCULAS ESPAÇADAS é um vício de layout genérico.
 */
export function Eyebrow({ as: Tag = "p", className, ...props }: EyebrowProps) {
  return <Tag className={cn("text-eyebrow text-fg-mid", className)} {...props} />;
}
