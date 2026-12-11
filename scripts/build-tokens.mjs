// GERA OS ARQUIVOS DE TOKENS A PARTIR DA FONTE ÚNICA (src/tokens/)
//   pnpm --filter hyperion-ds tokens:build    escreve os arquivos
//   pnpm --filter hyperion-ds tokens:check    só confere: falha se algum arquivo
//                                             gerado foi editado à mão
//
// Escreve:
//   src/styles/primitives.css   as paletas de 50 a 950 (camada primitiva)
//   src/styles/foundations.css  tipografia, espaço, cantos, borda, opacidade, sombras, movimento, grid
//   src/styles/semantic.css     o mapa dos papéis, claro e escuro (camada semântica)
//   src/styles/components.css   tokens de um componente só (camada de componente)
//   src/styles/themes/<id>.css  cada marca (camada de tema)
//   src/styles/themes/projects.css  viagens + pet + finanças juntos (atalho antigo)
//   tokens.json (+ a cópia para baixar no site)   tudo em JSON no formato DTCG
//   figma/                      as variáveis para importar no Figma (figma-variables.mjs)
//   hyperion-figma.zip          a pasta figma/ num download só, no site
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { checkDtcg, foundationKey, toDtcg } from "../src/tokens/dtcg-format.ts";
import {
  componentsCss,
  foundationsCss,
  primitivesCss,
  semanticCss,
  themeCss,
} from "../src/tokens/emit-css.ts";
import { dtcgColors, dtcgComponents } from "../src/tokens/emit-dtcg.ts";
import { foundationGroups, radiusDerived, shadows, typeStyles } from "../src/tokens/foundations.ts";
import { BLACK, resolveTheme } from "../src/tokens/resolve.ts";
import { themes } from "../src/tokens/themes/index.ts";
import { figmaVariableFiles } from "./figma-variables.mjs";
import { zipStore } from "./zip-store.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const styles = join(root, "src/styles");
const check = process.argv.includes("--check");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

/* ---------- CSS ---------- */
const files = {
  [join(styles, "primitives.css")]: primitivesCss(),
  [join(styles, "foundations.css")]: foundationsCss(),
  [join(styles, "semantic.css")]: semanticCss(themes.find((t) => t.isDefault)),
  [join(styles, "components.css")]: componentsCss(),
};
for (const t of themes) files[join(styles, "themes", `${t.id}.css`)] = themeCss(t);
files[join(styles, "themes/projects.css")] = `/*
 * TEMAS DOS PROJETOS: viagens, pet e finanças num arquivo só.
 * ARQUIVO GERADO por \`pnpm --filter hyperion-ds tokens:build\`. Atalho de antes
 * da versão 0.3: o mesmo que importar themes/viagens.css, pet.css e financas.css.
 * VAI SAIR na 1.0 (aviso desde a 0.6.0): importe uma linha por marca.
 */
${themes
  .filter((t) => !t.isDefault)
  .map((t) => themeCss(t).replace(/^\/\*[\s\S]*?\*\/\n/, ""))
  .join("\n")}`;

/* ---------- JSON (DTCG) ---------- */
// Os tokens de base (tipografia, cantos, movimento, medidas) ainda moram em
// tokens.css: são lidos de lá, com os apelidos resolvidos.
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const blocks = (css) =>
  [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selector: selector.trim().replace(/\s+/g, " "),
    vars: Object.fromEntries(
      [...body.matchAll(/--ds-([\w-]+)\s*:\s*([^;]+);/g)].map(([, k, v]) => [
        k,
        v.trim().replace(/\s+/g, " "),
      ]),
    ),
  }));
