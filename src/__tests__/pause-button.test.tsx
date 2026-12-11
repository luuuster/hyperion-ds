import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PauseButton } from "../components/pause-button";

// O jsdom não tem matchMedia: este imita a preferência de movimento do sistema.
let reduce = false;
beforeEach(() => {
  reduce = false;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" ? reduce : !reduce,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  // desmonta antes de tirar o matchMedia de mentira (senão o último desenho falha)
  cleanup();
  vi.unstubAllGlobals();
});

const labels = { pauseLabel: "Pausar a animação", playLabel: "Continuar a animação" };

/** Quem usa guarda o estado e começa pausado. */
function Controlled() {
  const [paused, setPaused] = useState(true);
  return <PauseButton {...labels} paused={paused} onPausedChange={setPaused} />;
}

describe("PauseButton", () => {
  it("troca o nome a cada clique e avisa o estado novo", () => {
    const onPausedChange = vi.fn();
    render(<PauseButton {...labels} onPausedChange={onPausedChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Pausar a animação" }));
    expect(onPausedChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "Continuar a animação" }));
    expect(onPausedChange).toHaveBeenLastCalledWith(false);
  });

  it("não leva aria-pressed: o nome já diz o estado", () => {
    render(<PauseButton {...labels} />);
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-pressed");
  });

  it("segue o estado de quem usa (paused)", () => {
    render(<Controlled />);
    const button = screen.getByRole("button", { name: "Continuar a animação" });
    fireEvent.click(button);
    expect(button).toHaveAccessibleName("Pausar a animação");
  });

  it("com controls, marca o bloco com data-paused e aponta para ele", () => {
    render(
      <>
        <div id="cena" data-testid="cena" />
        <PauseButton {...labels} controls="cena" />
      </>,
    );
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-controls", "cena");
    fireEvent.click(button);
    expect(screen.getByTestId("cena")).toHaveAttribute("data-paused");
    fireEvent.click(button);
    expect(screen.getByTestId("cena")).not.toHaveAttribute("data-paused");
  });

  it("com defaultPaused e controls, o bloco já nasce pausado", () => {
    render(
      <>
        <div id="cena" data-testid="cena" />
        <PauseButton {...labels} controls="cena" defaultPaused />
      </>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Continuar a animação");
    expect(screen.getByTestId("cena")).toHaveAttribute("data-paused");
  });

  it("o bloco que já vem pausado no HTML continua pausado e volta a andar no clique", () => {
    render(
      <>
        <div id="cena" data-testid="cena" data-paused="start" />
        <PauseButton {...labels} controls="cena" defaultPaused />
      </>,
    );
    const block = screen.getByTestId("cena");
    expect(block).toHaveAttribute("data-paused", "start");
    fireEvent.click(screen.getByRole("button", { name: "Continuar a animação" }));
    expect(block).not.toHaveAttribute("data-paused");
  });

  // A cena que nasce pausada aparece completa ("start"); depois de andar uma
  // vez, a pausa congela onde estiver (""). Antes ela congelava no primeiro
  // quadro do laço, que é vazio (conferência de 2026-12-02)
  it("pausado antes de andar é start; depois de andar, a pausa congela", () => {
    render(
      <>
        <div id="cena" data-testid="cena" />
        <PauseButton {...labels} controls="cena" defaultPaused />
      </>,
    );
    const block = screen.getByTestId("cena");
    expect(block).toHaveAttribute("data-paused", "start");
    fireEvent.click(screen.getByRole("button", { name: "Continuar a animação" }));
    expect(block).not.toHaveAttribute("data-paused");
    fireEvent.click(screen.getByRole("button", { name: "Pausar a animação" }));
    expect(block).toHaveAttribute("data-paused", "");
  });

  it("o CSS mostra completa a cena pausada antes de andar", () => {
    const css = readFileSync(join(__dirname, "../styles/index.css"), "utf8").replace(/\s+/g, " ");
    expect(css).toContain(
      ':root:root [data-paused="start"] :is(.motion-loop-rise, .motion-loop-grow, .motion-loop-press) { animation: none; }',
    );
    expect(css).toContain(
      ':root:root [data-paused="start"] .motion-loop-type::after { content: none; }',
    );
  });

  it("com showLabel, o nome aparece ao lado do ícone e é o nome do botão", () => {
    render(<PauseButton {...labels} showLabel />);
    const button = screen.getByRole("button", { name: "Pausar a animação" });
    expect(button).toHaveTextContent("Pausar a animação");
    // o texto à vista já dá o nome: nada de aria-label repetindo (WCAG 2.5.3)
    expect(button).not.toHaveAttribute("aria-label");
    fireEvent.click(button);
    expect(button).toHaveTextContent("Continuar a animação");
  });

  it("some para quem pediu menos movimento", () => {
    reduce = true;
    render(<PauseButton {...labels} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("aceita className e a variante do botão", () => {
    render(<PauseButton {...labels} variant="inverse" className="extra" />);
    expect(screen.getByRole("button")).toHaveClass("extra", "bg-fg-strong");
  });
});
