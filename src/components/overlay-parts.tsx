import { Dialog as Base } from "@base-ui/react/dialog";
import { cva } from "class-variance-authority";
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { overlayInsetPx, overlayOffsetPx } from "../tokens/components.ts";
import { overlayBackdropVariants } from "./dialog-styles.ts";

/**
 * PEÇAS DO QUE ABRE POR CIMA DA PÁGINA, escritas uma vez só.
 *
 * - popupVariants e listItemVariants: a janela flutuante e o item da lista do
 *   Select, do Autocomplete e do Menu. Cada componente acrescenta só o que é
 *   dele (largura, altura máxima, ícone de "escolhido").
 * - tooltipVariants: o balão do Tooltip e do InfoTip.
 * - overlayOffset e overlayCollisionPadding: as distâncias de todo flutuante.
 * - inAreaPortal, inAreaFloating e useAreaCollisionPadding: o que muda quando
 *   ele abre numa área (`container`).
 * - OverlayBackdrop, OverlayTitle e OverlayDescription: o fundo escuro e o
 *   título da janela (Dialog) e da gaveta (Drawer).
 */

/**
 * A distância (em px) do que flutua até quem o abriu, e o mínimo até a borda
 * da tela, iguais em todo flutuante: menu, lista, dica, seletor. Vêm da fonte
 * única (tokens overlay-offset e overlay-inset); a borda é a mesma da janela e
 * do aviso (antes, 12 px aqui contra 16 lá).
 */
export const overlayOffset = overlayOffsetPx;
export const overlayCollisionPadding = overlayInsetPx;

/**
 * A camada que o Portal cria dentro de uma área (`container`), no Menu, no
 * Select, no Autocomplete, no Tooltip, no InfoTip e no ColorField. Ela cobre a área toda,
 * fica no nível de quem flutua (z-overlay), deixa o clique passar para a tela
 * (pointer-events-none; o que flutua volta a receber com `inAreaFloating`) e é
 * a referência da posição desde o primeiro quadro (contain-layout). Sem ela, a
 * Base UI calculava a primeira posição a partir da página, e a lista do Select
 * e o seletor do ColorField faziam a página pular ao abrir (achado no Chrome
 * em 2026-12-09).
 */
export const inAreaPortal = "pointer-events-none absolute inset-0 z-overlay contain-layout";
export const inAreaFloating = "pointer-events-auto";

type CollisionPadding = { top: number; right: number; bottom: number; left: number };

/**
 * O que se vê de uma área: o pedaço da janela que a página deixa livre (do
 * fim do cabeçalho fixo, o `scroll-padding-top` do `<html>`, ao começo do que
 * fica fixo embaixo, como um botão flutuante, o `scroll-padding-bottom`) e as
 * bordas de quem corta o conteúdo (overflow) da área para cima. Sem ninguém
 * cortando, ou sem área (`null`, a lista aberta direto na página), as bordas
 * ficam no infinito (só a janela limita).
 */
function visibleEdges(area: HTMLElement | null, view: Window) {
  const page = view.getComputedStyle(view.document.documentElement);
  const header = Number.parseFloat(page.scrollPaddingTop) || 0;
  const footer = view.innerHeight - (Number.parseFloat(page.scrollPaddingBottom) || 0);
  let clipTop = Number.NEGATIVE_INFINITY;
  let clipBottom = Number.POSITIVE_INFINITY;
  for (let el: HTMLElement | null = area; el; el = el.parentElement) {
    if (cutsForTheWindow(el, view)) continue;
    // só o corte de cima e de baixo (overflow-y): quem corta só dos lados não
    // esconde nada em cima nem embaixo
    if (view.getComputedStyle(el).overflowY !== "visible") {
      const box = el.getBoundingClientRect();
      clipTop = Math.max(clipTop, box.top);
      clipBottom = Math.min(clipBottom, box.bottom);
    }
  }
  return { header, footer, clipTop, clipBottom };
}

