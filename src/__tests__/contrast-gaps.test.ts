import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CONTROL_BACKGROUNDS,
  CONTROL_COLORS,
  checkPairs,
  PAIRS,
  type Pair,
  type PairColor,
} from "../tokens/contrast";
import { createBrand } from "../tokens/create-brand";
import { resolveTheme } from "../tokens/resolve";
import type { Mode, SemanticName } from "../tokens/semantic";
import type { ThemeDefinition } from "../tokens/theme";
import { themes } from "../tokens/themes/index";
import { PAIR_USES, type PairUse } from "./pair-owners";

// Os furos de medição de contraste da auditoria de 2026-12-09 (Parte 2,
// "Tokens e contraste", e o erro 8). Cada bloco mostra o antes (falha) e o
// depois (passa) com as cores de verdade dos temas.

const MODES: Mode[] = ["light", "dark"];
const src = join(__dirname, "..");
const key = (fg: PairColor, bg: PairColor) => `${fg} sobre ${bg}`;
const pair = (fg: PairColor, bg: PairColor, min = 3): Pair => [fg, bg, min, "", ""];

/** O mesmo tema, com um papel trocado num modo (o "antes" de cada conserto). */
const withRole = (
  theme: ThemeDefinition,
  mode: Mode,
  role: SemanticName,
  ref: string,
): ThemeDefinition => ({
  ...theme,
  overrides: { ...theme.overrides, [mode]: { ...theme.overrides?.[mode], [role]: ref } },
});

const ratios = (theme: ThemeDefinition, mode: Mode, pairs: Pair[]) =>
  checkPairs(theme, mode, pairs).map((r) => r.ratio);

/** Os pares de uma lista que nenhum uso do mapa declara. */
const orphans = (pairs: Pair[], uses: PairUse[] = PAIR_USES) => {
  const owned = new Set(uses.flatMap((u) => u.colors.flatMap((c) => u.on.map((b) => key(c, b)))));
  return pairs.map(([fg, bg]) => key(fg, bg)).filter((k) => !owned.has(k));
};

/** Os pares que o mapa declara e a lista não mede. */
const unmeasured = (pairs: Pair[], uses: PairUse[] = PAIR_USES) => {
  const listed = new Set(pairs.map(([fg, bg]) => key(fg, bg)));
  const declared = uses.flatMap((u) => u.colors.flatMap((c) => u.on.map((b) => key(c, b))));
  return [...new Set(declared)].filter((k) => !listed.has(k));
};

describe("o mapa de uso: todo par tem dono (auditoria de 2026-12-09)", () => {
  it("todo par da lista tem pelo menos um dono", () => {
    expect(orphans(PAIRS)).toEqual([]);
  });

  it("todo par que um dono declara está na lista", () => {
    expect(unmeasured(PAIRS)).toEqual([]);
  });

  it("o trecho que prova o uso existe no arquivo citado", () => {
    const missing = PAIR_USES.flatMap(({ who, proof }) =>
      proof
        .filter(([file, snippet]) => {
          const path = join(src, file);
          return !existsSync(path) || !readFileSync(path, "utf8").includes(snippet);
        })
        .map(([file, snippet]) => `${who}: ${file} não tem "${snippet}"`),
    );
    expect(missing).toEqual([]);
  });

  it("classe pública só serve aos estados e ao realce, nunca a um componente", () => {
    const loose = PAIR_USES.filter(
      (u) =>
        u.public &&
        ![...u.colors, ...u.on].some((c) =>
          /^((bg|fg|fg-on|border)-(info|success|warning|danger)(-|$)|bg-brand-tertiary$)/.test(c),
        ),
    ).map((u) => u.who);
    expect(loose).toEqual([]);
  });

  it("os pares mortos saíram, e com eles a lista falharia", () => {
    const dead = [
      pair("fg-on-brand-strong", "fg-brand-strong-hover", 4.5),
      pair("brand-secondary-strong", "bg-surface-soft"),
    ];
    for (const [fg, bg] of dead)
      expect(PAIRS.map(([f, b]) => key(f, b))).not.toContain(key(fg, bg));
    expect(orphans([...PAIRS, ...dead])).toEqual([
      "fg-on-brand-strong sobre fg-brand-strong-hover",
      "brand-secondary-strong sobre bg-surface-soft",
    ]);
  });

  it("sem os pares novos, o mapa acusa o que faltava medir", () => {
    const added = new Set([
      ...(["bg-band", "bg-brand-tertiary"] as const).map((bg) => key("bg-track", bg)),
      ...(["list-item-highlight", "list-item-pressed"] as const).map((bg) => key("fg-strong", bg)),
      key("fg-brand", "bg-page"),
      key("border-focus", "bg-brand-soft"),
    ]);
    const before = PAIRS.filter(([fg, bg]) => !added.has(key(fg, bg)));
    expect(unmeasured(before).sort()).toEqual([...added].sort());
  });
});

describe("todo fundo que recebe controle tem o mesmo conjunto de pares (R-015)", () => {
  const expected = CONTROL_COLORS.map(([color, min]) => `${color} ${min}`).sort();

  it.each(CONTROL_BACKGROUNDS.map(([bg]) => [bg]))("%s", (bg) => {
    const names = new Set(CONTROL_COLORS.map(([color]) => color));
    const measured = PAIRS.filter(([fg, b]) => b === bg && names.has(fg as SemanticName))
      .map(([fg, , min]) => `${fg} ${min}`)
      .sort();
    expect(measured).toEqual(expected);
  });
});

