import gsap from "gsap";

/** Peças pequenas que os efeitos do motor (motion.tsx) dividem. */

/** A curva das entradas: rápida no começo e bem suave no fim. */
export const EASE = "expo.out";

/**
 * Como os atrasos de uma sequência se espalham: o intervalo entre um item e o
 * seguinte encurta ao longo do grupo, e o tempo total continua o mesmo
 * (intervalo × itens - 1). Intervalos todos iguais andam como um metrônomo;
 * encurtando, o grupo entra como uma onda (pedido do Franklin, 2026-11-28).
 */
export const STAGGER_EASE = "sine.out";

/** Todos os elementos da página com a classe pedida. */
export const each = (selector: string) => gsap.utils.toArray<HTMLElement>(selector);

/** Toca uma vez, quando o elemento chega perto da base da tela. */
export const onScroll = (trigger: Element, start = "top 88%") => ({ trigger, start, once: true });

/**
 * Faz `work` logo DEPOIS que a tela for desenhada: espera o próximo quadro e
 * mais uma volta do navegador. Serve para o que não esconde nada (a
 * profundidade, o empilhar, o que está mais abaixo na página): numa troca de
 * página isso tira trabalho do instante do clique, e a tela nova aparece antes.
 * O que for criado ali entra no `context`, para ser desfeito junto com o resto.
 * Devolve a função que cancela, se a página sair antes.
 */
export function afterPaint(context: gsap.Context, work: () => void) {
  let timer = 0;
  const frame = requestAnimationFrame(() => {
    timer = window.setTimeout(() => context.add(work), 0);
  });
  return () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
  };
}