/**
 * Se o overflow do elemento vale para a janela, e não para a caixa dele: é o
 * caso do `<html>`, e do `<body>` quando o `<html>` não tem overflow próprio
 * (a regra do CSS que a Base UI também segue para travar a rolagem). Quem
 * corta, aí, é a janela, que a conta já conhece. Contar a caixa errava: com
 * a rolagem travada, o `<html>` ganha `overflow: hidden`, e num app com
 * `<html class="h-full">` (o layout do create-next-app) a caixa dele tem a
 * altura da janela e sobe com a página. Com a página rolada, ela ficava toda
 * acima da tela, e o Select e o Menu abertos perto do topo rolavam a página
 * até 85 px (QA-06, 10/12/2026).
 */
function cutsForTheWindow(el: HTMLElement, view: Window) {
  const { documentElement: html, body } = view.document;
  if (el === html) return true;
  if (el !== body) return false;
  const style = view.getComputedStyle(html);
  return !/auto|scroll|overlay|hidden|clip/.test(`${style.overflowX} ${style.overflowY}`);
}

/**
 * Se rolar a página leva o controle junto. Dentro de uma janela (Dialog), de
 * uma gaveta (Drawer) ou de algo preso na tela (`position: fixed` ou
 * `sticky`, como uma barra), o controle fica parado: rolar a página só
 * mexia no que está atrás do fundo escuro, e a lista não ganhava espaço
 * nenhum. Ao fechar a janela, a pessoa estava noutro ponto da página
 * (auditoria de 2026-12-09, erro 4).
 */
function movesWithPage(target: Element, view: Window) {
  for (let el: Element | null = target; el; el = el.parentElement) {
    // a janela, a gaveta e o seletor do ColorField (o mesmo sinal do
    // lib/inert-outside.ts)
    if (el.hasAttribute("data-ds-modal")) return false;
    const { position } = view.getComputedStyle(el);
    if (position === "fixed" || position === "sticky") return false;
  }
  return true;
}

/**
 * ABRIR ESPAÇO PARA UM PAINEL, numa área ou na página (a `area` é o
 * `<html>`). Só o seletor do ColorField usa: é um painel com o foco lá dentro,
 * e não uma lista que rola por dentro. Com o controle logo abaixo do
 * cabeçalho e perto da borda da moldura, ele abria quase todo escondido, com
 * o foco na parte escondida (auditoria de acessibilidade de 2026-12-09, WCAG
 * 2.4.11 e 2.4.7); numa janela baixa (320 x 256, zoom de 400%), passava da
 * tela (WCAG 1.4.10).
 *
 * AS LISTAS NÃO ROLAM A PÁGINA PARA CABER (o Select, o Autocomplete e o
 * Menu, veja `useAreaCollisionPadding`). A Base UI já faz o que elas
 * precisam: a lista abre do lado com mais espaço, em cima ou embaixo, encolhe
 * até a borda (a `--available-height`) e rola por dentro, com o piso de
 * altura de `listMaxHeight`. Na pesquisa de design systems (receita R-001),
 * nenhum dos sistemas olhados rola a página para abrir uma lista. Rolar fazia
 * a página pular de 160 a 360 px num notebook (1366 x 768) e, dentro de uma
 * janela ou gaveta, mexia na página atrás do fundo escuro (auditoria de
 * 2026-12-09, erros 4 e 5). A única exceção é quando nem o piso cabe: veja
 * `showFloor`.
 *
 * Quando rola, é sem animação e antes da primeira posição (aberto com o mouse,
 * logo depois de soltar: veja `useAreaCollisionPadding`), para onde o
 * controle tem mais espaço: no topo, no meio ou no pé do pedaço livre da
 * janela (numa janela baixa, como com zoom de 400%, o meio deixava pouco dos
 * dois lados). Dentro de uma janela, de uma gaveta ou de uma barra fixa, não
 * rola: veja `movesWithPage`.
 *
 * Só a página rola (window.scrollBy), a conta inteira: a área desce junto com
 * o controle. O scrollIntoView rolaria também quem rola por dentro (a própria
 * área, se ela rola), e o controle pararia noutro lugar.
 */
