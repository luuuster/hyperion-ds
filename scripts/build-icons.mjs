// ÍCONES PRÓPRIOS DO HYPERION, NA BASE DO LUCIDE
//   pnpm --filter hyperion-ds icons:build
//
// Lê os desenhos em src/icons/svg/<nome>.svg (exportados do Figma numa grade de
// 24 × 24, só traço de 2 px), confere as regras do Lucide e gera
// src/icons/custom.ts: cada ícone vira um componente feito pelo mesmo
// construtor do Lucide (createLucideIcon), e entra no <Icon name="<nome>" />
// igual aos nativos (mesmo traço, tamanhos e cor).
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkIconSvg } from "../src/icons/validate.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// o Biome achado pelo Node, como o tsc do build.mjs: funciona no monorepo do
// portfolio e na cópia pública do Hyperion, que tem o próprio node_modules
const biome = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");
const svgDir = join(root, "src/icons/svg");
mkdirSync(svgDir, { recursive: true });

const files = readdirSync(svgDir)
  .filter((f) => f.endsWith(".svg"))
  .sort();
const icons = [];
let failed = 0;
for (const file of files) {
  const name = file.replace(/\.svg$/, "");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
    console.error(
      `✗ ${file}: o nome do arquivo precisa ser em minúsculas, com hífen (ex.: patinha-cheia.svg)`,
    );
    failed++;
    continue;
  }
  const check = checkIconSvg(readFileSync(join(svgDir, file), "utf8"));
  if (!check.ok) {
    failed++;
    console.error(`✗ ${file}:\n  - ${check.problems.join("\n  - ")}`);
    continue;
  }
  icons.push({ name, node: check.node });
  console.log(`✓ ${file}`);
}
if (failed) {
  console.error(
    `\n${failed} ícone(s) fora das regras do Lucide. Veja a página "Como desenhar um ícone".`,
  );
  process.exit(1);
}

const pascal = (name) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
const out = `// ARQUIVO GERADO por \`pnpm --filter hyperion-ds icons:build\` a partir de
// src/icons/svg/. Não edite à mão: desenhe o SVG e gere de novo.
${icons.length ? 'import { createLucideIcon, type LucideIcon } from "lucide-react";' : 'import type { LucideIcon } from "lucide-react";'}

${icons
  .map(
    ({ name, node }) =>
      `export const ${pascal(name)}: LucideIcon = createLucideIcon(${JSON.stringify(name)}, ${JSON.stringify(
        node.map(([tag, attrs], i) => [tag, { ...attrs, key: `${name}-${i}` }]),
      )});`,
  )
  .join("\n\n")}

/** Os ícones próprios, pelo nome (entram no <Icon name> junto com os do Lucide). */
export const customIcons = {${icons.map(({ name }) => `\n  ${JSON.stringify(name)}: ${pascal(name)},`).join("")}
} satisfies Record<string, LucideIcon>;
`;
const target = join(root, "src/icons/custom.ts");
writeFileSync(target, out);
// formata do mesmo jeito do resto do projeto (Biome): quieto quando dá
// certo, com o motivo quando falha (antes o erro era escondido; auditoria
// de 2026-12-01)
try {
  execFileSync(process.execPath, [biome, "format", "--write", target], { stdio: "pipe" });
} catch (error) {
  process.stderr.write(error.stderr ?? "");
  throw error;
}
console.log(`\n${icons.length} ícone(s) próprio(s) em src/icons/custom.ts.`);
