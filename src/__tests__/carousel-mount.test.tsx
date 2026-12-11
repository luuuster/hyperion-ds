import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Carousel } from "../components/carousel.tsx";

/*
 * O CARROSSEL ANTES E DEPOIS DO JAVASCRIPT, E COM A LISTA MUDANDO. O jsdom não
 * tem rolagem nem medidas: o observador de tamanho é de mentira, scrollTo só
 * anota o pedido, e cada cartão mede 100 px, um ao lado do outro.
 */
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
const scrolled: ScrollToOptions[] = [];
// o scrollTo de antes, devolvido no fim de cada teste
const originalScrollTo = Element.prototype.scrollTo;

beforeEach(() => {
  scrolled.length = 0;
  vi.stubGlobal("ResizeObserver", NoopObserver);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  Element.prototype.scrollTo = function scrollTo(options?: ScrollToOptions | number) {
    if (typeof options === "object") scrolled.push(options);
  };
  vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function offsetLeft(
    this: HTMLElement,
  ) {
    return [...(this.parentElement?.children ?? [])].indexOf(this) * 100;
  });
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(100);
});
afterEach(() => {
  Element.prototype.scrollTo = originalScrollTo;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const labels = {
  label: "Depoimentos",
  roleDescription: "carrossel",
  slideRoleDescription: "slide",
  slideLabel: "{n} de {total}",
  previousLabel: "Depoimento anterior",
  nextLabel: "Próximo depoimento",
  dotLabel: "Ir para o depoimento {n}",
};

const cards = (count: number) =>
  Array.from({ length: count }, (_, i) => i + 1).map((n) => (
    <a key={`cartao-${n}`} href={`/depoimento/${n}`}>
      Cartão {n}
    </a>
  ));

const carousel = (count: number): ReactElement => <Carousel {...labels}>{cards(count)}</Carousel>;

describe("Carousel sem JavaScript (HTML do servidor)", () => {
  it("o HTML do servidor tem só os cartões de verdade: nenhum é cópia, inert ou escondido", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(carousel(3));
    const slides = [...host.querySelectorAll("[data-slide]")];
    expect(slides).toHaveLength(3);
    for (const slide of slides) {
      expect(slide).not.toHaveAttribute("data-copy");
      expect(slide).not.toHaveAttribute("inert");
      expect(slide).not.toHaveAttribute("aria-hidden");
    }
    // o primeiro à vista é o cartão 1 de verdade, com o link que funciona
    expect(slides[0]).toHaveAttribute("aria-label", "1 de 3");
    expect(slides[0]?.querySelector("a")).toHaveAttribute("href", "/depoimento/1");
  });

  it("sem JavaScript, as setas e as bolinhas ficam invisíveis (não fariam nada), guardando o lugar", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(carousel(3));
    // 2 setas e 3 bolinhas, todas dentro da faixa invisível (visibility: hidden
    // tira do Tab, do clique e do leitor de tela, mas o espaço continua lá)
    const buttons = [...host.querySelectorAll("button")];
    expect(buttons).toHaveLength(5);
    for (const button of buttons) expect(button.closest(".invisible")).not.toBeNull();
    // o "1 / 3" do estreito também: sem JavaScript ele nunca mudaria
    expect(host.querySelector(".invisible")?.textContent).toContain("1 / 3");
  });

  it("depois da hidratação, as cópias nascem fora do Tab e o atual vai para a cópia do meio", async () => {
    const ui = carousel(3);
    const host = document.createElement("div");
    host.innerHTML = renderToString(ui);
    document.body.append(host);
    const recoverable = vi.fn();
    let root: Root | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(host, ui, { onRecoverableError: recoverable });
      });
      // o HTML do servidor e a primeira passada do navegador são iguais
      expect(recoverable).not.toHaveBeenCalled();
      const slides = [...host.querySelectorAll("[data-slide]")];
      expect(slides).toHaveLength(9);
      const copies = slides.filter((slide) => slide.hasAttribute("data-copy"));
      expect(copies).toHaveLength(6);
      for (const copy of copies) {
        expect(copy).toHaveAttribute("aria-hidden", "true");
        // já sem inert: os links saíram do Tab e o clique numa cópia funciona
        expect(copy).not.toHaveAttribute("inert");
        expect(copy.querySelector("a")).toHaveAttribute("tabindex", "-1");
      }
      // os cartões de verdade continuam no Tab
      const real = slides.filter((slide) => !slide.hasAttribute("data-copy"));
      expect(real.map((slide) => slide.querySelector("a")?.getAttribute("tabindex"))).toEqual([
        null,
        null,
        null,
      ]);
      // o cartão 1 de verdade (a posição 3, contando as cópias) fica no centro
      expect(scrolled.at(-1)?.left).toBe(300);
      // com o JavaScript pronto, as setas e as bolinhas aparecem e funcionam
      const buttons = [...host.querySelectorAll("button")];
      expect(buttons).toHaveLength(5);
      for (const button of buttons) expect(button.closest(".invisible")).toBeNull();
      const next = buttons.find(
        (button) => button.getAttribute("aria-label") === "Próximo depoimento",
      );
      if (!next) throw new Error("carrossel sem a seta de avançar");
      act(() => next.click());
      expect(scrolled.at(-1)?.left).toBe(400);
    } finally {
      act(() => root?.unmount());
    }
  });
});

describe("Carousel com a lista mudando de tamanho", () => {
  it("a lista encolhe: o atual passa a ser o último que sobrou, e o contador não mostra 5 / 3", () => {
    const { rerender } = render(carousel(5));
    fireEvent.click(screen.getByRole("button", { name: "Ir para o depoimento 5" }));
    expect(screen.getByText("5 / 5")).toBeInTheDocument();

    rerender(carousel(3));
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ir para o depoimento 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    // três cópias de três cartões, e o atual é o 3 de verdade
    const slides = screen.getAllByRole("group", { hidden: true });
    expect(slides).toHaveLength(9);
    const active = slides.filter(
      (slide) => slide.getAttribute("data-active") === "true" && !slide.hasAttribute("data-copy"),
    );
    expect(active.map((slide) => slide.getAttribute("aria-label"))).toEqual(["3 de 3"]);
  });
});
