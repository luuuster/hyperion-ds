"use client";

import { useEffect } from "react";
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
    let lastTime = 0;
    let pointer: number | null = null;
    let moved = false;

    const moveHint = (event: PointerEvent) => {
      if (!hint.current || event.pointerType !== "mouse") return;
      const box = root.getBoundingClientRect();
      // Ao lado do cursor, e não por cima: não cobre o ponto que a pessoa olha
      hint.current.style.transform = `translate3d(${event.clientX - box.left}px, ${event.clientY - box.top}px, 0) translate(1rem, 1rem)`;
    };
    // Esc tira o selo até o mouse sair da faixa (WCAG 1.4.13)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && s.hovering && hint.current) hint.current.style.display = "none";
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || !s.looping) return;
      pointer = event.pointerId;
      startX = lastX = event.clientX;
      lastTime = performance.now();
      moved = false;
      s.tween = null;
      s.velocity = 0;
    };
    const onMove = (event: PointerEvent) => {
      moveHint(event);
      if (pointer !== event.pointerId) return;
      const dx = event.clientX - lastX;
      if (!moved && Math.abs(event.clientX - startX) > 4) {
        moved = true;
        s.dragging = true;
        root.setPointerCapture(event.pointerId);
        root.setAttribute("data-dragging", "");
        wake();
      }
      if (!moved) return;
      const now = performance.now();
      const elapsed = Math.max(now - lastTime, 1) / 1000;
      s.offset -= dx;
      s.velocity = -dx / elapsed;
      lastX = event.clientX;
      lastTime = now;
      apply();
    };
    const onUp = (event: PointerEvent) => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      if (!moved) return;
      s.dragging = false;
      root.removeAttribute("data-dragging");
      // Movimento reduzido: para onde soltou, sem deslizar
      if (!s.allowed || performance.now() - lastTime > 80) s.velocity = 0;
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
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("wheel", onWheel);
      document.removeEventListener("keydown", onKey);
    };
  }, [enhanced, viewport, hint, state, apply, wake, drive, read, pauseByHand]);
}
