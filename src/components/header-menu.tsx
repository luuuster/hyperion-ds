"use client";

// "use client": o menu abre e fecha, e fecha sozinho quando o cabeçalho fica
// largo. Fica num arquivo só dele para o Header rodar no servidor e aceitar
// linkAs={Link} direto num layout do Next (um componente não passa do
// servidor para o navegador como valor, e o Next para a montagem).
import { type ReactNode, useCallback, useRef, useState } from "react";
import { Button } from "./button.tsx";
import { Drawer, DrawerContent, DrawerTrigger } from "./drawer.tsx";
import { Icon } from "./icon.tsx";

/**
 * O MENU DO CABEÇALHO NO ESPAÇO ESTREITO — peça interna do Header, fora das
 * exportações do pacote. O botão "Menu" abre a gaveta (Drawer) em tela
 * cheia com o que o Header desenhou (links e ações).
 */
export type HeaderMenuProps = {
  /** Os links e as ações do menu, já desenhados pelo Header. */
  children: ReactNode;
  /** Texto do botão e título do menu aberto. */
  menuLabel: string;
  /** Nome do botão de fechar o menu. */
  closeLabel: string;
  /** Classe que esconde o botão "Menu" no espaço largo (@3xl:hidden ou @5xl:hidden). */
  triggerClassName: string;
  /** A largura do cabeçalho, em rem, a partir da qual os links ficam à vista. */
  wideFromRem: number;
};

export function HeaderMenu({
  children,
  menuLabel,
  closeLabel,
  triggerClassName,
  wideFromRem,
}: HeaderMenuProps) {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement | null>(null);
  // Fechou porque o cabeçalho ficou largo: o botão "Menu" some e não pode
  // receber o foco de volta; ele vai para a logo
  const widened = useRef(false);

  // O cabeçalho ficou largo com o menu aberto (girou o tablet, tirou o zoom):
  // o botão "Menu" some, mas o véu e a trava da página ficariam. O menu fecha.
  const closeWhenWide = useCallback(
    (trigger: HTMLElement | null) => {
      const node = trigger?.closest("header") ?? null;
      header.current = node;
      if (!node || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(([entry]) => {
        const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        if (entry && entry.contentRect.width >= wideFromRem * rem) {
          widened.current = true;
          setOpen(false);
        }
      });
      observer.observe(node);
      return () => {
        observer.disconnect();
        header.current = null;
      };
    },
    [wideFromRem],
  );

  // Escolher um link fecha o menu, e o voltar do navegador (ou do Android)
  // também: com o cabeçalho no layout, ele continua na tela depois de trocar
  // de página, e o menu ficaria aberto por cima da página nova. Os links vêm
  // prontos do Header, então o clique é ouvido no menu inteiro.
  const closeOnLeave = useCallback((content: HTMLElement | null) => {
    if (!content) return;
    const controller = new AbortController();
    const close = () => setOpen(false);
    content.addEventListener(
      "click",
      (event) => {
        if (event.target instanceof Element && event.target.closest("a[href]")) close();
      },
      { signal: controller.signal },
    );
    window.addEventListener("popstate", close, { signal: controller.signal });
    return () => controller.abort();
  }, []);

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (next) widened.current = false;
        setOpen(next);
      }}
    >
      <DrawerTrigger
        ref={closeWhenWide}
        render={<Button variant="secondary" size="sm" className={triggerClassName} />}
      >
        <Icon name="menu" />
        <span>{menuLabel}</span>
      </DrawerTrigger>
      <DrawerContent
        title={menuLabel}
        closeLabel={closeLabel}
        side="right"
        size="full"
        // fundo da página, como o próprio cabeçalho
        className="bg-page"
        // fechou porque ficou largo: o foco vai para a logo (o primeiro link
        // do cabeçalho), e não para o botão Menu, que sumiu
        finalFocus={() =>
          widened.current ? (header.current?.querySelector<HTMLElement>("a") ?? true) : true
        }
      >
        <div ref={closeOnLeave}>{children}</div>
      </DrawerContent>
    </Drawer>
  );
}
