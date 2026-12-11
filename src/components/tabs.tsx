"use client";

import { Tabs as Base } from "@base-ui/react/tabs";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import type { WithStringClassName } from "../lib/string-class-name.ts";

/** Propriedades das abas: as do Tabs.Root da Base UI (value, defaultValue, onValueChange…). */
export type TabsProps = WithStringClassName<ComponentProps<typeof Base.Root>>;
/**
 * Propriedades da fileira de abas (Tabs.List da Base UI). O nome é
 * obrigatório: aria-label, ou aria-labelledby com o id de um título visível
 * (o padrão de abas do WAI-ARIA; o leitor de tela diz do que são as abas).
 */
export type TabsListProps = WithStringClassName<ComponentProps<typeof Base.List>> &
  ({ "aria-label": string } | { "aria-labelledby": string });
/** Propriedades de uma aba (Tabs.Tab da Base UI): value liga a aba ao painel. */
export type TabProps = WithStringClassName<ComponentProps<typeof Base.Tab>>;
/** Propriedades do painel de uma aba (Tabs.Panel da Base UI): o mesmo value da aba. */
export type TabsPanelProps = WithStringClassName<ComponentProps<typeof Base.Panel>>;

/**
 * ABAS — alternam entre blocos de conteúdo do mesmo nível, sem sair da página.
 *
 * Feitas sobre a Base UI, que já segue o padrão de abas do WAI-ARIA:
 * setas ← → movem entre as abas, Tab entra no painel, e leitores de tela
 * anunciam "aba 2 de 3, selecionada".
 * A aba ativa é marcada por uma barra que desliza e pelo texto mais forte, não
 * apenas pela cor. Só a posição da barra anima (transform); a largura troca na
 * hora, porque animar largura faz o navegador recalcular o layout a cada quadro.
 *
 *   <Tabs defaultValue="uso">
 *     <TabsList aria-label="Partes do componente">
 *       <Tab value="uso">Uso</Tab>
 *       <Tab value="codigo">Código</Tab>
 *     </TabsList>
 *     <TabsPanel value="uso">…</TabsPanel>
 *     <TabsPanel value="codigo">…</TabsPanel>
 *   </Tabs>
 *
 * Com muitas abas numa tela estreita, a fileira rola para o lado. Para
 * quebrar em linhas, ponha className="flex-wrap" na TabsList:
 *
 *   <TabsList aria-label="Partes do componente" className="flex-wrap">
 *
 * A barra fica embaixo da aba ativa, em qualquer linha.
 */
export function Tabs({ className, ...props }: TabsProps) {
  return <Base.Root className={cn("space-y-6", className)} {...props} />;
}

export function TabsList({ className, children, ...props }: TabsListProps) {
  return (
    <Base.List
      // as setas já trocam de aba (o conteúdo aparece na hora, sem custo)
      activateOnFocus
      className={cn("border-soft relative flex gap-2 overflow-x-auto border-b", className)}
      {...props}
    >
      {children}
      {/* Barra da aba ativa: a Base UI informa a posição e a largura em variáveis.
          Só a posição anima; a largura acompanha a aba sem transição. Com as
          abas quebradas em mais de uma linha (um flex-wrap de quem usa), a
          barra sobe até o pé da aba ativa: --active-tab-bottom é a distância
          dele até o pé da fileira. Numa linha só, sem respiro embaixo da
          fileira, ela vale 0. Ao trocar de linha, a barra desliza na diagonal
          (receita R-027) */}
      {/* na cor do escolhido, a mesma do chip ligado e da página atual */}
      <Base.Indicator className="absolute bottom-0 left-0 h-0.5 w-(--active-tab-width) translate-x-(--active-tab-left) -translate-y-(--active-tab-bottom) rounded-pill forced-mark bg-control-selected transition-[translate] duration-base ease-out" />
    </Base.List>
  );
}

export function Tab({ className, ...props }: TabProps) {
  return (
    <Base.Tab
      className={cn(
        "flex min-h-target items-center px-4 text-body-md whitespace-nowrap text-fg-mid",
        "active:bg-surface-soft transition-colors duration-fast hover:text-fg-strong",
        // a lista corta o que passa da borda: o contorno de foco é desenhado por dentro
        "focus-ring-inset",
        "data-active:font-semibold data-active:text-fg-strong",
        "data-disabled:opacity-disabled data-disabled:pointer-events-none",
        className,
      )}
      {...props}
    />
  );
}

export function TabsPanel({ className, ...props }: TabsPanelProps) {
  // o painel recebe o foco (Tab depois das abas): o contorno pelos tokens
  return <Base.Panel className={cn("focus-ring", className)} {...props} />;
}
