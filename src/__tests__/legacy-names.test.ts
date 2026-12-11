import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import {
  currentOverrides,
  currentSemanticName,
  defineTheme,
  findLegacyColorNames,
  isLegacySemanticName,
  isSemanticName,
  LEGACY_SEMANTIC_NAMES,
  resolveTheme,
  themeCss,
  themes,
} from "../tokens/index.ts";

/**
 * OS NOMES DE COR DE ANTES DA 0.8.0
 * Na 0.8.0 os nomes passaram a começar pela parte (bg-, fg-, border-). Os
 * antigos valem até a 1.0, como apelidos. Estes testes guardam as duas
 * pontas: quem ainda usa um nome antigo recebe a mesma cor, e o código do
 * próprio Hyperion não volta a usar nenhum.
 */
const src = join(__dirname, "..");
const read = (file: string) => readFileSync(join(src, file), "utf8");
const old = Object.entries(LEGACY_SEMANTIC_NAMES);

describe("os nomes antigos seguem valendo até a 1.0", () => {
  it("cada nome antigo aponta para uma cor que existe, e nenhum repete um nome de hoje", () => {
    expect(old.length).toBeGreaterThan(100);
    for (const [legacy, current] of old) {
      expect(isSemanticName(current), `${legacy} → ${current}`).toBe(true);
      expect(isSemanticName(legacy), legacy).toBe(false);
      expect(currentSemanticName(legacy)).toBe(current);
    }
    // border-strong mudou de sentido: é um nome de hoje, não um apelido
    expect(currentSemanticName("border-strong")).toBe("border-strong");
    expect(currentSemanticName("nao-existe")).toBeUndefined();
  });

  it("a variável antiga é apelido da nova no CSS gerado", () => {
    const css = read("styles/semantic.css").replace(/\s+/g, " ");
    for (const [legacy, current] of old)
      expect(css, legacy).toContain(`--ds-color-${legacy}: var(--ds-color-${current});`);
  });

  it("a classe antiga continua ligada à cor de hoje no @theme", () => {
    const css = read("styles/index.css");
    // sem classe própria, antes e agora: só servem aos tokens de componente
    const noClass = new Set(["selected", "selected-hover", "selected-fg"]);
    for (const [legacy, current] of old) {
      if (noClass.has(legacy)) continue;
      expect(css, legacy).toContain(`--color-${legacy}: var(--ds-color-${current});`);
    }
    // a classe border-border-strong segue dando a borda do meio
    expect(css).toContain("--border-color-border-strong: var(--ds-color-border-mid);");
  });

  it("a variável antiga do foco acompanha on-brand, on-accent e on-inverse", () => {
    // o apelido do CSS gerado é resolvido no [data-theme]: onde a cor do foco
    // é trocada num trecho, o nome antigo precisa ser trocado junto
    const css = read("styles/index.css");
    for (const name of ["on-brand", "on-accent", "on-inverse"]) {
      const block = css.slice(css.indexOf(`@utility ${name} {`)).split("\n}")[0];
      expect(block, name).toContain("--ds-color-border-focus:");
      expect(block, name).toContain("--ds-color-ring: var(--ds-color-border-focus);");
    }
  });

  it("um atalho de hoje só muda a cor de uma classe antiga nas mudanças avisadas", () => {
    // O atalho (--background-color-danger) ganha da linha --color-danger na
    // classe bg-danger. Se o nome do atalho é também um nome antigo, a classe
    // antiga passa a dar a cor do atalho: só pode nas mudanças do CHANGELOG
    const announced = [
      "background brand-strong",
      "background danger",
      "background info",
      "background success",
      "background warning",
      "border brand-strong",
    ];
    const shortcut = /--(background|border)-color-([\w-]+): var\(--ds-color-([\w-]+)\);/g;
    const changed: string[] = [];
    for (const [, part, name = "", target = ""] of read("styles/index.css").matchAll(shortcut)) {
      const before = isLegacySemanticName(name) ? currentSemanticName(name) : undefined;
      if (!before || !isSemanticName(target)) continue;
      const same = themes.every((theme) =>
        (["light", "dark"] as const).every((mode) => {
          const colors = resolveTheme(theme, mode);
          return JSON.stringify(colors[before].value) === JSON.stringify(colors[target].value);
        }),
      );
      if (!same) changed.push(`${part} ${name}`);
    }
    expect(changed.toSorted()).toEqual(announced);
  });

  it("uma marca escrita com os nomes antigos dá o mesmo CSS e as mesmas cores", () => {
    const base = themes.find((theme) => theme.id === "portfolio");
    expect(base).toBeDefined();
    if (!base) return;
    const before = defineTheme({
      ...base,
      id: "marca-antiga",
      overrides: {
        light: { accent: "coral.700", "bg-subtle": "sky.50", selected: "=accent" },
        dark: { "danger-solid-fg": "neutral.950", "support-blue-bg": "sky.950" },
      },
    });
    const after = defineTheme({
      ...base,
      id: "marca-antiga",
      overrides: {
        light: {
          "fg-brand-strong": "coral.700",
          "bg-soft": "sky.50",
          "bg-selected": "=fg-brand-strong",
        },
        dark: { "fg-on-danger": "neutral.950", "bg-accent-sky-soft": "sky.950" },
      },
    });
    expect(themeCss(before)).toBe(themeCss(after));
    for (const mode of ["light", "dark"] as const)
      expect(resolveTheme(before, mode)).toEqual(resolveTheme(after, mode));
  });

  it("escrito com os dois nomes, vale o de hoje; nome que não existe é erro", () => {
    expect(currentOverrides({ fg: "neutral.800", "fg-strong": "neutral.950" })).toEqual({
      "fg-strong": "neutral.950",
    });
    // o nome antigo do texto sobre os fundos cheios de estado valia para os três
    expect(currentOverrides({ "status-solid-fg": "neutral.950", "fg-on-info": "white" })).toEqual({
      "fg-on-success": "neutral.950",
      "fg-on-warning": "neutral.950",
      "fg-on-info": "white",
    });
    expect(() => currentOverrides(JSON.parse('{ "cor-inventada": "neutral.500" }'))).toThrow(
      /cor-inventada/,
    );
  });
});

