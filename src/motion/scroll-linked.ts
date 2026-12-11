import gsap from "gsap";
import { each } from "./helpers.ts";

/**
 * MOVIMENTO LIGADO À ROLAGEM: crescer (motion-scale), profundidade
 * (motion-parallax), saída do topo (motion-drift) e barra de leitura
 * (motion-progress). Os passos 5, 6, 6a e 8 do motor; preparados depois do
 * primeiro desenho, porque não escondem nada.
 */
export function linkToScroll() {
  const scales = each(".motion-scale");
  const depths = each(".motion-parallax, .motion-parallax-slow");
  const drifts = each(".motion-drift");
  const bars = each(".motion-progress");
  // Leituras de uma vez, antes de qualquer escrita (ver splitByView, em reveal.ts)
  for (const element of [...scales, ...depths, ...drifts, ...bars]) {
    gsap.getProperty(element, "y");
  }

  // 5) Blocos grandes: entram crescendo
  for (const element of scales) {
    // Sem esmaecer: um bloco grande semitransparente deixaria ver o que
    // está atrás dele (por exemplo, o palco anterior no efeito de empilhar).
    // data-scale-from: tamanho de partida (padrão 0.9). data-scale-top:
    // para um bloco que já aparece na primeira tela (a capa de um
    // estudo de caso), o crescimento vai do topo da página até o
    // bloco chegar perto do alto da tela.
    // fromTo, e não from: o fim é sempre o tamanho inteiro (1). Um bloco de
    // data-scale-top já nasce no tamanho de partida pelo CSS de quem usa
    // (senão aparece inteiro e encolhe quando o GSAP chega); com from, o GSAP
    // leria esse tamanho como o fim e o bloco nunca cresceria.
    const from = Number(element.getAttribute("data-scale-from")) || 0.9;
    const fromTop = element.hasAttribute("data-scale-top");
    gsap.fromTo(
      element,
      { scale: from },
      {
        scale: 1,
        ease: "none",
        scrollTrigger: fromTop
          ? { trigger: element, start: 0, end: "top 15%", scrub: 0.6 }
          : {
              trigger: element,
              // do momento em que aponta na base da tela até passar do meio
              start: "top bottom",
              end: "top 45%",
              scrub: 0.6,
            },
      },
    );
  }

  // 6) Profundidade: o elemento anda mais devagar que a página
  for (const element of depths) {
    const distance = element.classList.contains("motion-parallax-slow") ? 90 : 50;
    gsap.fromTo(
      element,
      { y: distance },
      {
        y: -distance * 0.4,
        ease: "none",
        scrollTrigger: {
          trigger: element.parentElement ?? element,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.8,
        },
      },
    );
  }

  // 6a) Saída do topo: o conteúdo desce um pouco enquanto a página sobe,
  //     então parece ficar para trás. Só deslocamento, sem esmaecer o texto.
  //     Com data-drift-fade, ele também esmaece (até 25%), para um
  //     bloco que sobe por cima dele, como a capa de um estudo de caso
  //     (pedido do Franklin, 2026-11-27). Volta ao normal ao rolar de
  //     volta: o texto nunca fica preso escondido.
  for (const element of drifts) {
    const fade = element.hasAttribute("data-drift-fade");
    gsap.to(element, {
      y: () => element.offsetHeight * 0.18,
      ...(fade ? { opacity: 0.25 } : {}),
      ease: "none",
      scrollTrigger: {
        start: 0,
        end: () => element.offsetTop + element.offsetHeight,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });
  }

  // 8) Barra de progresso de leitura
  for (const element of bars) {
    gsap.fromTo(
      element,
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
      },
    );
  }
}
