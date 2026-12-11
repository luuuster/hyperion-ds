"use client";

import { Dialog as Base } from "@base-ui/react/dialog";
import type { VariantProps } from "class-variance-authority";
import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useCallback,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "../lib/cn.ts";
import { useInertOutside } from "../lib/inert-outside.ts";
import { useInheritTheme } from "../lib/inherit-theme.ts";
import { useMergedRefs } from "../lib/refs.ts";
import { revealInViewAfterFocus } from "../lib/reveal-area.ts";
import { useScrollable } from "../lib/use-scrollable.ts";
import { buttonVariants } from "./button-styles.ts";
import { drawerVariants } from "./drawer-styles.ts";
import { Icon } from "./icon.tsx";
import { OverlayBackdrop, OverlayDescription, OverlayTitle } from "./overlay-parts.tsx";

/**
 * GAVETA (drawer) — painel que entra pela lateral da tela, por cima da página.
 *
 * Serve para uma tarefa que precisa de mais espaço que uma janela (Dialog),
 * mas que tem a ver com a página que continua ali atrás: filtros de uma
 * lista, o menu do celular, os detalhes de um item.
 *
 * É feita sobre a mesma peça da janela (o Dialog da Base UI), por isso tem as
 * mesmas garantias: o foco entra e fica preso nela, Esc fecha, clicar no véu
 * fecha, o foco volta para o botão que abriu e o resto da página fica inerte
 * para leitores de tela. O título é obrigatório: é o nome da gaveta.
 *
 * Por dentro tem três partes: cabeçalho (título e botão de fechar), corpo, que
 * rola sozinho quando o conteúdo é longo, e rodapé opcional para as ações.
 * O cabeçalho e o rodapé ficam sempre à vista, menos em tela baixa (celular
 * deitado, zoom alto): ali o painel inteiro rola, para nada ficar sem alcance.
 *
 * Com `container`, a gaveta e o fundo escuro ficam dentro de uma área (a tela
 * de um celular desenhada na página), como a folha que sobe num app.
 *
 *   <Drawer>
 *     <DrawerTrigger render={<Button variant="secondary" />}>Filtros</DrawerTrigger>
 *     <DrawerContent
 *       title="Filtros"
 *       closeLabel="Fechar"
 *       footer={<DrawerClose render={<Button />}>Ver resultados</DrawerClose>}
 *     >
 *       …
 *     </DrawerContent>
 *   </Drawer>
 */
export const Drawer = Base.Root;
export const DrawerTrigger = Base.Trigger;
export const DrawerClose = Base.Close;

/** Propriedades da gaveta (Dialog.Root da Base UI): open, defaultOpen, onOpenChange, modal. */
export type DrawerProps = ComponentProps<typeof Base.Root>;
/** Propriedades do botão que abre a gaveta. */
export type DrawerTriggerProps = ComponentProps<typeof Base.Trigger>;
/** Propriedades de um botão que fecha a gaveta. */
export type DrawerCloseProps = ComponentProps<typeof Base.Close>;

