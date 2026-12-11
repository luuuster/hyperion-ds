import { type Oklch, parseOklch, toHex } from "./color.ts";

/**
 * O FORMATO DOS DESIGN TOKENS (DTCG, W3C, versão 2025.10)
 * O CSS do Hyperion escreve "250ms", "cubic-bezier(…)", "0 1px 2px oklch(…)";
 * o formato pede objetos: { value: 250, unit: "ms" }, [0.16, 1, 0.3, 1], uma
 * lista de sombras com cor, deslocamento, desfoque e espalhamento. Este
 * arquivo faz essa tradução e confere o resultado (checkDtcg), para o Figma,
 * o Tokens Studio, o Style Dictionary e o futuro app em Expo lerem o JSON.
 *
 * Medida fluida (clamp, min, max) não existe no formato: sai o valor do
 * computador (o máximo do clamp) e a fórmula do CSS vai na extensão
 * "com.franklindesigner.hyperion" (o formato pede o domínio de quem fez,
 * ao contrário). O que nem assim tem tradução (em, ch, svh, calc com %) sai
 * da árvore e fica só na extensão da raiz (cssOnly), com a fórmula.
 */

export type DtcgToken = {
  $type?: string;
  $value: unknown;
  $description?: string;
  $extensions?: Record<string, unknown>;
};
export type DtcgTree = { [key: string]: unknown };

/** A cor no formato DTCG, com o hexadecimal junto para quem não lê OKLCH. */
export const colorValue = (c: Oklch) => ({
  colorSpace: "oklch",
  // o matiz arredondado pode chegar a 360: volta para 0 (o mesmo ângulo)
  components: [Number(c.l.toFixed(4)), Number(c.c.toFixed(4)), Number(c.h.toFixed(2)) % 360],
  alpha: Number((c.alpha ?? 1).toFixed(4)),
  hex: toHex({ ...c, alpha: undefined }),
});