function makeRoom(positioner: Element, area: HTMLElement, target: Element, view: Window) {
  if (!movesWithPage(target, view)) return;
  // a altura inteira do painel: o filho mais alto do Positioner (com a
  // armadilha de foco, o primeiro é uma guarda de foco de 1 px)
  const needed = Math.max(0, ...Array.from(positioner.children, (child) => child.scrollHeight));
  const { header, footer, clipTop, clipBottom } = visibleEdges(area, view);
  const anchorBox = target.getBoundingClientRect();
  // o espaço do lado com mais folga, com a página rolada até o controle
  // descer `shift` px (a moldura desce junto; a janela e o que é fixo, não)
  const roomWith = (shift: number) => {
    const top = Math.max(header, clipTop + shift);
    const bottom = Math.min(footer, clipBottom + shift);
    const above = anchorBox.top + shift - top;
    const below = bottom - (anchorBox.bottom + shift);
    return Math.max(above, below) - overlayOffset - overlayCollisionPadding;
  };
  // onde o controle pode parar, no pedaço livre da janela (já sem o cabeçalho e
  // o que é fixo no pé): o meio, se o painel cabe inteiro ali; se não, o topo
  // ou o pé, se ele cabe; se em nenhum, o lugar com mais espaço
  const shifts = [
    (header + footer - anchorBox.top - anchorBox.bottom) / 2,
    header - anchorBox.top,
    footer - anchorBox.bottom,
  ];
  const places = shifts.map((shift) => ({ shift, room: roomWith(shift) }));
  const best =
    places.find((place) => place.room >= needed) ??
    places.reduce((most, place) => (place.room > most.room ? place : most));
  // rola se agora o painel não cabe, e se o melhor lugar dá mais espaço; a
  // folga a mais evita rolar a página por poucos px
  const now = roomWith(0);
  if (now < needed && now + overlayCollisionPadding < best.room) {
    view.scrollBy({ top: -best.shift, behavior: "instant" });
  }
}

/**
 * O PISO À VISTA, nas listas. A lista não rola a página para caber inteira:
 * ela vira, encolhe e rola por dentro (veja `makeRoom`). Mas há um caso em que
 * nem o piso (uma opção e um respiro, `listMaxHeight`) cabe em lado nenhum: o
 * controle numa área que a borda da janela ou o cabeçalho fixo cortam quase
 * toda, ou numa janela muito baixa (320 x 256, zoom de 400%). Aí a lista
 * abria quase toda escondida, e no Menu o item com o foco ficava atrás da
 * borda (achado no Chrome em 2026-12-09, numa moldura de celular encostada no
 * pé da janela; WCAG 2.4.11).
 *
 * Nesse caso só, a página rola o mínimo para o piso aparecer, do lado que
 * pede menos, como o navegador faz quando leva o foco a algo escondido. São
 * poucas dezenas de px, e não os 160 a 360 px de abrir espaço para a lista
 * inteira. Dentro de uma janela, de uma gaveta ou de uma barra fixa, não
 * rola: veja `movesWithPage`.
 */
function showFloor(positioner: Element, area: HTMLElement, target: Element, view: Window) {
  if (!movesWithPage(target, view)) return;
  // o piso da lista ou a lista inteira, se ela for mais baixa (uma opção só,
  // ou o "nenhum resultado" do Autocomplete). As guardas de foco do Menu têm
  // 1 px e não mudam a conta
  const floor = listFloor(view);
  const tallest = Math.max(0, ...Array.from(positioner.children, (child) => child.scrollHeight));
  const need = Math.min(tallest, floor) + overlayOffset + overlayCollisionPadding;
  const { header, footer, clipTop, clipBottom } = visibleEdges(area, view);
  const box = target.getBoundingClientRect();
  // quem tem de continuar à vista: quem abriu a lista. Quase sempre é a
  // própria âncora; no Menu que sai do cartão inteiro, é o botão do
  // MenuTrigger, e o cartão pode passar da borda (o exemplo da documentação
  // em 320 x 256: o cartão e o piso juntos não cabem na janela)
  const opener = (controllerOf(positioner) ?? target).getBoundingClientRect();
  // o espaço em cima e embaixo com a página rolada até a âncora descer
  // `shift` px: o corte da área desce junto, a janela e o cabeçalho não
  const above = (shift: number) => Math.min(box.top + shift - header, box.top - clipTop);
  const below = (shift: number) => Math.min(footer - box.bottom - shift, clipBottom - box.bottom);
  if (above(0) >= need || below(0) >= need) return;
  // o menor passo que dá o piso de um lado, com quem abriu ainda à vista
  const shifts = [
    Math.ceil(need - (box.top - header)),
    Math.floor(footer - box.bottom - need),
  ].filter(
    (shift) =>
      (above(shift) >= need || below(shift) >= need) &&
      opener.top + shift >= header &&
      opener.bottom + shift <= footer,
  );
  if (shifts.length === 0) return;
  const shift = shifts.reduce((least, next) => (Math.abs(next) < Math.abs(least) ? next : least));
  view.scrollBy({ top: -shift, behavior: "instant" });
}