export type DrawerContentProps = Omit<ComponentProps<typeof Base.Popup>, "title" | "className"> &
  // `contained` sai do `container`: quem usa passa a área, e não a variante
  Omit<VariantProps<typeof drawerVariants>, "contained"> & {
    /**
     * Título da gaveta (obrigatório): diz do que ela trata e é o nome dela
     * para leitores de tela. Costuma ser texto; pode ser uma logo, desde que
     * leve junto um texto escondido (sr-only) com o nome, como no menu do
     * celular: <><Logo aria-hidden /><span className="sr-only">Menu</span></>.
     */
    title: ReactNode;
    /** Uma frase de contexto, abaixo do título. */
    description?: string | undefined;
    /** Nome do botão de fechar para leitores de tela, no idioma da página. */
    closeLabel: string;
    /**
     * Ações no pé da gaveta (ex.: "Ver resultados"). Ficam à vista enquanto o
     * corpo rola; em tela baixa (celular deitado, zoom alto) o painel inteiro
     * rola e o rodapé vem logo depois do conteúdo.
     */
    footer?: ReactNode | undefined;
    /** Classes extras no painel. Em conflito, a sua classe vence. */
    className?: string | undefined;
    /** O corpo da gaveta, entre o cabeçalho e o rodapé. */
    children?: ReactNode | undefined;
    /**
     * A área onde a gaveta abre (padrão: a página inteira), como a tela de um
     * celular desenhada na página. A gaveta e o fundo escuro ficam dentro
     * dela, e as medidas são as da área. A área precisa ser `relative`,
     * `isolate` (a gaveta fica no nível dela e não passa por cima de um
     * cabeçalho fixo da página) e cortar o que passa dela (`overflow-clip`).
     */
    container?: RefObject<HTMLElement | null> | undefined;
  };

