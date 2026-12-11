"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { tokenSeconds } from "../lib/token-time.ts";
import { isMotionAllowed, subscribeMotion } from "../motion/preference.ts";

/**
 * MOTOR DA FAIXA DE TELAS (Reel): a posição, o andar sozinho, a pausa, as
 * medidas, as cópias que fazem o laço e as setas. O componente (reel.tsx) só
 * desenha; o arrastar mora em reel-drag.ts.
 *
 * Por que o andar sozinho é uma "animação do navegador" (Web Animations API):
 * assim quem move a faixa é o próprio navegador, numa parte dele separada do
 * resto da página, e o JavaScript não precisa trocar a posição a cada quadro
 * (isso pesava no celular e disputava com a rolagem). O JavaScript só entra
 * quando a pessoa arrasta, usa as setas ou a roda: aí a animação para, e a
 * posição é escolhida direto no tempo dela (currentTime).
 */

const mod = (value: number, size: number) => ((value % size) + size) % size;

export function useReelEngine({ speed, enhanced }: { speed: number; enhanced: boolean }) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLUListElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const insetProbe = useRef<HTMLSpanElement>(null);
  // A animação que faz a faixa andar sozinha (uma volta = a largura da lista)
  const anim = useRef<Animation | null>(null);

  // Quantas cópias da lista são precisas para cobrir telas largas sem buraco
  const [copies, setCopies] = useState(1);
  const [paused, setPaused] = useState(false);
  const [moving, setMoving] = useState(false);
  // Quando todos os cartões cabem na tela, a faixa fica parada: sem laço, sem
  // cópias e sem botões (repetir o mesmo cartão lado a lado parece defeito)
  const [looping, setLooping] = useState(true);

  // Estado que muda a cada quadro fica fora do React (nada de re-render a 60 fps).
  // A pausa fica aqui e no React: quem pausa (botão, setas, arrastar) muda os dois.
  const state = useRef({
    offset: 0,
    width: 0,
    inset: 0,
    visible: false,
    looping: true,
    hovering: false,
    dragging: false,
    paused: false,
    allowed: false,
    velocity: 0,
    tween: null as null | { from: number; to: number; start: number; duration: number },
    frame: 0,
    last: 0,
  });

  // Põe a faixa na posição s.offset. A posição mora no tempo da animação:
  // tempo = distância / velocidade.
  const apply = useCallback(() => {
    const s = state.current;
    if (!track.current || !s.width) return;
    s.offset = mod(s.offset, s.width);
    if (anim.current) anim.current.currentTime = (s.offset / speed) * 1000;
    // Navegador sem Web Animations (raro): a posição vai direto no estilo
    else track.current.style.transform = `translate3d(${-s.offset}px, 0, 0)`;
  }, [speed]);

  // Enquanto a faixa anda sozinha, quem sabe a posição é o navegador: antes de
  // qualquer mudança feita à mão, lê a posição de volta da animação.
  const read = useCallback(() => {
    const s = state.current;
    const time = anim.current?.currentTime;
    if (anim.current?.playState !== "running" || typeof time !== "number" || !s.width) return;
    s.offset = mod((time / 1000) * speed, s.width);
  }, [speed]);

  // Decide se a faixa anda sozinha agora: só na tela, com movimento permitido,
  // sem pausa, sem o mouse em cima e sem nada sendo feito à mão.
  const drive = useCallback(() => {
    const s = state.current;
    const a = anim.current;
    if (!a) return;
    const auto =
      s.looping &&
      s.visible &&
      s.allowed &&
      !s.paused &&
      !s.hovering &&
      !s.dragging &&
      !s.tween &&
      Math.abs(s.velocity) <= 5;
    if (auto && a.playState !== "running") a.play();
    if (!auto && a.playState === "running") {
      read();
      a.pause();
      // Crava a posição lida (a pausa sozinha só valeria no próximo quadro)
      apply();
    }
  }, [apply, read]);

  // Laço de quadros: só para o que é feito à mão (deslizar ao soltar e o
  // caminho das setas), e só com a faixa na tela.
  const tick = useCallback(
    (now: number) => {
      const s = state.current;
      if (!s.looping) {
        s.frame = 0;
        s.last = 0;
        return;
      }
      const dt = s.last ? Math.min((now - s.last) / 1000, 0.05) : 0;
      s.last = now;
      let active = false;

      if (s.tween) {
        const t = Math.min((now - s.tween.start) / s.tween.duration, 1);
        // Curva parecida com a do token --ds-ease-out (sai rápido, chega devagar)
        const eased = 1 - (1 - t) ** 4;
        s.offset = s.tween.from + (s.tween.to - s.tween.from) * eased;
        if (t >= 1) s.tween = null;
        active = true;
      } else if (!s.dragging && Math.abs(s.velocity) > 5) {
        // Ao soltar: desliza e freia
        s.offset += s.velocity * dt;
        s.velocity *= Math.exp(-4 * dt);
        active = true;
      } else if (!s.dragging) {
        s.velocity = 0;
      }

      if (active) apply();
      if (s.visible && active) {
        s.frame = requestAnimationFrame(tick);
      } else {
        s.frame = 0;
        s.last = 0;
        // Acabou o que era feito à mão: a animação pode voltar a andar
        drive();
      }
    },
    [apply, drive],
  );

  const wake = useCallback(() => {
    const s = state.current;
    // Primeiro a animação (ela para se algo for feito à mão)
    drive();
    if (!s.frame && s.visible && (s.tween || Math.abs(s.velocity) > 5)) {
      s.last = 0;
      s.frame = requestAnimationFrame(tick);
    }
  }, [drive, tick]);

  // Mede a lista, o recuo inicial e quantas cópias são necessárias
  const measure = useCallback(() => {
    const s = state.current;
    if (!group.current || !viewport.current) return;
    // Medidas com fração, sem arredondar para o pixel inteiro (o offsetWidth
    // arredonda, e com zoom ou largura ímpar a conta abaixo ficava 1 px acima
    // do limite: a faixa entrava e saía do laço a cada quadro). O width do CSS
    // também não sofre o encolher da pilha (motion-stack).
    const list = getComputedStyle(group.current);
    // Em laço, a lista leva no fim um respiro do tamanho do vão entre os
    // cartões; parada, nenhum. A conta usa a largura sem ele.
    const natural = Number.parseFloat(list.width) - Number.parseFloat(list.paddingRight);
    const view = Number.parseFloat(getComputedStyle(viewport.current).width);
    if (!natural) return;
    // O recuo (prop inset) é medido por um elemento invisível com essa largura
    const inset = insetProbe.current
      ? Number.parseFloat(getComputedStyle(insetProbe.current).width)
      : 0;
    // Cabe quando a largura natural dos cartões cabe entre os dois recuos.
    // Parada, a lista cresce até encher (reel.tsx) e só passa do espaço quando
    // a natural passa: as duas medidas dão a mesma resposta. A folga de 1 px
    // cobre o arredondamento que ainda sobra no navegador.
    const fits = natural <= view - 2 * inset + 1;
    // Uma volta do laço: os cartões mais o respiro do fim. Somado aqui, e não
    // lido da tela, porque na troca de parada para laço o respiro ainda não
    // foi desenhado.
    const width = natural + Number.parseFloat(list.columnGap);
    s.looping = !fits;
    setLooping(!fits);
    if (fits) {
      s.width = 0;
      anim.current?.cancel();
      anim.current = null;
      if (track.current) track.current.style.transform = "";
      return;
    }
    read();
    // Primeira medida: a faixa começa na primeira cópia, com o primeiro cartão
    // no recuo e o fim da lista aparecendo cortado à esquerda
    if (!s.width) s.offset = width - inset;
    else s.offset = (s.offset / s.width) * width;
    s.width = width;
    s.inset = inset;
    setCopies(Math.max(1, Math.ceil((view + inset) / width)));

    // A animação de uma volta: anda a largura da lista e recomeça do zero, sem
    // emenda (as cópias ao lado fazem o laço). Nasce parada; drive() decide.
    const frames = [
      { transform: "translate3d(0, 0, 0)" },
      { transform: `translate3d(${-width}px, 0, 0)` },
    ];
    const timing = { duration: (width / speed) * 1000, iterations: Number.POSITIVE_INFINITY };
    const a = anim.current;
    if (a && a.effect instanceof KeyframeEffect) {
      a.effect.setKeyframes(frames);
      a.effect.updateTiming(timing);
    } else if (track.current && typeof track.current.animate === "function") {
      anim.current = track.current.animate(frames, { ...timing, easing: "linear" });
      anim.current.pause();
      track.current.style.transform = "";
    }
    apply();
    drive();
  }, [apply, read, drive, speed]);

  useEffect(() => {
    if (!enhanced) return;
    const s = state.current;
    const root = viewport.current;
    if (!root) return;

    const updateAllowed = () => {
      s.allowed = isMotionAllowed();
      setMoving(s.allowed);
      wake();
    };
    updateAllowed();
    const stopWatching = subscribeMotion(updateAllowed);

    measure();
    const resize = new ResizeObserver(measure);
    if (group.current) resize.observe(group.current);
    resize.observe(root);

    // Fora da tela a faixa para (e volta a andar ao reaparecer)
    const seen = new IntersectionObserver(([entry]) => {
      s.visible = Boolean(entry?.isIntersecting);
      wake();
    });
    seen.observe(root);

    return () => {
      stopWatching();
      resize.disconnect();
      seen.disconnect();
      cancelAnimationFrame(s.frame);
      s.frame = 0;
      // Guarda a posição antes de desmontar a animação (ela é refeita na volta)
      read();
      anim.current?.cancel();
      anim.current = null;
    };
  }, [enhanced, measure, wake, read]);

  useReelScenes(track, enhanced);

  // Pausar e continuar (o botão da faixa): vale na hora
  const togglePause = useCallback(() => {
    const next = !state.current.paused;
    state.current.paused = next;
    setPaused(next);
    wake();
  }, [wake]);

  // Quem escolhe o que ver (setas ou arrastar): a faixa para de andar sozinha
  // (padrão de carrossel do WAI-ARIA). "Continuar" volta a andar. Estável
  // (useCallback): o arrastar depende dela e não pode ser religado no meio do gesto.
  const pauseByHand = useCallback(() => {
    state.current.paused = true;
    setPaused(true);
  }, []);

  // ANTERIOR / PRÓXIMA — leva o cartão seguinte até o começo da faixa
  const step = (direction: 1 | -1) => {
    const s = state.current;
    const items = group.current
      ? Array.from(group.current.children).filter((item) => item instanceof HTMLElement)
      : [];
    if (!items.length || !s.width) return;
    // Parte de onde a faixa está agora (se ela andava sozinha)
    read();
    // Onde cada cartão fica "alinhado" (no recuo da página), dentro de uma volta
    const stops = items.map((item) => item.offsetLeft - s.inset);
    const current = s.tween ? s.tween.to : s.offset;
    const base = Math.floor(current / s.width) * s.width;
    const candidates = [-1, 0, 1].flatMap((loop) =>
      stops.map((stop) => base + loop * s.width + stop),
    );
    const target =
      direction === 1
        ? Math.min(...candidates.filter((value) => value > current + 2))
        : Math.max(...candidates.filter((value) => value < current - 2));
    if (!Number.isFinite(target)) return;
    pauseByHand();
    s.velocity = 0;
    if (!s.allowed) {
      s.tween = null;
      s.offset = target;
      apply();
      return;
    }
    // o mesmo tempo das cenas do Hyperion (--ds-duration-slower), em milissegundos
    const duration = tokenSeconds("--ds-duration-slower", group.current ?? undefined) * 1000;
    s.tween = { from: current, to: target, start: performance.now(), duration };
    // O tween conta a partir do valor atual (sem o "mod"), para não dar volta à toa
    s.offset = current;
    wake();
  };

  return {
    refs: { viewport, track, group, hint, insetProbe },
    state,
    copies,
    paused,
    moving,
    looping,
    apply,
    read,
    drive,
    wake,
    togglePause,
    pauseByHand,
    step,
  };
}

