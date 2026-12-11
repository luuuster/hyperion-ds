// GERA AS VARIÁVEIS DO FIGMA A PARTIR DA FONTE ÚNICA (src/tokens/)
// Quem grava em figma/ é o build-tokens: pnpm --filter hyperion-ds tokens:build.
//
// Três coleções, importadas nesta ordem (uma aponta para a anterior):
//   figma/1-primitivas/Primitivas.tokens.json   as paletas, branco, preto e as
//                                               medidas fixas (1 modo)
//   figma/2-marca/<marca>.tokens.json           um modo por marca: os 6 papéis
//                                               de paleta × 11 tons, os cantos e
//                                               os papéis que mudam de marca
//   figma/3-semanticas/<modo>.tokens.json       claro e escuro: cada papel de cor
// Mais figma/hyperion.tokens-studio.json: o mesmo, num arquivo só, para o
// plugin Tokens Studio.
//
// O formato segue a ajuda do Figma ("Import modes", em
// https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables):
//   - cor em sRGB: { colorSpace, components, alpha, hex };
//   - medida em px ({ value, unit: "px" }); opacidade em número de 0 a 1 (a
//     ajuda não diz a escala; falta conferir num Figma de verdade);
//   - apelido na mesma coleção: "{grupo.nome}";
//   - apelido para outra coleção: a extensão com.figma.aliasData (nome da
//     coleção e da variável), com a cor pronta no $value para o caso de o
//     Figma não achar a variável;
//   - grupos aninhados viram nomes com barra (accent.600 → accent/600), e um
//     nome repetido seria ignorado: aqui ele faz a montagem falhar.
import { formatOklch, toHex, toLinearRgb } from "../src/tokens/color.ts";
import { dimensionValue, foundationKey, splitTopLevel } from "../src/tokens/dtcg-format.ts";
import {
  borderWidths,
  breakpoints,
  opacity,
  radius,
  radiusDerived,
  spaceScale,
  spaceUnit,
  textSizes,
} from "../src/tokens/foundations.ts";
import { paletteNames } from "../src/tokens/palettes.ts";
import {
  BLACK,
  NEUTRAL_EDGES,
  palette,
  parseRef,
  resolveTheme,
  themeMap,
  WHITE,
} from "../src/tokens/resolve.ts";
import { STEPS } from "../src/tokens/scale.ts";
import { SEMANTIC_DESCRIPTIONS, SEMANTIC_NAMES, SLOTS } from "../src/tokens/semantic.ts";
import { slotPalette } from "../src/tokens/theme.ts";
import { themes } from "../src/tokens/themes/index.ts";

/** O nome de cada coleção no Figma: o com.figma.aliasData procura por ele. */
export const COLLECTIONS = { primitivas: "Primitivas", marca: "Marca", semanticas: "Semânticas" };
const MODES = ["light", "dark"];
const MODE_PT = { light: "claro", dark: "escuro" };
/** Os arquivos de cada coleção (um por modo), relativos à raiz do pacote. */
export const FILES = {
  primitivas: "figma/1-primitivas/Primitivas.tokens.json",
  marca: (id) => `figma/2-marca/${id}.tokens.json`,
  semanticas: (mode) => `figma/3-semanticas/${mode}.tokens.json`,
  tokensStudio: "figma/hyperion.tokens-studio.json",
};
/** O único modo das Primitivas (o nome do arquivo). */
const PRIMITIVE_MODE = "Primitivas";
/** 1rem = 16 px, o tamanho padrão do navegador. */
const REM = 16;

const round = (n, places) => {
  const f = 10 ** places;
  return Math.round(n * f) / f;
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));
// a mesma conta do toHex (color.ts): sRGB linear cortado em 0–1, depois a gama
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** A cor no formato do Figma: sRGB de 0 a 1 (6 casas), transparência e hexadecimal. */
export function figmaColor(color) {
  return {
    colorSpace: "srgb",
    components: toLinearRgb(color).map((c) => round(toGamma(clamp01(c)), 6)),
    alpha: round(color.alpha ?? 1, 4),
    hex: toHex({ ...color, alpha: undefined }).toUpperCase(),
  };
}