/**
 * O piso da lista em px, o mesmo de `listMaxHeight`: a área de toque
 * (`--ds-target-min`) mais o respiro `--spacing(4)` do Tailwind, que é 4 vezes
 * o `--ds-space`. Ler o `--ds-space` mantém as duas contas juntas quando um
 * tema troca a escala. O navegador devolve a variável como foi escrita
 * ("2.75rem"), então a conta passa pelo tamanho da fonte do `<html>`, que muda
 * quando a pessoa aumenta a letra do navegador.
 */
function listFloor(view: Window) {
  const style = view.getComputedStyle(view.document.documentElement);
  const rem = Number.parseFloat(style.fontSize) || 16;
  const px = (name: string, fallback: number) => {
    const raw = style.getPropertyValue(name).trim();
    const size = Number.parseFloat(raw);
    if (Number.isNaN(size)) return fallback;
    return raw.endsWith("rem") ? size * rem : size;
  };
  // sem a folha de estilos (num teste, por exemplo): 0 de toque e 0.25rem de passo
  return px("--ds-target-min", 0) + 4 * px("--ds-space", rem / 4);
}

/**
 * Quem abriu a lista: o elemento com `aria-controls` apontando para a lista
 * ou para algo dentro dela. É o caminho do Menu, que não tem o botão à mão
 * (ele fica no `MenuTrigger` de quem usa); a Base UI já põe o `aria-controls`
 * no MenuTrigger quando o menu aparece. No Select e no Autocomplete ele só
 * chega num desenho seguinte, tarde demais: eles passam o próprio controle
 * como `anchor`. Com um `anchor` maior que o botão (o cartão inteiro), é por
 * aqui que o `showFloor` acha o botão, que tem de continuar à vista.
 */
function controllerOf(positioner: Element) {
  const doc = positioner.ownerDocument;
  for (const el of doc.querySelectorAll("[aria-controls]")) {
    // o aria-controls pode trazer mais de um id, separados por espaço
    const ids = (el.getAttribute("aria-controls") ?? "").split(/\s+/);
    const controls = ids.some((id) => {
      const controlled = id ? doc.getElementById(id) : null;
      return controlled !== null && positioner.contains(controlled);
    });
    if (controls) return el;
  }
  return null;
}

/**
 * O elemento do `anchor` da Base UI (um elemento, um ref ou uma função que
 * devolve um deles), quando ele é um elemento da página. O Menu aberto por um
 * ícone que se segura, sem MenuTrigger, não tem `aria-controls`: a âncora é
 * quem abriu.
 */
function anchorElement(anchor: unknown): Element | null {
  const value: unknown = typeof anchor === "function" ? anchor() : anchor;
  const el = value && typeof value === "object" && "current" in value ? value.current : value;
  return el instanceof Element ? el : null;
}

/**
 * O que abre: `"list"` (o Select, o Autocomplete e o Menu), que só rola a
 * página quando nem o piso da lista cabe (veja `showFloor`), ou o ref do
 * controle de onde sai um painel (o ColorField), para abrir espaço para ele.
 */
