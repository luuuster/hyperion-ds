import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InfoTip } from "../components/info-tip";

const text = "Usamos o CPF só para emitir a nota.";

describe("InfoTip", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("é um botão com nome, que abre a explicação com o clique ou o toque", async () => {
    render(<InfoTip label="Sobre o CPF">{text}</InfoTip>);
    const button = screen.getByRole("button", { name: "Sobre o CPF" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(button);
    expect(await screen.findByRole("dialog", { name: "Sobre o CPF" })).toHaveTextContent(text);
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("fecha com Esc", async () => {
    render(<InfoTip label="Sobre o CPF">{text}</InfoTip>);
    const button = screen.getByRole("button", { name: "Sobre o CPF" });
    fireEvent.click(button);
    await screen.findByRole("dialog");
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  // Auditoria de 2026-12-09: aberto pelo teclado, o leitor de tela só ouvia
  // "expandido", e o Tab fechava o balão antes da leitura
  it("leva a explicação no próprio botão, como descrição, mesmo fechado (A11Y-2)", () => {
    render(<InfoTip label="Sobre o CPF">{text}</InfoTip>);
    const button = screen.getByRole("button", { name: "Sobre o CPF" });
    expect(button).toHaveAccessibleDescription(text);
  });

  it("aberto pelo mouse em cima, continua aberto quando a pessoa clica (A11Y-2)", async () => {
    vi.useFakeTimers();
    const onOpenChange = vi.fn();
    render(
      <InfoTip label="Sobre o CPF" onOpenChange={onOpenChange}>
        {text}
      </InfoTip>,
    );
    const button = screen.getByRole("button", { name: "Sobre o CPF" });
    // o mouse entra e para; a Base UI abre depois da espera do hover
    fireEvent.mouseEnter(button);
    fireEvent.mouseMove(button);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(button).toHaveAttribute("aria-expanded", "true");
    // o clique vem depois do meio segundo em que a Base UI ainda segura o balão
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    // preso pelo clique, não fecha quando o mouse sai
    fireEvent.mouseLeave(button);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(button).toHaveAttribute("aria-expanded", "true");
    // e um clique a mais fecha, como antes
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("clicado logo depois de abrir pelo mouse (antes do meio segundo), também fica preso, e o Esc fecha", async () => {
    vi.useFakeTimers();
    const onOpenChange = vi.fn();
    render(
      <InfoTip label="Sobre o CPF" onOpenChange={onOpenChange}>
        {text}
      </InfoTip>,
    );
    const button = screen.getByRole("button", { name: "Sobre o CPF" });
    fireEvent.mouseEnter(button);
    fireEvent.mouseMove(button);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(button).toHaveAttribute("aria-expanded", "true");
    // o clique vem dentro do meio segundo: a Base UI mantém aberto
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    fireEvent.click(button);
    // preso, não fecha quando o mouse sai
    fireEvent.mouseLeave(button);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(button).toHaveAttribute("aria-expanded", "true");
    // o Esc fecha o balão preso, e quem usa ouve um "abriu" e um "fechou"
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});
