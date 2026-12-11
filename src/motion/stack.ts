import gsap from "gsap";
import { each } from "./helpers.ts";

/**
 * 6b) EMPILHAR (motion-stack): enquanto o próximo bloco sobe por cima, o de
 * trás encolhe um pouco, cedendo o lugar. O "travar" em si é CSS (position:
 * sticky); por isso o motor só chama isto com a mesma condição de tamanho do
 * CSS (ver motion.tsx).
 */
export function stackPiles() {
  for (const pile of each(".motion-stack")) {
    // motion-stack-cover (blocos de tela cheia): o de trás encolhe só um
    // pouco e esmaece ao fundo na segunda parte da subida do próximo (ver o
    // start abaixo), como uma folha
    // passando por cima (pedido do Franklin, 2026-11-26: a troca seca
    // entre um projeto e outro parecia "grudada")
    const cover = pile.classList.contains("motion-stack-cover");
    const items = Array.from(pile.children).filter((item) => item instanceof HTMLElement);
    // Leituras primeiro: quais travam de fato (e a posição de cada um)
    const sticky = items.map((item) => {
      gsap.getProperty(item, "y");
      return getComputedStyle(item).position === "sticky";
    });
    items.forEach((item, index) => {
      const next = items[index + 1];
      if (!next || !sticky[index]) return;
      gsap.to(item, {
        scale: cover ? 0.94 : 0.9,
        y: cover ? 0 : -20,
        opacity: cover ? 0.35 : 1,
        ease: "none",
        scrollTrigger: {
          trigger: next,
          // Acompanha o trajeto do próximo bloco até ele travar no topo, para
          // o encolhimento ser gradual. Na troca de tela cheia, só a partir
          // de quando o topo dele chega a 60% da altura da tela (contando de
          // cima), isto é, quando já cobre de fato o de trás: antes disso o
          // de trás ainda está sendo lido e não pode apagar (pedido do
          // Franklin, 2026-11-28)…
          start: cover ? "top 60%" : "top bottom",
          end: () => `top ${Number.parseFloat(getComputedStyle(next).top) || 0}px`,
          // …e com um pouco de inércia, para não ficar "duro" (mais na
          // troca de tela cheia, que é um movimento maior).
          scrub: cover ? 1.4 : 0.9,
          invalidateOnRefresh: true,
        },
      });
    });
  }
}
