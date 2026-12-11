// Teste automático de contraste (WCAG 2.2) de TODAS as marcas do Hyperion.
// Rode com:  pnpm --filter hyperion-ds test:contrast
//
// Lê a fonte única das cores (src/tokens), a mesma que gera o CSS, e confere
// os pares da marca (PAIRS) em cada marca e cada modo, mais os 8 de cada cor
// de apoio, e mostra o total no fim.
//   PISO (AA, obrigatório): texto 4,5:1; contornos, foco e ícones 3:1.
//   META (AAA, mostrada):   texto 7:1.
// Se algum par ficar abaixo do piso, o comando falha.
import { checkPairs, EXCEPTIONS, PAIRS, SUPPORT_PAIRS, themes } from "../src/tokens/index.ts";

const verbose = !process.argv.includes("--quiet");
let failures = 0;
let checks = 0;
let aaaTotal = 0;
let aaaHit = 0;

for (const theme of themes) {
  for (const mode of ["light", "dark"]) {
    const results = checkPairs(theme, mode, [...PAIRS, ...SUPPORT_PAIRS]);
    if (verbose) console.log(`\nMarca: ${theme.id} — ${mode === "dark" ? "escuro" : "claro"}`);
    for (const { pair, ratio, ok, aaa } of results) {
      const [fg, bg, min, label] = pair;
      checks++;
      if (!ok) failures++;
      if (aaa !== null) {
        aaaTotal++;
        if (aaa) aaaHit++;
      }
      let level = "✓ AA ";
      if (aaa) level = "✓ AAA";
      if (!ok) level = "✗ REPROVADO";
      if (verbose || !ok)
        console.log(
          `  ${level}  ${fg} sobre ${bg}: ${ratio.toFixed(2)}:1 (mín. ${min}:1) — ${label}`,
        );
    }
  }
}

// Exceções aprovadas: conferidas à parte, para nunca caírem abaixo do combinado
console.log("\nExceções aprovadas (ver .claude/rules/acessibilidade.md):");
for (const { theme: id, mode, pair, why } of EXCEPTIONS) {
  const theme = themes.find((t) => t.id === id);
  const [result] = checkPairs(theme, mode, [pair]);
  if (!result.ok) failures++;
  console.log(
    `  ${result.ok ? "✓" : "✗ REPROVADO"}  ${id} ${mode}: ${pair[0]} sobre ${pair[1]}: ${result.ratio.toFixed(2)}:1 (mín. ${pair[2]}:1) — ${why}`,
  );
}

console.log(`\n${checks - failures}/${checks} pares aprovados no piso (AA).`);
console.log(`${aaaHit}/${aaaTotal} pares de texto chegam à meta AAA (7:1).`);
if (failures) {
  console.error(
    `${failures} par(es) abaixo do contraste mínimo. Ajuste o tom no mapa (src/tokens/semantic.ts) ou na marca (src/tokens/themes).`,
  );
  process.exit(1);
}
