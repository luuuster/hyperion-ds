import { afterEach, describe, expect, it, vi } from "vitest";
import { glideToSamePageLinks } from "../motion/smooth-scroll";

/**
 * Links para um ponto da mesma página deslizam até lá; um link com outro ?…
 * (o filtro da lista de pets) é outra página e precisa navegar de verdade
 * (relatório de 2026-11-30, item 75).
 */

let stop: () => void = () => {};

afterEach(() => {
  stop();
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

/**
 * Clica num link e devolve se o módulo segurou o clique. A resposta é lida no
 * fim do caminho do clique (na janela, depois do módulo); depois o teste
 * segura a navegação, que o jsdom não sabe fazer (antes ela aparecia como o
 * aviso "navigation to another Document" no meio dos testes).
 */
function clickLink(href: string) {
  document.body.innerHTML = `<a href="${href}">ir</a><section id="lista">lista</section>`;
  const link = document.querySelector("a");
  const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  let prevented = false;
  const settle = (event: Event) => {
    prevented = event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener("click", settle, { once: true });
  link?.dispatchEvent(click);
  return { defaultPrevented: prevented };
}

describe("glideToSamePageLinks", () => {
  it("desliza até o ponto quando o link é da mesma página", () => {
    history.replaceState(null, "", "/pet/pets");
    const scrollTo = vi.fn();
    stop = glideToSamePageLinks({ scrollTo });
    const click = clickLink("/pet/pets#lista");
    expect(click.defaultPrevented).toBe(true);
    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it("desliza mesmo com um ?… no endereço atual, se o link não traz um", () => {
    history.replaceState(null, "", "/pt?utm_source=linkedin");
    const scrollTo = vi.fn();
    stop = glideToSamePageLinks({ scrollTo });
    const click = clickLink("/pt#lista");
    expect(click.defaultPrevented).toBe(true);
    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it("deixa o navegador seguir quando o ?… do endereço é outro", () => {
    history.replaceState(null, "", "/pet/pets");
    const scrollTo = vi.fn();
    stop = glideToSamePageLinks({ scrollTo });
    const click = clickLink("/pet/pets?species=cat#lista");
    expect(click.defaultPrevented).toBe(false);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("rola a área que rola sozinha, e não a janela, quando o destino mora nela", () => {
    // a landing page do Dia 3 do Daily UI: o menu aponta para partes de uma
    // tela que rola por dentro (data-lenis-prevent)
    history.replaceState(null, "", "/pt/projects/daily-ui/003");
    const scrollTo = vi.fn();
    stop = glideToSamePageLinks({ scrollTo });
    document.body.innerHTML = `<div data-lenis-prevent><a href="#mapa">ir</a><section id="mapa">mapa</section></div>`;
    const box = document.querySelector<HTMLElement>("[data-lenis-prevent]");
    if (!box) throw new Error("teste: a área que rola não foi montada");
    const boxScroll = vi.fn();
    box.scrollTo = boxScroll;
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    document.querySelector("a")?.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(boxScroll).toHaveBeenCalledOnce();
    expect(scrollTo).not.toHaveBeenCalled();
    expect(document.activeElement?.id).toBe("mapa");
  });

  it("desfaz a redução da área (a tela de 1440 encolhida para 80%) na conta do destino", () => {
    history.replaceState(null, "", "/pt/projects/daily-ui/003");
    stop = glideToSamePageLinks({ scrollTo: vi.fn() });
    document.body.innerHTML = `<div data-lenis-prevent><a href="#mapa">ir</a><section id="mapa">mapa</section></div>`;
    const box = document.querySelector<HTMLElement>("[data-lenis-prevent]");
    const target = document.getElementById("mapa");
    if (!box || !target) throw new Error("teste: a área que rola não foi montada");
    // na tela, a área tem 720 px de altura (900 de verdade, a 80%) e o
    // destino está 400 px abaixo do alto dela; ela já rolou 100 px
    Object.defineProperty(box, "offsetHeight", { value: 900 });
    box.scrollTop = 100;
    box.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: 50, width: 1152, height: 720 });
    target.getBoundingClientRect = () =>
      DOMRect.fromRect({ x: 0, y: 450, width: 1152, height: 200 });
    const boxScroll = vi.fn();
    box.scrollTo = boxScroll;
    document
      .querySelector("a")
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    // 400 px na tela = 500 px de verdade, mais os 100 que já tinha rolado
    expect(boxScroll).toHaveBeenCalledWith({ top: 600 });
    expect(location.hash).toBe("");
  });
});