/** Divide por vírgulas que não estão dentro de parênteses nem de aspas. */
export function splitTopLevel(text: string, separator = ","): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let current = "";
  for (const ch of text) {
    if (quote) {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depth++;
    else if (ch === ")") depth--;
    if (ch === separator && depth === 0 && !quote) {
      parts.push(current.trim());
      current = "";
    } else current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

/** "1.25rem" → { value: 1.25, unit: "rem" }; "0" → 0 px. O resto não é medida do formato. */
export function dimensionValue(css: string): { value: number; unit: "px" | "rem" } | undefined {
  const text = css.trim();
  // zero é zero em qualquer unidade ("0", "0em")
  if (/^-?0(\.0+)?([a-z]+)?$/.test(text)) return { value: 0, unit: "px" };
  const m = text.match(/^(-?\d*\.?\d+)(px|rem)$/);
  if (!m) return undefined;
  return { value: Number(m[1]), unit: m[2] === "px" ? "px" : "rem" };
}

/**
 * Medida fluida, no tamanho de uma tela larga (o de quem desenha no Figma):
 * o clamp() sai pelo máximo; o min() pela parte fixa (o teto, que vale na
 * tela larga). O max() só quando todas as partes são fixas: com uma parte
 * que muda com a tela, a parte fixa é o piso, e não o tamanho da tela larga,
 * e a medida vai para o cssOnly com a fórmula (auditoria de 2026-12-01).
 */
export function fluidDimension(css: string) {
  const fn = css.trim().match(/^(clamp|min|max)\(([\s\S]*)\)$/);
  if (!fn) return undefined;
  const args = splitTopLevel(fn[2] ?? "");
  if (fn[1] === "max") {
    const all = args.map(dimensionValue);
    const sizes = all.filter((value) => value !== undefined);
    if (sizes.length !== all.length) return undefined;
    // todas na mesma unidade: a maior
    const [first] = sizes;
    if (!first || sizes.some((value) => value.unit !== first.unit)) return undefined;
    return sizes.reduce((big, value) => (value.value > big.value ? value : big), first);
  }
  const pick = fn[1] === "clamp" ? [args[2] ?? ""] : args;
  for (const arg of pick) {
    const value = dimensionValue(arg);
    if (value) return value;
  }
  return undefined;
}

/** "9s" → { value: 9000, unit: "ms" }; "250ms" → { value: 250, unit: "ms" }. */
export function durationValue(css: string): { value: number; unit: "ms" } | undefined {
  const m = css.trim().match(/^(\d*\.?\d+)(ms|s)$/);
  if (!m) return undefined;
  const ms = m[2] === "s" ? Number(m[1]) * 1000 : Number(m[1]);
  return { value: Number(ms.toFixed(3)), unit: "ms" };
}

/** "cubic-bezier(0.16, 1, 0.3, 1)" → [0.16, 1, 0.3, 1]. */
export function cubicBezierValue(css: string): number[] | undefined {
  const m = css.trim().match(/^cubic-bezier\((.*)\)$/);
  if (!m) return undefined;
  const points = (m[1] ?? "").split(",").map((n) => Number(n.trim()));
  return points.length === 4 && points.every(Number.isFinite) ? points : undefined;
}

/**
 * A pilha de fontes do CSS em lista: a variável do next/font
 * (var(--font-x, "Poppins")) dá lugar ao nome que ela guarda; sem nome, sai.
 */
export function fontFamilyValue(css: string): string[] {
  return splitTopLevel(css)
    .map((item) => {
      const fallback = item.match(/^var\(--[\w-]+\s*,\s*([\s\S]+)\)$/);
      if (fallback) return fallback[1] ?? "";
      return item.startsWith("var(") ? "" : item;
    })
    .map((name) => name.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
}

/** OKLCH em OKLab e de volta, para misturar como o color-mix(in oklab) do navegador. */
const toLab = ({ l, c, h }: Oklch) => {
  const rad = (h * Math.PI) / 180;
  return { l, a: c * Math.cos(rad), b: c * Math.sin(rad) };
};
const fromLab = ({ l, a, b }: { l: number; a: number; b: number }): Oklch => {
  const c = Math.hypot(a, b);
  return { l, c, h: c < 1e-4 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
};

/** Resolve uma cor do CSS (var(--ds-…)) para a cor final, quando dá. */
export type ColorResolver = (css: string) => Oklch | undefined;

/**
 * Lê uma cor do CSS: oklch(), var(--ds-…) (pelo resolvedor) e os dois
 * color-mix() que o Hyperion usa: com transparent (a cor com transparência)
 * e entre duas cores em oklab.
 */
export function colorFromCss(css: string, resolve: ColorResolver): Oklch | undefined {
  const text = css.trim();
  if (text.startsWith("oklch(")) return parseOklch(text);
  if (text.startsWith("var(")) return resolve(text);
  const mix = text.match(/^color-mix\(in (oklch|oklab),([\s\S]*)\)$/);
  if (!mix) return undefined;
  const [first = "", second = ""] = splitTopLevel(mix[2] ?? "");
  const part = (s: string) => {
    const m = s.match(/^([\s\S]*?)\s+(\d*\.?\d+)%$/);
    return m ? { color: m[1] ?? "", share: Number(m[2]) / 100 } : { color: s, share: undefined };
  };
  const a = part(first);
  const b = part(second);
  // só as formas que o Hyperion usa; o resto devolve undefined e a montagem
  // falha alto, em vez de sair uma cor diferente da tela sem aviso
  if (a.share !== undefined && b.share !== undefined) return undefined;
  const shareA = a.share ?? (b.share === undefined ? 0.5 : 1 - b.share);
  const colorA = colorFromCss(a.color, resolve);
  if (!colorA || (colorA.alpha ?? 1) < 1) return undefined;
  if (b.color.trim() === "transparent") return { ...colorA, alpha: shareA };
  // duas cores: só em oklab (a conta em oklch mistura também o matiz)
  if (mix[1] !== "oklab") return undefined;
  const colorB = colorFromCss(b.color, resolve);
  if (!colorB || (colorB.alpha ?? 1) < 1) return undefined;
  const labA = toLab(colorA);
  const labB = toLab(colorB);
  const lerp = (x: number, y: number) => x * shareA + y * (1 - shareA);
  return fromLab({ l: lerp(labA.l, labB.l), a: lerp(labA.a, labB.a), b: lerp(labA.b, labB.b) });
}

/** Uma ou mais sombras do CSS em lista, no tipo composto "shadow" do formato. */
export function shadowValue(css: string, resolve: ColorResolver) {
  const layers = splitTopLevel(css).map((layer) => {
    const parts = splitTopLevel(layer, " ");
    const inset = parts.includes("inset");
    const color = parts.find((p) => /^(oklch|color-mix|var)\(/.test(p));
    const lengths = parts.filter((p) => p !== "inset" && p !== color).map(dimensionValue);
    const oklch = color ? colorFromCss(color, resolve) : undefined;
    if (!oklch || lengths.length < 2 || lengths.length > 4 || lengths.some((v) => !v))
      return undefined;
    const zero = { value: 0, unit: "px" };
    return {
      color: colorValue(oklch),
      offsetX: lengths[0],
      offsetY: lengths[1],
      blur: lengths[2] ?? zero,
      spread: lengths[3] ?? zero,
      ...(inset ? { inset: true } : {}),
    };
  });
  return layers.every(Boolean) ? layers : undefined;
}

/**
 * O nome de um fundamento dentro do grupo dele no JSON: sem o prefixo do
 * grupo quando ele começa assim ("text-lg" → "lg"); inteiro quando não
 * ("marquee-duration" no grupo motion), para dois tokens nunca caírem no
 * mesmo lugar. O token que tem o nome do próprio grupo (--ds-stagger) vira
 * "$root", o nome que o formato DTCG 2025.10 reserva para isso (antes saía
 * repetido: base.stagger.stagger; revisão de 2026-12-02).
 */
export const foundationKey = (group: string, name: string) => {
  if (name === group) return "$root";
  return name.startsWith(`${group}-`) ? name.slice(group.length + 1) : name;
};

/** "{base.radius.md}" → ["base", "radius", "md"]. */
const aliasPath = (value: unknown) =>
  typeof value === "string" && /^\{[^{}]+\}$/.test(value) ? value.slice(1, -1).split(".") : null;

const isToken = (node: unknown): node is DtcgToken =>
  typeof node === "object" && node !== null && "$value" in node;

function tokenAt(tree: DtcgTree, path: string[]): DtcgToken | undefined {
  let node: unknown = tree;
  for (const key of path) {
    if (typeof node !== "object" || node === null || !(key in node)) return undefined;
    node = Object.entries(node).find(([k]) => k === key)?.[1];
  }
  return isToken(node) ? node : undefined;
}

/** Visita cada token da árvore, com o caminho dele. */
export function eachToken(tree: DtcgTree, visit: (token: DtcgToken, path: string[]) => void) {
  const walk = (node: unknown, path: string[]) => {
    if (isToken(node)) return visit(node, path);
    if (typeof node !== "object" || node === null) return;
    // "$root" é um token (o do próprio grupo); os outros "$" são propriedades
    for (const [key, child] of Object.entries(node))
      if (!key.startsWith("$") || key === "$root") walk(child, [...path, key]);
  };
  walk(tree, []);
}

type Options = {
  /** A cor de uma variável do CSS, para o token que está nesse caminho (cada marca e modo). */
  resolveColor: (css: string, path: string[]) => Oklch | undefined;
};

/**
 * Traduz, no lugar, os valores do CSS de cada token para o formato. Devolve
 * os tokens que não têm tradução (saem da árvore), com a fórmula e a
 * descrição, para a extensão da raiz.
 */
export function toDtcg(tree: DtcgTree, { resolveColor }: Options) {
  const cssOnly: Record<string, { css: string; $description?: string }> = {};
  const raw = new Map<string, string>();
  eachToken(tree, (token, path) => {
    if (typeof token.$value === "string") raw.set(path.join("."), token.$value);
  });
  const remove: string[][] = [];
  const fluid = (token: DtcgToken, css: string, value: unknown) => {
    token.$value = value;
    token.$extensions = { ...token.$extensions, "com.franklindesigner.hyperion": { css } };
  };

  eachToken(tree, (token, path) => {
    const value = token.$value;
    if (typeof value !== "string" || aliasPath(value)) return;
    const resolve: ColorResolver = (css) => resolveColor(css, path);
    const variable = value.match(/^var\(--ds-([\w-]+)\)$/)?.[1];
    if (variable) {
      // var(--ds-radius-sm) vira o apelido {base.radius.sm}, se ele existir
      const [group = "", ...rest] = variable.split("-");
      const target = ["base", group, rest.join("-") || "$root"];
      if (tokenAt(tree, target)) {
        token.$value = `{${target.join(".")}}`;
        return;
      }
    }
    switch (token.$type) {
      case "color": {
        const color = colorFromCss(value, resolve);
        if (color) token.$value = colorValue(color);
        return;
      }
      case "dimension": {
        const plain = dimensionValue(value);
        if (plain) token.$value = plain;
        else {
          const max = fluidDimension(value);
          if (max) fluid(token, value, max);
          else remove.push(path);
        }
        return;
      }
      case "duration": {
        const time = durationValue(value);
        if (time) token.$value = time;
        return;
      }
      case "cubicBezier": {
        const curve = cubicBezierValue(value);
        if (curve) token.$value = curve;
        return;
      }
      case "number":
      case "fontWeight":
        token.$value = Number(value);
        return;
      case "fontFamily":
        token.$value = fontFamilyValue(value);
        return;
      case "shadow": {
        const shadow = shadowValue(value, resolve);
        if (shadow) token.$value = shadow;
        return;
      }
      default:
        return;
    }
  });

  // estilos de texto: o espaço entre letras em em vira px, no tamanho do computador
  eachToken(tree, (token) => {
    if (token.$type !== "typography" || typeof token.$value !== "object" || !token.$value) return;
    const style: Record<string, unknown> = Object.fromEntries(Object.entries(token.$value));
    const { letterSpacing, fontSize } = style;
    const trackingPath = aliasPath(letterSpacing);
    const sizePath = aliasPath(fontSize);
    const tracking = trackingPath ? raw.get(trackingPath.join(".")) : undefined;
    const size = sizePath ? tokenAt(tree, sizePath)?.$value : undefined;
    const em = tracking?.match(/^(-?\d*\.?\d+)em$/)?.[1];
    if (em === undefined || !isDimension(size)) return;
    const px = Number(em) * size.value * (size.unit === "rem" ? 16 : 1);
    token.$value = { ...style, letterSpacing: { value: Number(px.toFixed(3)), unit: "px" } };
    token.$extensions = {
      ...token.$extensions,
      "com.franklindesigner.hyperion": { letterSpacing: tracking },
    };
  });

  for (const path of remove) {
    const parent = path.slice(0, -1).reduce<unknown>((node, key) => {
      if (typeof node !== "object" || node === null) return undefined;
      return Object.entries(node).find(([k]) => k === key)?.[1];
    }, tree);
    const key = path.at(-1) ?? "";
    if (typeof parent !== "object" || parent === null) continue;
    const token = Object.entries(parent).find(([k]) => k === key)?.[1];
    if (!isToken(token) || typeof token.$value !== "string") continue;
    cssOnly[path.join(".")] = {
      css: token.$value,
      ...(token.$description ? { $description: token.$description } : {}),
    };
    Reflect.deleteProperty(parent, key);
    if (Object.keys(parent).length === 0) {
      const grand = path.slice(0, -2).reduce<unknown>((node, k) => {
        if (typeof node !== "object" || node === null) return undefined;
        return Object.entries(node).find(([name]) => name === k)?.[1];
      }, tree);
      if (typeof grand === "object" && grand !== null)
        Reflect.deleteProperty(grand, path.at(-2) ?? "");
    }
  }
  return cssOnly;
}

const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isDimension = (v: unknown): v is { value: number; unit: string } =>
  typeof v === "object" &&
  v !== null &&
  "value" in v &&
  "unit" in v &&
  isNumber(v.value) &&
  (v.unit === "px" || v.unit === "rem");

/** Os espaços de cor do formato (DTCG 2025.10, Color Module). */
const COLOR_SPACES = new Set([
  "srgb",
  "srgb-linear",
  "hsl",
  "hwb",
  "lab",
  "lch",
  "oklab",
  "oklch",
  "display-p3",
  "a98-rgb",
  "prophoto-rgb",
  "rec2020",
  "xyz-d65",
  "xyz-d50",
]);

/** Matiz do OKLCH: de 0 até antes de 360. */
const isHue = (h: unknown) => isNumber(h) && h >= 0 && h < 360;

const isColor = (v: unknown) =>
  typeof v === "object" &&
  v !== null &&
  "colorSpace" in v &&
  "components" in v &&
  typeof v.colorSpace === "string" &&
  COLOR_SPACES.has(v.colorSpace) &&
  Array.isArray(v.components) &&
  v.components.length === 3 &&
  v.components.every(isNumber) &&
  // no OKLCH, o matiz vai de 0 até antes de 360
  (v.colorSpace !== "oklch" || isHue(v.components[2])) &&
  (!("alpha" in v) || (isNumber(v.alpha) && v.alpha >= 0 && v.alpha <= 1)) &&
  (!("hex" in v) || (typeof v.hex === "string" && /^#[0-9a-f]{6}$/i.test(v.hex)));

const CHECKS: Record<string, (v: unknown) => boolean> = {
  color: isColor,
  dimension: isDimension,
  duration: (v) =>
    typeof v === "object" &&
    v !== null &&
    "value" in v &&
    "unit" in v &&
    isNumber(v.value) &&
    (v.unit === "ms" || v.unit === "s"),
  cubicBezier: (v) => {
    if (!Array.isArray(v) || v.length !== 4 || !v.every(isNumber)) return false;
    // as duas coordenadas de tempo (x1 e x2) ficam entre 0 e 1
    const [x1 = -1, , x2 = -1] = v;
    return x1 >= 0 && x1 <= 1 && x2 >= 0 && x2 <= 1;
  },
  number: isNumber,
  fontWeight: (v) => isNumber(v) && v >= 1 && v <= 1000,
  fontFamily: (v) =>
    (typeof v === "string" && v.length > 0) ||
    (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "string" && x.length > 0)),
};
/** As partes de cada tipo composto e o tipo de cada parte. */
const COMPOSITES: Record<string, Record<string, string>> = {
  shadow: {
    color: "color",
    offsetX: "dimension",
    offsetY: "dimension",
    blur: "dimension",
    spread: "dimension",
  },
  typography: {
    fontFamily: "fontFamily",
    fontSize: "dimension",
    fontWeight: "fontWeight",
    letterSpacing: "dimension",
    lineHeight: "number",
  },
};

/**
 * Confere a árvore contra o formato: tipo conhecido, valor do jeito do tipo e
 * apelido que aponta para um token do mesmo tipo. Devolve os problemas (vazio
 * quando está tudo certo).
 */
export function checkDtcg(tree: DtcgTree): string[] {
  const problems: string[] = [];
  const checkValue = (where: string, type: string, value: unknown) => {
    const alias = aliasPath(value);
    if (alias) {
      const target = tokenAt(tree, alias);
      if (!target) problems.push(`${where}: apelido para um token que não existe (${value})`);
      else if (target.$type !== type)
        problems.push(`${where}: apelido para um ${target.$type}, esperava ${type}`);
      return;
    }
    const simple = CHECKS[type];
    if (simple) {
      if (!simple(value)) problems.push(`${where}: ${JSON.stringify(value)} não é um ${type}`);
      return;
    }
    const parts = COMPOSITES[type];
    if (!parts) {
      problems.push(`${where}: tipo desconhecido (${type})`);
      return;
    }
    const layers = type === "shadow" && Array.isArray(value) ? value : [value];
    for (const layer of layers) {
      if (typeof layer !== "object" || layer === null) {
        problems.push(`${where}: ${JSON.stringify(layer)} não é um ${type}`);
        continue;
      }
      for (const [part, partType] of Object.entries(parts))
        checkValue(
          `${where}.${part}`,
          partType,
          Object.entries(layer).find(([k]) => k === part)?.[1],
        );
    }
  };
  eachToken(tree, (token, path) => {
    const where = path.join(".");
    if (!token.$type) problems.push(`${where}: sem $type`);
    else checkValue(where, token.$type, token.$value);
  });
  return problems;
}
