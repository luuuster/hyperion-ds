import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { tokenSeconds } from "../lib/token-time.ts";
import { EASE, each, onScroll, STAGGER_EASE } from "./helpers.ts";

/**
 * REVELAR: o que aparece na abertura da página e ao rolar (motion-text,
 * motion-reveal, motion-stagger e motion-count). Os passos 1 a 4 e 7 do motor.
 */

/** Uma entrada em CSS que o motor assumiu, para devolver ao desfazer. */
export type HandedOver = { animation: Animation; time: CSSNumberish | null };

/** Os blocos de um tipo, divididos em "à vista agora" e "mais abaixo". */
type ByView = { now: HTMLElement[]; later: HTMLElement[] };
export type RevealParts = { titles: ByView; reveals: ByView; lists: ByView; counts: ByView };

/**
 * Quanto falta, em milissegundos, para a cortina de abertura (motion-intro)
 * começar a sair. Sem cortina em cena, infinito.
 */
function curtainLeavesIn() {
  const exit = document
    .querySelector(".motion-intro")
    ?.getAnimations()
    .find((item) => item instanceof CSSAnimation && item.animationName === "motion-intro-out");
  const timing = exit?.effect?.getComputedTiming();
  if (!timing || typeof timing.localTime !== "number") return Number.POSITIVE_INFINITY;
  return Math.max(0, (timing.delay ?? 0) - timing.localTime);
}

/** Título linha a linha. `autoSplit` refaz a divisão se a largura ou a fonte mudar. */
function revealText(
  element: HTMLElement,
  options: { delay?: number | undefined; scroll: boolean },
) {
  // lido antes de dividir e esconder as linhas (ver hideUntilScroll), no
  // próprio título: um trecho de outra marca pode ter o ritmo dela (item 233)
  const duration = tokenSeconds("--ds-duration-reveal-text", element);
  const lineStagger = tokenSeconds("--ds-stagger-line", element);
  SplitText.create(element, {
    type: "lines",
    mask: "lines",
    linesClass: "motion-line",
    autoSplit: true,
    onSplit(self) {
      return gsap.from(self.lines, {
        yPercent: 110,
        duration,
        ease: EASE,
        stagger: lineStagger,
        // só o que existe: o GSAP não aceita uma chave com undefined
        ...(options.delay === undefined ? {} : { delay: options.delay }),
        ...(options.scroll ? { scrollTrigger: onScroll(element) } : {}),
      });
    },
  });
}

/**
 * Foco pelo teclado nunca cai em algo invisível: se o Tab chegar a um bloco
 * que ainda esperava a rolagem para aparecer, ele aparece na hora (e fica
 * marcado em `shown` como já mostrado, para a rolagem não escondê-lo de novo).
 * Devolve a função que para de ouvir o foco.
 */
export function showOnFocus(shown: WeakSet<Element>) {
  const onFocusIn = (event: FocusEvent) => {
    const waiting = (event.target instanceof Element ? event.target : null)?.closest(
      ".motion-reveal, .motion-stagger > *",
    );
    if (!waiting) return;
    shown.add(waiting);
    // na hora, sem esmaecer: o foco nunca pode cair em algo meio transparente
    gsap.set(waiting, { opacity: 1, y: 0, overwrite: true });
  };
  document.addEventListener("focusin", onFocusIn);
  return () => document.removeEventListener("focusin", onFocusIn);
}

/**
 * Ordem do trabalho, para a troca de página não travar a tela:
 * - primeiro TODAS as leituras (onde cada bloco está), depois as escritas.
 *   Ler logo depois de escrever obriga o navegador a recalcular a página
 *   inteira, e isso se repetia dezenas de vezes;
 * - antes de a tela ser desenhada, só o que precisa começar escondido e já
 *   está à vista. O resto (o que está mais abaixo, a profundidade, o empilhar,
 *   a barra de leitura e os efeitos de cursor) é preparado logo depois do
 *   primeiro desenho, quando ninguém vê a diferença (ver afterPaint).
 *
 * `keepInPlace`: o que já está à vista fica como está (não entra em "now").
 */
