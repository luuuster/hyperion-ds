import type { ThemeOverrides } from "./legacy.ts";
import type { PaletteName } from "./palettes.ts";
import type { PaletteSource } from "./scale.ts";
import type { Mode, Slot } from "./semantic.ts";

/**
 * O QUE É UM TEMA (uma marca)
 * Tema e modo são coisas diferentes:
 *   - TEMA = a marca (Portfolio, Viagens, AdotaPet…). Atributo `data-theme`.
 *     Escolhe as paletas dos 6 papéis, os cantos e as sombras.
 *   - MODO = claro ou escuro. Atributo `data-mode`. Vale para qualquer tema:
 *     ele troca o TOM da régua que cada papel usa, não a paleta.
 * Por isso toda marca ganha o modo escuro sem trabalho extra.
 */
/**
 * Nome de uma paleta: uma da biblioteca (violet, warm-gray…) ou uma das
 * paletas próprias da marca (`palettes`). O `string & {}` mantém a lista da
 * biblioteca no autocompletar do editor.
 */
export type PaletteRef = PaletteName | (string & {});
export type SlotPalette = PaletteRef | { light: PaletteRef; dark: PaletteRef };

export type ThemeDefinition = {
  /** Valor do atributo data-theme. */
  id: string;
  name: { pt: string; en: string };
  /** Tema usado quando a página não diz nenhum (fica no :root). */
  isDefault?: boolean | undefined;
  /**
   * Paletas próprias da marca (camada primitiva), quando a biblioteca não
   * tem a cor dela. Cada uma vira 11 tons pela mesma régua das outras. O
   * nome não pode repetir o de uma paleta da biblioteca nem o de um papel.
   * Exemplo: `{ "minha-marca": { kind: "color", hue: 150, seed: "#0f9d58" } }`.
   */
  palettes?: Record<string, PaletteSource> | undefined;
  /** Que paleta entra em cada papel: da biblioteca ou uma das próprias. */
  slots: Record<Slot, SlotPalette>;
  /**
   * Papéis que fogem do mapa padrão, por modo. Use pouco: cada exceção é uma
   * decisão de design registrada (com o motivo num comentário). Os nomes de
   * antes da 0.8.0 (`accent`, `bg-subtle`…) ainda são aceitos, até a 1.0.
   */
  overrides?: Partial<Record<Mode, ThemeOverrides>> | undefined;
  /** Tokens que não são cor (cantos, sombras, fontes), por modo ou para os dois. */
  extra?: {
    both?: Record<string, string> | undefined;
    light?: Record<string, string> | undefined;
    dark?: Record<string, string> | undefined;
  };
  /** Comentário que abre o bloco do tema no CSS gerado. */
  note?: string | undefined;
};

/**
 * Define uma marca. O id fica guardado com o texto exato ("pet", e não só
 * "um texto"): assim a lista das marcas prontas (ThemeId) sai dos próprios
 * arquivos de tema, sem ser escrita de novo à mão.
 */
export const defineTheme = <Id extends string>(theme: ThemeDefinition & { id: Id }) => theme;

export const slotPalette = (slot: SlotPalette, mode: Mode): PaletteRef =>
  typeof slot === "string" ? slot : slot[mode];
