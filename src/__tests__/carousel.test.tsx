import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Carousel } from "../components/carousel";

/*
 * O jsdom não tem rolagem nem medidas: o observador de tamanho é de mentira,
 * scrollTo só anota o pedido, e a preferência de movimento vem do teste.
 */
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
const scrolled: ScrollToOptions[] = [];
let reduce = false;

beforeEach(() => {
  scrolled.length = 0;
  reduce = false;
  vi.stubGlobal("ResizeObserver", NoopObserver);
  // a rolagem é avisada na hora (sem esperar o próximo quadro)
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" ? reduce : !reduce,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  Element.prototype.scrollTo = function scrollTo(options?: ScrollToOptions | number) {
    if (typeof options === "object") scrolled.push(options);
  };
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// o jsdom não tem PointerEvent: um MouseEvent com o tipo de ponteiro e a
// hora do evento (o React troca uma hora 0 pela do relógio; por isso os
// petelecos começam em 1000)
function pointer(type: string, clientX: number, timeStamp = 0, buttons = 1) {
  const event = new MouseEvent(type, { bubbles: true, clientX, buttons, button: 0 });
  Object.defineProperties(event, {
    pointerType: { value: "mouse" },
    pointerId: { value: 1 },
    timeStamp: { value: timeStamp },
  });
  return event;
}

/** Medidas falsas: cada cartão com 100 px, um ao lado do outro, e a fileira mostra um. */
function geometry() {
  vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function offsetLeft(
    this: HTMLElement,
  ) {
    return [...(this.parentElement?.children ?? [])].indexOf(this) * 100;
  });
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(100);
}

const labels = {
  label: "Depoimentos",
  roleDescription: "carrossel",
  slideRoleDescription: "slide",
  slideLabel: "{n} de {total}",
  previousLabel: "Depoimento anterior",
  nextLabel: "Próximo depoimento",
  dotLabel: "Ir para o depoimento {n}",
};

function renderCarousel(startIndex = 0) {
  return render(
    <Carousel {...labels} startIndex={startIndex}>
      <p>Primeiro</p>
      <p>Segundo</p>
      <p>Terceiro</p>
    </Carousel>,
  );
}

