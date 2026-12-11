import type { ComponentProps, ElementType, ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { Icon } from "./icon.tsx";
import { linkVariants } from "./link.tsx";

/**
 * TRILHA DE NAVEGAÇÃO (breadcrumb) — mostra onde a página fica dentro do site
 * e deixa voltar a qualquer nível acima com um clique.
 *
 *   <Breadcrumb
 *     label="Você está aqui"
 *     items={[
 *       { label: "Início", href: "/pet" },
 *       { label: "Pets", href: "/pet/pets" },
 *       { label: "Thor" },
 *     ]}
 *   />
 *
 * O último item é sempre a página atual: sai como texto, sem link (um link
 * para a própria página não leva a lugar nenhum), e leva aria-current="page".
 *
 * Os outros itens são links do Hyperion (TextLink), sublinhados e com área de
 * toque de 44 px. No Next, passe `linkAs={Link}` para trocar de página sem
 * recarregar. O separador é uma seta (chevron) escondida de leitores de tela:
 * a lista já diz que um item vem depois do outro.
 *
 * É um <nav> com nome e uma lista ordenada (<ol>), porque a ordem importa:
 * vai do mais geral ao mais específico.
 */
export type BreadcrumbEntry = {
  /** Texto do item. Use o mesmo nome que a página tem no título dela. */
  label: ReactNode;
  /** Endereço da página. O último item ignora, porque é a página atual. */
  href?: string | undefined;
};

export type BreadcrumbProps = Omit<ComponentProps<"nav">, "children" | "aria-label"> & {
  /** Os níveis, do mais geral (início) à página atual (o último). */
  items: BreadcrumbEntry[];
  /** Nome da trilha para leitores de tela (ex.: "Você está aqui"). */
  label: string;
  /** Componente de link do app (ex.: o Link do Next). Padrão: <a>. */
  linkAs?: ElementType | undefined;
};

export function Breadcrumb({
  items,
  label,
  linkAs: LinkTag = "a",
  className,
  ...props
}: BreadcrumbProps) {
  const last = items.length - 1;
  return (
    <nav aria-label={label} className={className} {...props}>
      <ol className="flex flex-wrap items-center gap-x-1 text-body-sm">
        {items.map((item, index) => {
          const isCurrent = index === last;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a ordem da trilha é fixa
            <li key={index} className="inline-flex min-w-0 items-center gap-1">
              {index > 0 ? <Icon name="chevron-right" size="sm" className="text-fg-soft" /> : null}
              {isCurrent || !item.href ? (
                <span
                  aria-current={isCurrent ? "page" : undefined}
                  // a página atual: texto forte, sem link. Nomes longos quebram em vez de vazar
                  className={cn(
                    "inline-flex min-h-target items-center wrap-anywhere",
                    isCurrent ? "font-semibold text-fg-strong" : "text-fg-mid",
                  )}
                >
                  {item.label}
                </span>
              ) : (
                <LinkTag
                  href={item.href}
                  className={cn(linkVariants({ tone: "muted", standalone: true }), "wrap-anywhere")}
                >
                  {item.label}
                </LinkTag>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
