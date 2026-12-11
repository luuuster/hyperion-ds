// MONTA O PACOTE PARA QUEM INSTALA (dist/)
//   pnpm --filter hyperion-ds build
//
// 1. apaga o dist/ antigo;
// 2. o TypeScript compila src/ (sem os testes) em JavaScript e tipos (.d.ts),
//    um arquivo por módulo, com o "use client" de cada um no topo;
// 3. nos tipos, as importações internas escritas com .ts/.tsx passam a .js
//    (o TypeScript troca no JavaScript, mas não nos .d.ts);
// 4. copia o CSS (src/styles), que o app de quem usa importa direto.
//
// Por quê: antes o pacote entregava o código-fonte em .ts, e o TypeScript do
// projeto de quem instala conferia esse código com as regras dele; com regras
// mais rígidas, o build quebrava dentro do Hyperion (auditoria de 2026-12-01).
// Roda sozinho antes de gerar o pacote (prepack).
import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

rmSync(dist, { recursive: true, force: true });

const require = createRequire(import.meta.url);
const tsc = join(dirname(require.resolve("typescript/package.json")), "bin/tsc");
execFileSync(process.execPath, [tsc, "-p", join(root, "tsconfig.build.json")], {
  stdio: "inherit",
});

/** Todos os arquivos de uma pasta, com as subpastas. */
function filesIn(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesIn(join(folder, entry.name)) : [join(folder, entry.name)],
  );
}

// "./icon.tsx" e import("./emit-dtcg.ts") viram "./icon.js" e import("./emit-dtcg.js")
const tsImport = /((?:from\s+|import\(\s*))(["'])(\.{1,2}\/[^"']+?)\.tsx?\2/g;
let declarations = 0;
for (const file of filesIn(dist).filter((f) => f.endsWith(".d.ts"))) {
  const text = readFileSync(file, "utf8");
  const next = text.replace(tsImport, "$1$2$3.js$2");
  if (next !== text) {
    writeFileSync(file, next);
    declarations++;
  }
}

cpSync(join(root, "src/styles"), join(dist, "styles"), { recursive: true });

console.log(`Pacote montado em dist/ (${declarations} arquivo(s) de tipos ajustados).`);
