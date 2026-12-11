import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { NumberField } from "../components/number-field";

const base = {
  label: "Pessoas",
  min: 1,
  max: 10,
  locale: "pt-BR",
  decrementLabel: "Menos uma pessoa",
  incrementLabel: "Mais uma pessoa",
  roleDescription: "campo de número",
};

describe("NumberField", () => {
  it("campo com rótulo e botões de menos e mais com nome", () => {
    render(<NumberField {...base} value={2} onValueChange={() => {}} />);
    expect(screen.getByRole("textbox", { name: "Pessoas" })).toHaveValue("2");
    expect(screen.getByRole("button", { name: "Menos uma pessoa" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mais uma pessoa" })).toBeInTheDocument();
  });

  it("o campo ocupa a altura toda da caixa: o toque em qualquer ponto chega nele", () => {
    // Antes ele tinha só a altura da letra, 26 px dentro da caixa de 48
    // (conferência de 2026-12-02)
    render(<NumberField {...base} value={2} onValueChange={() => {}} />);
    expect(screen.getByRole("textbox", { name: "Pessoas" })).toHaveClass("self-stretch");
  });

  it("o botão de mais soma um passo", () => {
    const onValueChange = vi.fn();
    render(<NumberField {...base} value={2} onValueChange={onValueChange} />);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Mais uma pessoa" }), {
      pointerType: "mouse",
      button: 0,
    });
    fireEvent.click(screen.getByRole("button", { name: "Mais uma pessoa" }));
    expect(onValueChange).toHaveBeenCalledWith(3);
  });

  it("o erro fica ligado ao campo; com hideLabel, o nome continua para o leitor de tela", () => {
    render(
      <NumberField
        {...base}
        hideLabel
        value={20}
        onValueChange={() => {}}
        error="Use um número de 1 a 10."
      />,
    );
    const input = screen.getByRole("textbox", { name: "Pessoas" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Use um número de 1 a 10.");
  });
});

describe("NumberField: botões ligados ao campo", () => {
  it("o aria-controls dos botões aponta para o campo de verdade", () => {
    render(<NumberField {...base} value={2} onValueChange={() => {}} />);
    const input = screen.getByRole("textbox", { name: "Pessoas" });
    const more = screen.getByRole("button", { name: "Mais uma pessoa" });
    expect(more.getAttribute("aria-controls")).toBe(input.id);
  });

  // Auditoria de acessibilidade de 2026-12-10, B2: o foco da Base UI rolava a
  // página para dar a folga de rolagem, e o botão saía de baixo do ponteiro
  it("o mouse no botão foca o campo sem rolar a página; no toque, o campo não ganha o foco", () => {
    const onValueChange = vi.fn();
    render(<NumberField {...base} value={2} onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Pessoas" });
    const more = screen.getByRole("button", { name: "Mais uma pessoa" });
    const focus = vi.spyOn(input, "focus");
    fireEvent.pointerDown(more, { pointerType: "touch", button: 0 });
    expect(focus).not.toHaveBeenCalled();
    fireEvent.pointerDown(more, { pointerType: "mouse", button: 0 });
    // o primeiro foco é o nosso, sem rolar; o da Base UI vem depois e não muda nada
    expect(focus).toHaveBeenNthCalledWith(1, { preventScroll: true });
    expect(input).toHaveFocus();
    fireEvent.click(more);
    expect(onValueChange).toHaveBeenCalledWith(3);
  });

  it("o ref de quem usa recebe o campo, e o mouse no botão continua focando o campo", () => {
    const ref = createRef<HTMLInputElement>();
    render(<NumberField {...base} ref={ref} value={2} onValueChange={() => {}} />);
    const input = screen.getByRole("textbox", { name: "Pessoas" });
    expect(ref.current).toBe(input);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Menos uma pessoa" }), {
      pointerType: "mouse",
      button: 0,
    });
    expect(input).toHaveFocus();
  });

  it("disabled desativa também os botões", () => {
    render(<NumberField {...base} value={2} onValueChange={() => {}} disabled />);
    expect(screen.getByRole("button", { name: "Mais uma pessoa" })).toBeDisabled();
  });

  it("desativado, a caixa não trava o ponteiro: o cursor de desativado aparece", () => {
    // Com pointer-events-none na caixa, o campo de dentro herdava a trava e o
    // cursor de desativado nunca aparecia (conferência de 2026-12-02)
    render(<NumberField {...base} value={2} onValueChange={() => {}} disabled />);
    const input = screen.getByRole("textbox", { name: "Pessoas" });
    expect(input).toBeDisabled();
    expect(input.parentElement).not.toHaveClass("pointer-events-none");
    expect(input.parentElement).toHaveClass("cursor-not-allowed");
  });
});

// Correção de 2026-12-01 (readOnly, required e name passaram para a raiz da
// Base UI), que estava sem teste
describe("NumberField: só leitura e obrigatório", () => {
  const press = (name: string) => {
    const button = screen.getByRole("button", { name });
    fireEvent.pointerDown(button, { pointerType: "mouse", button: 0 });
    fireEvent.click(button);
  };

  it("só leitura: o botão de mais não muda o número, e o envio leva o de partida", () => {
    const onValueChange = vi.fn();
    render(
      <form aria-label="Reserva">
        <NumberField
          {...base}
          name="pessoas"
          defaultValue={3}
          readOnly
          onValueChange={onValueChange}
        />
      </form>,
    );
    expect(screen.getByRole("textbox", { name: "Pessoas" })).toHaveAttribute("readonly");
    press("Mais uma pessoa");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Pessoas" })).toHaveValue("3");
    const form = screen.getByRole("form", { name: "Reserva" });
    if (!(form instanceof HTMLFormElement)) throw new Error("teste: sem formulário");
    expect(Object.fromEntries(new FormData(form))).toEqual({ pessoas: "3" });
  });

  it("obrigatório e vazio: o formulário não é válido; com um número, passa", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <form aria-label="Reserva">
        <NumberField {...base} name="pessoas" value={null} onValueChange={onValueChange} required />
      </form>,
    );
    const form = screen.getByRole("form", { name: "Reserva" });
    if (!(form instanceof HTMLFormElement)) throw new Error("teste: sem formulário");
    expect(form.checkValidity()).toBe(false);
    rerender(
      <form aria-label="Reserva">
        <NumberField {...base} name="pessoas" value={4} onValueChange={onValueChange} required />
      </form>,
    );
    expect(form.checkValidity()).toBe(true);
  });

  // A frase da documentação: o navegador nunca confere um campo só leitura,
  // nem com required (regra do HTML, receita R-006)
  it("só leitura e obrigatório, vazio: o navegador não confere, e o formulário vai", () => {
    render(
      <form aria-label="Reserva">
        <NumberField {...base} name="pessoas" readOnly required />
      </form>,
    );
    const form = screen.getByRole("form", { name: "Reserva" });
    if (!(form instanceof HTMLFormElement)) throw new Error("teste: sem formulário");
    expect(form.checkValidity()).toBe(true);
    expect(Object.fromEntries(new FormData(form))).toEqual({ pessoas: "" });
  });
});

describe("NumberField: o tipo de campo no idioma da página", () => {
  it("o leitor de tela ouve o roleDescription, e não Number field", () => {
    render(<NumberField {...base} value={2} onValueChange={() => {}} />);
    expect(screen.getByRole("textbox", { name: "Pessoas" })).toHaveAttribute(
      "aria-roledescription",
      "campo de número",
    );
  });
});
