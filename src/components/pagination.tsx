import { cva } from "class-variance-authority";
import type { ComponentProps, ElementType, ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { Icon } from "./icon.tsx";

/**
 * PAGINAÇÃO — divide uma lista longa em páginas e leva de uma para outra.
 *
 * Funciona de dois jeitos:
 *
 *   Com links (cada página tem endereço, dá para salvar e compartilhar):
 *     <Pagination page={3} pageCount={10} href="/pets?pagina={page}" … />
 *     No Next, passe `linkAs={Link}` para trocar de página sem recarregar.
 *
 *   Com botões (a lista troca na mesma tela, sem mudar o endereço):
 *     <Pagination page={pagina} pageCount={10} onPageChange={setPagina} … />
 *
 * Todo texto chega por propriedade, porque o Hyperion é usado em mais de um
 * idioma. `{page}` e `{total}` dentro dos textos viram os números.
 *
 * Acessibilidade: é um <nav> com nome (label), e as páginas são uma lista.
 * A página atual leva aria-current="page" e se destaca pelo fundo e pelo
 * peso do texto, não só pela cor. As reticências ficam escondidas de leitores
 * de tela (cada número já diz onde a pessoa está). Área de toque de 44 px.
 *
 * Em espaço estreito (menos de 28rem, medido na própria paginação), os números
 * saem e fica só "Página 3 de 10" entre Anterior e Próxima, se você passar
 * `summaryLabel`. Sem ele, os números quebram de linha.
 */
export const paginationItemVariants = cva(
  [
    "inline-flex min-h-(--ds-button-height-sm) min-w-(--ds-button-height-sm) items-center justify-center gap-2 rounded-button px-3",
    "text-label-md whitespace-nowrap tabular-nums select-none",
    "transition-[background-color,color,scale] duration-fast ease-out",
  ],
  {
    variants: {
      state: {
        /** Página que a pessoa pode abrir. */
        idle: "active:scale-press hover:bg-surface-soft active:bg-brand-soft text-fg-mid hover:text-fg-strong",
        /** Página aberta agora: fundo de destaque e texto mais forte. */
        current: "forced-selected bg-control-selected font-semibold text-control-selected-fg",
        /** Anterior na primeira página, Próxima na última. */
        disabled: "opacity-disabled cursor-not-allowed text-fg-mid",
      },
    },
    defaultVariants: { state: "idle" },
  },
);

/** Um item da paginação: o número de uma página ou uma das reticências (antes ou depois). */
export type PageItem = number | "gap-start" | "gap-end";

/**
 * As páginas que aparecem: sempre a primeira e a última, a atual e as vizinhas
 * dela (`siblings` de cada lado). O resto vira reticências. Quando sobraria
 * só uma página escondida, ela aparece no lugar das reticências.
 */
export function paginationRange(page: number, pageCount: number, siblings = 1): PageItem[] {
  // primeira, última, atual, vizinhas e as duas reticências
  const slots = siblings * 2 + 5;
  if (pageCount <= slots) return Array.from({ length: pageCount }, (_, i) => i + 1);

  const start = Math.max(page - siblings, 1);
  const end = Math.min(page + siblings, pageCount);
  const showStartGap = start > 3;
  const showEndGap = end < pageCount - 2;

  if (!showStartGap) {
    const count = siblings * 2 + 3;
    return [...Array.from({ length: count }, (_, i) => i + 1), "gap-end", pageCount];
  }
  if (!showEndGap) {
    const count = siblings * 2 + 3;
    return [1, "gap-start", ...Array.from({ length: count }, (_, i) => pageCount - count + 1 + i)];
  }
  return [
    1,
    "gap-start",
    ...Array.from({ length: end - start + 1 }, (_, i) => start + i),
    "gap-end",
    pageCount,
  ];
}

/** Troca {page} e {total} pelos números. */
const fill = (template: string, page: number, total: number) =>
  template.replaceAll("{page}", String(page)).replaceAll("{total}", String(total));

export type PaginationProps = Omit<ComponentProps<"nav">, "children" | "aria-label"> & {
  /** Página aberta agora, contando a partir de 1. */
  page: number;
  /** Quantas páginas existem. */
  pageCount: number;
  /** Nome da paginação para leitores de tela (ex.: "Páginas da lista de pets"). */
  label: string;
  /** Texto do botão que volta uma página (ex.: "Anterior"). */
  previousLabel: string;
  /** Texto do botão que avança uma página (ex.: "Próxima"). */
  nextLabel: string;
  /**
   * Nome de cada número para leitores de tela, com {page} no lugar do número
   * (ex.: "Página {page}"). Sem ele, o leitor diz só o número.
   */
  pageLabel?: string | undefined;
  /**
   * Resumo mostrado no lugar dos números quando falta espaço, com {page} e
   * {total} (ex.: "Página {page} de {total}").
   */
  summaryLabel?: string | undefined;
  /** Endereço de cada página, com {page} no lugar do número. Com ele, as páginas viram links. */
  href?: string | undefined;
  /** Componente de link do app (ex.: o Link do Next). Padrão: <a>. Só com `href`. */
  linkAs?: ElementType | undefined;
  /** Chamado com o número da página escolhida. Sem `href`, as páginas viram botões. */
  onPageChange?: ((page: number) => void) | undefined;
  /** Quantas páginas vizinhas da atual aparecem de cada lado. */
  siblings?: number | undefined;
};

export function Pagination({
  page,
  pageCount,
  label,
  previousLabel,
  nextLabel,
  pageLabel,
  summaryLabel,
  href,
  linkAs: LinkTag = "a",
  onPageChange,
  siblings = 1,
  className,
  ...props
}: PaginationProps) {
  const total = Math.max(1, pageCount);
  const current = Math.min(Math.max(1, page), total);

  // Um item da paginação: link quando há endereço, botão quando não há.
  // Item desativado (Anterior na página 1) fica esmaecido e não leva a lugar nenhum.
  const item = (
    target: number,
    content: ReactNode,
    options: {
      ariaLabel?: string | undefined;
      current?: boolean | undefined;
      disabled?: boolean | undefined;
      className?: string | undefined;
    },
  ) => {
    // No desenho, a página atual vale mais que "desativado". Com href, ela
    // continua um link para a própria página, marcado com aria-current="page";
    // sem href, é um botão que não chama o onPageChange.
    let state: "current" | "disabled" | "idle" = "idle";
    if (options.disabled) state = "disabled";
    if (options.current) state = "current";
    const classes = cn(paginationItemVariants({ state }), options.className);
    const common = {
      className: classes,
      "aria-label": options.ariaLabel,
      "aria-current": options.current ? ("page" as const) : undefined,
    };
    if (href) {
      if (options.disabled) {
        // link sem destino: o padrão do WAI-ARIA para "link desativado"
        return (
          <a role="link" aria-disabled="true" {...common}>
            {content}
          </a>
        );
      }
      return (
        <LinkTag href={fill(href, target, total)} {...common}>
          {content}
        </LinkTag>
      );
    }
    return (
      <button
        type="button"
        // aria-disabled em vez de disabled: o botão continua com o foco. Quem
        // chega na última página pela Próxima não perde o lugar no teclado.
        aria-disabled={options.disabled ? "true" : undefined}
        onClick={options.current || options.disabled ? undefined : () => onPageChange?.(target)}
        {...common}
      >
        {content}
      </button>
    );
  };

  const hasSummary = Boolean(summaryLabel);

  return (
    <nav aria-label={label} className={cn("@container", className)} {...props}>
      <ul className="flex flex-wrap items-center gap-1">
        <li>
          {item(
            current - 1,
            <>
              <Icon name="chevron-left" />
              {/* no espaço estreito fica só a seta; o texto continua para leitores de tela */}
              <span className="@max-md:sr-only">{previousLabel}</span>
            </>,
            { disabled: current <= 1, className: "@max-md:px-0" },
          )}
        </li>

        {paginationRange(current, total, siblings).map((entry) =>
          typeof entry === "number" ? (
            <li key={entry} className={cn(hasSummary && "@max-md:hidden")}>
              {item(entry, entry, {
                ariaLabel: pageLabel ? fill(pageLabel, entry, total) : undefined,
                current: entry === current,
              })}
            </li>
          ) : (
            // reticências: só desenho, cada número já diz onde a pessoa está
            <li
              key={entry}
              aria-hidden="true"
              className={cn(
                "inline-flex min-h-target min-w-target items-center justify-center text-fg-mid",
                hasSummary && "@max-md:hidden",
              )}
            >
              <Icon name="more" size="sm" />
            </li>
          ),
        )}

        {summaryLabel ? (
          <li className="inline-flex min-h-target items-center px-2 text-body-md text-fg-strong tabular-nums @md:hidden">
            {fill(summaryLabel, current, total)}
          </li>
        ) : null}

        <li>
          {item(
            current + 1,
            <>
              <span className="@max-md:sr-only">{nextLabel}</span>
              <Icon name="chevron-right" />
            </>,
            { disabled: current >= total, className: "@max-md:px-0" },
          )}
        </li>
      </ul>
    </nav>
  );
}
