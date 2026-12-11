import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Marquee } from "../components/marquee";
import { Reel, ReelItem } from "../components/reel";

/**
 * Faixa de telas (Reel) e faixa de palavras (Marquee): nomes dos botões,
 * pausa, e as cópias que fazem o laço escondidas de leitores de tela e do
 * teclado. O jsdom não tem as medidas nem os observadores do navegador: os
 * observadores são de mentira e a preferência de movimento vem do teste.
 */

let systemReduces = false;
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  systemReduces = false;
  vi.stubGlobal("ResizeObserver", NoopObserver);
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  // o relógio das animações da página (as cenas dos cartões acertam por ele)
  Object.defineProperty(document, "timeline", { value: { currentTime: 0 }, configurable: true });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" ? systemReduces : !systemReduces,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const reel = (
  <Reel
    label="Telas do AdotaPet"
    previousLabel="Tela anterior"
    nextLabel="Próxima tela"
    pauseLabel="Pausar"
    playLabel="Continuar"
  >
    <ReelItem>Lista de pets</ReelItem>
    <ReelItem label="Formulário de adoção sendo preenchido">
      <span>cena</span>
    </ReelItem>
  </Reel>
);

describe("Reel", () => {
  it("sem JavaScript, a faixa rola de lado: uma caixa com nome que recebe o foco", () => {
    document.body.innerHTML = renderToString(reel);
    const box = screen.getByRole("group", { name: "Telas do AdotaPet" });
    expect(box).toHaveAttribute("tabindex", "0");
    // o nome aparece uma vez só: a região em volta ainda não tem nome
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getAllByLabelText("Telas do AdotaPet")).toHaveLength(1);
    document.body.innerHTML = "";
  });

  it("é uma região com nome, com os botões de anterior, próxima e pausar", () => {
    render(reel);
    const region = screen.getByRole("region", { name: "Telas do AdotaPet" });
    // com JavaScript, o nome fica só na região (a caixa da faixa perde o dela)
    expect(screen.getAllByLabelText("Telas do AdotaPet")).toHaveLength(1);
    expect(within(region).getByRole("button", { name: "Tela anterior" })).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Próxima tela" })).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Pausar" })).toBeInTheDocument();
  });

  it("pausar troca o texto do botão e marca a faixa (as cenas em laço congelam)", () => {
    render(reel);
    const region = screen.getByRole("region", { name: "Telas do AdotaPet" });
    // com JavaScript, o nome fica só na região (a caixa da faixa perde o dela)
    expect(screen.getAllByLabelText("Telas do AdotaPet")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Pausar" }));
    expect(screen.getByRole("button", { name: "Continuar" })).toBeInTheDocument();
    expect(region).toHaveAttribute("data-paused", "true");
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByRole("button", { name: "Pausar" })).toBeInTheDocument();
    expect(region).not.toHaveAttribute("data-paused");
  });

  it("a lista é lida uma vez: a cópia do laço fica escondida e fora do teclado", () => {
    render(reel);
    const lists = screen.getByRole("region").querySelectorAll("ul");
    expect(lists.length).toBeGreaterThan(1);
    expect(lists[0]).not.toHaveAttribute("aria-hidden");
    for (const copy of Array.from(lists).slice(1)) {
      expect(copy).toHaveAttribute("aria-hidden", "true");
      expect(copy).toHaveAttribute("inert");
    }
    // o cartão-desenho é lido pela descrição
    expect(screen.getAllByText("Formulário de adoção sendo preenchido")[0]).toHaveClass("sr-only");
  });

  it("com movimento reduzido não anda sozinha, então não tem botão de pausar", async () => {
    systemReduces = true;
    await act(async () => {
      render(reel);
    });
    expect(screen.queryByRole("button", { name: "Pausar" })).toBeNull();
    expect(screen.getByRole("button", { name: "Próxima tela" })).toBeInTheDocument();
  });
});

describe("Marquee", () => {
  const items = ["Pesquisa", "Design System", "Acessibilidade"];

  it("a lista tem nome e é lida uma vez: a cópia fica escondida", () => {
    render(<Marquee items={items} label="Especialidades" pauseLabel="Pausar a faixa" />);
    const list = screen.getByRole("list", { name: "Especialidades" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    const lists = document.querySelectorAll("ul");
    expect(lists[1]).toHaveAttribute("aria-hidden", "true");
  });

  it("as repetições (repeat) também ficam escondidas de leitores de tela", () => {
    render(<Marquee items={items} label="Especialidades" pauseLabel="Pausar a faixa" repeat={2} />);
    const list = screen.getByRole("list", { name: "Especialidades" });
    const visible = within(list)
      .getAllByRole("listitem", { hidden: true })
      .filter((item) => !item.hasAttribute("aria-hidden"));
    expect(visible).toHaveLength(3);
  });

  it("com pauseLabel, o botão de pausar é um interruptor com nome, que funciona sem JavaScript", () => {
    render(<Marquee items={items} label="Especialidades" pauseLabel="Pausar a faixa" />);
    const toggle = screen.getByRole("switch", { name: "Pausar a faixa" });
    // o nome fica só no interruptor, sem um texto escondido ao lado (que era
    // lido duas vezes no modo de leitura)
    expect(screen.queryByText("Pausar a faixa")).toBeNull();
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
  });

  it("o botão de pausar fica ao lado da área que anda, e não por cima dela", () => {
    // Por cima, ele cobria a última palavra em telas largas (auditoria de
    // 2026-12-05). Em movimento, a caixa vira uma fileira: a área que anda e,
    // depois dela, o botão, sem posição absoluta.
    const { container } = render(
      <Marquee items={items} label="Especialidades" pauseLabel="Pausar a faixa" />,
    );
    const root = container.firstElementChild;
    const button = screen.getByRole("switch", { name: "Pausar a faixa" }).closest("label");
    expect(root).toHaveClass("motion-ok:flex");
    expect(button).not.toHaveClass("absolute");
    expect(button?.previousElementSibling).toHaveClass("motion-marquee-viewport");
  });

  it("pauseLabel é obrigatório: sem ele, a faixa não compila", () => {
    // A faixa anda sozinha, e movimento automático com mais de 5 s precisa de
    // pausa (WCAG 2.2.2). Se a propriedade voltar a ser opcional, a linha de
    // baixo deixa de ter erro para esperar e o pnpm typecheck falha.
    // @ts-expect-error falta o pauseLabel
    render(<Marquee items={items} label="Especialidades" />);
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });
});
