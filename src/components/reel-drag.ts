"use client";

import { useEffect } from "react";
import { createVelocityTracker } from "../motion/momentum.ts";
import type { ReelEngine } from "./reel-engine.ts";

/**
 * ARRASTAR A FAIXA DE TELAS (Reel) — mouse, dedo e caneta, e dois dedos no
 * trackpad. Com o dedo, a rolagem da página para cima e para baixo continua
 * livre (touch-action: pan-y, no reel.tsx). Também cuida do selo "Arraste"
 * que acompanha o cursor e de parar a faixa com o mouse em cima.
 */
export function useReelDrag(engine: ReelEngine, enhanced: boolean) {
  const { refs, state, apply, wake, drive, read, pauseByHand } = engine;
  const { viewport, hint } = refs;

  useEffect(() => {
    if (!enhanced) return;
    const root = viewport.current;
    if (!root) return;
    const s = state.current;
    let startX = 0;
    let lastX = 0;
    // a velocidade de soltar, a mesma conta de todo arrasto do Hyperion
    let tracker = createVelocityTracker();
    let pointer: number | null = null;
    let moved = false;

    const moveHint = (event: PointerEvent) => {
      if (!hint.current || event.pointerType !== "mouse") return;
      const box = root.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      // Ao lado do cursor, e não por cima: não cobre o ponto que a pessoa olha.
      // Abaixo e à direita dele; perto da borda de baixo ou da direita, do
      // outro lado do cursor. A faixa recorta o que passa dela, e o selo
      // aparecia cortado embaixo dos cartões (Franklin, 2026-12-19)
      const { offsetWidth: width, offsetHeight: height } = hint.current;
      // 1rem de distância do cursor, lido da página (cresce com a letra dela)
      const gap = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const left = x + gap + width > box.width ? x - gap - width : x + gap;
      const top = y + gap + height > box.height ? y - gap - height : y + gap;
      hint.current.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    };
    // Esc tira o selo até o mouse sair da faixa (WCAG 1.4.13)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && s.hovering && hint.current) hint.current.style.display = "none";
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || !s.looping) return;
      pointer = event.pointerId;
      startX = lastX = event.clientX;
      // a faixa anda ao contrário do dedo: anota a posição dela, e não a do dedo
      tracker = createVelocityTracker();
      tracker.add(-event.clientX, event.timeStamp);
      moved = false;
      s.tween = null;
      s.velocity = 0;
    };
    const onMove = (event: PointerEvent) => {
      moveHint(event);
      if (pointer !== event.pointerId) return;
      // o botão já está solto: no Mac, o Ctrl+clique abre o menu, que engole o pointerup
      if (event.pointerType === "mouse" && (event.buttons & 1) === 0) {
        end(event, false);
        return;
      }
      const dx = event.clientX - lastX;
      if (!moved && Math.abs(event.clientX - startX) > 4) {
        moved = true;
        s.dragging = true;
        root.setPointerCapture(event.pointerId);
        root.setAttribute("data-dragging", "");
        wake();
      }
      tracker.add(-event.clientX, event.timeStamp);
      if (!moved) return;
      s.offset -= dx;
      lastX = event.clientX;
      apply();
    };
    // Fim do arrasto. Só o soltar de verdade joga a faixa; o navegador que
    // desiste do gesto, a captura perdida e o Ctrl+clique param onde estão.
    const end = (event: PointerEvent, thrown: boolean) => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      if (!moved) return;
      s.dragging = false;
      root.removeAttribute("data-dragging");
      // px por segundo (zero se o dedo parou antes de soltar). Movimento
      // reduzido: para onde soltou, sem deslizar
      s.velocity = thrown && s.allowed ? tracker.velocity(event.timeStamp) : 0;
      // Quem arrastou escolheu o que ver: a faixa não volta a andar sozinha
      // (no celular não há "mouse em cima" para segurar). "Continuar" retoma.
      if (s.allowed) pauseByHand();
      wake();
    };
    const onEnter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      s.hovering = true;
      // Mouse em cima: a faixa para na hora
      drive();
      moveHint(event);
      document.addEventListener("keydown", onKey);
    };
    const onLeave = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      s.hovering = false;
      document.removeEventListener("keydown", onKey);
      if (hint.current) hint.current.style.display = "";
      wake();
    };
    // Dois dedos no trackpad (rolagem lateral): move a faixa sem mexer na página.
    // Não é passivo de propósito: chama preventDefault para a página não rolar.
    const onWheel = (event: WheelEvent) => {
      if (!s.looping || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      // Parte de onde a faixa está agora (se ela andava sozinha, continua andando)
      read();
      s.tween = null;
      s.velocity = 0;
      s.offset += event.deltaX;
      apply();
      wake();
    };

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    const onUp = (event: PointerEvent) => end(event, true);
    const onStop = (event: PointerEvent) => end(event, false);
    // Só a perda da captura da própria faixa encerra o arrasto. No toque, o
    // navegador prende o dedo ao pedaço do cartão tocado; quando a faixa pega
    // a captura, esse pedaço a perde, e o aviso sobe até aqui no começo do
    // arrasto (a faixa parava depois de uns 13 px)
    const onLost = (event: PointerEvent) => {
      if (event.target === root) end(event, false);
    };
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onStop);
    root.addEventListener("lostpointercapture", onLost);
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onStop);
      root.removeEventListener("lostpointercapture", onLost);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("wheel", onWheel);
      document.removeEventListener("keydown", onKey);
    };
  }, [enhanced, viewport, hint, state, apply, wake, drive, read, pauseByHand]);
}