type Opens = "list" | RefObject<Element | null>;

/**
 * A folga até a borda de quem flutua (o `collisionPadding` do Positioner), com
 * o cabeçalho fixo da página descontado.
 *
 * A Base UI só conhece a borda da janela e a da área. Então a borda de cima
 * passa a ser o fim do cabeçalho, que a página declara no `scroll-padding-top`
 * do `<html>` (a mesma medida que o smooth-scroll desconta). Numa área, o que
 * flutua fica no nível dela (`isolate`), por baixo do cabeçalho: sem isso, com
 * a área encostada no cabeçalho, a lista do Autocomplete abria por baixo dele
 * e a opção destacada sumia (auditoria de acessibilidade de 2026-12-09, WCAG
 * 2.4.11). Uma lista aberta direto na página fica por cima do cabeçalho
 * (z-overlay), mas também não pode entrar nessa faixa: ao abrir pelo teclado,
 * a Base UI leva a opção destacada à vista com `scrollIntoView`, e o navegador
 * rolava a página para tirar a opção de baixo do `scroll-padding-top` (achado
 * no Chrome em 2026-12-09, com a lista virada para cima num notebook de
 * 1366 x 768). Dentro de uma janela ou gaveta, quem rolava era a página atrás
 * do fundo escuro. O Tooltip e o InfoTip, sem área, ficam com a folga de
 * sempre: nada dentro deles recebe foco.
 *
 * O mesmo embaixo: o que a página deixa fixo no pé (um botão flutuante, no
 * celular) ela declara no `scroll-padding-bottom`, e a lista que abre para
 * baixo não fica por baixo dele.
 *
 * Devolve a folga e o ref do Positioner: enquanto ele está aberto, a folga
 * acompanha a rolagem e o tamanho da janela (fechado, o Select fica montado,
 * e só mede ao montar). `opens` diz o que abre: `"list"` (o Select, o
 * Autocomplete e o Menu) vira, encolhe e rola por dentro, e só rola a página
 * quando nem o piso cabe (veja `showFloor`); o ref do controle de um painel
 * (o ColorField) também abre espaço para ele ao abrir, com ou sem área: veja
 * `makeRoom`. Sem área e sem `opens` (o Tooltip, o InfoTip), não há ref.
 * `anchor` é de onde a lista sai: o botão do Select, o campo do Autocomplete
 * ou o `anchor` do Positioner do Menu (aberto por um ícone, sem MenuTrigger).
 * Sem ele, vale quem tem o `aria-controls` da lista.
 *
 * Aberto com o botão do mouse ainda apertado (o Select e o Menu abrem no
 * apertar), a página fica parada até soltar, também quando quem a rola é o
 * foco que a Base UI leva a um item: o botão saía de baixo do ponteiro, e
 * soltar noutro lugar fechava a lista ou escolhia o item que tinha ficado ali
 * (achado com um clique de verdade no Chrome, em 2026-12-09, e na revisão do
 * QA, QA-02). O painel só abre espaço depois de soltar, pelo mesmo motivo.
 */
