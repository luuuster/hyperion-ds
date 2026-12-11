import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { avatarVariants } from "../components/avatar-styles.ts";
import { badgeVariants } from "../components/badge.tsx";
import {
  paletteNames,
  palettes,
  SUPPORT_COLOR_NAMES,
  SUPPORT_COLORS,
  SUPPORT_NAMES,
} from "../tokens/index.ts";

/**
 * AS CORES DE DESTAQUE ACOMPANHAM A BIBLIOTECA DE PALETAS
 * Decisão do Franklin (2026-12-10): há uma cor de destaque para cada paleta
 * de cor da biblioteca, com o nome da paleta, e um cinza só, que segue a
 * marca. A lista mora em tokens/semantic.ts, mas quatro lugares são escritos
 * à mão e precisam acompanhar: a ligação com o Tailwind, o Badge, o Avatar e
 * (no site) a bancada do gradiente. Estes testes acusam quando um deles, ou
 * uma paleta nova, fica para trás.
 */
const styles = join(__dirname, "..", "styles");

describe("cores de destaque", () => {
  it("há uma para cada paleta de cor da biblioteca, com o nome da paleta, e o cinza", () => {
    const colorPalettes = paletteNames.filter((name) => palettes[name].kind === "color");
    const accents = SUPPORT_COLOR_NAMES.filter((color) => color !== "gray");
    expect(accents.toSorted()).toEqual(colorPalettes.toSorted());
    for (const color of accents) expect(SUPPORT_COLORS[color].palette, color).toBe(color);
    // o cinza usa o cinza da marca, e não um dos cinzas da biblioteca
    expect(SUPPORT_COLORS.gray.palette).toBe("neutral");
  });

  it("todo fundo de destaque tem a classe curta do Tailwind (bg-accent-coral-mid)", () => {
    const css = readFileSync(join(styles, "index.css"), "utf8");
    for (const name of SUPPORT_NAMES.filter((token) => token.startsWith("bg-")))
      expect(css, name).toContain(`--background-color-${name.slice(3)}: var(--ds-color-${name});`);
  });

  it("Badge e Avatar aceitam todas em color", () => {
    for (const color of SUPPORT_COLOR_NAMES) {
      expect(badgeVariants({ color }).split(" "), color).toContain(`bg-accent-${color}-mid`);
      expect(avatarVariants({ color }).split(" "), color).toContain(`bg-accent-${color}`);
    }
  });

  it('color="orange", o nome de antes da 0.8.0, dá a cor de hoje (peach) até a 1.0', () => {
    expect(badgeVariants({ color: "orange" }).split(" ")).toContain("bg-accent-peach-mid");
    expect(avatarVariants({ color: "orange" }).split(" ")).toContain("bg-accent-peach");
  });
});
