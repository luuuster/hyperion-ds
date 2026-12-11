import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * O Tailwind lê o código como texto: uma classe montada com uma variável
 * (`${algo}:scale-0`) não é gerada e some sem aviso. Foi assim que o ícone do
 * ModeToggle ficou parado no sol no modo escuro (revisão de 2026-12-01). Este
 * teste procura esse jeito de montar classe nos componentes do Hyperion.
 */
const dir = join(__dirname, "../components");

// ${variável} colado num prefixo de variante (`${x}:`) ou num começo de classe
// do Tailwind (`bg-${x}`); um id montado (`opcao-${x}`) não conta
const built =
  /\$\{[^}]+\}:[a-z[]|\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|shadow|rounded|gap|z|w|h|size|p[xytrbl]?|m[xytrbl]?|scale|rotate|translate-[xy]|opacity|duration|delay)-\$\{/g;

describe("classes escritas inteiras", () => {
  it.each(readdirSync(dir).filter((name) => name.endsWith(".tsx")))("%s", (name) => {
    const code = readFileSync(join(dir, name), "utf8");
    expect(code.match(built) ?? [], name).toEqual([]);
  });

  it("pega o defeito que já aconteceu", () => {
    // o texto do código, como ele aparece no arquivo (montado aqui com "$" + "{")
    const open = "$" + "{";
    expect(`${open}pageDark}:scale-0`.match(built)).not.toBeNull();
    expect(`bg-${open}tom}`.match(built)).not.toBeNull();
  });
});