export function useAreaCollisionPadding(
  container: RefObject<HTMLElement | null> | undefined,
  opens?: Opens,
  anchor?: unknown,
) {
  const [top, setTop] = useState(overlayCollisionPadding);
  const [bottom, setBottom] = useState(overlayCollisionPadding);
  // a âncora mais recente, sem refazer o ref do Positioner a cada desenho (uma
  // função escrita direto no JSX é nova a cada vez)
  const anchorRef = useRef(anchor);
  useEffect(() => {
    anchorRef.current = anchor;
  });
  // o botão principal do mouse, o dedo ou a caneta, apertado agora em qualquer
  // lugar da página. Ouve desde antes de abrir: o Menu só cria o Positioner ao
  // abrir. Só com `opens`: o Tooltip e o InfoTip não abrem no apertar
  const pressed = useRef(false);
  const holdsPage = opens !== undefined;
  useEffect(() => {
    if (!holdsPage) return;
    const view = container?.current?.ownerDocument.defaultView ?? window;
    // o botão direito não conta: o menu do sistema abre no apertar e o soltar
    // pode nem chegar, e a marca ficaria presa até o próximo clique
    const press = (event: PointerEvent) => {
      pressed.current = event.button === 0;
    };
    const release = () => {
      pressed.current = false;
    };
    // o soltar pode não chegar: o botão solto fora da janela (ao arrastar
    // para outro programa) ou a janela que perde o foco. Sem isso, a marca
    // ficava presa, e o painel aberto depois pelo teclado esperava um soltar
    // que não vinha. Uma tecla também libera: quem abre pelo teclado não está
    // com o botão apertado
    view.addEventListener("pointerdown", press, { capture: true });
    view.addEventListener("pointerup", release, { capture: true });
    view.addEventListener("pointercancel", release, { capture: true });
    view.addEventListener("keydown", release, { capture: true });
    view.addEventListener("blur", release);
    return () => {
      view.removeEventListener("pointerdown", press, { capture: true });
      view.removeEventListener("pointerup", release, { capture: true });
      view.removeEventListener("pointercancel", release, { capture: true });
      view.removeEventListener("keydown", release, { capture: true });
      view.removeEventListener("blur", release);
    };
  }, [container, holdsPage]);
  const positionerRef = useCallback(
    (node: HTMLElement | null) => {
      // fora de uma área, quem rola é a própria página
      const area = container ? container.current : node?.ownerDocument.documentElement;
      const view = node?.ownerDocument.defaultView;
      if (!node || !area || !view) return;
      const measure = () => {
        // sem área, só a janela limita
        const edges = visibleEdges(container ? area : null, view);
        const { header, footer, clipTop, clipBottom } = edges;
        // as bordas que a Base UI enxerga são as da janela ou as de quem corta
        // a área, as mais de dentro; o cabeçalho e o que é fixo no pé cobrem
        // o que passa delas
        const inset = overlayCollisionPadding;
        setTop(Math.max(header - Math.max(clipTop, 0), 0) + inset);
        setBottom(Math.max(Math.min(clipBottom, view.innerHeight) - footer, 0) + inset);
      };
      // fechado, o Select fica montado e não mede nada a cada rolagem
      const update = () => {
        if (node.hasAttribute("data-open")) measure();
      };
      // o painel abre espaço para ele inteiro; a lista, só para o piso, e só
      // quando nem ele cabe de lado nenhum
      const roomFor = () => {
        if (opens === "list") {
          const target = anchorElement(anchorRef.current) ?? controllerOf(node);
          if (target) showFloor(node, area, target, view);
        } else if (opens?.current) makeRoom(node, area, opens.current, view);
      };
      // aberto com o botão apertado: espera soltar e a Base UI tratar o soltar
      // e o clique (o setTimeout), e só abre espaço se o painel seguiu aberto.
      // Até lá, a página fica onde estava (`held`): num toque de leitor de
      // tela (ou com eventos de script), a Base UI leva o foco a um item ao
      // abrir, e o navegador rolava a página até ele com o botão apertado
      let waitingRelease = false;
      let held: { left: number; top: number } | null = null;
      let timer = 0;
      const hold = () => {
        if (held && (view.scrollX !== held.left || view.scrollY !== held.top)) {
          view.scrollTo({ ...held, behavior: "instant" });
        }
      };
      const onRelease = () => {
        if (!waitingRelease) return;
        waitingRelease = false;
        timer = view.setTimeout(() => {
          hold();
          held = null;
          if (!node.hasAttribute("data-open")) return;
          roomFor();
          update();
        });
      };
      const onScroll = () => {
        hold();
        update();
      };
      // ao abrir (o Select, por exemplo, fica montado e fechado depois do
      // primeiro foco): o atributo data-open da Base UI diz quando. Primeiro
      // abre espaço, depois mede, já com a página no lugar
      let wasOpen = false;
      const onOpenChange = () => {
        const open = node.hasAttribute("data-open");
        if (open && !wasOpen) {
          if (pressed.current) {
            waitingRelease = true;
            held = { left: view.scrollX, top: view.scrollY };
          } else roomFor();
        }
        if (!open) {
          waitingRelease = false;
          held = null;
        }
        wasOpen = open;
        update();
      };
      const watch = new view.MutationObserver(onOpenChange);
      watch.observe(node, { attributes: true, attributeFilter: ["data-open"] });
      // uma medida já ao montar: a primeira posição da lista sai sem o
      // cabeçalho, antes do primeiro quadro aberto
      measure();
      onOpenChange();
      view.addEventListener("scroll", onScroll, { capture: true, passive: true });
      view.addEventListener("resize", update);
      view.addEventListener("pointerup", onRelease, { capture: true });
      view.addEventListener("pointercancel", onRelease, { capture: true });
      return () => {
        watch.disconnect();
        view.clearTimeout(timer);
        view.removeEventListener("scroll", onScroll, { capture: true });
        view.removeEventListener("resize", update);
        view.removeEventListener("pointerup", onRelease, { capture: true });
        view.removeEventListener("pointercancel", onRelease, { capture: true });
      };
    },
    // o ref do controle e o "list" são os mesmos a cada desenho: o ref do
    // Positioner não é refeito com o painel aberto (abriria espaço de novo)
    [container, opens],
  );
  // o mesmo objeto enquanto a folga não muda (quem recebe compara os valores;
  // o useMemo só evita um objeto novo a cada desenho)
  const measures = container !== undefined || holdsPage;
  const collisionPadding = useMemo<CollisionPadding | number>(() => {
    const inset = overlayCollisionPadding;
    return measures ? { top, right: inset, bottom, left: inset } : inset;
  }, [measures, top, bottom]);
  return { collisionPadding, positionerRef: measures ? positionerRef : undefined };
}