function typeOf(name, value) {
  // uma curva é curva em qualquer grupo (a da ponta do fio mora com os tempos da abertura)
  if (name.startsWith("ease-") || value.startsWith("cubic-bezier(")) return "cubicBezier";
  // tempo só quando o valor é um tempo (o tamanho do símbolo da cortina mora com os tempos dela)
  const isTime = /^[\d.]+m?s$/.test(value);
  if (
    isTime &&
    (name.startsWith("duration-") || name.startsWith("loop-") || name.startsWith("intro-"))
  )
    return "duration";
  if (name.startsWith("font-")) return "fontFamily";
  if (name.startsWith("shadow-")) return "shadow";
  if (name.startsWith("layer-")) return "number";
  if (/^-?[\d.]+$/.test(value)) return "number";
  return "dimension";
}
function put(tree, name, value) {
  const [group, ...rest] = name.split("-");
  // o token com o nome do próprio grupo (--ds-gutter) vira "$root" (DTCG 2025.10)
  const key = rest.join("-") || "$root";
  tree[group] ??= {};
  tree[group][key] = { $value: value, $type: typeOf(name, value) };
}
function solveCalc(value) {
  if (!/^calc\(.*\)$/.test(value)) return value;
  const expr = value.slice(5, -1).replace(/calc\(/g, "(");
  const units = new Set([...expr.matchAll(/[\d.]+([a-z%]+)/gi)].map(([, u]) => u));
  if (units.size !== 1) return value;
  if (/[a-z%]\s*[*/]\s*\(?[\d.]+[a-z%]/i.test(expr)) return value;
  const [unit] = units;
  const plain = expr.replaceAll(unit, "");
  if (!/^[\d.\s+\-*/()]+$/.test(plain)) return value;
  const result = arithmetic(plain);
  return result !== undefined && Number.isFinite(result)
    ? `${Number(result.toFixed(4))}${unit}`
    : value;
}

/**
 * Faz uma conta simples (+, -, *, /, parênteses) de um texto só com números.
 * Escrita aqui, em vez de Function(): a regra do projeto não deixa montar
 * código a partir de texto, mesmo do próprio tokens.css (auditoria de
 * 2026-12-01). Devolve undefined se o texto não for uma conta.
 */
function arithmetic(text) {
  const tokens = text.match(/\d*\.?\d+|[+\-*/()]/g) ?? [];
  if (tokens.join("") !== text.replace(/\s+/g, "")) return undefined;
  let at = 0;
  const peek = () => tokens[at];
  const take = () => tokens[at++];
  // número, conta entre parênteses ou sinal de menos na frente
  const factor = () => {
    const token = take();
    if (token === "-") {
      const inner = factor();
      return inner === undefined ? undefined : -inner;
    }
    if (token === "(") {
      const inner = sum();
      return take() === ")" ? inner : undefined;
    }
    const number = Number(token);
    return Number.isFinite(number) ? number : undefined;
  };
  const product = () => {
    let left = factor();
    while (left !== undefined && (peek() === "*" || peek() === "/")) {
      const op = take();
      const right = factor();
      if (right === undefined) return undefined;
      left = op === "*" ? left * right : left / right;
    }
    return left;
  };
  const sum = () => {
    let left = product();
    while (left !== undefined && (peek() === "+" || peek() === "-")) {
      const op = take();
      const right = product();
      if (right === undefined) return undefined;
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };
  const result = sum();
  return at === tokens.length ? result : undefined;
}
function resolveVars(vars) {
  const out = { ...vars };
  for (let i = 0; i < 6; i++)
    for (const [k, v] of Object.entries(out))
      out[k] = v.replace(/var\(--ds-([\w-]+)\)/g, (m, ref) => out[ref] ?? m);
  for (const [k, v] of Object.entries(out)) out[k] = solveCalc(v);
  return out;
}
const baseBlocks = blocks(readFileSync(join(styles, "tokens.css"), "utf8"));
// o :root e os padrões de peso zero que valem também em cada tema e trecho
// (a sombra da marca, em :where(:root, [data-theme], [data-mode]))
const baseVars = Object.assign(
  {},
  ...baseBlocks
    .filter((b) => b.selector === ":root" || b.selector.startsWith(":where(:root"))
    .map((b) => b.vars),
);
const themeDefaults = Object.assign(
  {},
  ...baseBlocks.filter((b) => b.selector === ":root, [data-theme]").map((b) => b.vars),
);
// as sombras e os tempos moram na fonte única (foundations.ts): entram aqui
// para resolver quem aponta para eles (a sombra da marca usa a shadow-md)
const foundationVars = Object.fromEntries(
  foundationGroups.flatMap((g) => g.tokens.map((tk) => [tk.name, tk.value])),
);
const darkShadows = Object.fromEntries(shadows.dark.map((tk) => [tk.name, tk.value]));
Object.assign(baseVars, Object.fromEntries(shadows.light.map((tk) => [tk.name, tk.value])));
const base = {};
const resolvedBase = resolveVars({ ...foundationVars, ...baseVars });
for (const name of Object.keys(baseVars)) put(base, name, resolvedBase[name]);

// fundamentos que moram na fonte única (src/tokens/foundations.ts)
const foundationType = {
  text: "dimension",
  leading: "number",
  tracking: "dimension",
  weight: "fontWeight",
  radius: "dimension",
  border: "dimension",
  space: "dimension",
  opacity: "number",
  a11y: "dimension",
  duration: "duration",
  stagger: "duration",
  motion: "duration",
  scale: "number",
  ease: "cubicBezier",
  breakpoint: "dimension",
  grid: "dimension",
  color: "color",
};
// uma conta (calc) sai com o resultado: o formato não tem contas
const solvedFoundations = resolveVars(foundationVars);
for (const group of foundationGroups) {
  for (const tk of group.tokens) {
    base[group.id] ??= {};
    base[group.id][foundationKey(group.id, tk.name)] = {
      $type: foundationType[group.id] ?? typeOf(tk.name, tk.value),
      $value: tk.value.startsWith("calc(") ? solvedFoundations[tk.name] : tk.value,
      $description: tk.pt,
    };
  }
}
// os nomes antigos dos cantos (valem até a 1.0) apontam para o nome novo
const deprecated = (value, use) => ({
  $type: "dimension",
  $value: value,
  $deprecated: `nome antigo, sai na 1.0: use ${use}`,
});
base.radius.button = deprecated("{base.radius.pill}", "component.<marca>.<modo>.button.radius");
base.radius.device = deprecated("{base.device.radius}", "base.device.radius");
base.radius["device-screen"] = deprecated(
  "{base.device.screen-radius}",
  "base.device.screen-radius",
);

// o canto 2xl, calculado a partir do xl (segue a marca: ver o tema abaixo)
for (const tk of radiusDerived)
  base.radius[tk.name.replace(/^radius-/, "")] = {
    $type: "dimension",
    $value: resolveVars({ ...foundationVars, [tk.name]: tk.value })[tk.name],
    $description: tk.pt,
  };

// estilos de texto: o tipo composto "typography" do DTCG, com apelidos
const ref = (cssVar) => `{base.${cssVar.replace(/^var\(--ds-([a-z]+)-(.+)\)$/, "$1.$2")}}`;
base.typography = {};
for (const s of typeStyles) {
  base.typography[s.name] = {
    $type: "typography",
    $value: {
      fontFamily: `{base.font.${s.family}}`,
      fontSize: ref(s.size),
      lineHeight: ref(s.leading),
      letterSpacing: ref(s.tracking),
      fontWeight: ref(s.weight),
    },
    $description: s.pt,
  };
}

const colors = dtcgColors(themes);
// cantos e sombras de cada marca, por modo, com os valores finais
for (const t of themes) {
  for (const mode of ["light", "dark"]) {
    const own = Object.fromEntries(
      Object.entries({ ...(t.extra?.both ?? {}), ...(t.extra?.[mode] ?? {}) }).map(([k, v]) => [
        k.replace(/^--ds-/, ""),
        v,
      ]),
    );
    // a marca que troca o canto xl troca também o 2xl, que é calculado dele
    if (own["radius-xl"]) for (const tk of radiusDerived) own[tk.name] = tk.value;
    const all = resolveVars({
      ...foundationVars,
      ...baseVars,
      ...themeDefaults,
      ...(mode === "dark" ? darkShadows : {}),
      ...own,
      // a sombra da marca pode usar a cor da marca: no JSON ela fica com o valor final
      "color-brand": "var(--ds-color-bg-brand)",
    });
    const tree = {};
    // o canto do botão mora na camada de componente (component.<marca>.<modo>.button)
    for (const name of [
      ...Object.keys(themeDefaults),
      ...Object.keys(own),
      "shadow-sm",
      "shadow-md",
      "shadow-lg",
    ])
      if (!name.startsWith("color-") && name !== "button-radius") put(tree, name, all[name]);
    Object.assign(colors.theme[t.id][mode], tree);
  }
}

const json = {
  $description: `Hyperion ${pkg.version}, no formato dos design tokens do W3C (DTCG 2025.10). Camadas: primitive (paletas) → theme (cada marca escolhe as paletas dos 6 papéis; sombras) → semantic (os papéis das cores, por marca e modo) → component (os tokens de cada componente, por marca e modo), e base (tipografia, cantos, movimento e medidas comuns a todas). Tema = marca (data-theme); modo = claro ou escuro (data-mode). Medida fluida sai no tamanho do computador, com a fórmula do CSS em $extensions["com.franklindesigner.hyperion"].css; o que não tem tradução no formato (em, ch, svh) fica só em $extensions["com.franklindesigner.hyperion"].cssOnly. Gerado de src/tokens e src/styles/tokens.css; não edite à mão.`,
  primitive: colors.primitive,
  theme: colors.theme,
  semantic: colors.semantic,
  component: dtcgComponents(themes),
  base,
};
// do CSS para o formato: tempos, curvas, sombras e medidas em objetos, e o
// que aponta para outra variável vira apelido. A cor de uma sombra pode vir
// da marca (a sombra coral do Pet): lida da marca e do modo do caminho.
// O preto das sombras e do véu é a ponta da régua, igual em toda marca.
const cssOnly = toDtcg(json, {
  resolveColor: (css, path) => {
    if (css === "var(--ds-neutral-1000)") return BLACK;
    const role = css.match(/^var\(--ds-color-([\w-]+)\)$/)?.[1];
    const theme = themes.find((t) => t.id === path[1]) ?? themes.find((t) => t.isDefault);
    const mode = path[2] === "dark" ? "dark" : "light";
    return role ? resolveTheme(theme, mode)[role]?.value : undefined;
  },
});
json.$extensions = { "com.franklindesigner.hyperion": { cssOnly } };
const problems = checkDtcg(json);
if (problems.length) {
  console.error(`O tokens.json saiu fora do formato DTCG:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
const jsonText = `${JSON.stringify(json, null, 2)}\n`;
files[join(root, "tokens.json")] = jsonText;
// As cópias para baixar na documentação (o tokens.json, as regras de
// acessibilidade em texto e, mais abaixo, o .zip do Figma) moram na pasta do
// site, que só existe no repositório do portfolio. Na cópia pública do
// Hyperion, no GitHub, essa pasta não existe e as cópias ficam de fora.
const siteDownloads = join(root, "../../apps/portfolio/public/downloads");
const onSite = existsSync(siteDownloads);
if (onSite) {
  files[join(siteDownloads, "hyperion-tokens.json")] = jsonText;
  files[join(siteDownloads, "hyperion-a11y.md")] = readFileSync(join(root, "A11Y.md"), "utf8");
  files[join(siteDownloads, "hyperion-a11y.en.md")] = readFileSync(
    join(root, "A11Y.en.md"),
    "utf8",
  );
}

/* ---------- Figma ---------- */
// as variáveis para o Figma, conferidas aqui como o resto
const figma = figmaVariableFiles();
for (const [path, content] of Object.entries(figma)) files[join(root, path)] = content;
// os dois guias da pasta são escritos à mão e vão no .zip como estão
const figmaGuides = ["figma/LEIAME.md", "figma/README.en.md"];
const figmaZip = join(siteDownloads, "hyperion-figma.zip");

/* ---------- Formata com o Biome (mesmo jeito do resto do projeto) ---------- */
// A pasta temporária some no fim, mesmo quando algo falha no meio (antes,
// um erro do Biome deixava a pasta para trás; auditoria de 2026-12-01).
const temp = mkdtempSync(join(tmpdir(), "hyperion-tokens-"));
let changed = 0;
try {
  const tempFiles = Object.entries(files).map(([path, content], i) => {
    // a extensão diz ao Biome como formatar: json, md ou, nos outros, css
    const ext = /\.(json|md)$/.exec(path)?.[1] ?? "css";
    const file = join(temp, `${i}.${ext}`);
    writeFileSync(file, content);
    return [path, file];
  });
  // o Biome achado pelo Node, como o tsc do build.mjs: funciona no monorepo do
  // portfolio e na cópia pública do Hyperion, que tem o próprio node_modules
  const biome = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");
  // o Biome formata CSS e JSON; os textos em markdown vão como estão. Quieto
  // quando dá certo (o "Fixed N files" dele falava das cópias temporárias e
  // parecia mexer no projeto); quando falha, mostra o motivo
  try {
    execFileSync(
      process.execPath,
      [
        biome,
        "format",
        "--write",
        ...tempFiles.map(([, f]) => f).filter((f) => !f.endsWith(".md")),
      ],
      { stdio: "pipe" },
    );
  } catch (error) {
    process.stderr.write(error.stderr ?? "");
    throw error;
  }

  const formatted = {};
  const save = (path, next) => {
    changed++;
    if (check) console.error(`Diferente do gerado: ${relative(root, path)}`);
    else {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, next);
      console.log(`Escrito: ${relative(root, path)}`);
    }
  };
  for (const [path, file] of tempFiles) {
    const next = readFileSync(file, "utf8");
    formatted[path] = next;
    const now = existsSync(path) ? readFileSync(path, "utf8") : "";
    if (now !== next) save(path, next);
  }

  // o .zip do Figma sai do texto já formatado; os guias, do disco, sempre
  // com fim de linha LF (o mesmo .zip em qualquer máquina)
  const zip = zipStore(
    [...Object.keys(figma), ...figmaGuides]
      .sort()
      .map((path) => [
        path.replace(/^figma\//, "hyperion-figma/"),
        Buffer.from(
          formatted[join(root, path)] ??
            readFileSync(join(root, path), "utf8").replace(/\r\n/g, "\n"),
          "utf8",
        ),
      ]),
  );
  if (onSite && (!existsSync(figmaZip) || !readFileSync(figmaZip).equals(zip))) save(figmaZip, zip);
} finally {
  rmSync(temp, { recursive: true, force: true });
}

if (check && changed) {
  console.error(
    `\n${changed} arquivo(s) gerado(s) foram editados à mão ou estão desatualizados.\nMude src/tokens e rode: pnpm --filter hyperion-ds tokens:build`,
  );
  process.exit(1);
}
console.log(
  check
    ? "Arquivos de tokens em dia com a fonte."
    : `Pronto (${changed} arquivo(s) atualizado(s)).`,
);