/** O motor, para quem o recebe (o arrastar). */
export type ReelEngine = ReturnType<typeof useReelEngine>;

/**
 * CENAS DOS CARTÕES — as cenas em laço (motion-loop-*) são animações CSS que o
 * navegador continua tocando mesmo quando ninguém vê. Cada cartão que não
 * aparece (cortado pela lateral da faixa, numa cópia ou com a faixa fora da
 * tela) ganha data-paused, e o CSS congela as cenas dele (styles/index.css).
 * Quem está à vista continua tocando; a pausa é só para o que está escondido.
 */
function useReelScenes(track: RefObject<HTMLDivElement | null>, enhanced: boolean) {
  useEffect(() => {
    if (!enhanced || !track.current) return;
    const root = track.current;
    // Cada cartão existe duas vezes: na lista e na cópia que fecha o laço.
    // Quando a faixa dá a volta, uma troca de lugar com a outra na mesma
    // posição. Por isso os dois gêmeos tocam juntos sempre que UM deles
    // aparece, e com o relógio acertado com o da página ao voltar a tocar:
    // assim a cena não pula para outro momento na volta (um formulário de
    // repente vazio). Só param quando nenhum dos dois aparece.
    const visible = new Set<Element>();
    const synced = new WeakSet<Element>();
    const place = (item: Element) =>
      Array.prototype.indexOf.call(item.parentElement?.children ?? [], item);
    const sync = () => {
      const on = new Set<number>();
      for (const item of visible) on.add(place(item));
      const now = document.timeline.currentTime;
      for (const list of root.querySelectorAll(":scope > ul")) {
        Array.from(list.children).forEach((item, index) => {
          const run = on.has(index);
          const wasPaused = item.hasAttribute("data-paused");
          item.toggleAttribute("data-paused", !run);
          // acerta ao voltar a tocar, e na primeira vez (a cópia nasce depois)
          if (run && (wasPaused || !synced.has(item)) && now !== null) {
            for (const scene of item.getAnimations({ subtree: true })) scene.currentTime = now;
            synced.add(item);
          }
        });
      }
    };
    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      sync();
    });
    const watchAll = () => {
      // Observar duas vezes o mesmo cartão não faz nada: pode chamar à vontade
      for (const item of root.querySelectorAll(":scope > ul > li")) seen.observe(item);
      sync();
    };
    watchAll();
    // As cópias da lista entram e saem conforme a largura da tela
    const added = new MutationObserver(watchAll);
    added.observe(root, { childList: true, subtree: true });
    return () => {
      seen.disconnect();
      added.disconnect();
      for (const item of root.querySelectorAll(":scope > ul > li"))
        item.removeAttribute("data-paused");
    };
  }, [enhanced, track]);
}