describe("Carousel", () => {
  it("é uma região com nome, que recebe o foco, com um grupo por cartão", () => {
    renderCarousel();
    const region = screen.getByRole("region", { name: "Depoimentos" });
    expect(region).toHaveAttribute("aria-roledescription", "carrossel");
    expect(region).toHaveAttribute("tabindex", "0");
    const slides = screen.getAllByRole("group");
    expect(slides).toHaveLength(3);
    expect(slides[1]).toHaveAccessibleName("2 de 3");
    expect(slides[1]).toHaveAttribute("aria-roledescription", "slide");
  });

  it("começa no cartão pedido, marcado como atual", () => {
    renderCarousel(1);
    const slides = screen.getAllByRole("group");
    expect(slides[1]).toHaveAttribute("data-active", "true");
    expect(slides[0]).toHaveAttribute("data-active", "false");
    expect(screen.getByRole("button", { name: "Ir para o depoimento 2" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("as setas trocam o cartão atual, dão a volta e avisam onde está", () => {
    renderCarousel(2);
    fireEvent.click(screen.getByRole("button", { name: "Próximo depoimento" }));
    expect(screen.getAllByRole("group")[0]).toHaveAttribute("data-active", "true");
    // com movimento permitido, a troca rola suave
    expect(scrolled.at(-1)?.behavior).toBe("smooth");
    expect(screen.getByText("slide 1 de 3", { selector: "[aria-live]" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Depoimento anterior" }));
    expect(screen.getAllByRole("group")[2]).toHaveAttribute("data-active", "true");
  });

  it("cada bolinha leva ao seu cartão", () => {
    renderCarousel();
    fireEvent.click(screen.getByRole("button", { name: "Ir para o depoimento 3" }));
    expect(screen.getAllByRole("group")[2]).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("button", { name: "Ir para o depoimento 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("sem cartões, não desenha nada", () => {
    const { container } = render(<Carousel {...labels}>{[]}</Carousel>);
    expect(container).toBeEmptyDOMElement();
  });

  it("com movimento reduzido, a troca pula direto", () => {
    reduce = true;
    renderCarousel();
    fireEvent.click(screen.getByRole("button", { name: "Próximo depoimento" }));
    expect(scrolled.at(-1)?.behavior).toBe("instant");
  });

  it("dois cliques rápidos avançam dois cartões, mesmo com a rolagem ainda no caminho", () => {
    render(
      <Carousel {...labels}>
        <p>Um</p>
        <p>Dois</p>
        <p>Três</p>
        <p>Quatro</p>
      </Carousel>,
    );
    const next = screen.getByRole("button", { name: "Próximo depoimento" });
    fireEvent.click(next);
    // a rolagem suave ainda está perto do primeiro: o atual não pode voltar
    fireEvent.scroll(screen.getByRole("region"));
    expect(screen.getAllByRole("group")[1]).toHaveAttribute("data-active", "true");
    fireEvent.click(next);
    expect(screen.getAllByRole("group")[2]).toHaveAttribute("data-active", "true");
  });

  it("dá a volta: as cópias das pontas ficam fora do leitor de tela e do Tab", () => {
    const { container } = renderCarousel();
    const all = container.querySelectorAll("[data-slide]");
    const copies = container.querySelectorAll("[data-slide][aria-hidden='true']");
    expect(all).toHaveLength(9);
    expect(copies).toHaveLength(6);
    expect(screen.getAllByRole("group")).toHaveLength(3);
  });

  it("os links das cópias saem do Tab, mas a cópia continua respondendo ao clique (sem inert)", () => {
    const { container } = render(
      <Carousel {...labels}>
        <a href="/um">Um</a>
        <a href="/dois">Dois</a>
      </Carousel>,
    );
    const copies = [...container.querySelectorAll<HTMLElement>("[data-copy]")];
    expect(copies).toHaveLength(4);
    for (const copy of copies) {
      expect(copy).not.toHaveAttribute("inert");
      expect(copy.querySelector("a")).toHaveAttribute("tabindex", "-1");
    }
    // os de verdade continuam no Tab
    for (const link of screen.getAllByRole("link")) expect(link).not.toHaveAttribute("tabindex");
  });

  it("o foco que chega a um cartão-cópia vai para o gêmeo de verdade", () => {
    const { container } = render(
      <Carousel {...labels}>
        <a href="/um">Um</a>
        <a href="/dois">Dois</a>
      </Carousel>,
    );
    // o link da primeira cópia (o "Dois" antes da volta), como quando uma
    // janela aberta dali devolve o foco ao fechar
    const copyLink = container.querySelector<HTMLAnchorElement>("[data-copy] a[href='/dois']");
    copyLink?.focus();
    expect(document.activeElement).toHaveAttribute("href", "/dois");
    expect(document.activeElement?.closest("[data-copy]")).toBeNull();
  });

  it("quando a rolagem para numa cópia, pula sem movimento para o mesmo cartão na do meio", () => {
    geometry();
    renderCarousel();
    const region = screen.getByRole("region");
    // a rolagem parou na cópia do 2º cartão, antes da volta (posição 1, 100 px)
    region.scrollLeft = 100;
    scrolled.length = 0;
    fireEvent(region, new Event("scrollend"));
    // o mesmo cartão na cópia do meio: posição 4, 400 px, sem movimento
    expect(scrolled.at(-1)).toEqual({ left: 400, behavior: "instant" });
    expect(screen.getAllByRole("group")[1]).toHaveAttribute("data-active", "true");
  });

  it("com o dedo na tela, não pula: espera ele sair", () => {
    geometry();
    renderCarousel();
    const region = screen.getByRole("region");
    region.scrollLeft = 100;
    scrolled.length = 0;
    fireEvent.touchStart(region);
    fireEvent(region, new Event("scrollend"));
    expect(scrolled).toHaveLength(0);
  });

  it("a bolinha anda no mesmo sentido da pílula: do último para o primeiro, volta pela fileira", () => {
    geometry();
    renderCarousel(2);
    // o último de verdade está na posição 5 (3 cópias de 3 cartões): 500 px
    fireEvent.click(screen.getByRole("button", { name: "Ir para o depoimento 1" }));
    expect(scrolled.at(-1)?.left).toBe(300);
    expect(screen.getAllByRole("group")[0]).toHaveAttribute("data-active", "true");
  });

  it("cliques rápidos passando da volta: antes de andar, pula para a cópia do meio", () => {
    geometry();
    renderCarousel(2);
    const next = screen.getByRole("button", { name: "Próximo depoimento" });
    fireEvent.click(next);
    // indo para a cópia do 1º depois da volta (posição 6); o próximo clique
    // parte do mesmo ponto na do meio (posição 3) e vai para a 4
    expect(scrolled.at(-1)?.left).toBe(600);
    fireEvent.click(next);
    expect(scrolled.at(-2)?.behavior).toBe("instant");
    expect(scrolled.at(-1)).toEqual({ left: 400, behavior: "smooth" });
    expect(screen.getAllByRole("group")[1]).toHaveAttribute("data-active", "true");
  });

  it("com um cartão só, não há setas nem bolinhas", () => {
    render(
      <Carousel {...labels}>
        <p>Único</p>
      </Carousel>,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getAllByRole("group")).toHaveLength(1);
  });

  it("um clique com o mouse num botão do cartão chega nele: o arraste só começa depois de 6 px", () => {
    const capture = vi.fn();
    Element.prototype.setPointerCapture = capture;
    const onClick = vi.fn();
    render(
      <Carousel {...labels}>
        <button type="button" onClick={onClick}>
          Ver o pet
        </button>
        <p>Dois</p>
      </Carousel>,
    );
    const region = screen.getByRole("region");
    fireEvent(region, pointer("pointerdown", 0));
    fireEvent(region, pointer("pointermove", 3));
    expect(capture).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ver o pet" }));
    expect(onClick).toHaveBeenCalledOnce();
    // passou de 6 px com o botão apertado: agora é arraste
    fireEvent(region, pointer("pointermove", 20));
    expect(capture).toHaveBeenCalledOnce();
  });

  describe("peteleco com o mouse", () => {
    /** Arrasta pelos pontos [x, hora] e devolve a fileira, sem soltar. */
    function drag(points: [number, number][]) {
      Element.prototype.setPointerCapture = vi.fn();
      geometry();
      renderCarousel();
      const region = screen.getByRole("region");
      // o Segundo da cópia do meio no centro (com as cópias, ele é o quinto
      // cartão, que começa em 400 px)
      region.scrollLeft = 400;
      scrolled.length = 0;
      const [first, ...rest] = points;
      if (!first) throw new Error("O arraste precisa de um ponto");
      fireEvent(region, pointer("pointerdown", first[0], first[1]));
      for (const [x, t] of rest) fireEvent(region, pointer("pointermove", x, t));
      return region;
    }
    // 30 px para a esquerda em 30 ms: a 1000 px/s, a fileira anda só 30 px
    const quick: [number, number][] = [
      [0, 1000],
      [-10, 1010],
      [-20, 1020],
      [-30, 1030],
    ];
    // 3500 px/s: o impulso levaria a fileira uns 700 px adiante
    const fast = (distance: number): [number, number][] =>
      [0, 1, 2, 3, 4].map((step) => [(-distance * step) / 4, 1000 + step * 10]);

    it("um peteleco curto passa para o cartão seguinte, e não volta para o mesmo", () => {
      const region = drag(quick);
      fireEvent(region, pointer("pointerup", -30, 1035, 0));
      // o Terceiro (o cartão 6, que começa em 500 px) vai para o centro
      expect(scrolled.at(-1)?.left).toBe(500);
      expect(region).not.toHaveAttribute("data-dragging");
    });

    it("para o outro lado, passa para o cartão de antes", () => {
      const region = drag(quick.map(([x, t]) => [-x, t]));
      fireEvent(region, pointer("pointerup", 30, 1035, 0));
      expect(scrolled.at(-1)?.left).toBe(300);
    });

    it("parado antes de soltar não é peteleco: fica no cartão mais perto", () => {
      const region = drag(quick);
      fireEvent(region, pointer("pointerup", -30, 1300, 0));
      expect(scrolled.at(-1)?.left).toBe(400);
    });

    it("soltar devagar, ainda andando, também fica no cartão mais perto", () => {
      // 10 px a 100 px/s: com a freada da rolagem normal (0,998), o impulso
      // passaria o cartão; com a do peteleco (0,995), não
      const region = drag([
        [0, 1000],
        [-3, 1030],
        [-6, 1060],
        [-8, 1080],
        [-10, 1100],
      ]);
      fireEvent(region, pointer("pointerup", -10, 1101, 0));
      expect(scrolled.at(-1)?.left).toBe(400);
    });

    it("um peteleco forte vai só ao vizinho do cartão onde o gesto começou", () => {
      // solta com o Terceiro já perto do centro: o vizinho do Segundo, e não o Quarto
      const region = drag(fast(140));
      fireEvent(region, pointer("pointerup", -140, 1041, 0));
      expect(scrolled.at(-1)?.left).toBe(500);
    });

    it("quem arrastou para além do vizinho fica no cartão mais perto, sem voltar", () => {
      // 240 px: solta com o Quarto (600 px) no centro
      const region = drag(fast(240));
      fireEvent(region, pointer("pointerup", -240, 1041, 0));
      expect(scrolled.at(-1)?.left).toBe(600);
    });

    it("o navegador que desiste, a captura perdida e o Ctrl+clique terminam sem impulso", () => {
      const cancel = drag(quick);
      fireEvent(cancel, pointer("pointercancel", -30, 1035, 0));
      expect(scrolled.at(-1)?.left).toBe(400);
      expect(cancel).not.toHaveAttribute("data-dragging");
      cleanup();

      const lost = drag(quick);
      fireEvent(lost, pointer("lostpointercapture", -30, 1035, 0));
      expect(scrolled.at(-1)?.left).toBe(400);
      expect(lost).not.toHaveAttribute("data-dragging");
      cleanup();

      // no Mac, o Ctrl+clique abre o menu, que engole o pointerup: o próximo
      // movimento chega com o botão solto
      const menu = drag(quick);
      fireEvent(menu, pointer("pointermove", -32, 1036, 0));
      expect(scrolled.at(-1)?.left).toBe(400);
      expect(menu).not.toHaveAttribute("data-dragging");
    });

    it("a captura que um cartão perde, quando a fileira pega a dela, não termina o arraste", () => {
      const region = drag(quick);
      const card = region.querySelector("[data-slide]");
      if (!card) throw new Error("A fileira não tem cartões");
      fireEvent(card, pointer("lostpointercapture", -30, 1031));
      expect(region).toHaveAttribute("data-dragging");
    });
  });
});
