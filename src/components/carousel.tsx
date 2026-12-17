"use client";

import {
  Children,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  isValidElement,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "../lib/cn.ts";
import { useInBrowser } from "../lib/use-in-browser.ts";
import {
  createVelocityTracker,
  projectMomentum,
  type VelocityTracker,
} from "../motion/momentum.ts";
import { isMotionAllowed } from "../motion/preference.ts";
import { Button } from "./button.tsx";
import { carouselVariants } from "./carousel-styles.ts";
import { Icon } from "./icon.tsx";

// Largura de cada cartão. Mede o espaço do próprio carrossel (@container), não
// a tela: estreito 4/5, médio 1/2 (um inteiro e metade de cada vizinho), largo
// 1/3 (três inteiros). Com um cartão só (sem volta), os espaços das pontas
// deixam ele no centro.
const slideWidth = "basis-4/5 @xl:basis-1/2 @4xl:basis-1/3";
const edgeWidth = "basis-1/10 @xl:basis-1/4 @4xl:basis-1/3";

export type CarouselProps = Omit<ComponentProps<"div">, "children"> & {
  /** Os cartões, na ordem. Cada filho vira um slide. */
  children: ReactNode;
  /** Nome da fileira para leitores de tela (ex.: "Depoimentos"). */
  label: string;
  /** O que o leitor de tela diz que a região é (ex.: "carrossel"). */
  roleDescription: string;
  /** O mesmo, para cada cartão (ex.: "depoimento"). Entra também no aviso falado: "depoimento 3 de 9". */
  slideRoleDescription: string;
  /** Nome de cada cartão, com {n} e {total} (ex.: "{n} de {total}"). */
  slideLabel: string;
  /** Nome do botão que volta um cartão (ex.: "Depoimento anterior"). */
  previousLabel: string;
  /** Nome do botão que avança um cartão (ex.: "Próximo depoimento"). */
  nextLabel: string;
  /** Nome de cada bolinha, com {n} (ex.: "Ir para o depoimento {n}"). */
  dotLabel: string;
  /** O cartão que começa no centro (contando do 0). Padrão: o primeiro. */
  startIndex?: number | undefined;
  /** Classes da linha das setas e bolinhas. */
  controlsClassName?: string | undefined;
};

/** Quantos pixels o mouse anda antes de virar arraste (menos que isso é clique). */
const DRAG_THRESHOLD = 6;
/** Onde não há o evento de fim da rolagem (Safari antigo): quanto tempo sem rolar conta como parada, em ms. */
const SETTLE_DELAY = 150;
/**
 * A freada do peteleco, para o projectMomentum: 0,995 para antes da rolagem
 * normal (0,998), como a página Movimento recomenda para uma troca curta.
 * Assim só um gesto rápido passa o cartão; soltar devagar fica no mais perto.
 */
const FLICK_DECELERATION = 0.995;

/** Troca {n} e {total} num texto. */
const fill = (text: string, n: number, total: number) =>
  text.replaceAll("{n}", String(n)).replaceAll("{total}", String(total));

/**
 * CARROSSEL (Carousel) — uma fileira de cartões que passa para o lado, um de
 * cada vez, pelas setas, pelas bolinhas, arrastando com o mouse ou com o dedo.
 * Nada anda sozinho: a pessoa lê no tempo dela. Serve para depoimentos,
 * destinos, planos. Para telas de um projeto passando devagar, use o Reel.
 *
 * Responde ao próprio espaço (@container): num espaço estreito, um cartão e
 * as pontas dos vizinhos; médio, um inteiro e metade de cada vizinho; largo,
 * três. O cartão do centro é o atual: ganha `data-active`, e quem usa pode
 * destacá-lo (como o depoimento escuro do AdotaPet) com o prefixo
 * `group-data-[active=true]/slide:` nas peças de dentro. Destaque com as cores
 * invertidas (bg-fg-strong) leva também a classe on-inverse.
 *
 * Feito com a rolagem do próprio navegador e encaixe (scroll-snap): o dedo,
 * o trackpad e as setas do teclado funcionam sozinhos.
 *
 * A fileira dá a volta: depois do último cartão vem o primeiro, sem espaço
 * vazio nas pontas. Para isso ela tem três cópias dos cartões; a do meio é a
 * de verdade e as das pontas ficam fora do leitor de tela (aria-hidden) e do
 * Tab (os links e botões delas levam tabindex="-1"), mas continuam
 * respondendo ao mouse e ao toque: um cartão-cópia aparece na tela, e um
 * clique nele precisa funcionar como no de verdade (auditoria de 2026-12-01;
 * com inert, o clique caía na fileira e nada acontecia). As cópias só nascem
 * no navegador: a página que vem do servidor (e a que fica sem JavaScript)
 * tem só os cartões de verdade, e a primeira coisa à vista é um cartão que
 * funciona. As setas e as bolinhas também só aparecem no navegador: sem
 * JavaScript elas não fariam nada (o lugar delas fica guardado, invisível).
 * Ao nascer, as cópias ficam inert até o tabindex ser posto. Quando a
 * rolagem para numa cópia, a fileira pula para o mesmo cartão na do meio, sem
 * nada mudar na tela. Por isso, nada de id fixo dentro dos cartões (ele se
 * repetiria nas cópias).
 *
 * Acessibilidade (padrão de carrossel do WAI-ARIA): a fileira é uma região com
 * nome, que recebe o foco e rola com as setas do teclado; cada cartão é um
 * grupo "slide" com nome ("3 de 9"); as setas e as bolinhas são botões com
 * nome, e a bolinha atual tem aria-current. Ao usar os botões, o leitor de
 * tela ouve onde está ("3 de 9").
 *
 * Movimento: a troca é a rolagem suave do navegador, e a pílula da bolinha
 * atual desliza até a escolhida. Com movimento reduzido (no sistema, ou
 * data-motion="off" no <html>), os dois pulam direto.
 */
export function Carousel({
  children,
  label,
  roleDescription,
  slideRoleDescription,
  slideLabel,
  previousLabel,
  nextLabel,
  dotLabel,
  startIndex = 0,
  className,
  controlsClassName,
  ...props
}: CarouselProps) {
  const slides = Children.toArray(children);
  const total = slides.length;
  // com dois cartões ou mais, a fileira dá a volta: três cópias, e a do meio
  // (home) é a de verdade. As posições abaixo contam todas as cópias. No
  // servidor e na hidratação, só a de verdade: sem JavaScript, a fileira
  // mostra só os cartões que respondem ao clique (antes, os primeiros à vista
  // eram cópias inert, e o clique neles não fazia nada).
  const loop = total > 1;
  const inBrowser = useInBrowser();
  const withCopies = loop && inBrowser;
  const copies = withCopies ? 3 : 1;
  const home = withCopies ? total : 0;
  const id = useId();
  const track = useRef<HTMLElement>(null);
  const [active, setActive] = useState(Math.min(Math.max(startIndex, 0), total - 1));
  // o que o leitor de tela ouve: só depois de usar os botões
  const [announce, setAnnounce] = useState("");
  // as cópias das pontas já tiraram os links e botões delas do Tab: daí em
  // diante elas deixam de ser inert e respondem ao clique e ao toque
  const [copiesReady, setCopiesReady] = useState(false);
  // o arraste começa parado e só "pega" a fileira depois que o mouse anda;
  // o rastreador mede a velocidade de soltar (a conta de todo arrasto do Hyperion)
  const drag = useRef<{
    x: number;
    left: number;
    id: number;
    moving: boolean;
    /** o cartão no centro quando o gesto começou */
    from: number;
    tracker: VelocityTracker;
  } | null>(null);
  // a posição do cartão no centro, contando as cópias
  const position = useRef(home + active);
  // destino de uma troca pelos botões: enquanto a rolagem suave anda, o
  // cartão atual não volta para o antigo, e o próximo clique parte dele
  const target = useRef<number | null>(null);
  // quantos cartões havia na última arrumação (para a troca da lista)
  const shownTotal = useRef(total);
  // o foco veio de um toque ou de um clique (e não do teclado)
  const pointerFocus = useRef(false);

  const slideAt = useCallback(
    (index: number) => track.current?.querySelectorAll<HTMLElement>("[data-slide]")[index],
    [],
  );

  // leva o cartão ao centro (suave, se o movimento é permitido) e diz se a
  // fileira precisou andar para isso; na ponta da rolagem, ela não anda mais
  const scrollToIndex = useCallback(
    (index: number, smooth: boolean) => {
      const el = slideAt(index);
      const box = track.current;
      if (!el || !box) return false;
      const left = el.offsetLeft + el.offsetWidth / 2 - box.clientWidth / 2;
      const end = Math.min(Math.max(left, 0), box.scrollWidth - box.clientWidth);
      const moves = Math.abs(end - box.scrollLeft) >= 1;
      box.scrollTo({ left, behavior: smooth && isMotionAllowed() ? "smooth" : "instant" });
      return moves;
    },
    [slideAt],
  );

  // o cartão mais perto do centro da fileira é o atual; com shift, o mais
  // perto de um ponto adiante (aonde o impulso de um peteleco levaria)
  const nearest = useCallback((shift = 0) => {
    const box = track.current;
    if (!box) return 0;
    const center = box.scrollLeft + box.clientWidth / 2 + shift;
    let best = 0;
    let distance = Number.POSITIVE_INFINITY;
    box.querySelectorAll<HTMLElement>("[data-slide]").forEach((el, i) => {
      const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - center);
      if (d < distance) {
        distance = d;
        best = i;
      }
    });
    return best;
  }, []);

  // começa com o cartão escolhido no centro e acompanha a rolagem
  useEffect(() => {
    const box = track.current;
    if (!box) return;
    // A lista de cartões mudou de tamanho (um filtro, dados que chegaram
    // depois): o atual continua o mesmo, se ainda existe, ou o último. Antes a
    // posição era a da lista antiga, e o contador mostrava "5 / 3"
    // (auditoria de 2026-12-01). As cópias chegaram depois da hidratação (o
    // home mudou): o mesmo cartão, agora contado na cópia do meio
    const was = shownTotal.current;
    shownTotal.current = total;
    if (total > 0) {
      const kept = Math.min(position.current % Math.max(was, 1), total - 1);
      position.current = home + kept;
      if (was !== total) setActive(kept);
    }
    scrollToIndex(position.current, false);
    const stop = new AbortController();
    const listen = { passive: true, signal: stop.signal };
    let frame = 0;
    let timer = 0;
    let touching = false;

    // a rolagem parou (o evento scrollend, ou um tempo sem rolar, onde ele não
    // existe ou quando o dedo sai parado): vale onde parou. Numa cópia, pula
    // sem movimento para o mesmo cartão na do meio (as cópias são iguais, nada
    // muda na tela). Chamar duas vezes não faz mal: a segunda já está no lugar
    const settle = () => {
      if (touching || drag.current?.moving) return;
      // o encaixe desligado no fim de um arraste volta aqui, com a fileira no lugar
      box.style.scrollSnapType = "";
      target.current = null;
      const now = nearest();
      const real = home + (now % total);
      if (now !== real) scrollToIndex(real, false);
      position.current = real;
      setActive(real - home);
    };
    const settleSoon = () => {
      clearTimeout(timer);
      timer = window.setTimeout(settle, SETTLE_DELAY);
    };

    box.addEventListener(
      "scroll",
      () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const now = nearest();
          // indo para um destino: só muda quando chegar nele
          if (target.current !== null && now !== target.current) return;
          target.current = null;
          position.current = now;
          setActive(now % total);
        });
        settleSoon();
      },
      listen,
    );
    box.addEventListener("scrollend", settle, listen);
    // a pessoa assumiu (roda, dedo): o destino dos botões deixa de valer
    box.addEventListener(
      "wheel",
      () => {
        target.current = null;
      },
      listen,
    );
    box.addEventListener(
      "touchstart",
      () => {
        target.current = null;
        touching = true;
      },
      listen,
    );
    const lift = () => {
      touching = false;
      settleSoon();
    };
    box.addEventListener("touchend", lift, listen);
    box.addEventListener("touchcancel", lift, listen);
    // a largura muda (a tela gira, a janela cresce): o atual volta ao centro
    const resize = new ResizeObserver(() => scrollToIndex(position.current, false));
    resize.observe(box);
    return () => {
      stop.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      resize.disconnect();
    };
  }, [total, home, nearest, scrollToIndex]);

  // vai até a posição (contando as cópias) e avisa onde chegou
  const go = (index: number) => {
    const next = Math.min(Math.max(index, 0), total * copies - 1);
    target.current = next;
    position.current = next;
    scrollToIndex(next, true);
    setActive(next % total);
    // "depoimento 3 de 9": diz do que é o número, para quem não ouviu o botão
    setAnnounce(`${slideRoleDescription} ${fill(slideLabel, (next % total) + 1, total)}`);
  };
  // de onde a troca parte: o destino (dois cliques rápidos avançam dois
  // cartões) ou o cartão atual. Se ele está numa cópia (cliques rápidos
  // passando da volta), antes pula sem movimento para o mesmo ponto na do
  // meio: assim a fileira nunca chega ao fim das cópias
  const origin = () => {
    const at = target.current ?? position.current;
    const real = home + (at % total);
    const box = track.current;
    const from = slideAt(at);
    const to = slideAt(real);
    if (real !== at && box && from && to) {
      box.scrollTo({ left: box.scrollLeft + to.offsetLeft - from.offsetLeft, behavior: "instant" });
    }
    return real;
  };
  const step = (by: number) => go(origin() + by);
  // a bolinha leva ao cartão na cópia do meio: a fileira anda no mesmo
  // sentido da pílula (bolinha à direita, cartões para a frente)
  const goTo = (i: number) => {
    origin();
    go(home + i);
  };

  // O foco está numa peça de um cartão-cópia: a fileira pula, sem movimento,
  // para o mesmo ponto no cartão de verdade, e o foco vai para a peça gêmea
  // dele. Assim o foco nunca fica dentro de uma cópia escondida do leitor de
  // tela (auditoria de 2026-12-01; WCAG 4.1.2 e 2.4.3).
  const moveToTwin = (focused: HTMLElement) => {
    const box = track.current;
    const copy = focused.closest<HTMLElement>("[data-copy]");
    if (!box || !copy) return;
    const all = [...box.querySelectorAll<HTMLElement>("[data-slide]")];
    const twin = all[home + (all.indexOf(copy) % total)];
    if (!twin) return;
    box.scrollTo({ left: box.scrollLeft + twin.offsetLeft - copy.offsetLeft, behavior: "instant" });
    const focusable = "a[href], button, input, select, textarea, summary, [tabindex]";
    const place = [...copy.querySelectorAll<HTMLElement>(focusable)].indexOf(focused);
    twin.querySelectorAll<HTMLElement>(focusable)[place]?.focus({ preventScroll: true });
  };
  // O foco chegou a uma cópia pelo teclado, ou por uma janela que abriu dali e
  // devolveu o foco ao fechar: pula na hora. Por um clique, não: pular entre
  // o apertar e o soltar fazia o soltar cair em outro elemento, e o clique
  // num link do cartão não abria nada (conferido no Chrome). Aí o pulo
  // espera o clique terminar (onClick, logo abaixo)
  const onFocusCapture = (event: FocusEvent<HTMLElement>) => {
    if (pointerFocus.current || !(event.target instanceof HTMLElement)) return;
    moveToTwin(event.target);
  };
  const onClick = () => {
    pointerFocus.current = false;
    // depois do clique (e do que ele fez: abrir um link, marcar um favorito)
    requestAnimationFrame(() => {
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && track.current?.contains(focused)) moveToTwin(focused);
    });
  };

  // arrastar com o mouse (o dedo e o trackpad já rolam sozinhos). O ponteiro
  // só é capturado depois que o mouse anda alguns pixels: assim um clique num
  // botão ou link dentro do cartão continua chegando nele.
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    pointerFocus.current = true;
    const box = track.current;
    if (!box || event.pointerType !== "mouse" || event.button !== 0) return;
    target.current = null;
    const tracker = createVelocityTracker();
    // a fileira anda ao contrário do mouse: anota a posição dela, e não a do mouse
    tracker.add(-event.clientX, event.timeStamp);
    drag.current = {
      x: event.clientX,
      left: box.scrollLeft,
      id: event.pointerId,
      moving: false,
      from: nearest(),
      tracker,
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const box = track.current;
    const state = drag.current;
    if (!box || !state) return;
    // soltou o botão fora da fileira, ou o Ctrl+clique do Mac abriu o menu,
    // que engole o pointerup: o arraste acaba aqui, sem grudar no mouse
    if ((event.buttons & 1) === 0) {
      endDrag(event);
      return;
    }
    state.tracker.add(-event.clientX, event.timeStamp);
    const dx = event.clientX - state.x;
    if (!state.moving) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      state.moving = true;
      box.setPointerCapture(state.id);
      // sem encaixe enquanto arrasta, senão a fileira briga com a mão
      box.style.scrollSnapType = "none";
      box.setAttribute("data-dragging", "");
    }
    box.scrollLeft = state.left - dx;
  };
  // Fim do arraste. Um peteleco (soltar com o mouse ainda andando) leva ao
  // cartão vizinho daquele onde o gesto começou, na direção do gesto, mesmo
  // que o mouse tenha andado pouco, e nunca além dele (decisão do Franklin,
  // 2026-12-17: "um cartão por peteleco"). Quem já arrastou para mais longe
  // fica no cartão mais perto, como quem solta devagar. Sem soltar de
  // verdade (o navegador desistiu, a captura se perdeu, o Ctrl+clique) não
  // há impulso: vale o mais perto.
  const endDrag = (event: PointerEvent<HTMLElement>) => {
    const box = track.current;
    const state = drag.current;
    drag.current = null;
    if (!box || !state?.moving) return;
    box.removeAttribute("data-dragging");
    const here = nearest();
    const velocity = event.type === "pointerup" ? state.tracker.velocity(event.timeStamp) : 0;
    const there = nearest(projectMomentum(velocity, FLICK_DECELERATION));
    const index =
      there > here
        ? Math.max(here, Math.min(there, state.from + 1))
        : Math.min(here, Math.max(there, state.from - 1));
    position.current = index;
    // indo para um destino, como nos botões: o atual só muda quando chegar
    target.current = index;
    // o encaixe volta quando a fileira chegar, no settle: de volta no meio da
    // rolagem suave, ele puxava a fileira para o cartão mais perto, e ela ia
    // e voltava (medido no Chrome). Sem nada a andar, ele volta já
    if (!scrollToIndex(index, true)) box.style.scrollSnapType = "";
    setActive(index % total);
  };
  // Só a perda da captura da própria fileira encerra o arraste: um filho
  // pode perder a dele quando a fileira pega a captura (no toque, o
  // navegador prende o dedo ao elemento tocado)
  const onLostCapture = (event: PointerEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) endDrag(event);
  };

  // Tira do Tab o que dá foco dentro das cópias (a cada troca de cartões, que
  // chegam novos, e quando as cópias nascem, depois da hidratação). É a página
  // fora do React: os cartões vêm prontos de quem usa. Sem cópias, nada a
  // liberar: as que nascerem depois esperam inert por esta volta.
  // biome-ignore lint/correctness/useExhaustiveDependencies: children é o gatilho de propósito: cartões novos trazem links novos para tirar do Tab
  useEffect(() => {
    const focusable = "a[href], button, input, select, textarea, summary, [tabindex]";
    for (const el of track.current?.querySelectorAll<HTMLElement>(
      `[data-copy] :is(${focusable})`,
    ) ?? [])
      el.tabIndex = -1;
    setCopiesReady(withCopies);
  }, [children, withCopies]);

  // a variável de CSS da pílula entra no tipo do style sem "as": o objeto
  // declara o que tem
  const dotStyle: CSSProperties & { "--dot": number } = { "--dot": active };

  // sem cartões, não há o que mostrar (nem setas)
  if (total === 0) return null;

  // com um cartão só, os espaços das pontas deixam ele no centro
  const edge = !loop && <div aria-hidden="true" className={cn("shrink-0", edgeWidth)} />;

  return (
    <div className={cn("@container space-y-4", className)} {...props}>
      {/* a fileira é uma região com nome (section) e recebe o foco: ela rola
          de lado e precisa rolar com as setas do teclado (WCAG 2.1.1) */}
      <section
        ref={track}
        id={`${id}-track`}
        // biome-ignore lint/a11y/noRedundantRoles: com o papel escrito, o AccessLint reconhece a região que recebe o foco (sem ele, acusa focus-order)
        role="region"
        aria-roledescription={roleDescription}
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: área que rola de lado precisa do foco para rolar pelo teclado (WCAG 2.1.1)
        tabIndex={0}
        className={carouselVariants()}
        onPointerDown={onPointerDown}
        onFocusCapture={onFocusCapture}
        onClick={onClick}
        // o teclado de volta: o próximo foco numa cópia pula na hora
        onKeyDown={() => {
          pointerFocus.current = false;
        }}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={onLostCapture}
        // o navegador não "pega" a foto ou o link ao arrastar com o mouse
        onDragStart={(event) => event.preventDefault()}
      >
        {edge}
        {Array.from({ length: copies }, (_, copy) => copy).flatMap((copy) =>
          slides.map((slide, i) => {
            const real = copy * total === home;
            return (
              // biome-ignore lint/a11y/useSemanticElements: o padrão de carrossel do WAI-ARIA pede um grupo por cartão; fieldset é para formulário
              <div
                // a chave de cada cartão é a do filho (o Children.toArray já
                // dá uma, a do quem usa ou a da posição), com a cópia na frente
                key={`${copy}-${isValidElement(slide) ? slide.key : i}`}
                data-slide=""
                data-copy={real ? undefined : ""}
                // todas as cópias do atual ficam destacadas: ao pular de uma
                // cópia para a de verdade, o destaque já está lá, sem piscar
                data-active={i === active}
                role="group"
                aria-roledescription={slideRoleDescription}
                aria-label={fill(slideLabel, i + 1, total)}
                // as cópias das pontas: fora do leitor de tela e do Tab (ver o
                // efeito acima); inert só até o efeito tirar os links do Tab
                aria-hidden={real ? undefined : true}
                inert={!real && !copiesReady}
                className={cn("group/slide flex shrink-0 snap-center px-3", slideWidth)}
              >
                {slide}
              </div>
            );
          }),
        )}
        {edge}
      </section>

      {/* com um cartão só não há para onde ir: sem setas nem bolinhas. Sem
          JavaScript (e no HTML do servidor) elas não fariam nada: ficam
          invisíveis até o navegador assumir, fora do Tab e do leitor de tela,
          mas guardando o lugar, para a página não pular quando aparecem. A
          fileira continua rolando com o dedo, o mouse e as setas do teclado */}
      {loop && (
        <div
          className={cn(
            // flex-wrap: com a letra grande, os controles descem para a linha
            // de baixo, em vez de passar da borda da tela (WCAG 1.4.10)
            "flex flex-wrap items-center justify-center gap-2",
            !inBrowser && "invisible",
            controlsClassName,
          )}
        >
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={previousLabel}
            aria-controls={`${id}-track`}
            onClick={() => step(-1)}
          >
            <Icon name="chevron-left" size="sm" />
          </Button>
          {/* bolinhas (com espaço) e "3 / 9" no estreito, onde não cabem. A
            pílula da atual fica por cima e desliza: --dot diz em qual bolinha */}
          <div className="relative hidden @md:block" style={dotStyle}>
            <ul className="flex items-center">
              {slides.map((_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: uma bolinha por cartão, na mesma ordem
                <li key={i}>
                  <button
                    type="button"
                    aria-label={fill(dotLabel, i + 1, total)}
                    aria-current={i === active ? "true" : undefined}
                    aria-controls={`${id}-track`}
                    onClick={() => goTo(i)}
                    className="group/dot grid size-target cursor-pointer place-items-center rounded-pill"
                  >
                    {/* a cor do contorno dos campos passa de 3:1 sobre a página. No
                      alto contraste o fundo some: a borda (na cor do texto) fica */}
                    <span
                      aria-hidden="true"
                      className="group-hover/dot:scale-hint size-2 rounded-pill bg-border-strong transition-[scale,background-color] duration-base group-hover/dot:bg-fg-mid forced-colors:border"
                    />
                  </button>
                </li>
              ))}
            </ul>
            {/* a atual: uma pílula mais larga que as outras (não é só a cor que
              muda), na cor do escolhido, a mesma da página atual da Pagination
              e do chip ligado. Passa de 3:1 sobre a página, a seção e o cartão
              em toda marca (par selected no teste de contraste). O embrulho tem
              o tamanho de uma bolinha com a área de toque e anda uma inteira
              (100%) por vez */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 grid w-target translate-x-[calc(var(--dot)*100%)] place-items-center transition-[translate] duration-slow ease-out"
            >
              <span className="forced-colors:border-thick h-2 w-6 rounded-pill bg-control-selected" />
            </span>
          </div>
          <p
            aria-hidden="true"
            className="min-w-16 text-center text-caption text-fg-mid tabular-nums @md:hidden"
          >
            {fill("{n} / {total}", active + 1, total)}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={nextLabel}
            aria-controls={`${id}-track`}
            onClick={() => step(1)}
          >
            <Icon name="chevron-right" size="sm" />
          </Button>
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </div>
  );
}
