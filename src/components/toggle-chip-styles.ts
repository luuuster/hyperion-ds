/**
 * Estilos do ToggleChip que também servem a uma página de servidor. Moram
 * fora do arquivo do componente, que é "use client": tudo o que sai de um
 * arquivo de navegador vira, no servidor, uma referência e não a função, e
 * chamar um deles numa página de servidor derrubava a montagem (auditoria de
 * 2026-12-01).
 */
import { cva } from "class-variance-authority";

/**
 * O CHIP: a pílula de um filtro, ligada ou não. Serve aos dois jeitos de
 * ligar: o ToggleChip, um botão com aria-pressed, e a escolha única
 * (ToggleChipChoice), um rádio com data-checked. Ligado, ele veste a cor do
 * escolhido (control-selected), a mesma da caixa marcada e da página atual.
 * O canto é o do botão: uma marca de botões retos tem chips retos. O gap é o
 * do Button sm: junta o visto do ToggleChip ao texto e, num rótulo com
 * número ("Favoritos 3"), a palavra ao número.
 */
export const toggleChipVariants = cva([
  "border-mid inline-flex min-h-target cursor-pointer items-center gap-2 rounded-button border px-4 text-label-sm",
  "hover:border-field-border-hover",
  "bg-surface text-fg-strong",
  "active:scale-press transition-[background-color,border-color,color,scale] duration-fast ease-out",
  // ligado como botão de alternância (ToggleChip)
  "aria-pressed:forced-selected aria-pressed:border-control-selected aria-pressed:bg-control-selected aria-pressed:text-control-selected-fg",
  "aria-pressed:hover:border-control-selected-hover aria-pressed:hover:bg-control-selected-hover",
  // ligado como rádio (ToggleChipChoice)
  "data-checked:forced-selected data-checked:border-control-selected data-checked:bg-control-selected data-checked:text-control-selected-fg",
  "data-checked:hover:border-control-selected-hover data-checked:hover:bg-control-selected-hover",
  // desativado: o botão (disabled) e o rádio (data-disabled)
  "disabled:opacity-disabled disabled:pointer-events-none",
  "data-disabled:opacity-disabled data-disabled:pointer-events-none",
]);

/**
 * GRUPO DE FILTROS (ToggleChipGroup e ToggleChipChoice) — os chips de um
 * mesmo assunto, com o nome do grupo sempre à vista ("Espécie", "Porte",
 * "Tema"), em cima (stacked) ou na mesma linha (inline).
 */
export const toggleChipGroupVariants = cva("", {
  variants: {
    layout: {
      /** Nome em cima e os chips embaixo: o padrão, para filtros. */
      stacked: "flex flex-col gap-3",
      /** Nome e chips na mesma linha: para um seletor curto perto do que ele muda. */
      inline: "flex flex-wrap items-center gap-x-4 gap-y-2",
    },
  },
  defaultVariants: { layout: "stacked" },
});
