import { describe, expect, it } from "vitest";
import { textSizes } from "../tokens/foundations.ts";

/**
 * TEXTO QUE DOBRA COM O ZOOM (WCAG 1.4.4, nível AA)
 *
 * Tamanho fluido, como clamp(2.8rem, 1.96rem + 4.2vw, 7rem), cresce com a tela.
 * Com o zoom do navegador, a parte em rem cresce e a parte em vw não. A pessoa
 * pode dar zoom até 500%, e a WCAG pede que o texto consiga chegar ao dobro do
 * tamanho de antes.
 *
 * Todo tamanho de texto do Hyperion é fixo em rem (cresce com o zoom) ou
 * fluido no formato clamp(Xrem, Yrem + Zvw, Wrem). Um tamanho escrito de outro
 * jeito faz o teste falhar com o nome dele, em vez de escapar da conferência.
 *
 * Para os fluidos, duas conferências:
 *   1. a regra prática do projeto (css.md): máximo até 2,5 vezes o mínimo. Ela
 *      já garante o dobro: com 500% de zoom o texto tem pelo menos 5 vezes o
 *      mínimo, e sem zoom tem no máximo o máximo;
 *   2. a conta exata, para mostrar a folga: em toda largura de tela de 320 a
 *      3840 px, o zoom de 500% deixa o texto com pelo menos o dobro (o tamanho
 *      só cresce com o zoom, então 500% é o melhor caso).
 * Achado na vistoria de 2026-11-27: display e display-2xl não chegavam lá.
 */
const FIXED = /^[\d.]+rem$/;
const FLUID = /^clamp\(\s*([\d.]+)rem\s*,\s*([\d.]+)rem\s*\+\s*([\d.]+)vw\s*,\s*([\d.]+)rem\s*\)$/;

type Fluid = { name: string; min: number; rem: number; vw: number; max: number };
const fluid: Fluid[] = [];
const unknown: string[] = [];
for (const token of textSizes) {
  const m = token.value.match(FLUID);
  if (m)
    fluid.push({
      name: token.name,
      min: Number(m[1]),
      rem: Number(m[2]),
      vw: Number(m[3]),
      max: Number(m[4]),
    });
  else if (!FIXED.test(token.value)) unknown.push(`${token.name}: ${token.value}`);
}

/** Tamanho em pixels de tela com um zoom, numa tela de `width` pixels. */
const sizeAt = (t: Fluid, zoom: number, width: number) => {
  const rem = 16 * zoom;
  return Math.min(t.max * rem, Math.max(t.min * rem, t.rem * rem + (t.vw * width) / 100));
};

describe("texto fluido que dobra com o zoom (WCAG 1.4.4)", () => {
  it("todo tamanho é fixo em rem ou fluido no formato que o teste sabe ler", () => {
    expect(unknown).toEqual([]);
    expect(fluid.length).toBeGreaterThan(0);
  });

  it.each(fluid)("$name: máximo até 2,5 vezes o mínimo", (t) => {
    expect(t.max / t.min).toBeLessThanOrEqual(2.5 + 1e-9);
  });

  it.each(fluid)("$name: chega ao dobro com zoom de até 500%, em qualquer tela", (t) => {
    let worst = Number.POSITIVE_INFINITY;
    for (let width = 320; width <= 3840; width += 10)
      worst = Math.min(worst, sizeAt(t, 5, width) / sizeAt(t, 1, width));
    expect(worst).toBeGreaterThanOrEqual(2 - 1e-9);
  });
});
