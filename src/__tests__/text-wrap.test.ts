import { render, screen } from "@testing-library/react";
import { act, createElement, lazy, Suspense } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  copyWithoutJoiner,
  gluedTooFar,
  glueWords,
  hasWidow,
  hydrated,
  spacesOf,
  unglueWords,
} from "../lib/text-wrap";

// O jsdom não desenha a página: as linhas do parágrafo são simuladas, cada uma
// com a sua largura (left e right) e a sua base (bottom).
function linesOf(...widths: number[]) {
  return widths.map((width, index) => ({
    left: 0,
    right: width,
    width,
    bottom: 24 * (index + 1),
  }));
}

function paragraph(...widths: number[]) {
  const el = document.createElement("p");
  el.textContent = "texto de exemplo";
  document.body.append(el);
  vi.spyOn(document, "createRange").mockReturnValue({
    selectNodeContents: () => {},
    getClientRects: () => linesOf(...widths),
  } as unknown as Range);
  return el;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("TextWrap: quando a última linha é viúva", () => {
  it("última linha curta (menos de 40% da mais larga) é viúva", () => {
    expect(hasWidow(paragraph(600, 90))).toBe(true);
  });

  it("última linha com tamanho bom não é viúva", () => {
    expect(hasWidow(paragraph(600, 400))).toBe(false);
  });

  it("uma linha só não tem viúva", () => {
    expect(hasWidow(paragraph(300))).toBe(false);
  });

  it("vale também para parágrafos longos, com muitas linhas", () => {
    expect(hasWidow(paragraph(600, 600, 600, 600, 600, 600, 600, 60))).toBe(true);
  });

  it("bloco com outro bloco dentro: quem decide é o de dentro", () => {
    const item = document.createElement("li");
    item.append(document.createElement("p"));
    document.body.append(item);
    expect(hasWidow(item)).toBe(false);
  });
});

// Uma célula de tabela cresce para caber a frase colada; sem esta conferência,
// a cola e a medida se revezavam sem fim (conferência de 2026-12-02)
describe("TextWrap: a cola nunca alarga o bloco", () => {
  function block(
    tag: string,
    { scroll, client, width }: { scroll: number; client: number; width: number },
  ) {
    const el = document.createElement(tag);
    document.body.append(el);
    vi.spyOn(el, "scrollWidth", "get").mockReturnValue(scroll);
    vi.spyOn(el, "clientWidth", "get").mockReturnValue(client);
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, width, 24));
    return el;
  }

  it("célula que ficou mais larga com a frase colada volta um passo", () => {
    expect(gluedTooFar(block("td", { scroll: 230, client: 230, width: 230 }), 200)).toBe(true);
  });

  it("frase colada que sai da linha volta um passo", () => {
    expect(gluedTooFar(block("p", { scroll: 260, client: 200, width: 200 }), 200)).toBe(true);
  });

  it("bloco da mesma largura, sem nada saindo, fica com a cola", () => {
    expect(gluedTooFar(block("p", { scroll: 200, client: 200, width: 200 }), 200)).toBe(false);
  });
});

// Conferência de 2026-12-02: em /pt/pet/pets/nevasca/adopt, de 1024 a 1440 px,
// a frase colada "e-mail já vêm preenchidos." partia no hífen ("Seu nome e e-"
// / "mail já vêm preenchidos."). A junção de palavras (U+2060) tira esse ponto
// de quebra; o U+2011 não serve (as fontes do site não têm o caractere).
describe("TextWrap: a frase colada nunca parte no hífen", () => {
  const NBSP = "\u00a0";
  const JOIN = "\u2060";
  const block = (html: string) => {
    const el = document.createElement("p");
    el.innerHTML = html;
    document.body.append(el);
    return el;
  };

  it("cola os espaços e junta o hífen da primeira palavra da frase", () => {
    const el = block("Seu nome e e-mail já vêm preenchidos.");
    glueWords(el, 3);
    expect(el.textContent).toBe(`Seu nome e e-${JOIN}mail${NBSP}já${NBSP}vêm${NBSP}preenchidos.`);
  });

  it("descolar volta exatamente ao texto de antes", () => {
    const el = block("Seu nome e <strong>e-mail</strong> já vêm preenchidos.");
    const before = el.innerHTML;
    const record = glueWords(el, 3);
    expect(el.querySelector("strong")?.textContent).toBe(`e-${JOIN}mail`);
    unglueWords(record);
    expect(el.innerHTML).toBe(before);
  });

  // em 1024 px a cola parava em "já vêm preenchidos." e o navegador partia a
  // palavra de antes: "Seu nome e e-" / "mail já vêm preenchidos."
  it("a palavra logo antes da frase também não parte no hífen; as de antes ficam", () => {
    const el = block("Seu pré-cadastro e e-mail já vêm preenchidos.");
    glueWords(el, 2);
    expect(el.textContent).toBe(`Seu pré-cadastro e e-${JOIN}mail já${NBSP}vêm${NBSP}preenchidos.`);
  });

  // o Chrome troca os espaços que não quebram por espaços comuns na cópia
  // dele; a nossa faz o mesmo, senão um comando colado num terminal falharia
  it("quem copia a frase colada leva o texto sem a junção e com espaços comuns", () => {
    const el = block("Instale o pacote hyperion-ds");
    glueWords(el, 2);
    document.getSelection()?.selectAllChildren(el);
    const setData = vi.fn();
    const preventDefault = vi.fn();
    // o jsdom não tem ClipboardEvent: só o que o copyWithoutJoiner lê
    copyWithoutJoiner({ clipboardData: { setData }, preventDefault } as unknown as ClipboardEvent);
    expect(preventDefault).toHaveBeenCalled();
    expect(setData).toHaveBeenCalledWith("text/plain", "Instale o pacote hyperion-ds");
    for (const [, data] of setData.mock.calls) expect(data).not.toContain(JOIN);
  });

  it("hífen dentro de código fica como está", () => {
    // a frase colada é "novo pnpm run-all e-mail": o código fica no meio dela
    const el = block("rode de novo <code>pnpm run-all</code> e-mail");
    glueWords(el, 2);
    expect(el.querySelector("code")?.textContent).toBe("pnpm run-all");
    expect(el.textContent).toBe(`rode de novo${NBSP}pnpm run-all${NBSP}e-${JOIN}mail`);
  });
});

