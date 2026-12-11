import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error o script é JavaScript (.mjs), sem tipos
import { figmaVariableFiles } from "../../scripts/figma-variables.mjs";
import type { Oklch } from "../tokens/color.ts";
import { radius } from "../tokens/foundations.ts";
import {
  palette,
  paletteNames,
  resolveTheme,
  SEMANTIC_NAMES,
  STEPS,
  themes,
} from "../tokens/index.ts";
import type { Mode } from "../tokens/semantic.ts";

// As variáveis do Figma (scripts/figma-variables.mjs). O teste lê os arquivos
// como o Figma leria (grupos → nome com barra, "{a.b}" na mesma coleção,
// com.figma.aliasData entre coleções), segue os apelidos e compara com
// resolveTheme, com a conta OKLCH → sRGB refeita aqui (Björn Ottosson,
// https://bottosson.github.io/posts/oklab/), sem usar a do código.

const files: Record<string, string> = figmaVariableFiles();
const MODES: Mode[] = ["light", "dark"];
/** As pastas, na ordem de importar, e o nome que a coleção deve ter no Figma. */
const FOLDERS = {
  "figma/1-primitivas/": "Primitivas",
  "figma/2-marca/": "Marca",
  "figma/3-semanticas/": "Semânticas",
} as const;
type Collection = (typeof FOLDERS)[keyof typeof FOLDERS];
type Json = { [key: string]: unknown };
type AliasData = { targetVariableSetName: Collection; targetVariableName: string };
type Variable = {
  $type: string;
  $value: unknown;
  $extensions?: { "com.figma.aliasData"?: AliasData };
};
type FigmaColor = { colorSpace: string; components: number[]; alpha: number; hex: string };

const isObject = (x: unknown): x is Json =>
  typeof x === "object" && x !== null && !Array.isArray(x);

/** Os grupos aninhados viram nomes com barra, como o Figma faz. */
function flatten(node: Json, path: string[] = [], out = new Map<string, Variable>()) {
  for (const [key, value] of Object.entries(node)) {
    if (!isObject(value)) throw new Error(`${[...path, key].join("/")}: não é grupo nem variável`);
    // nome de grupo ou de variável: letras, números e hífen (sem ponto, barra ou chave)
    expect(key).toMatch(/^[a-z0-9][a-z0-9-]*$/);
    const name = [...path, key];
    if ("$value" in value) out.set(name.join("/"), value as Variable);
    else flatten(value, name, out);
  }
  return out;
}

/** coleção → modo (nome do arquivo) → variáveis. */
const collections = new Map<Collection, Map<string, Map<string, Variable>>>();
for (const [path, text] of Object.entries(files)) {
  const folder = Object.entries(FOLDERS).find(([prefix]) => path.startsWith(prefix));
  if (!folder) continue;
  const mode = path.slice(folder[0].length).replace(/\.tokens\.json$/, "");
  const modes = collections.get(folder[1]) ?? new Map();
  modes.set(mode, flatten(JSON.parse(text)));
  collections.set(folder[1], modes);
}
const get = (c: Collection) => {
  const modes = collections.get(c);
  if (!modes) throw new Error(`Faltou a coleção ${c}`);
  return modes;
};
const defaultTheme = themes.find((t) => t.isDefault) ?? themes[0];

/* ---------- a conta da cor, refeita ---------- */

