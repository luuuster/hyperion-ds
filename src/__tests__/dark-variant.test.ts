import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// relatório de 2026-11-30, item 70: a variante dark: precisa seguir o
// data-mode mais perto. O seletor vem do próprio CSS, com o & trocado pelo alvo.
const css = readFileSync(join(__dirname, "../styles/index.css"), "utf8");
const variant = css.match(/@custom-variant dark \(\s*([\s\S]*?)\s*\);/)?.[1] ?? "";
const selector = variant.replace(/\s+/g, " ").replace("&", "#alvo");

function isDark(html: string) {
  document.body.innerHTML = html;
  const target = document.getElementById("alvo");
  if (!target) throw new Error("o exemplo precisa de um #alvo");
  return target.matches(selector);
}

describe("variante dark:", () => {
  it("lê o seletor do CSS", () => {
    expect(selector).toContain("#alvo");
  });

  it("trecho escuro dentro de uma página clara é escuro", () => {
    expect(
      isDark('<div data-mode="light"><div data-mode="dark"><p id="alvo"></p></div></div>'),
    ).toBe(true);
  });

  it("trecho claro dentro de uma página escura é claro", () => {
    expect(
      isDark('<div data-mode="dark"><div data-mode="light"><p id="alvo"></p></div></div>'),
    ).toBe(false);
  });

  it("página escura é escura, página clara é clara", () => {
    expect(isDark('<div data-mode="dark"><p id="alvo"></p></div>')).toBe(true);
    expect(isDark('<div data-mode="light"><p id="alvo"></p></div>')).toBe(false);
  });

  it("o próprio elemento com data-mode também conta", () => {
    expect(isDark('<div data-mode="light"><p id="alvo" data-mode="dark"></p></div>')).toBe(true);
  });
});
