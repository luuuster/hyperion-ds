import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CodeField } from "../components/code-field";

/** Quem usa guarda o código. */
function Controlled({ length = 6 }: { length?: number }) {
  const [value, setValue] = useState("");
  return <CodeField label="Código do SMS" length={length} value={value} onValueChange={setValue} />;
}

describe("CodeField", () => {
  it("é um campo só, com rótulo, teclado de números e código do SMS", () => {
    render(<CodeField label="Código do SMS" length={6} value="" onValueChange={() => {}} />);
    const input = screen.getByRole("textbox", { name: "Código do SMS" });
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).toHaveAttribute("autocomplete", "one-time-code");
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
  });

  it("colar com espaço ou letras guarda só os números, cortados no tamanho", () => {
    render(<Controlled />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "482 913 77" } });
    expect(input).toHaveValue("482913");
  });

  it("o erro fica ligado ao campo, junto com a ajuda e o que vem de fora", () => {
    render(
      <CodeField
        label="Código"
        length={3}
        value="12"
        onValueChange={vi.fn()}
        description="Atrás do cartão"
        error="Faltou um número"
        aria-describedby="explica"
      />,
    );
    const input = screen.getByRole("textbox", { name: "Código" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Atrás do cartão Faltou um número");
    expect(input.getAttribute("aria-describedby")?.startsWith("explica ")).toBe(true);
  });

  it("desenha uma caixinha por número, escondida do leitor de tela", () => {
    const { container } = render(
      <CodeField label="Código" length={3} value="12" onValueChange={() => {}} />,
    );
    const boxes = container.querySelector('[aria-hidden="true"]');
    expect(boxes?.children).toHaveLength(3);
    expect(boxes?.textContent).toBe("12");
  });
});

describe("CodeField com o erro mostrado fora", () => {
  it("aria-invalid de quem usa marca o campo e pinta as caixinhas de erro", () => {
    const { container } = render(
      <CodeField label="Código" length={3} value="12" onValueChange={() => {}} aria-invalid />,
    );
    expect(screen.getByRole("textbox", { name: "Código" })).toHaveAttribute("aria-invalid", "true");
    const boxes = container.querySelector('[aria-hidden="true"]');
    for (const box of boxes?.children ?? []) expect(box).toHaveClass("border-field-border-invalid");
  });
});

describe("CodeField: a caixinha preenchida só cresce quando a pessoa digita", () => {
  // as caixinhas (o desenho) ficam no bloco escondido do leitor de tela
  const boxesOf = (container: HTMLElement) => [
    ...(container.querySelector('[aria-hidden="true"]')?.children ?? []),
  ];

  it("no md, a preenchida cresce de leve e a vazia não", () => {
    const { container } = render(
      <CodeField label="Código" length={3} value="12" onValueChange={() => {}} />,
    );
    const [first, second, empty] = boxesOf(container);
    expect(first).toHaveClass("scale-lift");
    expect(second).toHaveClass("scale-lift");
    expect(empty).not.toHaveClass("scale-lift");
  });

  // conferência de 2026-12-02 (D052 e D053): conferindo e desativado, as
  // preenchidas cresciam 5% e o espaço entre as caixinhas caía de 8 para 5 px
  it.each([
    ["conferindo", { busy: true }],
    ["desativado", { disabled: true }],
    ["com erro", { error: "Faltou um número" }],
  ])("%s, nenhuma caixinha cresce", (_, state) => {
    const { container } = render(
      <CodeField label="Código" length={3} value="12" onValueChange={() => {}} {...state} />,
    );
    for (const box of boxesOf(container)) expect(box).not.toHaveClass("scale-lift");
  });
});

describe("CodeField: colar", () => {
  const paste = (input: HTMLElement, text: string) =>
    fireEvent.paste(input, { clipboardData: { getData: () => text } });

  // auditoria de 2026-12-01: o código colado ia para o fim e era cortado, e o
  // antigo ficava
  it("colar um código inteiro troca o que havia, mesmo com o campo cheio", () => {
    render(<CodeField label="Código" length={6} defaultValue="123456" />);
    const input = screen.getByRole("textbox", { name: "Código" });
    paste(input, "482 913");
    expect(input).toHaveValue("482913");
  });

  // auditoria de 2026-12-09: a troca do colar é nossa (preventDefault e o
  // valor novo) e passava por cima do readOnly
  it("só leitura: colar não troca o código nem chama onValueChange", () => {
    const onValueChange = vi.fn();
    render(
      <CodeField
        label="Código"
        length={6}
        defaultValue="123456"
        readOnly
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Código" });
    expect(input).toHaveAttribute("readonly");
    paste(input, "482 913");
    expect(input).toHaveValue("123456");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // R-010: o navegador já não dá o foco a um campo desativado, e por isso a
  // pessoa não cola nem digita nele; o aviso de colar ou de troca que chega
  // por script passava pela troca nossa
  it("desativado: não recebe o foco, e colar ou trocar o texto não muda o código", () => {
    const onValueChange = vi.fn();
    render(
      <CodeField
        label="Código"
        length={6}
        defaultValue="123456"
        disabled
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Código" });
    input.focus();
    expect(input).not.toHaveFocus();
    paste(input, "482 913");
    expect(input).toHaveValue("123456");
    fireEvent.change(input, { target: { value: "999999" } });
    expect(input).toHaveValue("123456");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

// Auditoria de 2026-12-09: no alto contraste do Windows o sistema pinta o
// texto transparente do campo com a cor do texto, e com erro, conferindo ou
// desativado (sem o scale das caixinhas) os números apareciam amontoados por
// cima da primeira caixinha. O jsdom não tem alto contraste: o teste confere
// a classe que desliga as cores do sistema só no campo invisível.
describe("CodeField no alto contraste", () => {
  it.each([
    ["comum", {}],
    ["com erro", { error: "Faltou um número" }],
    ["conferindo", { busy: true }],
    ["desativado", { disabled: true }],
  ])("%s, o texto do campo continua invisível", (_, state) => {
    render(<CodeField label="Código" length={3} value="12" onValueChange={() => {}} {...state} />);
    const input = screen.getByRole("textbox", { name: "Código" });
    expect(input).toHaveClass("text-transparent", "forced-color-adjust-none");
  });
});

describe("CodeField lg desativado", () => {
  it("a preenchida fica com o fundo apagado, sem a cor do tom", () => {
    const { container } = render(
      <CodeField
        label="Código"
        length={3}
        value="12"
        onValueChange={() => {}}
        size="lg"
        disabled
      />,
    );
    const [first] = [...(container.querySelector('[aria-hidden="true"]')?.children ?? [])];
    expect(first).toHaveClass("bg-soft");
    expect(first).not.toHaveClass("bg-brand-soft");
    expect(first).not.toHaveClass("border-brand-strong");
  });
});
