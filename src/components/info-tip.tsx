"use client";

import { Popover as Base } from "@base-ui/react/popover";
import { type ComponentProps, type RefObject, useId, useRef } from "react";
import { cn } from "../lib/cn.ts";
import { useInheritTheme } from "../lib/inherit-theme.ts";
import { Icon } from "./icon.tsx";
import {
  inAreaFloating,
  inAreaPortal,
  overlayOffset,
  tooltipVariants,
  useAreaCollisionPadding,
} from "./overlay-parts.tsx";

/**
 * DICA QUE ABRE COM O TOQUE (InfoTip): um botão (i) ao lado de um rótulo, que
 * abre um balão com uma explicação curta. Para a ajuda que não cabe embaixo
 * do campo, como "Por que pedimos o CPF?".
 *
 * Diferente do Tooltip, que só abre com o mouse em cima ou com o foco do
 * teclado: o InfoTip abre ao tocar ou clicar (no celular, o Tooltip não abre
 * com o toque) e também ao passar o mouse. Aberto pelo mouse, um clique no (i)
 * deixa o balão preso. Fecha com Esc, tocando fora ou no (i) de novo. As cores
 * são as da dica (tooltip), invertidas.
 *
 * O texto também é a descrição do botão (aria-describedby): o leitor de tela
 * lê o nome e a explicação assim que o (i) recebe o foco.
 *
 * O botão tem 44 px de toque sem empurrar a linha do rótulo. Com `container`,
 * o balão abre dentro de uma área e é empurrado para dentro quando o (i) está
 * perto da borda, como na tela de um celular desenhada na página.
 */
export type InfoTipProps = {
  /** A explicação do balão. Curta: uma ou duas frases. */
  children: string;
  /** O nome do botão (i) para o leitor de tela e o comando de voz, como "Sobre o CPF". */
  label: string;
  /** De que lado do (i) o balão abre. */
  side?: ComponentProps<typeof Base.Positioner>["side"] | undefined;
  /** A área onde o balão abre (padrão: a página). */
  container?: RefObject<HTMLElement | null> | undefined;
  /** Aberto agora (controlado, junto com onOpenChange). */
  open?: boolean | undefined;
  /** Começa aberto. */
  defaultOpen?: boolean | undefined;
  /** Chamado com o estado novo quando o balão abre ou fecha. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Classes do botão (i). */
  className?: string | undefined;
  /** Classes do balão. */
  popupClassName?: string | undefined;
};

export function InfoTip({
  children,
  label,
  side = "top",
  container,
  open,
  defaultOpen,
  onOpenChange,
  className,
  popupClassName,
}: InfoTipProps) {
  const anchor = useRef<HTMLSpanElement>(null);
  // o tema da âncora e o ref de quem usa, numa função estável
  const themeRef = useInheritTheme(anchor);
  // a folga até a borda, com o cabeçalho fixo descontado numa área
  const { collisionPadding, positionerRef } = useAreaCollisionPadding(container);
  // A explicação também fica no botão, como descrição (aria-describedby, o
  // padrão do Tooltip): o leitor de tela a lê junto com o nome, com o balão
  // aberto ou não, e o Tab não a leva embora antes da leitura (auditoria de
  // 2026-12-09, WCAG 4.1.2 e 1.3.1).
  const descriptionId = useId();
  // Aberto pelo mouse em cima e depois clicado: o clique prende o balão, como
  // quem clica para abrir espera. Sem isto, a Base UI fecha o balão num clique
  // que vem mais de meio segundo depois de ele abrir (a mesma auditoria).
  const byHover = useRef(false);
  const pinned = useRef(false);
  const handleOpenChange = (next: boolean, details: Base.Root.ChangeEventDetails) => {
    // o clique logo depois de abrir pelo mouse em cima (no primeiro meio
    // segundo, a Base UI mantém aberto e avisa "abriu" de novo): também
    // prende, e quem usa não recebe um segundo "abriu" com o balão já aberto
    if (next && byHover.current && details.reason === "trigger-press") {
      byHover.current = false;
      pinned.current = true;
      return;
    }
    if (!next && byHover.current && details.reason === "trigger-press") {
      details.cancel();
      byHover.current = false;
      pinned.current = true;
      return;
    }
    // preso, o balão não fecha quando o mouse sai
    if (!next && pinned.current && details.reason === "trigger-hover") {
      details.cancel();
      return;
    }
    byHover.current = next && details.reason === "trigger-hover";
    pinned.current = false;
    onOpenChange?.(next);
  };
  // só as opções que vieram (a Base UI recebe o controlado ou o de partida)
  const rootProps = {
    ...(open === undefined ? {} : { open }),
    ...(defaultOpen === undefined ? {} : { defaultOpen }),
  };
  return (
    <Base.Root {...rootProps} onOpenChange={handleOpenChange}>
      <Base.Trigger
        openOnHover
        aria-label={label}
        aria-describedby={descriptionId}
        className={cn(
          // -my-3: os 44 px de toque não empurram a linha do rótulo
          "-my-3 inline-flex size-target shrink-0 items-center justify-center rounded-pill text-fg-mid",
          "transition-colors duration-fast hover:text-fg-strong data-popup-open:text-fg-strong",
          "focus-ring",
          className,
        )}
      >
        <Icon name="info" size="sm" />
      </Base.Trigger>
      {/* Âncora invisível: marca de que tema o balão deve herdar as cores, e
          guarda o texto da descrição do botão */}
      <span ref={anchor} hidden id={descriptionId}>
        {children}
      </span>
      {/* Numa área, a mesma camada do Tooltip: a referência da posição desde
          o primeiro quadro, e o clique passa para a tela */}
      <Base.Portal container={container} className={container ? inAreaPortal : undefined}>
        <Base.Positioner
          side={side}
          sideOffset={overlayOffset}
          ref={positionerRef}
          collisionPadding={collisionPadding}
          className={cn("z-overlay", container && inAreaFloating)}
        >
          <Base.Popup
            ref={themeRef}
            aria-label={label}
            // o mesmo balão do Tooltip (tooltipVariants), numa coluna mais estreita
            className={cn(tooltipVariants({ width: "info-tip" }), popupClassName)}
          >
            <Base.Description>{children}</Base.Description>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
