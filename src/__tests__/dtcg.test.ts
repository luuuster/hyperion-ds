import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { componentTokens } from "../tokens/components.ts";
import {
  checkDtcg,
  colorFromCss,
  cubicBezierValue,
  durationValue,
  fluidDimension,
  fontFamilyValue,
  foundationKey,
  shadowValue,
} from "../tokens/dtcg-format.ts";
import { foundationGroups } from "../tokens/foundations.ts";
import { brandTokensJson, createBrand, themeIds } from "../tokens/index.ts";

// relatório de 2026-11-30, item 91: o JSON dizia seguir o DTCG, mas sombras,
// tempos, curvas e medidas saíam como texto de CSS
const json: unknown = JSON.parse(readFileSync(join(__dirname, "../../tokens.json"), "utf8"));
const none = () => undefined;
/** O que está num caminho do JSON (undefined quando não existe). */
const at = (node: unknown, path: string[]): unknown =>
  path.reduce<unknown>(
    (current, key) =>
      typeof current === "object" && current !== null
        ? Object.entries(current).find(([k]) => k === key)?.[1]
        : undefined,
    node,
  );

describe("tokens.json no formato DTCG (W3C)", () => {
  it("todo token tem tipo conhecido, valor no formato e apelido que existe", () => {
    if (typeof json !== "object" || json === null) throw new Error("JSON vazio");
    expect(checkDtcg({ ...json })).toEqual([]);
  });

  it("nenhum valor de CSS sobra na árvore (var, clamp, color-mix, calc)", () => {
    const text = JSON.stringify(json, (key, value) => (key === "$extensions" ? undefined : value));
    expect(text).not.toMatch(/var\(|clamp\(|color-mix\(|calc\(|cubic-bezier\(/);
  });

  it("os tokens de componente existem para cada marca e modo, com o canto do botão", () => {
    for (const theme of themeIds)
      for (const mode of ["light", "dark"])
        for (const [group, { tokens }] of Object.entries(componentTokens))
          for (const t of tokens.filter((x) => !x.external || x.name === "button-radius")) {
            const key = t.name.startsWith(`${group}-`) ? t.name.slice(group.length + 1) : t.name;
            expect(
              at(json, ["component", theme, mode, group, key]),
              `${theme}.${mode}.${t.name}`,
            ).toBeDefined();
          }
  });

  it("todo fundamento chega ao JSON, cada um no seu lugar", () => {
    const cssOnly = JSON.stringify(
      at(json, ["$extensions", "com.franklindesigner.hyperion", "cssOnly"]),
    );
    for (const group of foundationGroups)
      for (const t of group.tokens) {
        const path = ["base", group.id, foundationKey(group.id, t.name)];
        const found = at(json, path) !== undefined || cssOnly.includes(`"${path.join(".")}"`);
        expect(found, t.name).toBe(true);
      }
  });

  it("todo token do tokens.css (os escritos à mão) chega ao JSON", () => {
    // a sombra da marca sumiu do JSON quando mudou de seletor, sem nenhum
    // teste falhar (revisão do guardião, 2026-12-01)
    const css = readFileSync(join(__dirname, "../styles/tokens.css"), "utf8");
    const cssOnly = JSON.stringify(
      at(json, ["$extensions", "com.franklindesigner.hyperion", "cssOnly"]),
    );
    const names = new Set([...css.matchAll(/^\s*--ds-([\w-]+):/gm)].map(([, name]) => name ?? ""));
    const missing = [...names].filter((name) => {
      const [group = "", ...rest] = name.split("-");
      const path = ["base", group, rest.join("-") || "$root"];
      return at(json, path) === undefined && !cssOnly.includes(`"${path.join(".")}"`);
    });
    expect(missing).toEqual([]);
  });

  it("o JSON de uma marca nova também sai no formato", () => {
    const brand = createBrand({
      id: "minha-marca",
      name: "Minha marca",
      color: "#2f9e6e",
      corners: "round",
      displayFont: "fraunces",
    });
    if (!brand) throw new Error("marca não criada");
    expect(checkDtcg(brandTokensJson(brand.theme, "teste"))).toEqual([]);
  });

  it("o conferidor pega o que está fora do formato", () => {
    const bad = {
      a: { $type: "duration", $value: "9s" },
      b: { $type: "dimension", $value: "{base.nada}" },
      c: { $type: "color", $value: "{a}" },
    };
    const problems = checkDtcg(bad);
    expect(problems).toHaveLength(3);
    expect(problems[0]).toMatch(/^a: .* não é um duration/);
    expect(problems[1]).toMatch(/^b: apelido para um token que não existe/);
    expect(problems[2]).toMatch(/^c: apelido para um duration, esperava color/);
  });
});

describe("tradução do CSS para o formato", () => {
  it("tempos em milissegundos e curvas em lista", () => {
    expect(durationValue("9s")).toEqual({ value: 9000, unit: "ms" });
    expect(durationValue("250ms")).toEqual({ value: 250, unit: "ms" });
    expect(cubicBezierValue("cubic-bezier(0.16, 1, 0.3, 1)")).toEqual([0.16, 1, 0.3, 1]);
  });

  it("medida fluida sai no tamanho do computador", () => {
    expect(fluidDimension("clamp(1.0625rem, 1.025rem + 0.1875vw, 1.25rem)")).toEqual({
      value: 1.25,
      unit: "rem",
    });
    expect(fluidDimension("min(72vw, 20rem)")).toEqual({ value: 20, unit: "rem" });
    expect(fluidDimension("calc(100svh - 4rem)")).toBeUndefined();
  });

  it("a fonte do next/font dá lugar ao nome que ela guarda", () => {
    expect(fontFamilyValue('var(--font-pet-display, "Poppins"), ui-sans-serif')).toEqual([
      "Poppins",
      "ui-sans-serif",
    ]);
    expect(fontFamilyValue("var(--font-x), serif")).toEqual(["serif"]);
  });

  it("a sombra vira lista, com a cor, os deslocamentos, o desfoque e o espalhamento", () => {
    const [first, second] =
      shadowValue("0 1px 2px oklch(0 0 0 / 0.06), 0 8px 24px oklch(0 0 0 / 0.08)", none) ?? [];
    expect(first?.offsetY).toEqual({ value: 1, unit: "px" });
    expect(first?.spread).toEqual({ value: 0, unit: "px" });
    expect(first?.color.alpha).toBe(0.06);
    expect(second?.blur).toEqual({ value: 24, unit: "px" });
  });

  it("as misturas de cor saem com a cor final, como no navegador", () => {
    const red = colorFromCss("color-mix(in oklch, oklch(0.6 0.2 30) 38%, transparent)", none);
    expect(red).toEqual({ l: 0.6, c: 0.2, h: 30, alpha: 0.38 });
    // metade preto, metade branco em oklab: claridade 0,5, sem saturação
    const gray = colorFromCss("color-mix(in oklab, oklch(0 0 0) 50%, oklch(1 0 0))", none);
    expect(gray?.l).toBeCloseTo(0.5);
    expect(gray?.c).toBeCloseTo(0);
    // 10% da primeira: a conta pesa cada lado (trocar as partes daria 0,9)
    const dark = colorFromCss("color-mix(in oklab, oklch(1 0 0) 10%, oklch(0 0 0))", none);
    expect(dark?.l).toBeCloseTo(0.1);
  });

  it("as misturas que o Hyperion não usa falham alto, em vez de sair outra cor", () => {
    expect(
      colorFromCss("color-mix(in oklch, oklch(0.6 0.2 30), oklch(0.5 0.1 200))", none),
    ).toBeUndefined();
    expect(
      colorFromCss("color-mix(in oklab, oklch(0 0 0) 20%, oklch(1 0 0) 20%)", none),
    ).toBeUndefined();
    expect(
      colorFromCss("color-mix(in oklch, oklch(0.6 0.2 30 / 0.15) 50%, transparent)", none),
    ).toBeUndefined();
  });

  it("o espaço entre letras do estilo de texto sai em px, no maior tamanho", () => {
    // display-2xl: -0,025em sobre 8,125rem (130 px) = -3,25 px
    const style = at(json, ["base", "typography", "display-2xl", "$value", "letterSpacing"]);
    expect(style).toEqual({ value: -3.25, unit: "px" });
  });
});

describe("nomes dentro do grupo", () => {
  it("o token com o nome do próprio grupo sai como $root, sem repetir o nome", () => {
    const base = at(json, ["base"]);
    const repeated = Object.entries(typeof base === "object" && base !== null ? base : {})
      .filter(([group, node]) => typeof node === "object" && node !== null && group in node)
      .map(([group]) => `base.${group}.${group}`);
    expect(repeated).toEqual([]);
    expect(at(json, ["base", "gutter", "$root"])).toBeDefined();
    expect(foundationKey("stagger", "stagger")).toBe("$root");
  });
});
