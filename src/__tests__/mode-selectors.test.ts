import { afterEach, describe, expect, it } from "vitest";
import { foundationsCss, themeDarkSelectors } from "../tokens/emit-css";
import { themes } from "../tokens/themes/index";

/**
 * Os seletores do modo escuro de cada marca, conferidos pelo próprio
 * navegador simulado (element.matches): quem fica escuro e quem fica claro em
 * cada combinação de página, trecho e ilha (relatório de 2026-11-30, item 232).
 */
const pet = themes.find((theme) => theme.id === "pet");
if (!pet) throw new Error("teste: tema pet não encontrado");
const dark = themeDarkSelectors(pet).join(", ");

afterEach(() => {
  document.documentElement.removeAttribute("data-mode");
  document.body.innerHTML = "";
});

const themed = (html: string) => {
  document.body.innerHTML = html;
  const el = document.querySelector("#alvo");
  if (!el) throw new Error("teste: #alvo não montado");
  return el.matches(dark);
};

describe("modo escuro de uma marca num trecho", () => {
  it("página escura: o trecho da marca fica escuro", () => {
    document.documentElement.setAttribute("data-mode", "dark");
    expect(themed('<div id="alvo" data-theme="pet"></div>')).toBe(true);
  });

  it("página escura, marca dentro de uma ilha clara: fica clara", () => {
    document.documentElement.setAttribute("data-mode", "dark");
    expect(themed('<div data-mode="light"><div id="alvo" data-theme="pet"></div></div>')).toBe(
      false,
    );
  });

  it("o próprio trecho com modo claro: fica claro", () => {
    document.documentElement.setAttribute("data-mode", "dark");
    expect(themed('<div id="alvo" data-theme="pet" data-mode="light"></div>')).toBe(false);
  });

  it("página clara, trecho escuro com a marca: fica escuro", () => {
    expect(themed('<div id="alvo" data-theme="pet" data-mode="dark"></div>')).toBe(true);
  });

  it("página clara com data-mode explícito, trecho escuro com a marca dentro: fica escuro", () => {
    // o modeScript escreve data-mode="light" no <html> de toda página clara:
    // isso não pode transformar a página inteira numa ilha clara
    document.documentElement.setAttribute("data-mode", "light");
    expect(themed('<div data-mode="dark"><div id="alvo" data-theme="pet"></div></div>')).toBe(true);
  });

  it("página clara com data-mode explícito, marca solta: fica clara", () => {
    document.documentElement.setAttribute("data-mode", "light");
    expect(themed('<div id="alvo" data-theme="pet"></div>')).toBe(false);
  });

  it("página clara, trecho escuro, ilha clara dentro dele com a marca: fica clara", () => {
    document.documentElement.setAttribute("data-mode", "light");
    expect(
      themed(
        '<div data-mode="dark"><div data-mode="light"><div id="alvo" data-theme="pet"></div></div></div>',
      ),
    ).toBe(false);
  });

  it("ilha escura dentro de uma ilha clara, com a marca nela: fica escura", () => {
    document.documentElement.setAttribute("data-mode", "dark");
    expect(
      themed(
        '<div data-mode="light"><div id="alvo" data-theme="pet" data-mode="dark"></div></div>',
      ),
    ).toBe(true);
  });
});

describe("sombras do escuro (foundations.css)", () => {
  // o seletor do bloco das sombras do escuro, lido do CSS gerado
  const css = foundationsCss();
  // a sombra do escuro é o preto da régua a 40% (a do claro, a 6%)
  const block = css.match(
    /\n([^{}]+)\{\s*--ds-shadow-sm:\s*0 1px 2px color-mix\(in oklch, var\(--ds-neutral-1000\) 40%/,
  );
  const selector = (block?.[1] ?? "").replace(/\/\*[\s\S]*?\*\//g, "").trim();
  const darkShadow = (html: string) => {
    document.body.innerHTML = html;
    const el = document.querySelector("#alvo");
    if (!el) throw new Error("teste: #alvo não montado");
    return el.matches(selector);
  };

  it("o seletor foi achado no CSS gerado", () => {
    expect(selector).toContain('[data-mode="dark"]');
  });

  it("bloco escuro dentro de uma ilha clara, numa página escura: sombra do escuro", () => {
    document.documentElement.setAttribute("data-mode", "dark");
    expect(
      darkShadow(
        '<div data-mode="light"><div id="alvo" data-theme="pet" data-mode="dark"></div></div>',
      ),
    ).toBe(true);
  });

  it("a ilha clara em si não ganha a sombra do escuro", () => {
    document.documentElement.setAttribute("data-mode", "dark");
    expect(darkShadow('<div id="alvo" data-mode="light"></div>')).toBe(false);
  });
});
