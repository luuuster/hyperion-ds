"use client";

import { Menu as Base } from "@base-ui/react/menu";
import { type ComponentProps, type RefObject, useRef } from "react";
import { cn } from "../lib/cn.ts";
import { useInheritTheme } from "../lib/inherit-theme.ts";
import type { WithStringClassName } from "../lib/string-class-name.ts";
import {
  inAreaFloating,
  inAreaPortal,
  listItemVariants,
  listMaxHeight,
  overlayOffset,
  popupVariants,
  useAreaCollisionPadding,
} from "./overlay-parts.tsx";

/**
 * MENU — uma lista curta de ações que abre a partir de um botão.
 *
 * Feito sobre a Base UI, que segue o padrão de menu do WAI-ARIA: Enter ou
 * Espaço abre, setas ↑ ↓ percorrem, digitar uma letra pula para o item, Esc
 * fecha e devolve o foco ao botão. Para navegar entre páginas use links
 * comuns; menu é para ações.
 *
 * Com `container`, o menu abre dentro de uma área (a tela de um celular
 * desenhada na página) e não passa da borda dela. Com `anchor`, ele sai de
 * outro elemento que não o MenuTrigger, como um ícone que se segura.
 *
 *   <Menu>
 *     <MenuTrigger render={<Button variant="secondary" />}>Opções</MenuTrigger>
 *     <MenuContent>
 *       <MenuItem onClick={…}>Duplicar</MenuItem>
 *       <MenuSeparator />
 *       <MenuItem onClick={…}>Excluir</MenuItem>
 *     </MenuContent>
 *   </Menu>
 */
export const Menu = Base.Root;
export const MenuTrigger = Base.Trigger;

/** Propriedades do menu (Menu.Root da Base UI): open, defaultOpen, onOpenChange, modal. */
export type MenuProps = ComponentProps<typeof Base.Root>;
/** Propriedades do botão que abre o menu (Menu.Trigger da Base UI). */
export type MenuTriggerProps = ComponentProps<typeof Base.Trigger>;

export type MenuContentProps = WithStringClassName<ComponentProps<typeof Base.Popup>> &
  Pick<ComponentProps<typeof Base.Positioner>, "align" | "side" | "anchor"> & {
    /**
     * A área onde o menu abre (padrão: a página), como a tela de um celular
     * desenhada na página. O menu fica dentro dela e é empurrado para dentro
     * quando o botão está perto da borda; para isso a área corta o que passa
     * dela (overflow-clip). Ela também é `isolate`: o menu fica no nível
     * dela e não passa por cima de um cabeçalho fixo da página. Com o
     * `defaultOpen` do Menu, ele abre na página: no primeiro desenho a área
     * ainda não existe.
     */
    container?: RefObject<HTMLElement | null> | undefined;
  };

export function MenuContent({
  className,
  align = "start",
  side = "bottom",
  anchor,
  container,
  ref,
  ...props
}: MenuContentProps) {
  const themeAnchor = useRef<HTMLSpanElement>(null);
  // o tema da âncora e o ref de quem usa, numa função estável
  const themeRef = useInheritTheme(themeAnchor, ref);
  // a folga até a borda, com o cabeçalho fixo descontado. O menu vira,
  // encolhe e rola por dentro; só rola a página quando nem o piso cabe
  const { collisionPadding, positionerRef } = useAreaCollisionPadding(container, "list", anchor);
  return (
    <>
      {/* Âncora invisível: marca de que tema o menu deve herdar as cores */}
      <span ref={themeAnchor} hidden />
      <Base.Portal container={container} className={container ? inAreaPortal : undefined}>
        <Base.Positioner
          // sem anchor, o menu sai do MenuTrigger (o padrão da Base UI)
          anchor={anchor}
          align={align}
          side={side}
          sideOffset={overlayOffset}
          ref={positionerRef}
          collisionPadding={collisionPadding}
          className={cn("z-overlay", container && inAreaFloating)}
        >
          <Base.Popup
            ref={themeRef}
            // a lista rola por dentro quando não cabe (tela baixa, zoom alto), e
            // a roda do mouse rola ela, não a página travada atrás
            data-lenis-prevent
            className={cn(
              popupVariants(),
              // a altura com piso (um item e um respiro) e nunca mais largo que
              // o espaço que sobra (tela estreita, letra grande, uma área pequena)
              listMaxHeight,
              "max-w-(--available-width) min-w-[min(var(--ds-menu-min-width),var(--available-width))] overflow-y-auto",
              className,
            )}
            {...props}
          />
        </Base.Positioner>
      </Base.Portal>
    </>
  );
}

/** Propriedades de um item do menu (Menu.Item da Base UI): onClick faz a ação. */
export type MenuItemProps = WithStringClassName<ComponentProps<typeof Base.Item>>;
/** Propriedades da linha que separa grupos de itens (Menu.Separator da Base UI). */
export type MenuSeparatorProps = WithStringClassName<ComponentProps<typeof Base.Separator>>;

export function MenuItem({ className, ...props }: MenuItemProps) {
  return <Base.Item className={cn(listItemVariants(), "gap-3", className)} {...props} />;
}

export function MenuSeparator({ className, ...props }: MenuSeparatorProps) {
  return <Base.Separator className={cn("my-1.5 h-px bg-border-soft", className)} {...props} />;
}