describe("TextWrap: o que ele não mexe", () => {
  it("não cola espaços dentro de código nem de teclado", () => {
    const el = document.createElement("p");
    el.innerHTML = "rode <code>pnpm dev</code> e aperte <kbd>Ctrl K</kbd> agora";
    document.body.append(el);
    const spaces = spacesOf(el);
    // fora do código: 1 em "rode ", 3 em " e aperte " e 1 em " agora"
    expect(spaces).toHaveLength(5);
    for (const { node } of spaces) expect(node.parentElement?.closest("code, kbd")).toBeNull();
  });

  it("espera o React assumir o bloco antes de mexer nele", () => {
    // Se este teste falhar depois de atualizar o React, o nome interno mudou:
    // o TextWrap para de colar palavras (sem erro) até hydrated() ser ajustado.
    render(createElement("p", null, "texto do React"));
    expect(hydrated(screen.getByText("texto do React"))).toBe(true);
    const solto = document.createElement("p");
    document.body.append(solto);
    expect(hydrated(solto)).toBe(false);
  });

  // As duas formas da página: sem trecho próprio, a página inteira espera o
  // pacote; com um Suspense em volta (o Next divide a página assim), só o
  // trecho espera, e o resto da página já foi assumido.
  it.each([
    ["sem trecho próprio", false],
    ["dentro de um trecho com Suspense", true],
  ])(
    "não conta como assumido o bloco de uma montagem que parou esperando código (%s)",
    async (_, boundary) => {
      // Auditoria de 2026-11-30: um pedaço carregado sob demanda (next/dynamic)
      // atrasou, o React começou a assumir o trecho, parou esperando o pacote e
      // deixou a chave __reactFiber$ nos elementos. O TextWrap colou palavras
      // ali, e o React acusou o #418 e redesenhou tudo quando o pacote chegou.
      let arrive = () => {};
      const pending = new Promise<{ default: () => null }>((resolve) => {
        arrive = () => resolve({ default: () => null });
      });
      const Late = lazy(() => pending);
      const tree = (piece: ReturnType<typeof createElement>) => {
        const article = createElement(
          "div",
          null,
          createElement("p", null, "texto da página"),
          piece,
        );
        return createElement(
          "main",
          null,
          createElement("h1", null, "título"),
          boundary ? createElement(Suspense, { fallback: null }, article) : article,
        );
      };
      // o servidor desenha a página com o pedaço já pronto (aqui, vazio)
      const host = document.createElement("div");
      host.innerHTML = renderToString(tree(createElement(() => null)));
      document.body.append(host);
      const text = host.querySelector("p");
      if (!(text instanceof HTMLElement)) throw new Error("o parágrafo do servidor sumiu");

      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, tree(createElement(Late)));
      });
      // começou a assumir o parágrafo, mas o trecho ainda espera o pacote
      expect(Object.keys(text).some((key) => key.startsWith("__reactFiber$"))).toBe(true);
      expect(hydrated(text)).toBe(false);

      await act(async () => {
        arrive();
        await pending;
      });
      const after = host.querySelector("p");
      expect(after instanceof HTMLElement && hydrated(after)).toBe(true);
      act(() => root?.unmount());
    },
  );
});