/*
 * O PISO DA ALTURA: o que abre ocupa o espaço que sobra até a borda, mas nunca
 * menos que uma área de toque e um respiro (--ds-target-min mais 16 px). Sem o
 * piso, numa janela de 320 x 256 (zoom de 400%) com o controle perto da borda,
 * o menu ficava com 20 px e o item focado sumia no corte (auditoria de
 * acessibilidade de 2026-12-09, WCAG 1.4.10, 2.5.8 e 2.4.11); sem espaço
 * nenhum, a Base UI manda uma altura negativa e o max-height virava "none".
 * Numa janela comum, o lado com mais espaço sempre tem o piso: a Base UI abre
 * a lista desse lado. O piso só passa da borda quando o controle quase não
 * deixa espaço nenhum (numa área espremida contra o cabeçalho, por exemplo);
 * o painel, então, rola a página até caber inteiro (`makeRoom`), e a lista
 * rola só o que falta para o piso (`showFloor`). O Tailwind só lê classes
 * escritas inteiras, por isso o piso se repete nas duas classes abaixo.
 */

/** A altura máxima de um painel que rola por dentro, como o seletor do ColorField. */
export const panelMaxHeight =
  "max-h-[max(var(--available-height),calc(var(--ds-target-min)+--spacing(4)))]";

/**
 * A da lista: a do tema (`--ds-list-max-height`) ou a do painel, o que for
 * menor. A Base UI mede a lista já com esse limite para escolher o lado: uma
 * lista mais baixa cabe embaixo mais vezes e vira para cima menos.
 */
export const listMaxHeight =
  "max-h-[min(var(--ds-list-max-height),max(var(--available-height),calc(var(--ds-target-min)+--spacing(4))))]";

/**
 * O balão da dica (Tooltip e InfoTip, o mesmo desenho): cores invertidas, que
 * se destacam de qualquer fundo nos dois modos, e a entrada que cresce e
 * aparece. A largura máxima é a de cada um (tokens tooltip-width e
 * info-tip-width), e nunca passa do espaço que sobra até a borda (a
 * `--available-width` da Base UI), na página ou numa área: antes, esse
 * limite só valia numa área, e numa janela estreita (320 px, zoom de 400%) o
 * balão podia passar da borda (WCAG 1.4.10). A sombra é a das camadas
 * (token overlay-shadow), a mesma do menu, da lista e da janela: o Tooltip e
 * o InfoTip estão no grupo delas, e trocar o token muda todas juntas.
 */
