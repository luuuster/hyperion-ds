"use client";

import { useEffect } from "react";

/**
 * TEXTO SEM VIÚVA — vai uma vez no layout raiz e cuida de todos os parágrafos.
 *
 * A base do Hyperion usa text-wrap: pretty no texto corrido, que deixa as linhas
 * cheias até o fim. Só que o "pretty" do Chrome evita apenas UMA palavra solta
 * na última linha: "e campanhas." ou "os clientes." continuavam sobrando
 * (Franklin, 2026-11-27: "pare de deixar texto viúva").
 *
 * Como resolve: o jeito dos tipógrafos. Quando a última linha fica curta
 * (menos de 40% da mais larga), as últimas palavras são "coladas" umas nas
 * outras com um espaço que não quebra, uma de cada vez, até a última linha
 * ficar com um tamanho bom. Elas descem juntas; as outras linhas continuam
 * cheias até o fim.
 *
 * Antes era com text-wrap: balance, que iguala todas as linhas. Ficava com as
 * linhas quebrando antes do fim e um vazio à direita, ao lado de parágrafos
 * cheios (Franklin, 2026-11-27, na documentação em inglês), e o Chrome não
 * equilibra blocos com mais de 6 linhas. A cola vale para qualquer tamanho.
 *
 * Só o texto muda (um espaço vira espaço que não quebra): nada de estilo,
 * leitores de tela leem igual. Mede de novo quando a largura muda (outra
 * tela, zoom) e quando o texto muda (troca de idioma, página nova), e sempre
 * volta o texto ao original antes de medir.
 */

// blocos de texto corrido (os títulos já usam "balance" na base)
const SELECTOR = "p, li, dd, dt, figcaption, blockquote, td, th";
// última linha com menos de 40% da mais larga conta como viúva
const SHORT = 0.4;
// no máximo quantos espaços colar (7 palavras): mais que isso, a frase colada
// não caberia numa linha de celular
const MAX_GLUE = 6;
// espaço que não quebra
const NBSP = " ";
// Junção de palavras (U+2060, sem largura): depois de um hífen da frase
// colada, tira dali o ponto de quebra. Sem ela, "e-mail" partia no hífen
// ("Seu nome e e-" / "mail já vêm preenchidos.", conferência de
// 2026-12-02). O hífen que não quebra (U+2011) não serve: as fontes do site
// não têm esse caractere, e o navegador trocava de fonte só para ele.
const WORD_JOINER = "\u2060";

type Line = { bottom: number; left: number; right: number };

/**
 * Tamanho da última linha em relação à mais larga (0 a 1), ou null quando
 * não se aplica: uma linha só, bloco com blocos dentro, flex ou grid.
 */
function lastLineRatio(el: HTMLElement) {
  // bloco com outros blocos dentro: quem decide são os de dentro
  if (el.querySelector(SELECTOR)) return null;
  // em flex ou grid cada pedaço é uma caixa própria, não uma linha de texto
  const display = getComputedStyle(el).display;
  if (display.includes("flex") || display.includes("grid")) return null;
  const range = document.createRange();
  range.selectNodeContents(el);
  const lines: Line[] = [];
  for (const rect of range.getClientRects()) {
    if (!rect.width) continue;
    const line = lines.find((l) => Math.abs(l.bottom - rect.bottom) < 4);
    if (line) {
      line.left = Math.min(line.left, rect.left);
      line.right = Math.max(line.right, rect.right);
    } else {
      lines.push({ bottom: rect.bottom, left: rect.left, right: rect.right });
    }
  }
  if (lines.length < 2) return null;
  lines.sort((a, b) => a.bottom - b.bottom);
  const widest = Math.max(...lines.map((l) => l.right - l.left));
  const last = lines[lines.length - 1];
  return last && widest ? (last.right - last.left) / widest : null;
}

/**
 * A cola passou do ponto? A frase colada ficou maior que a linha (sai do
 * bloco), ou o bloco ficou mais largo do que era antes da cola. A segunda
 * acontece numa célula de tabela: ela cresce para caber a frase colada, a
 * tabela muda, a célula descola para medir de novo e estreita, e o vaivém não
 * tinha fim (conferência de 2026-12-02: 9 páginas da documentação; na do
 * Calendar, a tabela de propriedades às vezes saía do alcance do Tab). A cola
 * nunca muda a largura do bloco.
 */
// 1 px na linha e meio pixel na largura: o navegador arredonda as medidas, e
// sem essa folga um bloco igual pareceria maior
export function gluedTooFar(el: HTMLElement, widthBefore: number) {
  return (
    el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().width > widthBefore + 0.5
  );
}

