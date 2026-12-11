import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ElementType, ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { Container } from "./container.tsx";
import { HeaderMenu } from "./header-menu.tsx";

/**
 * CABEÇALHO DO SITE (Header) — a faixa no alto de todas as páginas de um
 * site: a logo, que leva ao início, os links das páginas principais, com a
 * página atual marcada, e as ações (idioma, modo escuro, um botão de
 * contato). Num espaço estreito, links e ações vão para um menu que abre em
 * tela cheia pelo botão "Menu", a gaveta (Drawer) do Hyperion. É o UI shell
 * header do Carbon e o Service navigation do GOV.UK.
 *
 * Para o alto de uma tela de aplicativo, com voltar e o título da tela, use
 * o AppBar.
 *
 * O cabeçalho mede o próprio espaço (@container), e não a janela: dentro de
 * uma moldura ou de uma coluna, ele vira menu quando falta lugar ali.
 *
 * Roda no servidor, como o Breadcrumb e a Paginação, e aceita linkAs={Link}
 * de uma página de servidor. Só o menu (header-menu.tsx) roda no navegador.
 * Num layout do Next, que não é desenhado de novo quando a página troca, o
 * current ficaria parado na primeira página: ponha o Header num componente
 * "use client" que lê o endereço com usePathname e marca o current a cada
 * troca (o exemplo está na página do Header, em Faça e não faça).
 *
 * A página atual leva aria-current="page" (o leitor de tela diz "página
 * atual") e aparece em negrito, na cor da marca e sublinhada: nunca só pela
 * cor (WCAG 1.4.1). O menu prende o foco, fecha com Esc e devolve o foco ao
 * botão "Menu" (tudo da gaveta). Escolher um link e o voltar do navegador
 * fecham o menu.
 *
 *   <Header
 *     logo={<a href="/" className="inline-flex min-h-target items-center">Minha marca</a>}
 *     navLabel="Navegação principal"
 *     links={[
 *       { href: "/", label: "Início", current: true },
 *       { href: "/sobre", label: "Sobre" },
 *     ]}
 *     actions={<ModeToggle label="Modo escuro" />}
 *     menuLabel="Menu"
 *     closeLabel="Fechar o menu"
 *   />
 */

/** Um link do cabeçalho. */
export type HeaderLink = {
  /** Para onde vai. */
  href: string;
  /** O texto do link, curto: o nome da página. */
  label: string;
  /** É a página aberta agora (aria-current="page"). */
  current?: boolean | undefined;
};

/** A faixa do cabeçalho: fundo da página, borda de baixo e, se pedir, presa no alto. */
export const headerVariants = cva("border-soft bg-page @container border-b text-fg-strong", {
  variants: {
    /**
     * Fica preso no alto ao rolar a página. Declare a altura dele no <html>
     * (scroll-padding-top), para o foco do teclado não ficar escondido
     * embaixo dele (WCAG 2.4.11). O var(--ds-header-height) vale enquanto ele
     * cabe numa linha: com a letra do navegador em 200% num celular, a logo e
     * o Menu podem ir para duas linhas, e ele fica mais alto que o token. Aí
     * o mais seguro é prendê-lo só no espaço largo (className="lg:sticky
     * lg:top-0 lg:z-header", sem sticky), como faz o site do Hyperion.
     */
    sticky: { true: "sticky top-0 z-header", false: "" },
  },
  defaultVariants: { sticky: false },
});

export type HeaderProps = Omit<ComponentProps<"header">, "children"> &
  VariantProps<typeof headerVariants> & {
    /**
     * A logo, já como link para o início, com o nome da marca no texto ou no
     * aria-label (que começa pelo texto que se vê, WCAG 2.5.3). Dê ao link
     * min-h-target, para ele ter os 44 px de toque.
     */
    logo: ReactNode;
    /** Os links das páginas principais. Com mais de seis, agrupe. */
    links: HeaderLink[];
    /** Nome da navegação para o leitor de tela, como Navegação principal. */
    navLabel: string;
    /** Componente de link do app no lugar do <a>, como o Link do Next. */
    linkAs?: ElementType | undefined;
    /** À direita: idioma, modo escuro e um botão. No menu do celular, vêm depois dos links. */
    actions?: ReactNode | undefined;
    /** Texto do botão que abre o menu no espaço estreito, e título do menu aberto: Menu. */
    menuLabel: string;
    /** Nome do botão de fechar o menu para o leitor de tela: Fechar o menu. */
    closeLabel: string;
    /**
     * Abaixo de que largura os links vão para o menu: md (768 px), para poucos
     * links, ou lg (1024 px, o padrão), para quatro ou mais com ações. Escolha
     * a largura em que tudo ainda cabe numa linha.
     */
    collapseBelow?: "md" | "lg" | undefined;
  };

