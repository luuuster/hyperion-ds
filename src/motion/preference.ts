"use client";

import { useSyncExternalStore } from "react";

/**
 * POSSO ANIMAR? — a resposta única do sistema.
 *
 * Por padrão vale o sistema operacional: quem pediu menos movimento não vê
 * animação. O site pode sobrepor com data-motion no <html>: "off" sempre
 * desliga, "on" liga mesmo com o sistema em reduzido. A mesma regra existe no
 * CSS como a variante `motion-ok:` (styles/index.css) e no motor do movimento
 * (motion.tsx). Quem precisar perguntar usa uma destas funções, nunca uma
 * cópia da conta.
 */

/** A consulta de mídia que é verdadeira quando o movimento está permitido. */
export function motionQuery(): string {
  const choice = document.documentElement.getAttribute("data-motion");
  if (choice === "on") return "all";
  if (choice === "off") return "not all";
  return "(prefers-reduced-motion: no-preference)";
}

/**
 * O movimento está permitido agora? Para usar na hora de uma ação (um clique,
 * uma rolagem). No servidor, onde não há tela, a resposta é "não".
 */
export function isMotionAllowed(): boolean {
  if (typeof document === "undefined") return false;
  return window.matchMedia(motionQuery()).matches;
}

/**
 * Avisa quando a resposta pode ter mudado: a preferência do sistema ou o
 * data-motion do <html>. Devolve a função que para de avisar.
 */
export function subscribeMotion(onChange: () => void): () => void {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  const watch = new MutationObserver(onChange);
  watch.observe(document.documentElement, { attributeFilter: ["data-motion"] });
  return () => {
    query.removeEventListener("change", onChange);
    watch.disconnect();
  };
}

/**
 * Liga ("on") ou desliga ("off") as animações do site na hora, sem recarregar
 * a página: põe data-motion no <html>, e o motor, os componentes e o CSS
 * seguem a troca sozinhos. Guardar a escolha para a próxima visita fica com o
 * app (no localStorage, por exemplo).
 *
 * Ao ligar, o que já está na tela fica como está. A troca faria começar do
 * zero as entradas de uma vez só feitas em CSS (a do topo, motion-step,
 * motion-blink…), e o conteúdo sumiria para entrar de novo. Essas vão direto
 * para o fim; só o que se repete (faixas, giros, cenas em laço) volta a andar.
 *
 * `keep`: o elemento que não pode sair do lugar na tela, em geral o botão que
 * a pessoa acabou de apertar (ver holdInPlace).
 */
export function setMotionChoice(choice: "on" | "off", keep?: Element) {
  const wasAllowed = isMotionAllowed();
  if (keep) holdInPlace(keep);
  document.documentElement.setAttribute("data-motion", choice);
  if (choice === "off" || wasAllowed) return;
  // getAnimations aplica o CSS novo antes de responder: as entradas que a
  // troca acabou de criar já estão na lista
  for (const animation of document.getAnimations()) {
    // só as animações do CSS (as transições não têm animationName)
    if (!("animationName" in animation)) continue;
    const end = animation.effect?.getComputedTiming().endTime;
    if (typeof end === "number" && Number.isFinite(end)) animation.finish();
  }
}

/** Por quanto tempo a troca segura o elemento no lugar, em milissegundos. */
const HOLD_MS = 600;

/**
 * Segura `element` no mesmo ponto da tela enquanto a página se ajusta à troca.
 * Parados, alguns blocos mudam de altura (um título que estava dividido em
 * linhas, uma faixa de telas) e empurravam o rodapé uns 40 px, porque a
 * rolagem suave, desligada no mesmo instante, atrapalha o navegador de segurar
 * a tela sozinho. A cada quadro, por um instante, a rolagem desconta o quanto
 * o elemento andou. Se a pessoa rolar, clicar ou teclar, a correção para.
 */
function holdInPlace(element: Element) {
  const top = element.getBoundingClientRect().top;
  const until = performance.now() + HOLD_MS;
  const stop = new AbortController();
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    window.addEventListener(type, () => stop.abort(), { passive: true, signal: stop.signal });
  }
  const tick = () => {
    if (stop.signal.aborted) return;
    const moved = element.getBoundingClientRect().top - top;
    if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: "instant" });
    if (performance.now() < until) requestAnimationFrame(tick);
    else stop.abort();
  };
  requestAnimationFrame(tick);
}

/**
 * O movimento está permitido? Para usar no desenho de um componente: ele
 * desenha de novo quando a preferência muda.
 *
 * `serverValue` é a resposta no HTML que vem do servidor, antes de o navegador
 * responder. O padrão é `false` (nada anima até o navegador confirmar).
 */
export function useMotionAllowed(serverValue = false): boolean {
  return useSyncExternalStore(subscribeMotion, isMotionAllowed, () => serverValue);
}