/** A última linha deste bloco ficou curta? */
export function hasWidow(el: HTMLElement) {
  const ratio = lastLineRatio(el);
  return ratio !== null && ratio < SHORT;
}

// trechos de código e de teclado ficam como estão: quem copiar um comando
// levaria junto o espaço que não quebra, e o comando deixaria de funcionar
const KEEP = "code, kbd, pre, samp";
const skipCode: NodeFilter = {
  acceptNode: (node) =>
    node.parentElement?.closest(KEEP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
};

/** Os espaços de um bloco, na ordem do texto, sem os do fim e sem os de código. */
export function spacesOf(el: HTMLElement) {
  const spaces: { node: Text; index: number }[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, skipCode);
  let lastWord = -1;
  for (let node = walker.nextNode(); node instanceof Text; node = walker.nextNode()) {
    for (let i = 0; i < node.data.length; i++) {
      const char = node.data[i] ?? "";
      if (char === " ") spaces.push({ node, index: i });
      else if (char.trim()) lastWord = spaces.length;
    }
  }
  // espaços depois da última palavra não separam nada
  return spaces.slice(0, lastWord);
}

/**
 * Os hífens de um bloco que vêm depois de `start` (um espaço), na ordem do
 * texto, sem os de código. Sem `start`, todos.
 */
function hyphensAfter(el: HTMLElement, start: { node: Text; index: number } | undefined) {
  const hyphens: { node: Text; index: number }[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, skipCode);
  let inside = !start;
  for (let node = walker.nextNode(); node instanceof Text; node = walker.nextNode()) {
    for (let i = 0; i < node.data.length; i++) {
      if (node === start?.node && i === start.index) inside = true;
      else if (inside && node.data[i] === "-") hyphens.push({ node, index: i });
    }
  }
  return hyphens;
}

/** O texto original e o texto colado de cada pedaço mexido de um bloco. */
export type Glued = Map<Text, { original: string; changed: string }>;

/**
 * Cola as últimas `count` palavras do bloco (partindo do texto original): os
 * espaços entre elas viram espaços que não quebram, e cada hífen da frase
 * colada e da palavra logo antes dela ganha a junção depois. A palavra de
 * antes entra porque a linha de cima termina nela: com a frase "já vêm
 * preenchidos." colada, o navegador partia "e-mail" e deixava "mail" no
 * começo da última linha (medido em 1024 px). Devolve o que mudou, para
 * `unglueWords` desfazer.
 */
export function glueWords(el: HTMLElement, count: number): Glued {
  const spaces = spacesOf(el);
  const glued = spaces.slice(-count);
  // o espaço antes da palavra que vem logo antes da frase colada (sem ele,
  // os hífens contam desde o começo do bloco)
  const from = spaces[spaces.length - count - 2];
  // as trocas de cada pedaço de texto: o espaço é trocado (sai 1 caractere);
  // a junção entra depois do hífen (não sai nada)
  const edits = new Map<Text, { index: number; insert: string; remove: number }[]>();
  const add = (node: Text, edit: { index: number; insert: string; remove: number }) =>
    edits.set(node, [...(edits.get(node) ?? []), edit]);
  for (const { node, index } of glued) add(node, { index, insert: NBSP, remove: 1 });
  for (const { node, index } of hyphensAfter(el, from)) {
    add(node, { index: index + 1, insert: WORD_JOINER, remove: 0 });
  }
  const record: Glued = new Map();
  for (const [node, list] of edits) {
    // do fim para o começo, para uma junção que entra não mudar a posição das
    // outras trocas; na mesma posição, a troca do espaço vem antes
    const ordered = list.toSorted((a, b) => b.index - a.index || b.remove - a.remove);
    let changed = node.data;
    for (const { index, insert, remove } of ordered) {
      changed = changed.slice(0, index) + insert + changed.slice(index + remove);
    }
    record.set(node, { original: node.data, changed });
    node.data = changed;
  }
  return record;
}

/** Volta o texto ao original (se ninguém trocou o texto nesse meio-tempo). */
export function unglueWords(record: Glued) {
  for (const [node, { original, changed }] of record) {
    if (node.data === changed) node.data = original;
  }
}

/**
 * Quem copia leva o texto sem a junção: ela é invisível, e um nome com hífen
 * que estava colado ("hyperion-ds", um endereço) deixaria de funcionar ao ser
 * colado num terminal ou num navegador. Só mexe na cópia quando a seleção
 * tem a junção; o resto copia como sempre. No texto puro, os espaços que não
 * quebram viram espaços comuns, como o próprio Chrome faz na cópia dele: sem
 * isso, "pnpm add hyperion-ds" colado num terminal levaria o espaço que não
 * quebra e o comando falharia.
 */
export function copyWithoutJoiner(event: ClipboardEvent) {
  const selection = document.getSelection();
  if (!event.clipboardData || !selection?.rangeCount) return;
  const text = selection.toString();
  if (!text.includes(WORD_JOINER)) return;
  const copy = document.createElement("div");
  for (let i = 0; i < selection.rangeCount; i++) {
    copy.append(selection.getRangeAt(i).cloneContents());
  }
  event.clipboardData.setData("text/plain", text.replaceAll(WORD_JOINER, "").replaceAll(NBSP, " "));
  event.clipboardData.setData("text/html", copy.innerHTML.replaceAll(WORD_JOINER, ""));
  event.preventDefault();
}

/** O pedaço da estrutura interna do React que a conferência abaixo lê. */
type FiberNode = {
  return: FiberNode | null;
  alternate: FiberNode | null;
  flags: number;
  tag: number;
};
// marcas internas do React: "sendo inserido" (2) e "sendo assumido" (4096)
const PLACEMENT_OR_HYDRATING = 2 | 4096;
// o tipo interno da raiz da página
const HOST_ROOT = 3;

/**
 * O React já "assumiu" este bloco? Na montagem da página (hidratação) o React
 * confere o texto que o servidor mandou; se esta peça colar palavras num
 * trecho que ele ainda não conferiu, ele acusa diferença (erro #418, visto no
 * Safari) e refaz o trecho. Esperar o navegador ficar ocioso não basta: um
 * trecho pode estar esperando o próprio código chegar pela rede.
 *
 * O React não oferece um jeito oficial de perguntar isso. Os sinais usados
 * são internos (os mesmos que as ferramentas do React leem): a chave
 * __reactFiber$… que ele põe em cada elemento que começa a assumir e, a
 * partir dela, a mesma conta que o React faz para saber se um elemento já
 * está montado (getNearestMountedFiber, no react-dom). A chave sozinha
 * enganava: ela também fica num trecho que o React começou a assumir e
 * largou, porque um pedaço dele esperava um pacote de código (next/dynamic)
 * que atrasou. Colar palavras ali levava ao #418, e o React redesenhava o
 * trecho com o foco indo para o topo (auditoria de acessibilidade de
 * 2026-11-30).
 * O uso é à prova de falha: se uma versão nova do React mudar esses nomes,
 * nenhum bloco é colado (o texto fica só com o text-wrap: pretty da base), e
 * o teste de __tests__/text-wrap.test.ts falha para avisar na atualização.
 */
export function hydrated(el: HTMLElement) {
  const key = Object.keys(el).find((name) => name.startsWith("__reactFiber$"));
  if (!key) return false;
  // as: a estrutura interna do React não tem tipo público; FiberNode descreve
  // só os campos lidos aqui
  const fiber = (el as unknown as Record<string, FiberNode | undefined>)[key];
  if (!fiber) return false;
  // sobe pelo trecho novo (sem versão anterior): se algum deles ainda está
  // sendo inserido ou assumido, o bloco não está montado
  let node = fiber;
  for (let next: FiberNode | null = fiber; next && !next.alternate; next = next.return) {
    node = next;
    if (node.flags & PLACEMENT_OR_HYDRATING) return false;
  }
  // e o caminho precisa chegar à raiz da página (um elemento já tirado dela não chega)
  while (node.return) node = node.return;
  return node.tag === HOST_ROOT;
}

// quanto esperar por um trecho que o React ainda não assumiu, e quantas vezes
const RETRY_MS = 400;
const MAX_RETRIES = 25;
// Quanto cada quadro trabalha, no máximo; o resto fica para o quadro seguinte.
// Medido em 2026-11-28: na página Acessibilidade da documentação (266 blocos),
// num celular lento simulado (processador 4 vezes mais lento), medir tudo de
// uma vez ao mudar a largura levava 93 ms e travava a página (o limite é 50).
const FRAME_BUDGET_MS = 8;

/** Começa a cuidar dos parágrafos; devolve a função que para. */
function start() {
  const pending = new Set<HTMLElement>();
  const widths = new WeakMap<Element, number>();
  const watched = new WeakSet<Element>();
  // texto original e texto colado de cada pedaço mexido, por bloco
  const glued = new WeakMap<HTMLElement, Glued>();
  let frame = 0;
  const retries = new WeakMap<HTMLElement, number>();
  const timers = new Set<number>();

  /** Volta o texto ao original (se o React não trocou o texto nesse meio-tempo). */
  const restore = (el: HTMLElement) => {
    const record = glued.get(el);
    if (record) unglueWords(record);
    glued.delete(el);
  };

  /** Cola uma palavra de cada vez até a última linha ficar boa. */
  const fixWidow = (el: HTMLElement) => {
    if (!hasWidow(el)) return;
    const width = el.getBoundingClientRect().width;
    for (let count = 1; count <= MAX_GLUE; count++) {
      glue(el, count);
      // a frase colada ficou maior que a linha ou alargou o bloco: volta um passo e para
      if (gluedTooFar(el, width)) {
        glue(el, count - 1);
        return;
      }
      const ratio = lastLineRatio(el);
      if (ratio === null || ratio >= SHORT) return;
    }
  };

  /** Cola os últimos `count` espaços do bloco (partindo do texto original). */
  const glue = (el: HTMLElement, count: number) => {
    restore(el);
    if (count) glued.set(el, glueWords(el, count));
  };

  const run = () => {
    frame = 0;
    const all = [...pending].filter((el) => el.isConnected);
    pending.clear();
    // trechos que o React ainda não assumiu esperam e tentam de novo
    const els = all.filter((el) => hydrated(el));
    for (const el of all) {
      if (els.includes(el)) continue;
      const tries = (retries.get(el) ?? 0) + 1;
      if (tries > MAX_RETRIES) continue;
      retries.set(el, tries);
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        queue(el);
      }, RETRY_MS);
      timers.add(timer);
    }
    // cada bloco volta ao original antes de medir, para ver a quebra natural
    const started = performance.now();
    for (const [index, el] of els.entries()) {
      if (performance.now() - started > FRAME_BUDGET_MS) {
        for (const rest of els.slice(index)) queue(rest);
        break;
      }
      restore(el);
      fixWidow(el);
    }
    // as trocas de texto feitas aqui não voltam para o observador
    mutations.takeRecords();
  };
  const queue = (el: HTMLElement) => {
    pending.add(el);
    if (!frame) frame = requestAnimationFrame(run);
  };

  // a quebra das linhas depende da largura
  const resize = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const width = Math.round(entry.contentRect.width);
      if (widths.get(entry.target) === width) continue;
      widths.set(entry.target, width);
      if (entry.target instanceof HTMLElement) queue(entry.target);
    }
  });
  const watch = (root: ParentNode) => {
    const found = root instanceof HTMLElement && root.matches(SELECTOR) ? [root] : [];
    for (const el of [...found, ...root.querySelectorAll<HTMLElement>(SELECTOR)]) {
      if (watched.has(el)) {
        queue(el);
        continue;
      }
      watched.add(el);
      resize.observe(el);
    }
  };

  // texto novo ou trocado (outra página, outro idioma, conteúdo que abre)
  const mutations = new MutationObserver((records) => {
    for (const record of records) {
      const node = record.target;
      const host = node instanceof Element ? node : node.parentElement;
      const block = host?.closest<HTMLElement>(SELECTOR);
      if (block) queue(block);
      for (const added of record.addedNodes) {
        if (added instanceof HTMLElement) watch(added);
      }
    }
  });
  watch(document.body);
  mutations.observe(document.body, { childList: true, subtree: true, characterData: true });
  document.addEventListener("copy", copyWithoutJoiner);

  return () => {
    resize.disconnect();
    mutations.disconnect();
    document.removeEventListener("copy", copyWithoutJoiner);
    if (frame) cancelAnimationFrame(frame);
    for (const timer of timers) window.clearTimeout(timer);
  };
}

export function TextWrap() {
  useEffect(() => {
    // Só depois que a página carregou e o navegador ficou ocioso: partes da
    // página ainda podem estar sendo montadas pelo React (hidratação), e um
    // texto trocado antes disso faz o React reclamar que o HTML não bate.
    let stop: (() => void) | undefined;
    let idle = 0;
    let timer = 0;
    const go = () => {
      stop = start();
    };
    const begin = () => {
      // o Safari antigo não tem requestIdleCallback: espera um pouco e começa
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(go, { timeout: 3000 });
      } else {
        timer = window.setTimeout(go, 300);
      }
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    return () => {
      window.removeEventListener("load", begin);
      if (idle) window.cancelIdleCallback(idle);
      if (timer) window.clearTimeout(timer);
      stop?.();
    };
  }, []);
  return null;
}