export function splitByView(keepInPlace: boolean): RevealParts {
  const split = (selector: string) => {
    const now: HTMLElement[] = [];
    const later: HTMLElement[] = [];
    for (const element of each(selector)) {
      if (!ScrollTrigger.isInViewport(element)) later.push(element);
      else if (!keepInPlace) now.push(element);
    }
    return { now, later };
  };
  return {
    titles: split(".motion-text:not(.motion-load)"),
    reveals: split(".motion-reveal:not(.motion-load)"),
    lists: split(".motion-stagger"),
    counts: split(".motion-count"),
  };
}

/**
 * 1) Abertura da página. A entrada do topo (motion-load) é CSS e começou com a
 *    primeira pintura da tela. O extra daqui: um título motion-load +
 *    motion-text troca a subida em bloco pela revelação linha a linha, mas só
 *    se ainda der tempo, isto é, se a entrada dele nem começou (na prática, com
 *    a cortina de abertura ainda cobrindo a tela). Se este arquivo chegou tarde
 *    (celular lento), o título já está subindo em bloco e assim continua:
 *    trocar no meio faria o texto piscar. Só na primeira página aberta.
 *    As entradas em CSS assumidas vão para `handedOver`.
 */
export function revealEntranceTitles(handedOver: HandedOver[]) {
  for (const element of each(".motion-load.motion-text")) {
    // só as animações CSS (não as transições) do próprio título
    const entrance = element.getAnimations().filter((item) => "animationName" in item);
    const timing = entrance[0]?.effect?.getComputedTiming();
    const elapsed = typeof timing?.localTime === "number" ? timing.localTime : 0;
    const remaining = (timing?.delay ?? 0) - elapsed;
    // folga para dividir o título em linhas antes de ele aparecer
    if (!entrance.length || remaining < 300) continue;
    for (const animation of entrance) {
      handedOver.push({ animation, time: animation.currentTime });
      animation.finish();
    }
    // As linhas começam a subir junto com a saída da cortina: os outros
    // blocos já estão prontos por baixo dela, e esperar mais deixaria um
    // buraco no lugar do título enquanto ela sobe.
    revealText(element, {
      delay: Math.min(remaining, curtainLeavesIn()) / 1000,
      scroll: false,
    });
  }
}

/**
 * Desfazer o movimento leva cada número que conta de volta ao começo: o GSAP
 * devolve a contagem ao zero e ela escreve "0" na tela. Quem desligava as
 * animações no meio da página lia "0+ anos de experiência" no Sobre mim. Isto
 * devolve o número real. Chamar na limpeza do motor, que o GSAP roda depois de
 * desfazer as animações.
 */
export function restoreCounts() {
  for (const element of each(".motion-count[data-count-to]")) {
    const text = countText(element);
    const real = element.getAttribute("data-count-to") ?? "";
    if (text && text.nodeValue !== real) text.nodeValue = real;
  }
}

/**
 * O pedaço de texto que conta: só quando o elemento tem um texto e nada mais
 * dentro. A conta muda esse mesmo pedaço (nodeValue), e não o textContent do
 * elemento: o textContent troca o pedaço por outro, e o React, que continua
 * apontando para o antigo, escreveria a próxima atualização num texto que
 * não está mais na página (auditoria de 2026-12-01).
 */
function countText(element: HTMLElement): Text | null {
  const [only, ...rest] = element.childNodes;
  return only instanceof Text && rest.length === 0 ? only : null;
}

/**
 * 2 a 4, 7) O que aparece ao rolar. `part` diz qual metade preparar: "now" (à
 * vista, antes do desenho) ou "later" (depois dele). O que o Tab já mostrou
 * (`shown`) não volta a esmaecer.
 */
