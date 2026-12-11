import type { Oklch } from "./color.ts";
import { componentTokens } from "./components.ts";
import {
  colorFromCss,
  colorValue,
  type DtcgToken,
  dimensionValue,
  durationValue,
} from "./dtcg-format.ts";
import { paletteNames } from "./palettes.ts";
import {
  BLACK,
  NEUTRAL_EDGES,
  palette,
  parseRef,
  type Ref,
  resolveTheme,
  themeMap,
  WHITE,
} from "./resolve.ts";
import { type Palette, STEPS } from "./scale.ts";
import { type Mode, SEMANTIC_DESCRIPTIONS, SEMANTIC_NAMES, SLOTS } from "./semantic.ts";
import { slotPalette, type ThemeDefinition } from "./theme.ts";

/**
 * JSON NO FORMATO DOS DESIGN TOKENS (DTCG, W3C)
 * Cada token tem "$value" e "$type". As cores guardam o APELIDO de onde vêm
 * ("{primitive.color.violet.700}"), para o Figma e outras ferramentas
 * reconstruírem as camadas: primitiva → tema (marca) → semântica.
 *
 *   primitive.color.<paleta>.<tom>        cor de verdade
 *   theme.<marca>.<modo>.<papel>.<tom>    apelido para a primitiva
 *   semantic.<marca>.<modo>.color.<nome>  apelido para o tema (ou cor com
 *                                         transparência, que não tem apelido)
 */
/**
 * Um grupo do JSON: cada chave é outro grupo ou um token. Exportado porque
 * aparece no tipo do que as funções devolvem (sem ele, os tipos do pacote
 * compilado não podiam ser gerados; auditoria de 2026-12-01).
 */
export type DtcgGroup = { [key: string]: DtcgGroup | DtcgToken };

const MODES = ["light", "dark"] as const satisfies readonly Mode[];

/**
 * O apelido DTCG de uma cor (aponta para a camada de baixo), ou undefined
 * para a cor escrita direto no mapa (literal), que vai com o hexadecimal.
 */
function aliasOf(ref: Ref, themeId: string, mode: Mode): string | undefined {
  switch (ref.kind) {
    case "alias":
      return `{semantic.${themeId}.${mode}.color.${ref.name}}`;
    case "slot":
      return `{theme.${themeId}.${mode}.${ref.slot}.${ref.step}}`;
    case "palette":
      return `{primitive.color.${ref.palette}.${ref.step}}`;
    case "white":
    case "black":
      return `{primitive.color.${NEUTRAL_EDGES[ref.kind]}}`;
    case "literal":
      return undefined;
    default: {
      const missing: never = ref;
      throw new Error(`Referência de cor desconhecida: ${JSON.stringify(missing)}`);
    }
  }
}

export function dtcgColors(
  themes: ThemeDefinition[],
  /** onlyUsed: só as paletas que as marcas usam (para o JSON de uma marca só). */
  options: { onlyUsed?: boolean } = {},
) {
  const primitive: DtcgGroup = {
    // as pontas da régua dos cinzas, iguais em toda marca
    neutral: {
      "0": { $type: "color", $value: colorValue(WHITE), $description: "branco puro" },
      "1000": { $type: "color", $value: colorValue(BLACK), $description: "preto puro" },
    },
  };
  const group = (p: Palette): DtcgGroup => {
    const out: DtcgGroup = {};
    for (const step of STEPS)
      out[String(step)] = {
        $type: "color",
        $value: colorValue(p[step]),
        ...(p.seedStep === step ? { $description: "cor exata da marca (semente)" } : {}),
      };
    return out;
  };

  const used = new Set<string>();
  for (const t of themes)
    for (const mode of MODES) {
      for (const slot of SLOTS) used.add(slotPalette(t.slots[slot], mode));
      for (const ref of Object.values(themeMap(t, mode))) {
        const r = parseRef(ref, t.palettes);
        if (r.kind === "palette") used.add(r.palette);
      }
    }
  for (const name of paletteNames)
    if (!options.onlyUsed || used.has(name)) primitive[name] = group(palette(name));
  // paletas próprias das marcas
  for (const t of themes)
    for (const name of Object.keys(t.palettes ?? {})) {
      if (primitive[name])
        throw new Error(
          `Paleta "${name}" já existe: é o nome de uma paleta da biblioteca ou de outra marca`,
        );
      primitive[name] = group(palette(name, t));
    }

  const theme: Record<string, Partial<Record<Mode, DtcgGroup>>> = {};
  const semantic: DtcgGroup = {};
  for (const t of themes) {
    const themeModes: Partial<Record<Mode, DtcgGroup>> = {};
    const semanticModes: DtcgGroup = {};
    for (const mode of MODES) {
      const slots: DtcgGroup = {};
      for (const slot of SLOTS) {
        const pal = slotPalette(t.slots[slot], mode);
        const group: DtcgGroup = {};
        for (const step of STEPS)
          group[String(step)] = { $type: "color", $value: `{primitive.color.${pal}.${step}}` };
        slots[slot] = group;
      }
      themeModes[mode] = slots;

      const map = themeMap(t, mode);
      const resolved = resolveTheme(t, mode);
      const colors: DtcgGroup = {};
      for (const name of SEMANTIC_NAMES) {
        const ref = parseRef(map[name], t.palettes);
        const desc = SEMANTIC_DESCRIPTIONS[name].pt;
        const target = aliasOf(ref, t.id, mode);
        // só as referências a um tom (papel, paleta, branco e preto) têm transparência
        const alpha = "alpha" in ref ? ref.alpha : undefined;
        const hasAlpha = alpha !== undefined;
        colors[name] =
          target && !hasAlpha
            ? { $type: "color", $value: target, $description: desc }
            : {
                $type: "color",
                $value: colorValue(resolved[name].value),
                $description: desc,
                ...(target
                  ? {
                      $extensions: {
                        "com.franklindesigner.hyperion": { from: target, alpha },
                      },
                    }
                  : {}),
              };
      }
      semanticModes[mode] = { color: colors };
    }
    theme[t.id] = themeModes;
    semantic[t.id] = semanticModes;
  }
  return { primitive: { color: primitive }, theme, semantic };
}

