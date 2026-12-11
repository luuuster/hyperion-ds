// RELATÓRIO DE ANTES E DEPOIS DAS CORES
// Compara cada papel de cor de cada marca e modo com o que era antes da régua
// única (scripts/fixtures/legacy-colors.json) e mostra os pares de contraste.
//   pnpm --filter hyperion-ds tokens:diff           resumo no terminal
//   pnpm --filter hyperion-ds tokens:diff --html    página para olhar as cores
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deltaE, formatOklch, parseOklch, toHex } from "../src/tokens/color.ts";
import { checkPairs } from "../src/tokens/contrast.ts";
import { currentSemanticName } from "../src/tokens/legacy.ts";
import { palette, resolveTheme } from "../src/tokens/resolve.ts";
import { STEPS } from "../src/tokens/scale.ts";
import { SEMANTIC_NAMES } from "../src/tokens/semantic.ts";
import { slotPalette } from "../src/tokens/theme.ts";
import { themes } from "../src/tokens/themes/index.ts";

const here = dirname(fileURLToPath(import.meta.url));
const legacy = JSON.parse(readFileSync(join(here, "fixtures/legacy-colors.json"), "utf8"));
// A foto guarda os nomes de antes da 0.8.0. border-strong mudou de sentido:
// na foto é a borda do meio, hoje border-mid
const today = (name) =>
  name === "border-strong" ? "border-mid" : (currentSemanticName(name) ?? name);
const html = process.argv.includes("--html");
const verbose = process.argv.includes("--all");

const rows = [];
let worst = 0;
for (const theme of themes) {
  for (const mode of ["light", "dark"]) {
    const now = resolveTheme(theme, mode);
    const before = Object.fromEntries(
      Object.entries(legacy[`${theme.id}/${mode}`] ?? {}).map(([name, value]) => [
        today(name),
        value,
      ]),
    );
    const results = checkPairs(theme, mode);
    const failed = results.filter((r) => !r.ok);
    for (const name of SEMANTIC_NAMES) {
      const old = before[name] ? parseOklch(before[name]) : undefined;
      const value = now[name].value;
      const d = old ? deltaE(old, value) : 0;
      if (!["device"].includes(name)) worst = Math.max(worst, d);
      rows.push({
        theme: theme.id,
        mode,
        name,
        ref: now[name].ref,
        primitive: now[name].primitive,
        old,
        value,
        d,
      });
    }
    const big = rows.filter((r) => r.theme === theme.id && r.mode === mode && r.d > 0.05);
    console.log(
      `${theme.id.padEnd(9)} ${mode.padEnd(5)}  contraste ${results.length - failed.length}/${results.length}` +
        `  mudanças grandes (ΔE > 0,05): ${big.length}`,
    );
    for (const r of failed)
      console.log(
        `    ✗ ${r.pair[0]} sobre ${r.pair[1]}: ${r.ratio.toFixed(2)}:1 (mín. ${r.pair[2]})`,
      );
    if (verbose)
      for (const r of rows.filter((x) => x.theme === theme.id && x.mode === mode && x.d > 0.02))
        console.log(
          `    ${r.name.padEnd(20)} ${r.old ? formatOklch(r.old) : "-"} → ${formatOklch(r.value)}  ΔE ${r.d.toFixed(3)}  (${r.ref})`,
        );
  }
}
console.log(`\nMaior diferença: ΔE ${worst.toFixed(3)}  (0,02 quase não se vê; 0,05 já se nota)`);

if (html) {
  const swatch = (c) =>
    `<span class="sw" style="background:${formatOklch(c)}" title="${formatOklch(c)} ${toHex(c)}"></span>`;
  let body = "";
  for (const theme of themes) {
    body += `<h2>${theme.name.pt}</h2>`;
    for (const mode of ["light", "dark"]) {
      body += `<h3>${mode === "light" ? "Claro" : "Escuro"}</h3><table><tr><th>Papel</th><th>Antes</th><th>Depois</th><th>ΔE</th><th>Vem de</th></tr>`;
      for (const r of rows.filter((x) => x.theme === theme.id && x.mode === mode)) {
        body += `<tr class="${r.d > 0.05 ? "big" : ""}"><td>${r.name}</td><td>${r.old ? swatch(r.old) : ""}</td><td>${swatch(r.value)}</td><td>${r.d.toFixed(3)}</td><td>${r.primitive ?? r.ref}</td></tr>`;
      }
      body += "</table>";
      const slots = Object.entries(theme.slots).map(([slot, p]) => {
        const name = slotPalette(p, mode);
        return `<div class="row"><span class="lbl">${slot} = ${name}</span>${STEPS.map((s) => swatch(palette(name)[s])).join("")}</div>`;
      });
      body += slots.join("");
    }
  }
  const page = `<!doctype html><meta charset="utf-8"><title>Cores: antes e depois</title>
<style>body{font:14px system-ui;margin:2rem;color:#222}table{border-collapse:collapse;margin:.5rem 0 1rem}td,th{padding:.2rem .6rem;border-bottom:1px solid #ddd;text-align:left}
.sw{display:inline-block;width:3rem;height:1.6rem;border-radius:.3rem;border:1px solid #0002;vertical-align:middle}.big td{background:#fff3c4}.row{margin:.2rem 0}.lbl{display:inline-block;width:12rem}</style>
<h1>Cores do Hyperion: antes e depois da régua</h1>${body}`;
  mkdirSync(join(here, "../.review"), { recursive: true });
  writeFileSync(join(here, "../.review/cores.html"), page);
  console.log("Página: packages/design-system/.review/cores.html");
}
