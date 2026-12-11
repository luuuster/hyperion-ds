"use client";

import { Dialog as Base } from "@base-ui/react/dialog";
import type { VariantProps } from "class-variance-authority";
import { type ComponentProps, type ReactNode, type RefObject, useCallback, useRef } from "react";
import { cn } from "../lib/cn.ts";
import { useInertOutside } from "../lib/inert-outside.ts";
import { useInheritTheme } from "../lib/inherit-theme.ts";
import { useMergedRefs } from "../lib/refs.ts";
import { revealInViewAfterFocus } from "../lib/reveal-area.ts";
import type { WithStringClassName } from "../lib/string-class-name.ts";
import { buttonVariants } from "./button-styles.ts";
import { dialogVariants } from "./dialog-styles.ts";
import { Icon } from "./icon.tsx";
import { OverlayBackdrop, OverlayDescription, OverlayTitle } from "./overlay-parts.tsx";

/**
 * JANELA (modal) — interrompe a página para uma decisão ou tarefa curta.
 *
 * Feita sobre a Base UI, que cuida do que é difícil e obrigatório (WAI-ARIA):
 * o foco entra na janela e fica preso nela, Esc fecha, clicar fora fecha, o
 * foco volta para o botão que abriu, e o resto da página fica inerte para
 * leitores de tela. O título é obrigatório: é o nome da janela.
 *
 * Com `container`, a janela e o fundo escuro ficam dentro de uma área (a tela
 * de um celular desenhada na página), e não por cima da página inteira.
 *
 *   <Dialog>
 *     <DialogTrigger render={<Button />}>Excluir conta</DialogTrigger>
 *     <DialogContent title="Excluir a conta?" description="…" closeLabel="Fechar">
 *       …
 *       <DialogClose render={<Button variant="secondary" />}>Cancelar</DialogClose>
 *     </DialogContent>
 *   </Dialog>
 */
export const Dialog = Base.Root;
export const DialogTrigger = Base.Trigger;
export const DialogClose = Base.Close;

/** Propriedades da janela (Dialog.Root da Base UI): open, defaultOpen, onOpenChange, modal. */
export type DialogProps = ComponentProps<typeof Base.Root>;
/** Propriedades do botão que abre a janela (Dialog.Trigger da Base UI). */
export type DialogTriggerProps = ComponentProps<typeof Base.Trigger>;
/** Propriedades de um botão que fecha a janela (Dialog.Close da Base UI). */
export type DialogCloseProps = ComponentProps<typeof Base.Close>;

export type DialogContentProps = WithStringClassName<
  Omit<ComponentProps<typeof Base.Popup>, "title">
> &
  // `contained` sai do `container`: quem usa passa a área, e não a variante
  Omit<VariantProps<typeof dialogVariants>, "contained"> & {
    /**
     * Título da janela (obrigatório): diz do que ela trata e é o nome dela para
     * leitores de tela. Pode ser um desenho, como uma logo, desde que leve um
     * texto escondido (sr-only) com o nome.
     */
    title: ReactNode;
    /** Uma ou duas frases de contexto. */
    description?: string | undefined;
    /** Nome do botão de fechar para leitores de tela, no idioma da página. */
    closeLabel: string;
    /** O conteúdo da janela, depois do título e da descrição. */
    children?: ReactNode | undefined;
    /**
     * A área onde a janela abre (padrão: a página inteira), como a tela de um
     * celular desenhada na página. A janela fica no meio dela, e o fundo
     * escuro cobre só ela. A área precisa ser `relative`, `isolate` (a janela
     * fica no nível dela e não passa por cima de um cabeçalho fixo da página)
     * e cortar o que passa dela (`overflow-clip`).
     */
    container?: RefObject<HTMLElement | null> | undefined;
  };

export function DialogContent({
  title,
  description,
  closeLabel,
  size,
  container,
  className,
  children,
  ref,
  ...props
}: DialogContentProps) {
  const anchor = useRef<HTMLSpanElement>(null);
  // o tema da âncora e o ref de quem usa, numa função estável
  const themeRef = useInheritTheme(anchor, ref);
  // numa área, ao abrir, a janela vem para a vista se não estiver (lib/reveal-area)
  const revealRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node || !container) return;
      return revealInViewAfterFocus(() => node, "center");
    },
    [container],
  );
  const popupRef = useMergedRefs(themeRef, revealRef);
  // o resto da página fica inerte enquanto isto está aberto (ver lib/inert-outside)
  useInertOutside();
  return (
    <>
      {/* Âncora invisível: marca de que tema a janela deve herdar as cores */}
      <span ref={anchor} hidden />
      <Base.Portal container={container}>
        <OverlayBackdrop contained={Boolean(container)} />
        <Base.Popup
          ref={popupRef}
          // a roda do mouse rola a janela, e não a página que está atrás
          data-lenis-prevent
          // camada que esconde a página: lib/inert-outside.ts deixa a página
          // inerte mesmo antes de o foco entrar na janela
          data-ds-modal=""
          className={cn(
            // o lugar e a medida: na tela ou na área do container (dialog-styles.ts)
            dialogVariants({ size, contained: Boolean(container) }),
            "z-overlay overflow-y-auto",
            "space-y-5 rounded-dialog border border-overlay-border bg-overlay text-fg-strong shadow-overlay",
            "transition-[opacity,scale] duration-base ease-out",
            "data-ending-style:scale-pop data-starting-style:scale-pop data-ending-style:opacity-0 data-starting-style:opacity-0",
            className,
          )}
          {...props}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <OverlayTitle>{title}</OverlayTitle>
              {description ? <OverlayDescription>{description}</OverlayDescription> : null}
            </div>
            <Base.Close
              aria-label={closeLabel}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon" }),
                "-mt-2 -mr-2 shrink-0",
              )}
            >
              <Icon name="close" />
            </Base.Close>
          </div>
          {children}
        </Base.Popup>
      </Base.Portal>
    </>
  );
}
