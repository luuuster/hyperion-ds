import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  brandPaletteName,
  createBrand,
  isBrandIdAvailable,
  reservedBrandIds,
  tokenGroups,
} from "../tokens/create-brand";
import { paletteNames } from "../tokens/palettes";
import { SLOTS } from "../tokens/semantic";
import { themes } from "../tokens/themes/index";

// relatório de 2026-11-30, item 73: o id ruim lançava erro, e o de uma marca
// pronta passava por cima dela
describe("createBrand e o id da marca", () => {
  const color = "#7c3aed";

  it("id vazio ou fora do formato devolve undefined, sem lançar erro", () => {
    for (const id of ["", "Minha Marca", "1marca", "marca-", "-marca", "marca--nova"]) {
      expect(() => createBrand({ id, name: "Teste", color }), id).not.toThrow();
      expect(createBrand({ id, name: "Teste", color }), id).toBeUndefined();
    }
  });

  it("o id de uma marca pronta não serve", () => {
    for (const id of reservedBrandIds) {
      expect(isBrandIdAvailable(id), id).toBe(false);
      expect(createBrand({ id, name: "Teste", color }), id).toBeUndefined();
    }
  });

  it("um id bom monta a marca", () => {
    expect(isBrandIdAvailable("minha-marca-2")).toBe(true);
    expect(createBrand({ id: "minha-marca-2", name: "Minha marca", color })?.theme.id).toBe(
      "minha-marca-2",
    );
  });
});

// auditoria de 2026-12-01: a paleta da marca não pode cair no grupo de outro token
describe("nome da paleta própria", () => {
  it("fora dos grupos de tokens, das paletas e dos papéis", () => {
    expect(brandPaletteName("minha-marca")).toBe("minha-marca");
    for (const id of ["shadow", "radius", "color", "text-forte", "coral", "accent", "brand"])
      expect(brandPaletteName(id), id).toBe(`brand-${id}`);
  });

  it("a lista de grupos cobre todo token do CSS gerado", () => {
    const styles = join(__dirname, "../styles");
    const files = [
      ...readdirSync(styles).filter((f) => f.endsWith(".css")),
      ...readdirSync(join(styles, "themes")).map((f) => `themes/${f}`),
    ];
    const css = files.map((f) => readFileSync(join(styles, f), "utf8")).join("\n");
    const firstWord = (name: string) => name.split("-")[0] ?? "";
    const known = new Set<string>([
      ...tokenGroups,
      ...paletteNames.map(firstWord),
      ...SLOTS,
      ...themes.flatMap((theme) => [theme.id, ...Object.keys(theme.palettes ?? {}).map(firstWord)]),
      "white",
      "black",
    ]);
    const unknown = [...css.matchAll(/--ds-([a-z0-9]+)/g)]
      .map(([, group]) => group ?? "")
      .filter((group) => !known.has(group));
    expect([...new Set(unknown)]).toEqual([]);
  });
});
