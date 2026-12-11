import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ElementType, ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { Icon } from "./icon.tsx";

/**
 * VOLTAR (BackLink): o caminho de volta no topo de uma página interna, como
 * "Todos os projetos" num estudo de caso ou "Voltar à lista" na página de um
 * item. Uma pílula com borda: a seta fica numa bolinha na cor de destaque e
 * o texto vem forte.
 *
 * Com o mouse em cima ou o foco do teclado, a seta desliza para a esquerda,
 * mostrando a direção da volta. Só transform; com movimento reduzido, a seta
 * muda de lugar na hora, sem transição (o Hyperion zera as transições). A seta tem a própria forma e não fica
 * colada no texto.
 *
 * É um link (<a>): leva a outro endereço. No Next, passe `linkAs={Link}` para
 * trocar de página sem recarregar.
 */
export const backLinkVariants = cva(
  [
    "group/back border-mid inline-flex min-h-target items-center gap-3 rounded-pill border bg-surface py-1 pr-5 pl-2 text-label-md text-fg-strong shadow-sm transition-colors duration-fast",
    // max-w-full e wrap-anywhere: com a letra grande, o texto desce para a
    // linha de baixo dentro da pílula, em vez de passar da borda da tela
    // (WCAG 1.4.4 e 1.4.10), a mesma receita do Button. shrink-0, também como
    // no Button: numa fileira, o link não encolhe para quebrar a linha com a
    // letra normal. Numa linha separada, para o par de cor da linha de cima
    // continuar escrito junto (o teste de contraste procura por ele)
    "max-w-full shrink-0 wrap-anywhere",
  ],
  {
    variants: {
      /** Fundo e borda com o mouse em cima ou o foco do teclado. */
      tone: {
        /** Neutro, um tom acima da superfície. O padrão. */
        neutral:
          "hover:bg-surface-soft focus-visible:bg-surface-soft hover:border-fg-soft focus-visible:border-fg-soft",
        /** Na cor do botão da marca, como o coral do AdotaPet (bg-brand-mid, com o contraste testado). */
        brand:
          "hover:bg-brand-mid focus-visible:bg-brand-mid hover:border-brand focus-visible:border-brand",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

/** O que é do BackLink, e não do link por baixo. */
type BackLinkOwnProps<T extends ElementType> = VariantProps<typeof backLinkVariants> & {
  /** Para onde voltar. */
  href: string;
  /** O texto: o destino, como Todos os projetos. */
  children: ReactNode;
  /**
   * Componente de link no lugar do <a>, como o Link do Next. As props dele
   * (prefetch, scroll) passam a valer no BackLink, com o tipo certo.
   */
  linkAs?: T | undefined;
  /** Classes do link. */
  className?: string | undefined;
};

export type BackLinkProps<T extends ElementType = "a"> = BackLinkOwnProps<T> &
  Omit<ComponentProps<T>, keyof BackLinkOwnProps<T>>;

export function BackLink<T extends ElementType = "a">({
  tone,
  linkAs,
  className,
  children,
  ...props
}: BackLinkProps<T>) {
  const LinkTag: ElementType = linkAs ?? "a";
  return (
    <LinkTag className={cn(backLinkVariants({ tone }), className)} {...props}>
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-brand-strong text-fg-on-brand-strong transition-transform duration-base ease-out group-hover/back:-translate-x-1 group-focus-visible/back:-translate-x-1"
      >
        <Icon name="chevron-left" size="sm" />
      </span>
      {children}
    </LinkTag>
  );
}
