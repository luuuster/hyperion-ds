import { afterEach, describe, expect, it, vi } from "vitest";
import { revealInView, revealInViewAfterFocus } from "../lib/reveal-area.ts";

/*
 * TRAZER PARA A VISTA o que abriu dentro de uma área (auditoria de
 * acessibilidade de 2026-12-02): com zoom alto, a janela ou a gaveta numa
 * área ficava em parte fora da tela, com a página travada.
 */

/** Um elemento com a caixa que o teste mandar (o jsdom não mede nada). */
function box(top: number, height: number) {
  const el = document.createElement("div");
  let shift = 0;
  el.getBoundingClientRect = () => {
    const y = top - shift;
    return { top: y, bottom: y + height, left: 0, right: 100, width: 100, height } as DOMRect;
  };
  el.scrollIntoView = vi.fn();
  // o scrollBy da janela move a caixa (como rolar a página)
  vi.spyOn(window, "scrollBy").mockImplementation(((options: ScrollToOptions) => {
    shift += options.top ?? 0;
  }) as typeof window.scrollBy);
  return el;
}

afterEach(() => vi.restoreAllMocks());

describe("revealInView", () => {
  it("o que já está inteiro à vista não mexe na página", () => {
    const el = box(10, 100);
    revealInView(el, "center");
    expect(el.scrollIntoView).not.toHaveBeenCalled();
    expect(window.scrollBy).not.toHaveBeenCalled();
  });

  it("o que cabe e está em parte fora vem inteiro para a vista, mesmo com a folga da página", () => {
    // 6 px acima do topo, e o scrollIntoView (de mentira) não move nada
    const el = box(-6, 200);
    revealInView(el, "center");
    expect(el.scrollIntoView).toHaveBeenCalledWith({
      block: "nearest",
      inline: "nearest",
      behavior: "instant",
    });
    expect(window.scrollBy).toHaveBeenCalledWith({ top: -6, behavior: "instant" });
    expect(el.getBoundingClientRect().top).toBe(0);
  });

  it("o que é mais alto que a janela vem pelo pé, com end (a gaveta de baixo)", () => {
    const height = window.innerHeight + 200;
    const el = box(-500, height);
    revealInView(el, "end");
    expect(el.scrollIntoView).toHaveBeenCalledWith({
      block: "end",
      inline: "nearest",
      behavior: "instant",
    });
    expect(el.getBoundingClientRect().bottom).toBe(window.innerHeight);
  });
});

describe("revealInViewAfterFocus", () => {
  it("espera o foco inicial (dois quadros) e não faz nada se a camada fechar antes", async () => {
    const element = vi.fn(() => null);
    const cancel = revealInViewAfterFocus(element, "end");
    cancel();
    await new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(() => done(null))),
    );
    expect(element).not.toHaveBeenCalled();
    revealInViewAfterFocus(element, "end");
    await new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(() => done(null))),
    );
    await new Promise((done) => requestAnimationFrame(() => done(null)));
    expect(element).toHaveBeenCalled();
  });
});