/**
 * As classes de cada largura, escritas inteiras (o Tailwind não monta nomes).
 * @3xl é 48rem e @5xl é 64rem, a largura do próprio cabeçalho.
 */
const wide = {
  md: { nav: "@3xl:block", actions: "@3xl:flex", trigger: "@3xl:hidden", rem: 48 },
  lg: { nav: "@5xl:block", actions: "@5xl:flex", trigger: "@5xl:hidden", rem: 64 },
} as const;

/**
 * O texto do link com a largura do negrito guardada: uma cópia invisível em
 * negrito ocupa o mesmo lugar. Assim o link não muda de largura quando vira
 * a página atual, e os vizinhos não pulam ao trocar de página.
 */
function BoldSafeLabel({ children }: { children: string }) {
  return (
    <span className="grid justify-items-center">
      <span className="col-start-1 row-start-1">{children}</span>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-bold">
        {children}
      </span>
    </span>
  );
}

export function Header({
  logo,
  links,
  navLabel,
  linkAs: LinkTag = "a",
  actions,
  menuLabel,
  closeLabel,
  collapseBelow = "lg",
  sticky = false,
  className,
  ...props
}: HeaderProps) {
  const breakpoint = wide[collapseBelow];

  return (
    <header className={cn(headerVariants({ sticky }), className)} {...props}>
      {/* flex-wrap: com a letra do navegador em 200%, a logo e o botão Menu
          não cabem lado a lado num celular, e o botão desce para a linha de
          baixo em vez de sair da tela (WCAG 1.4.4) */}
      <Container className="flex min-h-header flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2">
        {/* min-w-0 e wrap-anywhere: com a letra em 200% num celular de 320 px,
            o nome da marca quebra em vez de sair da tela */}
        <div className="flex min-h-target min-w-0 items-center wrap-anywhere">{logo}</div>

        {/* Links e ações à vista só no espaço largo */}
        <nav aria-label={navLabel} className={cn("hidden", breakpoint.nav)}>
          <ul className="flex flex-wrap items-center gap-x-2">
            {links.map((link) => (
              <li key={link.href}>
                <LinkTag
                  href={link.href}
                  aria-current={link.current ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-target items-center rounded-pill px-3 text-label-md whitespace-nowrap transition-colors duration-fast",
                    // Sublinhado na cor da marca: fixo na página atual; nos
                    // outros, cresce da esquerda com o mouse ou o foco
                    "after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:origin-left after:rounded-pill after:bg-fg-brand-strong after:transition-transform after:duration-base after:ease-out",
                    link.current
                      ? "font-bold text-fg-brand-strong after:scale-x-100 after:forced-mark"
                      : "text-fg-mid after:scale-x-0 hover:text-fg-strong hover:after:scale-x-100 focus-visible:text-fg-strong focus-visible:after:scale-x-100",
                  )}
                >
                  <BoldSafeLabel>{link.label}</BoldSafeLabel>
                </LinkTag>
              </li>
            ))}
          </ul>
        </nav>
        {actions ? (
          <div className={cn("hidden items-center gap-2", breakpoint.actions)}>{actions}</div>
        ) : null}

        <HeaderMenu
          menuLabel={menuLabel}
          closeLabel={closeLabel}
          triggerClassName={breakpoint.trigger}
          wideFromRem={breakpoint.rem}
        >
          <nav aria-label={navLabel}>
            <ul className="divide-soft border-soft divide-y border-b">
              {links.map((link) => (
                <li key={link.href}>
                  <LinkTag
                    href={link.href}
                    aria-current={link.current ? "page" : undefined}
                    className={cn(
                      "flex min-h-16 items-center font-display text-2xl font-semibold",
                      // a página atual: cor da marca e sublinhado (não só a cor)
                      link.current
                        ? "text-fg-brand-strong underline decoration-2 underline-offset-8"
                        : "text-fg-strong",
                    )}
                  >
                    {link.label}
                  </LinkTag>
                </li>
              ))}
            </ul>
          </nav>
          {actions ? <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div> : null}
        </HeaderMenu>
      </Container>
    </header>
  );
}