describe("nenhum nome antigo volta ao código do Hyperion", () => {
  it("a busca acha a variável e a classe antigas, e deixa passar as de hoje", () => {
    expect(
      findLegacyColorNames(
        'className="bg-bg text-fg-muted hover:border-border/50" var(--ds-color-accent-fg)',
      ),
    ).toEqual(["--ds-color-accent-fg", "bg-bg", "text-fg-muted", "border-border"]);
    expect(
      findLegacyColorNames(
        'className="bg-page text-fg-mid border-soft border-strong bg-danger shadow-brand" var(--ds-color-border-strong)',
      ),
    ).toEqual([]);
    // a classe antiga da borda do meio: hoje se escreve border-mid
    expect(findLegacyColorNames('className="border-border-strong divide-border-strong"')).toEqual([
      "border-border-strong",
      "divide-border-strong",
    ]);
  });

  it("nenhuma marca pronta escreve uma exceção ou um apelido com nome antigo", () => {
    for (const theme of themes)
      for (const mode of ["light", "dark"] as const)
        for (const [name, ref] of Object.entries(theme.overrides?.[mode] ?? {})) {
          expect(isSemanticName(name), `${theme.id} ${mode}: ${name}`).toBe(true);
          if (ref?.startsWith("="))
            expect(isSemanticName(ref.slice(1)), `${theme.id} ${mode}: ${ref}`).toBe(true);
        }
  });

  it("componentes, estilos, movimento e tokens só usam os nomes de hoje", () => {
    // ficam de fora: o arquivo dos apelidos, o CSS gerado que os declara e
    // este teste; no index.css, os trechos dos nomes antigos
    const skip = new Set([
      "tokens/legacy.ts",
      "styles/semantic.css",
      "__tests__/legacy-names.test.ts",
    ]);
    const files = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return files(path);
        return /\.(ts|tsx|css|mjs)$/.test(name) ? [path] : [];
      });
    const found = files(src).flatMap((path) => {
      const file = relative(src, path).replaceAll("\\", "/");
      if (skip.has(file)) return [];
      let code = readFileSync(path, "utf8");
      if (file === "styles/index.css") {
        // o bloco do @theme e as três linhas do foco em on-brand, on-accent
        // e on-inverse, cada trecho entre os dois marcadores
        const blocks = /NOMES DE ANTES DA 0\.8\.0[\s\S]*?FIM DOS NOMES DE ANTES DA 0\.8\.0/g;
        expect(code.match(blocks), "os trechos dos nomes antigos").toHaveLength(4);
        code = code.replace(blocks, "");
      }
      return findLegacyColorNames(code).map((name) => `${file}: ${name}`);
    });
    expect(found).toEqual([]);
  });
});
