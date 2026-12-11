import { act, cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isMotionAllowed, setMotionChoice, useMotionAllowed } from "../motion";

// O jsdom não tem matchMedia: este imita a preferência do sistema operacional.
let systemReduces = false;
const listeners = new Set<() => void>();
function fakeMatchMedia(query: string) {
  const matches = () => {
    if (query === "all") return true;
    if (query === "not all") return false;
    if (query === "(prefers-reduced-motion: reduce)") return systemReduces;
    if (query === "(prefers-reduced-motion: no-preference)") return !systemReduces;
    return false;
  };
  return {
    get matches() {
      return matches();
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
}

function Probe({ serverValue }: { serverValue?: boolean }) {
  return <p>{useMotionAllowed(serverValue) ? "anima" : "parado"}</p>;
}

beforeEach(() => {
  systemReduces = false;
  vi.stubGlobal("matchMedia", fakeMatchMedia);
});
afterEach(() => {
  // desmonta antes de tirar o matchMedia de mentira (senão o último desenho falha)
  cleanup();
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("data-motion");
  listeners.clear();
});

describe("isMotionAllowed", () => {
  it("sem escolha do site, segue o sistema", () => {
    expect(isMotionAllowed()).toBe(true);
    systemReduces = true;
    expect(isMotionAllowed()).toBe(false);
  });

  it('data-motion="off" desliga mesmo com o sistema permitindo', () => {
    document.documentElement.setAttribute("data-motion", "off");
    expect(isMotionAllowed()).toBe(false);
  });

  it('data-motion="on" liga mesmo com o sistema pedindo menos movimento', () => {
    systemReduces = true;
    document.documentElement.setAttribute("data-motion", "on");
    expect(isMotionAllowed()).toBe(true);
  });
});

describe("useMotionAllowed", () => {
  it("no HTML do servidor responde o valor pedido (padrão: não anima)", () => {
    expect(renderToString(<Probe />)).toContain("parado");
    expect(renderToString(<Probe serverValue />)).toContain("anima");
  });

  it("desenha de novo quando o site desliga as animações", async () => {
    render(<Probe />);
    expect(screen.getByText("anima")).toBeInTheDocument();
    await act(async () => {
      document.documentElement.setAttribute("data-motion", "off");
    });
    expect(await screen.findByText("parado")).toBeInTheDocument();
  });

  it("desenha de novo quando a preferência do sistema muda", () => {
    render(<Probe />);
    act(() => {
      systemReduces = true;
      for (const listener of listeners) listener();
    });
    expect(screen.getByText("parado")).toBeInTheDocument();
  });
});

describe("setMotionChoice", () => {
  // O jsdom não tem getAnimations: estas imitam as animações da página. Com
  // animationName é animação do CSS; sem, é transição.
  function fakeAnimation(endTime: number, css = true) {
    return {
      ...(css ? { animationName: "motion-step" } : {}),
      effect: { getComputedTiming: () => ({ endTime }) },
      finish: vi.fn(),
    };
  }
  let animations: ReturnType<typeof fakeAnimation>[] = [];
  beforeEach(() => {
    animations = [];
    Object.defineProperty(document, "getAnimations", {
      configurable: true,
      value: () => animations,
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(document, "getAnimations");
  });

  it("desliga na hora, sem recarregar: quem desenha com useMotionAllowed muda", async () => {
    render(<Probe />);
    await act(async () => setMotionChoice("off"));
    expect(document.documentElement.getAttribute("data-motion")).toBe("off");
    expect(await screen.findByText("parado")).toBeInTheDocument();
  });

  it("ao ligar, as entradas de uma vez só vão para o fim e os laços continuam", () => {
    systemReduces = true;
    const once = fakeAnimation(600);
    const loop = fakeAnimation(Number.POSITIVE_INFINITY);
    const transition = fakeAnimation(200, false);
    animations = [once, loop, transition];
    setMotionChoice("on");
    expect(document.documentElement.getAttribute("data-motion")).toBe("on");
    expect(isMotionAllowed()).toBe(true);
    expect(once.finish).toHaveBeenCalledOnce();
    expect(loop.finish).not.toHaveBeenCalled();
    expect(transition.finish).not.toHaveBeenCalled();
  });

  it("ligar o que já estava ligado não mexe no que está tocando", () => {
    const once = fakeAnimation(600);
    animations = [once];
    setMotionChoice("on");
    expect(once.finish).not.toHaveBeenCalled();
  });
});
