import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hideUntilScroll, type RevealParts, restoreCounts } from "../motion/reveal.ts";
import { motionDurations, staggers } from "../tokens/foundations.ts";

/*
 * O NÚMERO QUE CONTA (motion-count). O jsdom não tem matchMedia nem
 * IntersectionObserver: os de mentira valem para o arquivo todo (o
 * ScrollTrigger pede o matchMedia ao ser registrado). Os tempos que o motor
 * lê dos tokens entram no <html>, da mesma fonte que gera o CSS.
 */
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
gsap.registerPlugin(ScrollTrigger);
for (const token of [...motionDurations, ...staggers]) {
  document.documentElement.style.setProperty(`--ds-${token.name}`, token.value);
}

afterEach(() => {
  for (const trigger of ScrollTrigger.getAll()) trigger.kill();
  gsap.globalTimeline.clear();
  document.body.innerHTML = "";
});

const empty = { now: [], later: [] };

describe("motion-count", () => {
  it("conta no mesmo pedaço de texto, guarda o número real e o devolve ao desfazer", () => {
    document.body.innerHTML = `<p><span class="motion-count">12</span>+ anos de experiência</p>`;
    const count = document.querySelector<HTMLElement>(".motion-count");
    if (!count) throw new Error("página de teste sem o número");
    const text = count.firstChild;
    const parts: RevealParts = {
      titles: empty,
      reveals: empty,
      lists: empty,
      counts: { now: [count], later: [] },
    };
    hideUntilScroll(parts, "now", new WeakSet());
    // o número real fica guardado antes de a conta começar
    expect(count).toHaveAttribute("data-count-to", "12");

    // a conta: uma animação do GSAP que vai do zero ao número real (no jsdom
    // a rolagem não anda; a conta é levada à mão, do começo ao fim)
    // o value não tem nome próprio no tipo do GSAP: a desestruturação lê o
    // campo sem brigar com o tsc (noPropertyAccessFromIndexSignature) nem com o Biome
    const tween = gsap.globalTimeline.getChildren(true, true, false).find((child) => {
      const { value } = child.vars;
      return value === 12;
    });
    if (!tween) throw new Error("o número não ganhou a conta");
    tween.progress(0);
    expect(count).toHaveTextContent(/^0$/);
    tween.progress(1);
    expect(count).toHaveTextContent(/^12$/);
    // sempre o mesmo pedaço de texto: o React continua apontando para ele
    expect(count.firstChild).toBe(text);

    // desfazer o movimento leva a conta ao zero; restoreCounts devolve o real
    tween.progress(0);
    restoreCounts();
    expect(count).toHaveTextContent(/^12$/);
    expect(count.firstChild).toBe(text);
  });

  it("não conta o que não é um número inteiro sozinho no elemento", () => {
    document.body.innerHTML = `
      <span class="motion-count">4,5</span>
      <span class="motion-count"><strong>30</strong></span>`;
    const [decimal, nested] = document.querySelectorAll<HTMLElement>(".motion-count");
    if (!decimal || !nested) throw new Error("página de teste sem os números");
    hideUntilScroll(
      {
        titles: empty,
        reveals: empty,
        lists: empty,
        counts: { now: [decimal, nested], later: [] },
      },
      "now",
      new WeakSet(),
    );
    expect(gsap.globalTimeline.getChildren(true, true, false)).toHaveLength(0);
    expect(decimal).toHaveTextContent("4,5");
    // com outra peça dentro, o motor nem toca (a conta trocaria o texto do React)
    expect(nested).not.toHaveAttribute("data-count-to");
    expect(nested).toHaveTextContent("30");
  });
});