describe("Pet escuro: a trilha do Slider na faixa e no realce", () => {
  const pet = themes.find((t) => t.id === "pet");
  if (!pet) throw new Error("tema pet não encontrado");
  const track = [pair("bg-track", "bg-band"), pair("bg-track", "bg-brand-tertiary")];

  it("antes (neutral.500): 2,94:1, abaixo de 3:1", () => {
    const before = ratios(withRole(pet, "dark", "bg-track", "neutral.500"), "dark", track);
    for (const r of before) {
      expect(r).toBeLessThan(3);
      expect(r).toBeCloseTo(2.94, 2);
    }
  });

  it("depois (neutral.400): passa de 3:1 nos dois fundos", () => {
    expect(pet.overrides?.dark?.["bg-track"]).toBe("neutral.400");
    for (const r of ratios(pet, "dark", track)) expect(r).toBeGreaterThanOrEqual(3);
  });
});

describe("erro 8: o título na cor da marca (fg-brand)", () => {
  const brand = (color: string, extra = {}) =>
    createBrand({ id: "minha-marca", name: "Minha marca", color, ...extra });
  const onPage = (fg: PairColor) =>
    (["bg-page", "bg-soft", "bg-surface"] as const).map((bg) => pair(fg, bg));

  it("#FFD400: antes o título usava a cor do botão e ficava a ~1,3:1", () => {
    const r = brand("#FFD400");
    if (!r) throw new Error("marca não criada");
    for (const ratio of ratios(r.theme, "light", onPage("bg-brand")))
      expect(ratio).toBeLessThan(1.5);
  });

  it("#FFD400: depois o gerador anda na escala da marca e o título passa de 3:1", () => {
    const r = brand("#FFD400");
    if (!r) throw new Error("marca não criada");
    expect(r.brandStrong.light).toMatchObject({ from: 200, to: 500 });
    expect(r.brandStrong.dark).toBeNull();
    for (const mode of MODES)
      for (const ratio of ratios(r.theme, mode, onPage("fg-brand")))
        expect(ratio).toBeGreaterThanOrEqual(3);
    // o botão continua na cor exata da marca
    const light = resolveTheme(r.theme, "light");
    expect(light["bg-brand"].primitive).toBe("minha-marca.200");
    expect(light["fg-brand"].primitive).toBe("minha-marca.500");
    expect(r.passed).toBe(true);
  });

  it.each(["#ffe14d", "#c6f432", "#ffffff", "#7c3aed", "#0f9d58", "#e11d48"])(
    "%s: o título passa de 3:1 nos dois modos",
    (color) => {
      const r = brand(color);
      if (!r) throw new Error("marca não criada");
      for (const mode of MODES)
        for (const ratio of ratios(r.theme, mode, onPage("fg-brand")))
          expect(ratio).toBeGreaterThanOrEqual(3);
    },
  );

  it("nas 4 marcas prontas, fg-brand é a própria cor da marca", () => {
    for (const theme of themes)
      for (const mode of MODES) {
        const c = resolveTheme(theme, mode);
        expect(c["fg-brand"].value, `${theme.id} ${mode}`).toEqual(c["bg-brand"].value);
      }
  });
});

describe("marca gerada, escuro: link e controles sobre o realce", () => {
  const onHighlight = PAIRS.filter(([, bg]) => bg === "bg-brand-tertiary");

  it("antes (realce no 800): link, trilha e escolhido ficavam abaixo do mínimo", () => {
    const r = createBrand({
      id: "minha-marca",
      name: "Minha marca",
      color: "#2f9e6e",
      secondary: "#e0a64b",
      tertiary: "#d9608f",
    });
    if (!r) throw new Error("marca não criada");
    const before = withRole(r.theme, "dark", "bg-brand-tertiary", "minha-marca-tertiary.800");
    const fails = checkPairs(before, "dark", onHighlight)
      .filter((x) => !x.ok)
      .map((x) => x.pair[0]);
    expect(fails).toEqual(["fg-brand-strong", "bg-track", "bg-selected"]);
    // depois: o gerador levou o realce ao 950 e tudo passa
    expect(r.highlightStep.dark).toMatchObject({ from: 800, to: 950 });
    expect(checkPairs(r.theme, "dark", onHighlight).every((x) => x.ok)).toBe(true);
  });
});

describe("o item das listas: o fundo de verdade (list-item-*)", () => {
  const listPairs = PAIRS.filter(
    ([, bg]) => bg === "list-item-highlight" || bg === "list-item-pressed",
  );

  it("os pares do item estão na lista: texto, contorno de foco e sinal de escolhido", () => {
    expect(listPairs.map(([fg, bg]) => key(fg, bg))).toEqual([
      "fg-strong sobre list-item-highlight",
      "fg-strong sobre list-item-pressed",
      "border-focus sobre list-item-highlight",
      "border-focus sobre list-item-pressed",
      "bg-selected sobre list-item-highlight",
      "bg-selected sobre list-item-pressed",
    ]);
  });

  it("passam nas 4 marcas prontas, nos dois modos", () => {
    for (const theme of themes)
      for (const mode of MODES) {
        const fails = checkPairs(theme, mode, listPairs).filter((r) => !r.ok);
        expect(fails.map((r) => `${theme.id} ${mode} ${key(r.pair[0], r.pair[1])}`)).toEqual([]);
      }
  });
});