/**
 * Tokens de componente, por marca e modo: component.<marca>.<modo>.<grupo>.
 * O que aponta para um papel, um canto ou uma sombra vira apelido; a mistura
 * de cores (color-mix) sai com a cor final daquela marca e modo. A extensão
 * guarda a variável do CSS e o valor de lá.
 */
export function dtcgComponents(themes: ThemeDefinition[]) {
  const byName = new Map(
    Object.values(componentTokens).flatMap(({ tokens }) => tokens.map((t) => [t.name, t])),
  );
  const out: DtcgGroup = {};
  for (const theme of themes) {
    const modes: DtcgGroup = {};
    for (const mode of MODES) {
      const colors = resolveTheme(theme, mode);
      // a cor final de uma variável: papel, token de componente ou tom de paleta
      const resolve = (css: string): Oklch | undefined => {
        const name = css.match(/^var\(--ds-([\w-]+)\)$/)?.[1] ?? "";
        const role = name.match(/^color-([\w-]+)$/)?.[1];
        if (role) return Object.entries(colors).find(([key]) => key === role)?.[1].value;
        const own = byName.get(name);
        if (own) return colorFromCss(own.value, resolve);
        // "white" e "black": os nomes de antes, que valem até a 1.0
        if (name === "neutral-0" || name === "white") return WHITE;
        if (name === "neutral-1000" || name === "black") return BLACK;
        const tone = name.match(/^([a-z-]+)-(\d+)$/);
        const step = STEPS.find((s) => s === Number(tone?.[2]));
        if (tone && step !== undefined) return palette(tone[1] ?? "", theme)[step];
        return undefined;
      };
      const groups: DtcgGroup = {};
      for (const [group, { tokens }] of Object.entries(componentTokens)) {
        const tree: DtcgGroup = {};
        // os escritos à mão no tokens.css ficam de fora, menos o canto do
        // botão, que cada marca troca (o resto está em base)
        for (const t of tokens.filter((x) => !x.external || x.name === "button-radius")) {
          const key = t.name.startsWith(`${group}-`) ? t.name.slice(group.length + 1) : t.name;
          const own = { ...theme.extra?.both, ...theme.extra?.[mode] };
          const css = own[`--ds-${t.name}`] ?? t.value;
          tree[key] = {
            $type: t.type,
            $value: componentValue(t.type, css, theme, mode, resolve),
            $description: t.pt,
            $extensions: {
              "com.franklindesigner.hyperion": { css: `--ds-${t.name}`, default: t.value },
            },
          };
        }
        if (Object.keys(tree).length) groups[group] = tree;
      }
      modes[mode] = groups;
    }
    out[theme.id] = modes;
  }
  return out;
}

/** O valor de um token de componente no formato: apelido sempre que der. */
function componentValue(
  type: string,
  css: string,
  theme: ThemeDefinition,
  mode: Mode,
  resolve: (css: string) => Oklch | undefined,
): unknown {
  const name = css.match(/^var\(--ds-([\w-]+)\)$/)?.[1];
  const role = name?.match(/^color-([\w-]+)$/)?.[1];
  if (role) return `{semantic.${theme.id}.${mode}.color.${role}}`;
  // os nomes de antes das duas pontas (--ds-white, --ds-black) saem com o de hoje
  if (type === "color" && (name === "white" || name === "black"))
    return `{primitive.color.${NEUTRAL_EDGES[name]}}`;
  const tone = name?.match(/^([a-z-]+)-(\d+)$/);
  // vale também para o branco puro, neutral-0 (as figuras claras da barra de
  // status do DeviceFrame)
  if (type === "color" && tone) return `{primitive.color.${tone[1]}.${tone[2]}}`;
  const corner = name?.match(/^radius-([\w-]+)$/)?.[1];
  if (corner) {
    // a marca que troca o canto tem o dela (o 2xl é calculado do xl)
    const own = { ...theme.extra?.both, ...theme.extra?.[mode] };
    const changed = `--ds-radius-${corner === "2xl" ? "xl" : corner}` in own;
    return changed ? `{theme.${theme.id}.${mode}.radius.${corner}}` : `{base.radius.${corner}}`;
  }
  const shadow = name?.match(/^shadow-([\w-]+)$/)?.[1];
  if (shadow) return `{theme.${theme.id}.${mode}.shadow.${shadow}}`;
  if (type === "color") {
    const color = colorFromCss(css, resolve);
    if (!color) throw new Error(`Cor de componente sem tradução: ${css}`);
    return colorValue(color);
  }
  if (type === "duration") {
    const time = durationValue(css);
    if (!time) throw new Error(`Tempo de componente sem tradução: ${css}`);
    return time;
  }
  if (type === "number") {
    const number = Number(css);
    if (!Number.isFinite(number)) throw new Error(`Número de componente sem tradução: ${css}`);
    return number;
  }
  const size = dimensionValue(css);
  if (!size) throw new Error(`Medida de componente sem tradução: ${css}`);
  return size;
}