export const tooltipVariants = cva(
  [
    "origin-(--transform-origin) rounded-tooltip bg-tooltip px-3 py-2 text-label-sm text-tooltip-fg shadow-overlay",
    "transition-[opacity,scale] duration-fast ease-out",
    "data-ending-style:scale-pop data-starting-style:scale-pop data-ending-style:opacity-0 data-starting-style:opacity-0",
  ],
  {
    variants: {
      width: {
        /** A dica de um controle (Tooltip): uma frase curta. */
        tooltip: "max-w-[min(var(--ds-tooltip-width),var(--available-width))]",
        /** A explicação do InfoTip: até duas frases, numa coluna mais estreita. */
        "info-tip": "max-w-[min(var(--ds-info-tip-width),var(--available-width))]",
      },
    },
    defaultVariants: { width: "tooltip" },
  },
);

/** A janela flutuante: superfície, borda, sombra e a entrada que cresce e aparece. */
export const popupVariants = cva([
  "origin-(--transform-origin) rounded-popover border border-overlay-border bg-overlay p-1.5 text-fg-strong shadow-overlay",
  // Só opacidade e escala animam; para quem pediu menos movimento a troca é imediata
  "transition-[opacity,scale] duration-fast ease-out",
  "data-ending-style:scale-pop data-starting-style:scale-pop data-ending-style:opacity-0 data-starting-style:opacity-0",
]);

/** Um item da lista: 44 px de altura e o destaque de quem está sob o mouse ou as setas. */
export const listItemVariants = cva([
  // outline-none, e não outline-hidden: no alto contraste do Windows, o
  // outline-hidden desenha um contorno em TODOS os itens, e a lista vira uma
  // pilha de caixas (visto no Chrome em 09/12/2026, receita R-026). O item em
  // destaque continua com o sinal dele: a cor de seleção e o anel abaixo.
  "flex min-h-target cursor-default items-center rounded-md px-3 text-body-md text-fg-strong outline-none select-none",
  // "highlighted" = item sob o mouse ou escolhido pelas setas do teclado.
  // Fundo E contorno: a cor não é o único sinal.
  // o fundo é um tom bem clarinho da cor do contorno (border-focus), para os dois
  // combinarem em toda marca (pedido do Franklin, 2026-11-28)
  "data-highlighted:bg-list-item-highlight data-highlighted:focus-ring-on-inset",
  // alto contraste do sistema: o item em destaque usa a cor de seleção, e o
  // anel por dentro dele, a cor do texto da seleção (a única que contrasta)
  "data-highlighted:forced-selected data-highlighted:forced-ring-on-selected",
  // pressionado: o mesmo tom, um pouco mais forte, confirma o toque
  "data-highlighted:active:bg-list-item-pressed",
  "data-disabled:opacity-disabled data-disabled:pointer-events-none",
]);

/**
 * Fundo escuro atrás da janela ou da gaveta. Cobre a tela inteira (fixed) ou,
 * com `contained`, só a área onde a camada abriu (o `container` da janela e
 * da gaveta, como a tela de um celular desenhada na página). As classes são
 * as do overlayBackdropVariants, exportado para quem monta com a Base UI.
 */
export function OverlayBackdrop({ contained = false }: { contained?: boolean | undefined }) {
  return (
    <Base.Backdrop
      // a roda do mouse em cima do fundo escuro também não rola a página de
      // trás (a rolagem suave do site ignoraria a trava da janela)
      data-lenis-prevent
      className={overlayBackdropVariants({ contained })}
    />
  );
}

/** Título da janela ou da gaveta (lido pelo leitor de tela como o nome dela). */
export function OverlayTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <Base.Title id={id} className="font-display text-heading-md text-fg-strong">
      {children}
    </Base.Title>
  );
}

/** Frase de apoio embaixo do título. */
export function OverlayDescription({ children }: { children: ReactNode }) {
  return <Base.Description className="text-body-md text-fg-mid">{children}</Base.Description>;
}
