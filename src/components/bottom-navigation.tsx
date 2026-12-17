import { cva, type VariantProps } from "class-variance-authority";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ElementType } from "react";
import { cn } from "../lib/cn.ts";
import { Icon } from "./icon.tsx";

/** Um destino da barra de baixo. */
export type BottomNavigationItem = {
  /** O nome do destino, sempre à vista embaixo do ícone: uma ou duas palavras (Início, Buscar). */
  label: string;
  /** O ícone do destino, do Lucide (House, Search) ou um desenho seu feito com createLucideIcon. */
  icon: LucideIcon;
  /** É o destino aberto agora (aria-current="page"). Só um por barra. */
  current?: boolean | undefined;
  /**
   * Para onde vai, quando cada destino é uma página. Com ele, o item vira um
   * link; sem ele, um botão, para o app que troca de tela sem trocar de
   * endereço (passe o onClick).
   */
  href?: string | undefined;
  /** O que fazer ao tocar, quando o item é um botão (sem href). */
  onClick?: (() => void) | undefined;
};

/** A faixa da barra: fundo da página, borda de cima e, se pedir, presa embaixo. */
export const bottomNavigationVariants = cva(
  // a folga de baixo é a da barrinha do celular (a área segura do iPhone),
  // que o navegador dá pelo env(); num computador ela é zero
  "border-soft bg-page border-t pb-[env(safe-area-inset-bottom)]",
  {
    variants: {
      /** Presa no pé da tela ao rolar, como o AppBar no alto. */
      sticky: { true: "sticky bottom-0 z-header", false: "" },
    },
    defaultVariants: { sticky: false },
  },
);

export type BottomNavigationProps = Omit<ComponentProps<"nav">, "children" | "aria-label"> &
  VariantProps<typeof bottomNavigationVariants> & {
    /** Nome da navegação para o leitor de tela, como Navegação principal. */
    "aria-label": string;
    /** Os destinos, de três a cinco. Com dois, use abas (Tabs); com mais de cinco, um menu. */
    items: BottomNavigationItem[];
    /** Componente de link do app no lugar do <a>, como o Link do Next. */
    linkAs?: ElementType | undefined;
    /** Classes extras. Em conflito, a sua classe vence. */
    className?: string | undefined;
  };

/*
 * O destino aberto tem três sinais, para não depender só da cor (WCAG 1.4.1):
 * a pílula cheia atrás do ícone, na cor do escolhido (bg-control-selected, com 3:1
 * sobre o fundo), o ícone na cor do texto por cima dela e o nome mais forte.
 * A pílula abre do meio para os lados, só com scale e opacity. No alto
 * contraste do Windows ela some e a caixa do ícone ganha a cor de seleção do
 * sistema (forced-selected).
 */
const itemClass = cn(
  "group flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-md px-1 py-2",
  "text-center text-xs font-semibold text-fg-mid focus-ring-inset",
  "hover:text-fg-strong aria-[current=page]:text-fg-strong",
);

/**
 * BARRA DE BAIXO (BottomNavigation): os destinos principais de um app no
 * celular, de três a cinco, sempre à mão do polegar. É o BottomNavigation do
 * MUI e a Navigation bar do Material 3. Cada destino tem ícone e nome, os dois
 * sempre à vista, e o aberto ganha a pílula atrás do ícone.
 *
 * Fica num <nav> com nome, numa lista. Com href, cada destino é um link; sem
 * ele, um botão. Os dois marcam o aberto com aria-current="page", que o
 * leitor de tela lê como "página atual".
 *
 * Roda no servidor, como o Header, e aceita linkAs={Link}. Não fica presa
 * sozinha: ponha no fim da coluna da tela, ou peça sticky.
 *
 *   <BottomNavigation
 *     aria-label="Navegação principal"
 *     linkAs={Link}
 *     items={[
 *       { label: "Início", icon: House, href: "/", current: true },
 *       { label: "Buscar", icon: Search, href: "/buscar" },
 *       { label: "Perfil", icon: User, href: "/perfil" },
 *     ]}
 *   />
 */
export function BottomNavigation({
  items,
  linkAs: LinkTag = "a",
  sticky,
  className,
  ...props
}: BottomNavigationProps) {
  return (
    <nav className={cn(bottomNavigationVariants({ sticky }), className)} {...props}>
      <ul className="flex">
        {items.map((item) => {
          const content = (
            <>
              <span className="group-active:scale-press relative grid h-8 w-14 max-w-full place-items-center rounded-pill transition-[scale] duration-fast ease-out group-aria-[current=page]:forced-selected group-aria-[current=page]:text-control-selected-fg">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 scale-x-50 rounded-pill bg-control-selected opacity-0 transition-[scale,opacity] duration-base ease-out group-aria-[current=page]:scale-x-100 group-aria-[current=page]:opacity-100 forced-colors:hidden"
                />
                <Icon icon={item.icon} className="relative" />
              </span>
              {/* o nome desce de linha antes de passar da coluna (letra grande) */}
              <span className="max-w-full wrap-break-word">{item.label}</span>
            </>
          );
          const current = item.current ? "page" : undefined;
          return (
            <li key={item.label} className="min-w-0 flex-1">
              {item.href ? (
                <LinkTag href={item.href} aria-current={current} className={itemClass}>
                  {content}
                </LinkTag>
              ) : (
                <button
                  type="button"
                  aria-current={current}
                  onClick={item.onClick}
                  className={itemClass}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
