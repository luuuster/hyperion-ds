"use client";

import { lazy, Suspense, useEffect, useInsertionEffect, useState } from "react";
import { introMarkMs } from "../tokens/foundations.ts";

/**
 * <Motion /> — a porta de entrada do módulo de movimento.
 *
 * O motor (motion.tsx, com GSAP, ScrollTrigger, SplitText e Lenis) pesa cerca
 * de 50 KB comprimido. Ele só é baixado logo depois que a página fica pronta
 * para receber cliques (quando o React assume o HTML que veio do servidor),
 * para não disputar a rede com o primeiro carregamento (num celular lento isso
 * atrasava o texto do topo em segundos). Enquanto o motor não chega, nada fica
 * escondido: a entrada do topo é CSS (motion-load, em styles/index.css) e o
 * resto aparece normal.
 *
 * Também é aqui que as trocas de página são marcadas: em qualquer página que
 * não seja a que o navegador abriu, o <html> ganha data-motion-loaded, e a
 * entrada do topo não toca de novo (o conteúdo entra pronto; a passagem fica
 * com a transição do navegador).
 */

// Com a cortina de abertura, o motor é pedido no máximo quando o símbolo
// termina de se montar (introMarkMs, contado dos tokens da cortina): nunca
// antes, para não dar trancos no desenho, e antes de --ds-intro-hold, que
// precisa passar desse fim
const INTRO_ENGINE_MS = introMarkMs;

// Depois da primeira vez, o motor já está na memória e entra na mesma hora.
let engineLoaded = false;
const Engine = lazy(() =>
  import("./motion.tsx").then((module) => {
    engineLoaded = true;
    return { default: module.Motion };
  }),
);

// Endereço da página que o navegador abriu, antes de qualquer troca dentro do
// site. Vem do registro de navegação do navegador, e não do primeiro <Motion />
// montado: assim uma página sem <Motion /> no começo da visita não confunde a conta.
let openedPath: string | undefined;
function getOpenedPath() {
  const entry = performance.getEntriesByType("navigation")[0];
  return readable(entry ? new URL(entry.name).pathname : window.location.pathname);
}
// Endereços comparados sempre do mesmo jeito (acentos e espaços sem códigos %)
function readable(path: string) {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

export type MotionProps = {
  /**
   * O endereço da página, quando o site troca de página sem recarregar (por
   * exemplo, o pathname do Next). Sem ele, o endereço é lido do navegador.
   */
  routeKey?: string | undefined;
};

export function Motion({ routeKey }: MotionProps) {
  const [ready, setReady] = useState(engineLoaded);

  // Marca a troca de página ANTES de tudo: este tipo de efeito roda antes dos
  // efeitos de layout de qualquer componente, inclusive os do motor (que fica
  // dentro deste). Com o efeito comum, o motor rodava primeiro, achava que
  // ainda era a primeira página e escondia o título da página nova.
  useInsertionEffect(() => {
    openedPath ??= getOpenedPath();
    const page = readable(routeKey ?? window.location.pathname);
    if (page !== openedPath) document.documentElement.setAttribute("data-motion-loaded", "1");
  }, [routeKey]);

  // Primeira página: só pede o motor depois que a página está na tela.
  // Com a cortina de abertura montando o símbolo, espera também os traços
  // acabarem (cerca de 1,125 s desenhados, 1,3 s em fios): o traço é desenhado
  // pelo processador principal, e baixar e ligar o motor ao mesmo tempo fazia
  // o desenho dar trancos. Mas espera no máximo até o fim do símbolo, contado
  // do começo da cortina (INTRO_ENGINE_MS), pelo relógio da própria animação, e
  // não a partir de agora: a página leva um tempo para ficar pronta, e a
  // cortina já corre desde a primeira pintura. Assim o motor chega antes de
  // a cortina subir (--ds-intro-hold, 1350 ms) e o título linha a linha tem
  // chance.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só na montagem
  useEffect(() => {
    if (ready) return;
    const strokes = document.documentElement.hasAttribute("data-intro")
      ? Array.from(
          document.querySelectorAll(".motion-intro-mark path, .motion-intro-thread"),
        ).flatMap((path) => path.getAnimations())
      : [];
    if (!strokes.length) {
      setReady(true);
      return;
    }
    let waiting = true;
    const go = () => {
      if (!waiting) return;
      waiting = false;
      setReady(true);
    };
    Promise.all(strokes.map((stroke) => stroke.finished)).then(go, go);
    const elapsed = strokes[0]?.currentTime;
    const sinceCurtain = typeof elapsed === "number" ? elapsed : 0;
    const safety = window.setTimeout(go, Math.max(0, INTRO_ENGINE_MS - sinceCurtain));
    return () => {
      waiting = false;
      window.clearTimeout(safety);
    };
  }, []);

  return ready ? (
    <Suspense fallback={null}>
      <Engine routeKey={routeKey} />
    </Suspense>
  ) : null;
}