export function hideUntilScroll(
  { titles, reveals, lists, counts }: RevealParts,
  part: "now" | "later",
  shown: WeakSet<Element>,
) {
  // Os tempos são lidos antes de esconder qualquer coisa: se um token faltar,
  // o erro acontece aqui, com tudo ainda à vista (nada fica preso escondido).
  // Cada bloco lê os dele: um trecho de outra marca pode ter o ritmo dela
  // (antes valia sempre o do <html>; relatório de 2026-11-30, item 233).
  const timing = new Map<Element, { duration: number; stagger: number }>();
  for (const element of reveals[part])
    timing.set(element, {
      duration: tokenSeconds("--ds-duration-reveal", element),
      stagger: tokenSeconds("--ds-stagger-reveal", element),
    });
  for (const list of lists[part])
    timing.set(list, {
      duration: tokenSeconds("--ds-duration-reveal", list),
      // intervalo médio entre um filho e o seguinte: 0,1 s, ou o valor de
      // data-stagger (em segundos) quando a ordem precisa ficar clara
      stagger: Number(list.getAttribute("data-stagger")) || tokenSeconds("--ds-stagger", list),
    });
  for (const element of counts[part])
    timing.set(element, { duration: tokenSeconds("--ds-duration-count", element), stagger: 0 });
  const listItems = lists[part].map((list) =>
    Array.from(list.children).filter((item) => item instanceof HTMLElement),
  );
  // Leituras: o GSAP guarda a posição atual de cada bloco de uma vez
  for (const element of [...reveals[part], ...listItems.flat()]) {
    gsap.getProperty(element, "y");
  }
  // Escritas: tudo o que começa escondido, de uma vez
  if (reveals[part].length) gsap.set(reveals[part], { opacity: 0, y: 28 });
  for (const items of listItems) gsap.set(items, { opacity: 0, y: 28 });

  // 3) Blocos ao rolar — agrupados para entrarem em cascata quando chegam juntos
  if (reveals[part].length) {
    ScrollTrigger.batch(reveals[part], {
      start: "top 90%",
      once: true,
      onEnter: (batch) => {
        const pending = batch.filter((element) => !shown.has(element));
        // blocos que entram juntos andam no ritmo do primeiro do grupo (de
        // propósito: uma cascata com dois ritmos se desencontra)
        const first = pending[0];
        const time = first ? timing.get(first) : undefined;
        if (!time) return;
        // De onde parte e aonde chega, os dois ditos: assim o GSAP não
        // precisa ler o estado atual de cada bloco no meio da rolagem
        // (cada leitura obrigava o navegador a recalcular a página, e
        // isso travava a rolagem no celular quando vários blocos
        // entravam juntos).
        gsap.fromTo(
          pending,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: time.duration,
            ease: EASE,
            // intervalos que encurtam (ver STAGGER_EASE)
            stagger: { each: time.stagger, ease: STAGGER_EASE },
            overwrite: true,
          },
        );
      },
    });
  }

  // 4) Listas: filhos em sequência
  lists[part].forEach((list, index) => {
    const items = listItems[index] ?? [];
    ScrollTrigger.create({
      ...onScroll(list),
      onEnter: () => {
        // o que o Tab já mostrou não volta a esmaecer
        const pending = items.filter((item) => !shown.has(item));
        const time = timing.get(list);
        if (!pending.length || !time) return;
        gsap.fromTo(
          pending,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: time.duration,
            ease: EASE,
            // os intervalos encurtam ao longo da lista (STAGGER_EASE)
            stagger: { each: time.stagger, ease: STAGGER_EASE },
            overwrite: true,
          },
        );
      },
    });
  });

  // 2) Títulos ao rolar (dividir em linhas lê e escreve a página, por
  //    isso fica depois das outras escritas)
  for (const element of titles[part]) revealText(element, { scroll: true });

  // 7) Números que contam (só quando o texto é um número inteiro). O número
  //    real fica guardado em data-count-to (ver restoreCounts).
  for (const element of counts[part]) {
    const text = countText(element);
    if (!text) continue;
    if (!element.hasAttribute("data-count-to"))
      element.setAttribute("data-count-to", text.nodeValue ?? "");
    const target = Number(element.getAttribute("data-count-to"));
    const time = timing.get(element);
    if (!Number.isInteger(target) || !time) continue;
    const counter = { value: 0 };
    gsap.to(counter, {
      value: target,
      duration: time.duration,
      ease: "power2.out",
      scrollTrigger: onScroll(element),
      onUpdate: () => {
        text.nodeValue = String(Math.round(counter.value));
      },
    });
  }
}
