import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Kbd } from "../components/kbd";

describe("Kbd", () => {
  it("vira a etiqueta <kbd> do HTML, com o texto da tecla", () => {
    const { container } = render(<Kbd>Enter</Kbd>);
    const key = container.querySelector("kbd");
    expect(key).not.toBeNull();
    expect(key).toHaveTextContent("Enter");
  });

  it("com label, o leitor de tela ouve o nome da tecla e não o símbolo", () => {
    const { container } = render(<Kbd label="seta para cima">↑</Kbd>);
    const key = container.querySelector("kbd");
    // o nome fica escondido na tela, e o desenho, escondido do leitor de tela
    expect(screen.getByText("seta para cima")).toHaveClass("sr-only");
    expect(screen.getByText("↑")).toHaveAttribute("aria-hidden", "true");
    expect(key).toHaveTextContent("seta para cima↑");
  });

  it("sem label, não esconde nada do leitor de tela", () => {
    const { container } = render(<Kbd>Ctrl</Kbd>);
    expect(container.querySelector("[aria-hidden]")).toBeNull();
    expect(container.querySelector(".sr-only")).toBeNull();
  });

  it("outline é o padrão (com borda), soft só tem a borda apagada na cor do texto, sem fundo", () => {
    const { container, rerender } = render(<Kbd>K</Kbd>);
    expect(container.querySelector("kbd")).toHaveClass("border-mid", "bg-surface");
    rerender(<Kbd variant="soft">K</Kbd>);
    const soft = container.querySelector("kbd");
    expect(soft).toHaveClass("border-current/[calc(var(--ds-opacity-track)*100%)]");
    // nenhum fundo: um fundo na cor do texto derruba o contraste dele
    expect(soft?.className).not.toMatch(/\bbg-/);
  });

  it("aceita className e as propriedades de um <kbd>, como aria-hidden", () => {
    const { container } = render(
      <Kbd className="ms-2" aria-hidden="true" variant="soft">
        Enter
      </Kbd>,
    );
    const key = container.querySelector("kbd");
    expect(key).toHaveClass("ms-2");
    expect(key).toHaveAttribute("aria-hidden", "true");
  });
});