/** A cor no formato do Tokens Studio: hexadecimal, ou rgba() quando é transparente. */
export function tokensStudioColor(color) {
  const hex = toHex({ ...color, alpha: undefined });
  const alpha = round(color.alpha ?? 1, 4);
  if (alpha >= 1) return hex;
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Uma medida do CSS em px ("1.25rem" → 20). */
function toPx(css, where) {
  const size = dimensionValue(css);
  if (!size) throw new Error(`${where}: "${css}" não é uma medida em px ou rem`);
  return round(size.unit === "rem" ? size.value * REM : size.value, 4);
}

/** "calc(var(--ds-space) * 4)" → ["space", 4]. */
function calcOf(css) {
  const m = css.trim().match(/^calc\(var\(--ds-([\w-]+)\)\s*\*\s*(\d*\.?\d+)\)$/);
  return m ? [m[1] ?? "", Number(m[2])] : undefined;
}

/*
 * O MODELO: cada coleção tem os seus modos, e cada modo uma lista de
 * variáveis (nome com barra → token). Um token é
 *   { type: "color" | "dimension" | "number", value, ref?, description }
 * value: a cor (OKLCH), a medida em px ou o número. ref: o apelido
 * ({ set, name }); quando há apelido, value é a cor que ele dá (vai no
 * $value, para o caso de o Figma não achar a variável).
 */
const token = (type, value, description, ref) => ({
  type,
  value,
  description,
  ...(ref ? { ref } : {}),
});

/** Põe a variável na lista; nome repetido faz a montagem falhar (o Figma ignoraria a segunda). */
function add(list, name, item) {
  if (list.has(name)) throw new Error(`Variável repetida no Figma: ${name}`);
  list.set(name, item);
}

/* ---------- 1. Primitivas ---------- */

/** As paletas da biblioteca e as próprias de cada marca (nome único entre as marcas). */
function allPalettes() {
  const list = paletteNames.map((name) => ({ name, colors: palette(name) }));
  const owner = new Map();
  for (const theme of themes)
    for (const name of Object.keys(theme.palettes ?? {})) {
      if (owner.has(name))
        throw new Error(
          `Paleta "${name}" está em duas marcas (${owner.get(name)} e ${theme.id}): no Figma as duas teriam o mesmo nome`,
        );
      owner.set(name, theme.id);
      list.push({ name, colors: palette(name, theme) });
    }
  return list;
}

function primitives() {
  const list = new Map();
  // as pontas da régua dos cinzas, iguais em toda marca
  add(list, "neutral/0", token("color", WHITE, "branco puro"));
  add(list, "neutral/1000", token("color", BLACK, "preto puro"));
  for (const { name, colors } of allPalettes())
    for (const step of STEPS) {
      const color = colors[step];
      // a descrição guarda a cor exata da fonte (o Figma só guarda sRGB)
      const seed = colors.seedStep === step ? " (a cor de origem da paleta)" : "";
      add(list, `${name}/${step}`, token("color", color, `${formatOklch(color)}${seed}`));
    }

  // espaço: a unidade e cada passo (múltiplos dela)
  const unit = toPx(spaceUnit.value, spaceUnit.name);
  add(list, "space/unit", token("dimension", unit, spaceUnit.pt));
  for (const t of spaceScale) {
    const calc = calcOf(t.value);
    if (!calc || calc[0] !== spaceUnit.name)
      throw new Error(`${t.name}: esperava calc(var(--ds-space) * n), veio "${t.value}"`);
    add(list, `space/${foundationKey("space", t.name)}`, token("dimension", unit * calc[1], t.pt));
  }

  // cantos: os fixos e os calculados a partir deles (2xl = xl × 1,6)
  for (const t of radius)
    add(
      list,
      `radius/${foundationKey("radius", t.name)}`,
      token("dimension", toPx(t.value, t.name), t.pt),
    );
  for (const t of radiusDerived) {
    const calc = calcOf(t.value);
    const from = calc && list.get(`radius/${foundationKey("radius", calc[0])}`);
    if (!calc || !from) throw new Error(`${t.name}: não sei calcular "${t.value}"`);
    add(
      list,
      `radius/${foundationKey("radius", t.name)}`,
      token("dimension", round(from.value * calc[1], 4), t.pt),
    );
  }

  for (const t of borderWidths)
    add(
      list,
      `border/${foundationKey("border", t.name)}`,
      token("dimension", toPx(t.value, t.name), t.pt),
    );
  for (const t of breakpoints)
    add(
      list,
      `breakpoint/${foundationKey("breakpoint", t.name)}`,
      token("dimension", toPx(t.value, t.name), t.pt),
    );
  for (const t of opacity)
    add(
      list,
      `opacity/${foundationKey("opacity", t.name)}`,
      token("number", Number(t.value), t.pt),
    );

  // letras: a fixa vira uma variável; a fluida (clamp) vira duas, o mínimo
  // (tela de 320 px) e o máximo (tela de 1920 px): variável do Figma não cresce
  // com a tela, e assim quem desenha escolhe o tamanho do quadro
  for (const t of textSizes) {
    const key = `text/${foundationKey("text", t.name)}`;
    if (dimensionValue(t.value)) {
      add(list, key, token("dimension", toPx(t.value, t.name), t.pt));
      continue;
    }
    const clamp = t.value.trim().match(/^clamp\(([\s\S]*)\)$/);
    const [min = "", , max = ""] = splitTopLevel(clamp?.[1] ?? "");
    if (!clamp) throw new Error(`${t.name}: esperava uma medida ou clamp(), veio "${t.value}"`);
    add(
      list,
      `${key}/min`,
      token("dimension", toPx(min, t.name), `${t.pt}: o mínimo, na tela de 320 px`),
    );
    add(
      list,
      `${key}/max`,
      token("dimension", toPx(max, t.name), `${t.pt}: o máximo, na tela de 1920 px`),
    );
  }
  return list;
}

/* ---------- 2. Marca e 3. Semânticas ---------- */

const defaultTheme = themes.find((t) => t.isDefault) ?? themes[0];
if (!defaultTheme) throw new Error("Nenhuma marca em themes/index.ts");

/**
 * A paleta que a Marca põe em cada papel. Um papel que troca de paleta com o
 * modo ({ light, dark }) fica com a do claro; no escuro, os papéis dele
 * apontam direto para a primitiva (ver target).
 */
const marcaPalette = (theme, slot) => slotPalette(theme.slots[slot], "light");

const resolvedCache = new Map();
function resolved(theme, mode) {
  const key = `${theme.id}:${mode}`;
  let colors = resolvedCache.get(key);
  if (!colors) {
    colors = resolveTheme(theme, mode);
    resolvedCache.set(key, colors);
  }
  return colors;
}

/** A referência final de um papel, seguindo os apelidos ("=brand" → "=accent" → "accent.700"). */
function finalRef(theme, mode, role) {
  const map = themeMap(theme, mode);
  let text = map[role];
  while (text.startsWith("=")) text = map[text.slice(1)];
  return text;
}

/**
 * Onde a cor de um papel mora, numa marca e num modo:
 *   marca      um tom de um papel de paleta, sem transparência (accent/700)
 *   primitiva  um tom de uma paleta, branco ou preto, sem transparência
 *   cor        a cor pronta: com transparência ou escrita à mão (oklch)
 * A chave compara dois destinos (iguais = mesma variável ou mesma cor).
 */
function target(theme, mode, role) {
  const color = resolved(theme, mode)[role].value;
  const ref = parseRef(finalRef(theme, mode, role), theme.palettes);
  const primitive = (name) => ({ kind: "primitiva", name, key: `primitiva:${name}`, color });
  if (ref.kind === "alias") throw new Error(`${theme.id} (${mode}): apelido sem fim em ${role}`);
  // variável do Figma não guarda transparência num apelido: vai a cor pronta
  if (ref.kind === "literal" || ref.alpha !== undefined)
    return { kind: "cor", key: `cor:${JSON.stringify(figmaColor(color))}`, color };
  if (ref.kind === "white" || ref.kind === "black")
    return primitive(NEUTRAL_EDGES[ref.kind].replace(".", "/"));
  if (ref.kind === "palette") return primitive(`${ref.palette}/${ref.step}`);
  const name = slotPalette(theme.slots[ref.slot], mode);
  if (name !== marcaPalette(theme, ref.slot)) return primitive(`${name}/${ref.step}`);
  return {
    kind: "marca",
    name: `${ref.slot}/${ref.step}`,
    key: `marca:${ref.slot}/${ref.step}`,
    color,
  };
}

/**
 * Como cada papel entra nas Semânticas, num modo, para valer em todas as
 * marcas de uma vez:
 *   1. apelido para outro papel ({color.accent}), quando o mapa usa "=x" e x
 *      dá o mesmo destino em todas as marcas;
 *   2. o mesmo destino em todas as marcas (accent/700 na Marca, sky/500 nas
 *      Primitivas, ou a mesma cor pronta);
 *   3. senão, cada marca no seu: a variável papel/<papel>/<modo> da Marca.
 * Nada de nome de marca ou de papel escrito aqui: tudo sai da fonte.
 */
function semanticChoices(mode) {
  const choices = new Map();
  const choose = (role, visiting) => {
    const done = choices.get(role);
    if (done) return done;
    const all = themes.map((t) => target(t, mode, role));
    const inside = new Set([...visiting, role]);
    let choice;
    const aliases = new Set(
      themes.map((t) => themeMap(t, mode)[role]).filter((ref) => ref.startsWith("=")),
    );
    for (const alias of aliases) {
      const other = alias.slice(1);
      // um papel nunca aponta de volta para quem aponta para ele
      if (inside.has(other)) continue;
      if (themes.every((t, i) => target(t, mode, other).key === all[i]?.key)) {
        choose(other, inside);
        choice = { kind: "papel", name: other };
        break;
      }
    }
    if (!choice && all.every((x) => x.key === all[0]?.key)) choice = all[0];
    choice ??= { kind: "papel-da-marca", name: `papel/${role}/${mode}`, perTheme: all };
    choices.set(role, choice);
    return choice;
  };
  for (const role of SEMANTIC_NAMES) choose(role, new Set());
  return choices;
}

/** Os cantos que alguma marca troca (--ds-radius-*), iguais no claro e no escuro. */
function brandRadius(theme) {
  const pick = (mode) => {
    const all = { ...theme.extra?.both, ...theme.extra?.[mode] };
    return Object.fromEntries(
      Object.entries(all).flatMap(([name, value]) => {
        const key = name.match(/^--ds-radius-([\w-]+)$/)?.[1];
        return key ? [[key, value]] : [];
      }),
    );
  };
  const light = pick("light");
  const dark = pick("dark");
  if (JSON.stringify(light) !== JSON.stringify(dark))
    throw new Error(
      `${theme.id}: os cantos mudam com o modo, e a coleção Marca não tem modo claro e escuro`,
    );
  return light;
}

function marcaAndSemantic(prims) {
  const choices = Object.fromEntries(MODES.map((mode) => [mode, semanticChoices(mode)]));
  const ownRadius = new Map(themes.map((t) => [t.id, brandRadius(t)]));

  // os cantos: os que alguma marca troca, mais os calculados a partir deles
  const changed = new Set([...ownRadius.values()].flatMap((own) => Object.keys(own)));
  const radiusKeys = radius
    .map((t) => foundationKey("radius", t.name))
    .filter((key) => changed.has(key));
  for (const key of changed)
    if (!radiusKeys.includes(key))
      throw new Error(`Canto --ds-radius-${key} não existe nos fundamentos`);
  const derived = radiusDerived.flatMap((t) => {
    const calc = calcOf(t.value);
    const from = calc ? foundationKey("radius", calc[0]) : "";
    return calc && radiusKeys.includes(from)
      ? [{ key: foundationKey("radius", t.name), from, factor: calc[1], pt: t.pt }]
      : [];
  });
  const radiusPt = new Map(radius.map((t) => [foundationKey("radius", t.name), t.pt]));

  const marca = new Map();
  for (const theme of themes) {
    const list = new Map();
    for (const slot of SLOTS)
      for (const step of STEPS) {
        const name = marcaPalette(theme, slot);
        add(
          list,
          `${slot}/${step}`,
          token(
            "color",
            palette(name, theme)[step],
            `tom ${step} do papel ${slot} (a paleta muda com a marca)`,
            { set: "primitivas", name: `${name}/${step}` },
          ),
        );
      }

    const own = ownRadius.get(theme.id) ?? {};
    const sizes = {};
    for (const key of radiusKeys) {
      const description = `${radiusPt.get(key) ?? ""} (muda com a marca)`;
      if (own[key] !== undefined) {
        sizes[key] = toPx(own[key], `${theme.id} --ds-radius-${key}`);
        add(list, `radius/${key}`, token("dimension", sizes[key], description));
      } else {
        sizes[key] = prims.get(`radius/${key}`)?.value;
        add(
          list,
          `radius/${key}`,
          token("dimension", sizes[key], description, { set: "primitivas", name: `radius/${key}` }),
        );
      }
    }
    for (const d of derived) {
      const description = `${d.pt} (muda com a marca)`;
      if (own[d.from] !== undefined)
        add(
          list,
          `radius/${d.key}`,
          token("dimension", round(sizes[d.from] * d.factor, 4), description),
        );
      else
        add(
          list,
          `radius/${d.key}`,
          token("dimension", prims.get(`radius/${d.key}`)?.value, description, {
            set: "primitivas",
            name: `radius/${d.key}`,
          }),
        );
    }

    // os papéis que mudam de marca para marca: o valor desta marca
    const index = themes.indexOf(theme);
    for (const role of SEMANTIC_NAMES)
      for (const mode of MODES) {
        const choice = choices[mode].get(role);
        if (choice?.kind !== "papel-da-marca") continue;
        const x = choice.perTheme[index];
        const description = `${SEMANTIC_DESCRIPTIONS[role].pt}, modo ${MODE_PT[mode]}: o valor de cada marca (use color/${role} das Semânticas)`;
        if (x.kind === "cor") add(list, choice.name, token("color", x.color, description));
        else
          add(
            list,
            choice.name,
            token("color", x.color, description, {
              set: x.kind === "marca" ? "marca" : "primitivas",
              name: x.name,
            }),
          );
      }
    marca.set(theme.id, list);
  }

  const semanticas = new Map();
  for (const mode of MODES) {
    const list = new Map();
    const fallback = resolved(defaultTheme, mode);
    for (const role of SEMANTIC_NAMES) {
      const choice = choices[mode].get(role);
      const description = SEMANTIC_DESCRIPTIONS[role].pt;
      // a cor da marca padrão vai no $value de quem aponta para a Marca
      const color = fallback[role].value;
      const name = `color/${role}`;
      if (choice.kind === "cor") add(list, name, token("color", choice.color, description));
      else if (choice.kind === "papel")
        add(
          list,
          name,
          token("color", color, description, { set: "semanticas", name: `color/${choice.name}` }),
        );
      else
        add(
          list,
          name,
          token("color", color, description, {
            set: choice.kind === "primitiva" ? "primitivas" : "marca",
            name: choice.name,
          }),
        );
    }
    semanticas.set(mode, list);
  }
  return { marca, semanticas };
}

/** Todas as coleções: { coleção: Map(modo → Map(nome → token)) }. */
export function figmaModel() {
  const prims = primitives();
  const { marca, semanticas } = marcaAndSemantic(prims);
  const model = { primitivas: new Map([[PRIMITIVE_MODE, prims]]), marca, semanticas };
  check(model);
  return model;
}

/* ---------- Conferência ---------- */

/** Segue os apelidos até a cor (ou medida) final, como o Figma faz, numa marca. */
function follow(model, set, mode, name, themeId, seen = []) {
  const item = model[set].get(mode)?.get(name);
  if (!item)
    throw new Error(`Apelido para uma variável que não existe: ${COLLECTIONS[set]} ${name}`);
  if (!item.ref) return item.value;
  const where = `${set}:${mode}:${name}`;
  if (seen.includes(where)) throw new Error(`Apelido em círculo: ${[...seen, where].join(" → ")}`);
  // nas Primitivas há um modo só; na Marca, o modo é a marca; nas Semânticas, o mesmo
  const next = { primitivas: PRIMITIVE_MODE, marca: themeId, semanticas: mode }[item.ref.set];
  return follow(model, item.ref.set, next, item.ref.name, themeId, [...seen, where]);
}

/**
 * A montagem confere a si mesma e falha alto:
 *   - cada coleção tem as mesmas variáveis, do mesmo tipo, em todos os modos
 *     (o Figma só cria as que estão em todos os arquivos);
 *   - seguindo os apelidos, cada papel dá a cor de resolveTheme, em cada
 *     marca e modo (a regra de ouro);
 *   - o $value de quem aponta para outra coleção é a cor que o apelido dá
 *     (na Marca, a da própria marca; nas Semânticas, a da marca padrão).
 */
function check(model) {
  for (const [set, modes] of Object.entries(model)) {
    const [first, ...rest] = [...modes.values()];
    const shape = (list) => JSON.stringify([...list].map(([name, t]) => [name, t.type]));
    for (const list of rest)
      if (shape(list) !== shape(first))
        throw new Error(`${COLLECTIONS[set]}: os modos não têm as mesmas variáveis`);
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const theme of themes)
    for (const mode of MODES)
      for (const role of SEMANTIC_NAMES) {
        const got = follow(model, "semanticas", mode, `color/${role}`, theme.id);
        const want = resolved(theme, mode)[role].value;
        if (!same(figmaColor(got), figmaColor(want)))
          throw new Error(`${theme.id} (${mode}): color/${role} não dá a cor do tema`);
      }
  const fallbackTheme = { primitivas: defaultTheme.id, semanticas: defaultTheme.id };
  for (const [set, modes] of Object.entries(model))
    for (const [mode, list] of modes)
      for (const [name, item] of list) {
        if (!item.ref) continue;
        const themeId = fallbackTheme[set] ?? mode;
        const value = follow(model, set, mode, name, themeId);
        const show = item.type === "color" ? figmaColor : (v) => v;
        if (!same(show(item.value), show(value)))
          throw new Error(`${COLLECTIONS[set]} ${mode} ${name}: o $value não é a cor do apelido`);
      }
}

/* ---------- Arquivos ---------- */

/** Lista plana (nome com barra) → árvore de grupos, como o Figma lê. */
function nest(entries) {
  const tree = {};
  for (const [name, value] of entries) {
    const parts = name.split("/");
    let node = tree;
    for (const part of parts.slice(0, -1)) {
      node[part] ??= {};
      node = node[part];
      if ("$value" in node) throw new Error(`"${name}": ${part} já é uma variável, não um grupo`);
    }
    const last = parts.at(-1) ?? "";
    if (Object.hasOwn(node, last)) throw new Error(`"${name}" já é um grupo ou uma variável`);
    node[last] = value;
  }
  return tree;
}

const figmaValue = (item) => {
  if (item.type === "color") return figmaColor(item.value);
  if (item.type === "dimension") return { value: item.value, unit: "px" };
  return item.value;
};

/** Um token no formato do Figma, dentro da coleção `set`. */
function figmaToken(item, set) {
  const local = item.ref?.set === set;
  return {
    $type: item.type,
    $value: local ? `{${item.ref.name.replaceAll("/", ".")}}` : figmaValue(item),
    ...(item.description ? { $description: item.description } : {}),
    ...(item.ref && !local
      ? {
          $extensions: {
            "com.figma.aliasData": {
              targetVariableSetName: COLLECTIONS[item.ref.set],
              targetVariableName: item.ref.name,
            },
          },
        }
      : {}),
  };
}

const json = (data) => `${JSON.stringify(data, null, 2)}\n`;

/**
 * O arquivo do Tokens Studio: um conjunto por coleção e modo, os temas
 * ($themes) e a ordem dos conjuntos ($metadata.tokenSetOrder), no formato
 * W3C DTCG do plugin ($value, $type, $description). Apelido entre conjuntos
 * é "{caminho.com.pontos}". Os cantos da Marca têm o mesmo nome dos das
 * Primitivas (a Marca vem depois e manda): ali o apelido apontaria para ele
 * mesmo, então vai o valor.
 */
function tokensStudio(model) {
  const sets = {};
  const setName = (set, mode) =>
    set === "primitivas" ? "primitivas" : `${set === "marca" ? "marca" : "semanticas"}/${mode}`;
  for (const [set, modes] of Object.entries(model))
    for (const [mode, list] of modes)
      sets[setName(set, mode)] = nest(
        [...list].map(([name, item]) => {
          const path = name.replaceAll("/", ".");
          const ref = item.ref?.name.replaceAll("/", ".");
          let value;
          if (ref && ref !== path) value = `{${ref}}`;
          else if (item.type === "color") value = tokensStudioColor(item.value);
          else if (item.type === "dimension") value = `${item.value}px`;
          else value = item.value;
          return [
            name,
            {
              $type: item.type,
              $value: value,
              ...(item.description ? { $description: item.description } : {}),
            },
          ];
        }),
      );
  const order = Object.keys(sets);
  const $themes = [
    {
      id: "primitivas",
      name: COLLECTIONS.primitivas,
      group: COLLECTIONS.primitivas,
      selectedTokenSets: { primitivas: "enabled" },
    },
    ...themes.map((t) => ({
      id: `marca-${t.id}`,
      name: t.id,
      group: COLLECTIONS.marca,
      selectedTokenSets: { primitivas: "source", [`marca/${t.id}`]: "enabled" },
    })),
    ...MODES.map((mode) => ({
      id: `semanticas-${mode}`,
      name: mode,
      group: COLLECTIONS.semanticas,
      selectedTokenSets: {
        primitivas: "source",
        [`marca/${defaultTheme.id}`]: "source",
        [`semanticas/${mode}`]: "enabled",
      },
    })),
  ];
  return { ...sets, $themes, $metadata: { tokenSetOrder: order } };
}

/**
 * Todos os arquivos: { caminho a partir da raiz do pacote: conteúdo }. Não
 * grava nada: quem grava é o build-tokens (tokens:build).
 */
export function figmaVariableFiles() {
  const model = figmaModel();
  const files = {};
  const file = (set, mode) =>
    json(nest([...model[set].get(mode)].map(([name, item]) => [name, figmaToken(item, set)])));
  files[FILES.primitivas] = file("primitivas", PRIMITIVE_MODE);
  for (const theme of themes) files[FILES.marca(theme.id)] = file("marca", theme.id);
  for (const mode of MODES) files[FILES.semanticas(mode)] = file("semanticas", mode);
  files[FILES.tokensStudio] = json(tokensStudio(model));
  return files;
}
