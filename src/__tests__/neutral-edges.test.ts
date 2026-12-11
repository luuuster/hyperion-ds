import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dtcgComponents } from "../tokens/emit-dtcg.ts";
import {
  componentTokens,
  defineTheme,
  NEUTRAL_EDGES,
  parseRef,
  resolveTheme,
  STANDARD_MAP,
  scrim,
  shadows,
  themes,
  WHITE,
} from "../tokens/index.ts";

/**
 * AS PONTAS DA RÉGUA DOS CINZAS
 * Decisão do Franklin (2026-12-10): "nunca use white ou black diretamente no
 * sistema de tokens". O branco puro é o neutral.0 e o preto puro é o
 * neutral.1000. Estes testes guardam as duas pontas: o nosso mapa não volta a
 * escrever "white" ou "black", e quem ainda escreve recebe a mesma cor.
 */
const styles = join(__dirname, "..", "styles");
const loose = /^(white|black)(\/|$)/;
// os CSS gerados de cada marca pronta (themes/pet.css…), sem a extensão
const themeFiles = readdirSync(join(styles, "themes")).map(
  (file) => `themes/${file.replace(/\.css$/, "")}`,
);

describe("branco e preto são tons da régua dos cinzas", () => {
  it("nenhum papel do mapa padrão ou de uma marca pronta aponta para white ou black", () => {
    const maps = [
      STANDARD_MAP.light,
      STANDARD_MAP.dark,
      ...themes.flatMap((theme) => [theme.overrides?.light ?? {}, theme.overrides?.dark ?? {}]),
    ];
    const found = maps.flatMap((map) =>
      Object.entries(map).filter(([, ref]) => typeof ref === "string" && loose.test(ref)),
    );
    expect(found).toEqual([]);
  });

  it("nenhum token de componente usa as variáveis antigas --ds-white e --ds-black", () => {
    const values = Object.values(componentTokens).flatMap(({ tokens }) =>
      tokens.map((token) => token.value),
    );
    expect(values.filter((value) => /--ds-(white|black)\b/.test(value))).toEqual([]);
  });

  it("no CSS gerado, --ds-white e --ds-black só aparecem como apelidos", () => {
    // pega o que os dois testes de cima não veem: o valor final de um token
    // de componente e a variável a mais de uma marca pronta
    const uses = ["primitives", "semantic", "components", "foundations", ...themeFiles].flatMap(
      (name) =>
        readFileSync(join(styles, `${name}.css`), "utf8")
          .split("\n")
          .filter((line) => /--ds-(white|black)\b/.test(line))
          .map((line) => line.trim()),
    );
    expect(uses).toEqual([
      "--ds-white: var(--ds-neutral-0);",
      "--ds-black: var(--ds-neutral-1000);",
    ]);
  });

  it("no JSON, uma marca de fora que ainda escreve --ds-white sai com o nome de hoje", () => {
    const base = themes.find((theme) => theme.id === "portfolio");
    expect(base).toBeDefined();
    if (!base) return;
    const brand = (white: string) =>
      defineTheme({
        ...base,
        id: "marca-de-fora",
        extra: { both: { "--ds-device-status-light": `var(${white})` } },
      });
    const old = dtcgComponents([brand("--ds-white")]);
    expect(old).toEqual(dtcgComponents([brand("--ds-neutral-0")]));
    expect(JSON.stringify(old)).toContain("{primitive.color.neutral.0}");
  });

  it("neutral.0 é o branco puro, com ou sem transparência", () => {
    expect(NEUTRAL_EDGES).toEqual({ white: "neutral.0", black: "neutral.1000" });
    expect(parseRef("neutral.0")).toEqual({ kind: "white" });
    expect(parseRef("neutral.0/22")).toEqual({ kind: "white", alpha: 0.22 });
    expect(parseRef("neutral.1000/55")).toEqual({ kind: "black", alpha: 0.55 });
    for (const theme of themes) {
      const surface = resolveTheme(theme, "light")["bg-surface"];
      expect(surface.value, theme.id).toEqual(WHITE);
      expect(surface.primitive, theme.id).toBe("neutral.0");
    }
  });

  it("nenhuma cor escrita à mão nos papéis, nas sombras e no véu", () => {
    // 2026-12-11: toda cor sai da régua (um endereço como violet-gray.950) ou
    // de outro papel, e as sombras e o véu usam o preto da régua
    const handWritten = /oklch\(|oklab\(|rgba?\(|hsla?\(|#[0-9a-f]{3,8}\b/i;
    const refs = [
      STANDARD_MAP.light,
      STANDARD_MAP.dark,
      ...themes.flatMap((theme) => [theme.overrides?.light ?? {}, theme.overrides?.dark ?? {}]),
    ].flatMap((map) => Object.values(map).filter((ref) => typeof ref === "string"));
    expect(refs.filter((ref) => handWritten.test(ref))).toEqual([]);
    const effects = [...shadows.light, ...shadows.dark, ...scrim].map((token) => token.value);
    expect(effects.filter((value) => handWritten.test(value))).toEqual([]);
  });

  it("os nomes de antes da 0.8.0 dão a mesma cor até a 1.0", () => {
    expect(parseRef("white")).toEqual(parseRef("neutral.0"));
    expect(parseRef("black/55")).toEqual(parseRef("neutral.1000/55"));
    const css = readFileSync(join(styles, "primitives.css"), "utf8");
    expect(css).toContain("--ds-neutral-0: oklch(1 0 0);");
    expect(css).toContain("--ds-neutral-1000: oklch(0 0 0);");
    expect(css).toContain("--ds-white: var(--ds-neutral-0);");
    expect(css).toContain("--ds-black: var(--ds-neutral-1000);");
  });
});