function srgb({ l, c, h }: Oklch): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
  const gamma = (x: number) => {
    const v = Math.min(1, Math.max(0, x));
    return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  };
  const [r = 0, g = 0, bl = 0] = linear.map(gamma);
  return [r, g, bl];
}
const bytes = (color: Oklch) => srgb(color).map((x) => Math.round(x * 255));
const hex = (color: Oklch) =>
  `#${bytes(color)
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;

/** A cor do Figma é a cor esperada? (componentes com 6 casas, transparência, hexadecimal) */
function expectColor(got: unknown, want: Oklch, where: string) {
  if (!isObject(got)) throw new Error(`${where}: não é uma cor`);
  const color = got as FigmaColor;
  expect(color.colorSpace, where).toBe("srgb");
  srgb(want).forEach((x, i) => {
    expect(Math.abs((color.components[i] ?? Number.NaN) - x), where).toBeLessThanOrEqual(
      5e-7 + 1e-12,
    );
  });
  expect(color.alpha, where).toBeCloseTo(want.alpha ?? 1, 4);
  expect(color.hex, where).toBe(hex(want).toUpperCase());
}

/* ---------- seguir os apelidos, como o Figma ---------- */

type End = { collection: Collection; name: string; value: unknown };

/** Segue a variável até um valor; `brand` escolhe o modo da Marca. */
function follow(
  collection: Collection,
  mode: string,
  name: string,
  brand: string,
  seen: string[] = [],
): End {
  const where = `${collection}/${mode}/${name}`;
  if (seen.includes(where)) throw new Error(`Apelido em círculo: ${[...seen, where].join(" → ")}`);
  const variable = get(collection).get(mode)?.get(name);
  if (!variable) throw new Error(`Não existe: ${where} (vindo de ${seen.join(" → ") || "—"})`);
  const local = typeof variable.$value === "string" ? variable.$value.match(/^\{(.+)\}$/) : null;
  if (local?.[1])
    return follow(collection, mode, local[1].replaceAll(".", "/"), brand, [...seen, where]);
  const alias = variable.$extensions?.["com.figma.aliasData"];
  if (alias) {
    const target = alias.targetVariableSetName;
    const modes = [...get(target).keys()];
    // uma coleção de um modo só (Primitivas); a Marca no modo da marca; senão o mesmo modo
    let next = mode;
    if (modes.length === 1) next = modes[0] ?? "";
    else if (target === "Marca") next = brand;
    return follow(target, next, alias.targetVariableName, brand, [...seen, where]);
  }
  return { collection, name, value: variable.$value };
}

describe("variáveis do Figma (scripts/figma-variables.mjs)", () => {
  it("sai um arquivo por modo: Primitivas (1), uma Marca por tema, Semânticas claro e escuro", () => {
    expect([...get("Primitivas").keys()]).toHaveLength(1);
    expect([...get("Marca").keys()]).toEqual(themes.map((t) => t.id));
    expect([...get("Semânticas").keys()]).toEqual(MODES);
  });

  it("regra de ouro: seguindo os apelidos, cada papel dá a cor de resolveTheme (marca × modo)", () => {
    let checked = 0;
    for (const theme of themes)
      for (const mode of MODES) {
        const colors = resolveTheme(theme, mode);
        for (const role of SEMANTIC_NAMES) {
          const where = `${theme.id} ${mode} ${role}`;
          const end = follow("Semânticas", mode, `color/${role}`, theme.id);
          expectColor(end.value, colors[role].value, where);
          // terminou numa primitiva: é a mesma que o resolveTheme aponta
          if (end.collection === "Primitivas")
            expect(end.name, where).toBe(colors[role].primitive?.replace(".", "/"));
          checked++;
        }
      }
    expect(checked).toBe(themes.length * MODES.length * SEMANTIC_NAMES.length);
  });

  it("todo apelido existe, e a cor pronta no $value é a que o apelido dá", () => {
    for (const [collection, modes] of collections)
      for (const [mode, variables] of modes)
        for (const [name, variable] of variables) {
          // na Marca, o modo é a marca; nas Semânticas vale para todas as marcas
          const brands = collection === "Marca" ? [mode] : themes.map((t) => t.id);
          const ends = brands.map((brand) => follow(collection, mode, name, brand));
          if (!variable.$extensions) continue;
          // a cor de reserva: a da própria marca (Marca) ou a da marca padrão (Semânticas)
          const brand = collection === "Marca" ? mode : defaultTheme?.id;
          const end = ends[brands.indexOf(brand ?? "")];
          expect(variable.$value, `${collection} ${mode} ${name}`).toEqual(end?.value);
        }
  });

  it("nomes únicos depois de virar barra, e os mesmos nomes e tipos em todos os modos", () => {
    for (const [collection, modes] of collections) {
      const shapes = [...modes.values()].map((variables) =>
        [...variables].map(([name, v]) => `${name}:${v.$type}`),
      );
      for (const shape of shapes) expect(shape).toEqual(shapes[0]);
      const names = [...(modes.values().next().value?.keys() ?? [])];
      expect(new Set(names.map((n) => n.toLowerCase())).size, collection).toBe(names.length);
    }
  });

  it("tipos que o Figma aceita: cor sRGB, medida em px, número", () => {
    for (const modes of collections.values())
      for (const variables of modes.values())
        for (const [name, v] of variables) {
          expect(["color", "dimension", "number"], name).toContain(v.$type);
          if (v.$type === "dimension") expect(v.$value, name).toMatchObject({ unit: "px" });
          if (v.$type === "number") expect(typeof v.$value, name).toBe("number");
        }
  });

  it("as Primitivas têm todas as paletas, tom a tom", () => {
    const [prims] = get("Primitivas").values();
    for (const name of paletteNames)
      for (const step of STEPS)
        expectColor(prims?.get(`${name}/${step}`)?.$value, palette(name)[step], name);
    for (const theme of themes)
      for (const name of Object.keys(theme.palettes ?? {}))
        for (const step of STEPS)
          expectColor(prims?.get(`${name}/${step}`)?.$value, palette(name, theme)[step], name);
  });

  it("os cantos da Marca são os de cada marca (ou os padrão), em px", () => {
    for (const theme of themes)
      for (const t of radius) {
        const key = t.name.replace(/^radius-/, "");
        const name = `radius/${key}`;
        if (!get("Marca").get(theme.id)?.has(name)) continue;
        const css = theme.extra?.both?.[`--ds-${t.name}`] ?? t.value;
        const px = css.endsWith("rem") ? Number.parseFloat(css) * 16 : Number.parseFloat(css);
        expect(follow("Marca", theme.id, name, theme.id).value, `${theme.id} ${name}`).toEqual({
          value: px,
          unit: "px",
        });
      }
  });

  it("figma/ em dia com a fonte (rode pnpm --filter hyperion-ds tokens:build)", () => {
    for (const [path, text] of Object.entries(files)) {
      const file = join(__dirname, "../..", path);
      expect(existsSync(file), path).toBe(true);
      // compara o conteúdo, não os espaços (o Biome pode juntar listas numa linha)
      expect(JSON.parse(readFileSync(file, "utf8")), path).toEqual(JSON.parse(text));
    }
  });
});

describe("arquivo do Tokens Studio", () => {
  type Studio = Json & {
    $themes: { name: string; group: string; selectedTokenSets: Record<string, string> }[];
    $metadata: { tokenSetOrder: string[] };
  };
  const studio = JSON.parse(files["figma/hyperion.tokens-studio.json"] ?? "{}") as Studio;
  const order = studio.$metadata.tokenSetOrder;
  const themeList = studio.$themes;
  /** Um conjunto, com os caminhos com ponto. */
  const set = (name: string) => {
    const node = studio[name];
    if (!isObject(node)) throw new Error(`Faltou o conjunto ${name}`);
    return new Map([...flatten(node)].map(([path, v]) => [path.replaceAll("/", "."), v]));
  };

  it("a ordem e os temas só citam conjuntos que existem", () => {
    expect(order).toEqual(Object.keys(studio).filter((k) => !k.startsWith("$")));
    for (const theme of themeList)
      for (const name of Object.keys(theme.selectedTokenSets)) expect(order).toContain(name);
  });

  it("cada marca × modo dá a cor de resolveTheme (hexadecimal, ou rgba com transparência)", () => {
    for (const theme of themes)
      for (const mode of MODES) {
        // os conjuntos ligados: o que vem depois manda
        const active = order.filter(
          (n) => n === "primitivas" || n === `marca/${theme.id}` || n === `semanticas/${mode}`,
        );
        expect(active).toHaveLength(3);
        const merged = new Map<string, Variable>();
        for (const name of active) for (const [path, v] of set(name)) merged.set(path, v);
        // um caminho não pode ser variável num conjunto e grupo noutro
        for (const path of merged.keys())
          expect(
            [...merged.keys()].some((p) => p.startsWith(`${path}.`)),
            path,
          ).toBe(false);
        const value = (path: string, seen: string[] = []): unknown => {
          const v = merged.get(path);
          if (!v) throw new Error(`Tokens Studio: não existe ${path}`);
          const ref = typeof v.$value === "string" ? v.$value.match(/^\{(.+)\}$/) : null;
          if (!ref?.[1]) return v.$value;
          if (seen.includes(path)) throw new Error(`Apelido em círculo: ${path}`);
          return value(ref[1], [...seen, path]);
        };
        const colors = resolveTheme(theme, mode);
        for (const role of SEMANTIC_NAMES) {
          const want = colors[role].value;
          const alpha = Math.round((want.alpha ?? 1) * 10_000) / 10_000;
          const text = alpha < 1 ? `rgba(${bytes(want).join(", ")}, ${alpha})` : hex(want);
          expect(value(`color.${role}`), `${theme.id} ${mode} ${role}`).toBe(text);
        }
        // e todo apelido dos conjuntos ligados existe
        for (const path of merged.keys()) value(path);
      }
  });
});