export function DrawerContent({
  title,
  description,
  closeLabel,
  footer,
  side,
  size,
  container,
  className,
  children,
  ref,
  ...props
}: DrawerContentProps) {
  const anchor = useRef<HTMLSpanElement>(null);
  // o tema da âncora e o ref de quem usa, numa função estável
  const themeRef = useInheritTheme(anchor, ref);
  // numa área, ao abrir, a área vem para a vista se não estiver (lib/reveal-area):
  // pelo pé, onde fica a gaveta de baixo; pelo meio, nas laterais
  const revealRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node || !container) return;
      return revealInViewAfterFocus(() => container.current, side === "bottom" ? "end" : "center");
    },
    [container, side],
  );
  const popupRef = useMergedRefs(themeRef, revealRef);
  // o resto da página fica inerte enquanto isto está aberto (ver lib/inert-outside)
  useInertOutside();
  const titleId = useId();
  // O corpo que rola precisa poder receber o foco, senão quem usa só o
  // teclado não consegue rolar um texto longo sem botões (WCAG 2.1.1). Só
  // entra na ordem do Tab quando rola de verdade, para não criar uma parada à
  // toa. A medida é a mesma da Tabela (useScrollable).
  const [measureScroll, bodyScrolls] = useScrollable<HTMLDivElement>("y");
  // Tela baixa: cabeçalho e rodapé ficam fixos e só o corpo rola. Mas num
  // celular deitado ou com zoom de 200% um rodapé alto (como a conta no menu
  // do AdotaPet) espremia o corpo até a altura zero, e os links ficavam fora
  // de alcance (WCAG 1.4.10). Quando sobra menos de 12rem para o corpo e o
  // conteúdo não cabe, o painel inteiro passa a rolar, com o rodapé logo
  // abaixo do conteúdo. A conta usa só alturas que não mudam com o modo
  // (painel, cabeçalho, rodapé e a altura natural do corpo), para ele não
  // ficar trocando de um jeito para o outro.
  const [compact, setCompact] = useState(false);
  const hasFooter = Boolean(footer);
  // O corpo só existe com a gaveta aberta: o ref de função liga a medição
  // quando ele aparece e desliga quando ele some. Volta a medir se o rodapé
  // aparecer ou sumir com a gaveta aberta.
  // biome-ignore lint/correctness/useExhaustiveDependencies: hasFooter muda quais irmãos do corpo existem e por isso refaz a medição
  const measureCompact = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node || typeof ResizeObserver === "undefined") return;
      const panel = node.parentElement;
      const header = node.previousElementSibling;
      const foot = node.nextElementSibling;
      const check = () => {
        const fixed =
          (header instanceof HTMLElement ? header.offsetHeight : 0) +
          (foot instanceof HTMLElement ? foot.offsetHeight : 0);
        const room = (panel?.clientHeight ?? 0) - fixed;
        const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const tight = Boolean(panel) && room < 12 * rem && node.scrollHeight > room + 1;
        // A tela ficou baixa com o foco no próprio corpo (girou o celular): o
        // corpo vai perder a parada de Tab, então o foco passa para o painel,
        // que é quem rola agora. Sem isso o foco sumia (WCAG 2.4.3).
        if (tight && node.ownerDocument.activeElement === node && panel instanceof HTMLElement) {
          panel.focus({ preventScroll: true });
        }
        setCompact(tight);
      };
      const observer = new ResizeObserver(check);
      for (const part of [node, panel, header, foot, ...node.children]) {
        if (part) observer.observe(part);
      }
      // o que entra no corpo depois de a gaveta abrir (uma lista que carrega,
      // um aviso) também conta, como no useScrollable
      const added = new MutationObserver((changes) => {
        for (const change of changes) {
          for (const child of change.addedNodes) {
            if (child instanceof Element) observer.observe(child);
          }
        }
        check();
      });
      added.observe(node, { childList: true });
      check();
      return () => {
        observer.disconnect();
        added.disconnect();
      };
    },
    [hasFooter],
  );
  // O corpo liga as duas medições: se ele rola e se a tela é baixa
  const body = useCallback(
    (node: HTMLDivElement | null) => {
      const stopScroll = measureScroll(node);
      const stopCompact = measureCompact(node);
      return () => {
        stopScroll?.();
        stopCompact?.();
      };
    },
    [measureScroll, measureCompact],
  );
  // Em tela baixa quem rola é o painel, então o corpo não precisa de foco próprio
  const scrolls = bodyScrolls && !compact;
  // A folga dos lados cresce numa janela larga. Numa área (container), fica a
  // menor: o sm: olha a janela do navegador, e não a área
  const padX = container ? "px-6" : "px-6 sm:px-8";

  return (
    <>
      {/* Âncora invisível: marca de que tema a gaveta deve herdar as cores */}
      <span ref={anchor} hidden />
      <Base.Portal container={container}>
        <OverlayBackdrop contained={Boolean(container)} />
        <Base.Popup
          ref={popupRef}
          // a roda do mouse rola a gaveta, e não a página que está atrás
          data-lenis-prevent
          // camada que esconde a página: lib/inert-outside.ts deixa a página
          // inerte mesmo antes de o foco entrar na gaveta
          data-ds-modal=""
          data-compact={compact ? "" : undefined}
          className={cn(
            drawerVariants({ side, size, contained: Boolean(container) }),
            compact && "overflow-y-auto overscroll-contain",
            className,
          )}
          {...props}
        >
          <div
            className={cn(
              "border-soft flex shrink-0 items-start justify-between gap-4 border-b py-4",
              padX,
            )}
          >
            <div className="min-w-0 space-y-1 pt-2">
              <OverlayTitle id={titleId}>{title}</OverlayTitle>
              {description ? <OverlayDescription>{description}</OverlayDescription> : null}
            </div>
            <Base.Close
              aria-label={closeLabel}
              className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "-mr-2 shrink-0")}
            >
              <Icon name="close" />
            </Base.Close>
          </div>
          {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: o nome só entra junto com role="region", quando o corpo rola */}
          <div
            ref={body}
            data-drawer-body=""
            // quando rola, vira uma região com o nome da gaveta e recebe o foco
            role={scrolls ? "region" : undefined}
            aria-labelledby={scrolls ? titleId : undefined}
            tabIndex={scrolls ? 0 : undefined}
            className={cn(
              "py-6 focus-ring-inset",
              padX,
              // em tela baixa o corpo cresce até o tamanho do conteúdo, e quem rola é o painel
              compact ? "flex-none" : "min-h-0 flex-1 overflow-y-auto overscroll-contain",
            )}
          >
            {children}
          </div>
          {footer ? (
            <div className={cn("border-soft shrink-0 border-t py-4", padX)}>{footer}</div>
          ) : null}
        </Base.Popup>
      </Base.Portal>
    </>
  );
}
