"use client";

import { Tooltip as Base } from "@base-ui/react/tooltip";
import {
  type ComponentProps,
  cloneElement,
  type ReactElement,
  type RefObject,
  useId,
  useRef,
} from "react";
import { cn } from "../lib/cn.ts";
import { useInheritTheme } from "../lib/inherit-theme.ts";
import { useLoadedElement } from "../lib/loaded-element.ts";
import {
  inAreaFloating,
  inAreaPortal,
  overlayOffset,
  tooltipVariants,
  useAreaCollisionPadding,
} from "./overlay-parts.tsx";

/**
 * DICA (tooltip) — um texto curto que aparece ao passar o mouse ou ao focar um
 * elemento pelo teclado. Serve para dar nome ou contexto a um controle, quase
 * sempre um botão só com ícone.
 *
 * Feito sobre a Base UI: aparece no hover e no foco, some com Esc, e continua
 * na tela se o mouse for para cima dele (WCAG 1.4.13).
 *
 * A dica não substitui o nome do controle: o botão continua precisando de
 * aria-label. Quando o texto da dica é diferente desse nome (um atalho, uma
 * explicação), ele fica ligado ao elemento como descrição (aria-describedby,
 * o padrão do WAI-ARIA e do Radix), e o leitor de tela ouve os dois; quando é
 * igual, não se repete. E nunca guarde na dica uma informação de que a pessoa
 * precisa para concluir a tarefa: em telas de toque ela não aparece (para
 * isso, o InfoTip, que abre com o toque).
 *
 * Com `container`, a dica abre dentro de uma área e é empurrada para dentro
 * quando o controle está perto da borda, como na tela de um celular desenhada
 * na página.
 *
 *   <Tooltip content="Copiar o link">
 *     <Button size="icon" variant="ghost" aria-label="Copiar o link">…</Button>
 *   </Tooltip>
 */
type TooltipText =
  | {
      /** O texto da dica. Curto: uma frase sem ponto final. */
      content: string;
      label?: never;
    }
  | {
      content?: never;
      /**
       * O texto da dica, no nome antigo.
       * @deprecated Use `content`. No InfoTip, `label` é o nome do botão; aqui
       * ele era o texto, e um nome com dois sentidos confundia (auditoria de
       * 2026-12-01). Sai na versão 1.0.
       */
      label: string;
    };

export type TooltipProps = TooltipText & {
  /** O elemento que recebe a dica (um só, e que aceite foco). */
  children: ReactElement<Record<string, unknown>>;
  /** De que lado do elemento a dica aparece. */
  side?: ComponentProps<typeof Base.Positioner>["side"] | undefined;
  /**
   * A área onde a dica abre (padrão: a página), como a tela de um celular
   * desenhada na página. Com `defaultOpen`, a dica abre na página: no primeiro
   * desenho a área ainda não existe.
   */
  container?: RefObject<HTMLElement | null> | undefined;
  /** Aberta agora (controlada, junto com onOpenChange). */
  open?: boolean | undefined;
  /** Começa aberta. */
  defaultOpen?: boolean | undefined;
  /** Chamado com o estado novo quando a dica abre ou fecha. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Espera, em milissegundos, até a dica abrir com o mouse (padrão da Base UI: 600). */
  delay?: number | undefined;
  /** Classes do balão. */
  popupClassName?: string | undefined;
  /**
   * Classes do balão, no nome antigo.
   * @deprecated Use `popupClassName`. Sai na versão 1.0.
   */
  className?: string | undefined;
};

export function Tooltip({
  content,
  label,
  children,
  side = "top",
  container,
  open,
  defaultOpen,
  onOpenChange,
  delay,
  popupClassName,
  className,
}: TooltipProps) {
  // A dica lê as props do elemento (o nome e a descrição dele). Vindo de uma
  // página do servidor, ele pode chegar como peça lazy, sem props, e o
  // prerender do Next parava (2026-12-02 e 2026-12-13): primeiro, o elemento
  // carregado.
  const element = useLoadedElement(children);
  const anchor = useRef<HTMLSpanElement>(null);
  // o tema da âncora e o ref de quem usa, numa função estável
  const themeRef = useInheritTheme(anchor);
  // a folga até a borda, com o cabeçalho fixo descontado numa área
  const { collisionPadding, positionerRef } = useAreaCollisionPadding(container);
  const text = content ?? label ?? "";
  // A descrição para o leitor de tela: só quando a dica diz algo além do nome
  // do elemento (antes ela nunca chegava ao leitor de tela; revisão de
  // 2026-12-02). Fica num texto escondido sempre presente, e não no balão,
  // que só existe aberto.
  const descriptionId = useId();
  // o nome do elemento: o aria-label ou, sem ele, o texto que ele mostra
  const asText = (value: unknown) => (typeof value === "string" ? value : undefined);
  const name = asText(element.props["aria-label"]) ?? asText(element.props["children"]);
  const describes = text.trim() !== "" && name?.trim() !== text.trim();
  // a descrição que o elemento já tinha continua, e a da dica vem depois
  const ownDescription = element.props["aria-describedby"];
  const describedBy = [typeof ownDescription === "string" ? ownDescription : "", descriptionId]
    .filter(Boolean)
    .join(" ");
  // a lista vai no próprio elemento: a Base UI deixa as props dele por cima
  // das do Trigger, e a descrição própria apagava a da dica
  const trigger = describes ? cloneElement(element, { "aria-describedby": describedBy }) : element;
  // só as opções que vieram (a Base UI recebe o controlado ou o de partida)
  const rootProps = {
    ...(open === undefined ? {} : { open }),
    ...(defaultOpen === undefined ? {} : { defaultOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange: (next: boolean) => onOpenChange(next) }),
  };
  return (
    <Base.Root {...rootProps}>
      <Base.Trigger render={trigger} {...(delay === undefined ? {} : { delay })} />
      {/* Âncora invisível: marca de que tema a dica deve herdar as cores; e,
          quando a dica diz algo além do nome, guarda o texto da descrição */}
      <span ref={anchor} hidden id={describes ? descriptionId : undefined}>
        {describes ? text : null}
      </span>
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
            className={cn(tooltipVariants({ width: "tooltip" }), popupClassName ?? className)}
          >
            {text}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

/** Propriedades do TooltipProvider (o Provider da Base UI). */
export type TooltipProviderProps = ComponentProps<typeof Base.Provider>;

/**
 * Envolva o app (ou uma barra de ferramentas) com este componente para as
 * dicas vizinhas aparecerem sem espera quando a pessoa passa de uma para outra.
 */
export const TooltipProvider = Base.Provider;
