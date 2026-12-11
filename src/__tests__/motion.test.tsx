import { act, cleanup, render } from "@testing-library/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type RevealParts, showOnFocus } from "../motion/reveal";
import { motionDurations, staggers } from "../tokens/foundations";

// O motor de verdade (GSAP, rolagem) não roda no jsdom: no teste do <Motion />
// ele é trocado por nada, para conferir só a parte da porta de entrada.
vi.mock("../motion/motion", () => ({ Motion: () => null }));

const { Motion } = await import("../motion/loader");
const { hideUntilScroll } = await import("../motion/reveal");

// O jsdom não tem matchMedia nem IntersectionObserver: os de mentira valem
// para o arquivo todo (o ScrollTrigger pede o matchMedia ao ser registrado)
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("IntersectionObserver", NoopObserver);
vi.stubGlobal("matchMedia", (query: string) => ({
  matches: false,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
}));
// no site quem registra é o motor (motion.tsx), trocado por nada acima
gsap.registerPlugin(ScrollTrigger);
// O jsdom não carrega o CSS do Hyperion: os tempos que o motor lê dos tokens
// (lib/token-time.ts) entram aqui, da mesma fonte única que gera o CSS
for (const token of [...motionDurations, ...staggers]) {
  document.documentElement.style.setProperty(`--ds-${token.name}`, token.value);
}

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-motion-loaded");
});

describe("<Motion /> (porta de entrada do movimento)", () => {
  it("na página que o navegador abriu, a entrada do topo toca; nas trocas de página, não", () => {
    const { rerender } = render(<Motion routeKey={window.location.pathname} />);
    expect(document.documentElement.getAttribute("data-motion-loaded")).toBeNull();
    rerender(<Motion routeKey="/outra-pagina" />);
    expect(document.documentElement.getAttribute("data-motion-loaded")).toBe("1");
  });
});

describe("revelar ao rolar", () => {
  const page = () => {
    document.body.innerHTML = `
      <p class="motion-reveal">Parágrafo</p>
      <ul class="motion-stagger"><li><a href="#a">Primeiro</a></li><li>Segundo</li></ul>`;
    const reveal = document.querySelector<HTMLElement>(".motion-reveal");
    const list = document.querySelector<HTMLElement>(".motion-stagger");
    if (!reveal || !list) throw new Error("página de teste sem os blocos");
    const parts: RevealParts = {
      titles: { now: [], later: [] },
      reveals: { now: [reveal], later: [] },
      lists: { now: [list], later: [] },
      counts: { now: [], later: [] },
    };
    return { reveal, list, parts };
  };

  it("o que espera a rolagem fica só transparente (nunca visibility: hidden)", () => {
    const { reveal, list, parts } = page();
    hideUntilScroll(parts, "now", new WeakSet());
    expect(reveal.style.opacity).toBe("0");
    expect(reveal.style.visibility).toBe("");
    for (const item of Array.from(list.children)) {
      expect(item).toHaveStyle({ opacity: "0" });
    }
  });

  it("o foco do teclado mostra na hora o que ainda esperava a rolagem", () => {
    const { list, parts } = page();
    const shown = new WeakSet<Element>();
    const stop = showOnFocus(shown);
    hideUntilScroll(parts, "now", shown);
    const link = list.querySelector("a");
    const item = link?.closest("li");
    act(() => link?.focus());
    expect(item).toHaveStyle({ opacity: "1" });
    expect(item && shown.has(item)).toBe(true);
    stop();
  });
});
