"use client";

import { useEffect } from "react";

/**
 * O QUE UMA CAMADA ESCONDEU DO LEITOR DE TELA SAI TAMBÉM DO TAB E DO CLIQUE
 * Quando uma camada abre (janela, gaveta, menu, lista, seletor), a Base UI
 * faz duas coisas diferentes com o resto da página:
 *   - marca tudo o que fica fora da camada com `data-base-ui-inert`, seja ela
 *     modal ou não. No Autocomplete, o próprio campo de digitação fica fora da
 *     lista e recebe a marca;
 *   - esconde dos leitores de tela (aria-hidden) só quando a camada é modal:
 *     na Base UI 1.9, a janela (Dialog), a gaveta (Drawer), o seletor do campo
 *     de cor (ColorField) e a lista do Autocomplete. O Menu e o Select não
 *     escondem a página: um fundo invisível segura o clique fora e o Tab fecha
 *     a camada. Sempre fica de fora o campo de digitação e as áreas que
 *     anunciam avisos com o atributo aria-live escrito e que já estavam na
 *     página quando a camada abriu (só role="status" ou role="alert" não
 *     bastam; por isso os avisos do Hyperion levam os dois).
 * O que ficou escondido continua "focável" no papel. Aqui, enquanto o foco
 * estiver dentro de uma camada, o que a Base UI escondeu vira também `inert`:
 * sai da ordem do Tab, do clique e do leitor de tela de uma vez, como pede a
 * regra ACT 6cfa84 da W3C (conteúdo escondido não pode ser focável). Fechou a
 * camada, o inert sai junto.
 *
 * Antes, a marca sozinha virava inert, e isso travava o Autocomplete: o campo
 * ficava inerte depois da primeira letra (relatório de 2026-11-30, item 1).
 * Agora são duas condições:
 *   - só fica inerte o que está escondido (aria-hidden) dentro de uma área
 *     marcada, fora da camada onde está o foco;
 *   - só quando uma janela, gaveta ou seletor de cor está aberto (mesmo antes
 *     de o foco entrar nele), ou quando o foco está dentro de uma camada.
 *     Num Autocomplete na página,
 *     o foco fica no campo, fora da lista: nada fica inerte, e o Tab continua
 *     levando ao resto da página (conferido no Chrome). Num Autocomplete
 *     dentro de uma janela, o foco está na janela: a página de trás continua
 *     inerte, e a janela continua livre por dentro.
 *
 * Um observador só para o documento todo, ligado pelo primeiro componente que
 * precisa dele.
 */
const MARK = "data-base-ui-inert";
const OWN = "data-ds-inert";
const PORTAL = "data-base-ui-portal";
// nas camadas que escondem a página: Dialog, Drawer e o seletor do ColorField
const MODAL = "data-ds-modal";

function shouldBeInert(node: Element, focusLayer: Element | null) {
  // a própria camada que abriu (portal) nunca fica inerte
  if (node.hasAttribute(PORTAL)) return false;
  // nem as sentinelas de foco da Base UI (span invisível com aria-hidden e
  // tabindex): são elas que levam o Tab para o lugar certo ao sair de um menu
  // ou ao dar a volta numa janela. Inertes, o Tab caía na barra do navegador
  if (node.hasAttribute("data-base-ui-focus-guard")) return false;
  // nem o que está dentro da camada onde está o foco (a janela, com uma lista aberta nela)
  if (focusLayer?.contains(node)) return false;
  if (node.getAttribute("aria-hidden") !== "true") return false;
  if (!node.closest(`[${MARK}]`)) return false;
  // dentro de algo que já está inerte, repetir o atributo não muda nada
  return !node.parentElement?.closest("[inert]");
}

function sync(node: Element, lock: boolean, focusLayer: Element | null) {
  const wanted = lock && shouldBeInert(node, focusLayer);
  if (wanted && !node.hasAttribute("inert")) {
    node.setAttribute("inert", "");
    node.setAttribute(OWN, "");
  } else if (!wanted && node.hasAttribute(OWN)) {
    node.removeAttribute("inert");
    node.removeAttribute(OWN);
  }
}

/**
 * Confere de novo, na ordem do documento (o de fora antes do de dentro), tudo o
 * que pode ter mudado. Sem camada aberta com o foco dentro, só desfaz o que foi
 * feito aqui.
 */
function syncAll() {
  const active = document.activeElement;
  const layerOpen = document.querySelector(`[${MARK}]`) !== null;
  // a camada (portal) onde está o foco, se ele estiver numa
  const focusLayer = active?.closest(`[${PORTAL}]`) ?? null;
  // Com uma camada que esconde a página aberta (janela, gaveta ou seletor de
  // cor), o que ela escondeu fica inerte mesmo com o foco ainda fora dela: é o
  // instante antes de o foco entrar na camada, com o foco no botão que a abriu,
  // seja um gatilho do Hyperion ou um botão comum que controla a janela.
  // Antes, a página ficava livre nesse intervalo, que numa aba em segundo
  // plano do Chromium durou quase um segundo (auditoria de 2026-12-09, achado 5)
  const modalOpen = document.querySelector(`[${MODAL}][data-open]`) !== null;
  // Fora isso, o foco numa área marcada e fora de qualquer camada é o campo de
  // um Autocomplete na página, o campo seguinte depois do Tab ou o botão de uma
  // dica (InfoTip) aberta: nada fica inerte, senão o foco cairia no vazio
  const lock = layerOpen && (modalOpen || focusLayer !== null || !active?.closest(`[${MARK}]`));
  const selector = lock ? `[aria-hidden="true"], [${OWN}]` : `[${OWN}]`;
  for (const el of document.querySelectorAll(selector)) sync(el, lock, focusLayer);
}

// Quantos componentes usam isto agora. O observador liga com o primeiro e
// desliga com o último: antes ele ficava no documento para sempre, conferindo
// a página a cada troca de foco mesmo sem nenhuma janela por perto
// (auditoria de 2026-12-01)
let users = 0;
let stop: (() => void) | null = null;

function start() {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
  syncAll();
  // o inert e a marca própria não estão na lista: mudar os dois não chama o observador de novo
  const observer = new MutationObserver(syncAll);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: [MARK, "aria-hidden"],
    subtree: true,
  });
  // a camada pode marcar a página antes ou depois de receber o foco: confere nos dois momentos
  document.addEventListener("focusin", syncAll);
  stop = () => {
    observer.disconnect();
    document.removeEventListener("focusin", syncAll);
    // desfaz o que foi feito aqui (nada fica inerte sem quem pediu)
    for (const el of document.querySelectorAll(`[${OWN}]`)) {
      el.removeAttribute("inert");
      el.removeAttribute(OWN);
    }
    stop = null;
  };
}

export function useInertOutside() {
  useEffect(() => {
    users += 1;
    if (users === 1) start();
    return () => {
      users -= 1;
      if (users === 0) stop?.();
    };
  }, []);
}
