import gsap from "gsap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { followPointer } from "../motion/pointer";
import { motionDurations } from "../tokens/foundations";

/*
 * O elemento que segue o cursor (motion-follow). O GSAP não anima no jsdom:
 * o quickTo é trocado por um gravador, que guarda o último destino pedido
 * para cada eixo. A posição do elemento na tela também é de mentira: ele mora
 * 9.000 px abaixo do topo da página, e `scrolled` diz quanto a página rolou.
 */
let scrolled = 0;
let pageTop = 9000;
const targets: { x?: number; y?: number } = {};
// a opacidade pedida para cada camada de cor (motion-hue), pela ordem
const hues = new Map<unknown, number>();
let calls = 0;
// o que cada teste ligou, para desligar no fim (senão os ouvintes de um
// teste continuam respondendo no seguinte)
const running: (() => void)[] = [];
const start = () => {
  const undo = followPointer();
  running.push(...undo);
  return undo;
};

beforeEach(() => {
  // os tempos que o motor lê dos tokens (lib/token-time.ts), da fonte única
  for (const token of motionDurations) {
    document.documentElement.style.setProperty(`--ds-${token.name}`, token.value);
  }
  vi.spyOn(gsap, "quickTo").mockImplementation((target, property) => {
    const recorder = (value: number) => {
      if (property === "opacity") hues.set(target, value);
      if (property === "x" || property === "y") targets[property] = value;
      calls++;
      return value;
    };
    return recorder as unknown as ReturnType<typeof gsap.quickTo>;
  });
  scrolled = 0;
  pageTop = 9000;
  calls = 0;
  delete targets.x;
  delete targets.y;
  hues.clear();
  const element = document.createElement("div");
  element.className = "motion-follow";
  element.setAttribute("data-follow", "0.02");
  // 100 × 100 px, 300 px da esquerda; o topo na tela muda com a rolagem
  element.getBoundingClientRect = () =>
    DOMRect.fromRect({ x: 300, y: pageTop - scrolled, width: 100, height: 100 });
  document.body.append(element);
});

afterEach(() => {
  for (const stop of running.splice(0)) stop();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const movePointer = (clientX: number, clientY: number) =>
  window.dispatchEvent(new MouseEvent("pointermove", { clientX, clientY }));
const scrollTo = (y: number) => {
  scrolled = y;
  window.dispatchEvent(new Event("scroll"));
};

describe("motion-follow (seguir o cursor)", () => {
  it("o mouse lá no topo e o desenho 9.000 px abaixo: o deslocamento fica no limite da janela", () => {
    start();
    movePointer(350, 50);
    // sem o limite seriam (50 - 9050) × 0,02 = -180; com ele, a altura da janela
    expect(targets.y).toBeCloseTo(-window.innerHeight * 0.02);
  });

  // conferência de 2026-12-02 (D083 a D085): quem rola só com a roda não
  // dispara pointermove, e o desenho ficava com o deslocamento de lá de cima
  it("rolar só com a roda refaz a conta com o ponteiro onde ele está na tela", () => {
    start();
    movePointer(350, 50);
    scrollTo(8700);
    // o centro do desenho agora está a 9050 - 8700 = 350 px do topo da tela
    expect(targets.y).toBeCloseTo((50 - 350) * 0.02);
    expect(targets.x).toBeCloseTo(0);
  });

  it("a página que muda de altura depois (exemplo que carrega ao rolar) não deixa o centro velho", () => {
    start();
    scrolled = 8700;
    pageTop = 9500; // entrou um bloco de 500 px acima do desenho
    movePointer(350, 800);
    expect(targets.y).toBeCloseTo((800 - 850) * 0.02);
  });

  it("antes de o ponteiro aparecer, rolar não move nada", () => {
    start();
    scrollTo(500);
    expect(calls).toBe(0);
  });

  it("as camadas de cor (motion-hue) continuam trocando com o cursor", () => {
    const follower = document.querySelector(".motion-follow");
    const first = document.createElement("div");
    const last = document.createElement("div");
    first.className = "motion-hue";
    last.className = "motion-hue";
    follower?.append(first, last);
    start();
    movePointer(0, 50);
    expect([hues.get(first), hues.get(last)]).toEqual([1, 0]);
    movePointer(window.innerWidth, 50);
    expect([hues.get(first), hues.get(last)]).toEqual([0, 1]);
  });

  it("desfeito, para de ouvir o ponteiro e a rolagem", () => {
    const undo = start();
    for (const stop of undo) stop();
    movePointer(350, 50);
    scrollTo(8700);
    expect(calls).toBe(0);
  });
});
