import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { AppBar } from "../components/app-bar";
import { Button } from "../components/button";

const back = (
  <Button iconOnly variant="ghost" aria-label="Voltar">
    ←
  </Button>
);

describe("AppBar", () => {
  it("é um header com o título da tela (h1 por padrão) e as peças de cada lado", () => {
    const { container } = render(
      <AppBar title="Pix" navigation={back} actions={<Button aria-label="Ajuda">?</Button>} />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Pix" })).toBeInTheDocument();
    expect(container.querySelector("header")).toContainElement(screen.getByRole("heading"));
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual(["Voltar", "Ajuda"]);
  });

  it("titleAs troca o nível do título, sem mudar o tamanho", () => {
    render(<AppBar title="Perfil" titleAs="h2" />);
    expect(screen.getByRole("heading", { level: 2, name: "Perfil" })).toHaveClass(
      "text-heading-sm",
    );
  });

  it("com titleRef, o título aceita foco por código, fora da ordem do Tab", () => {
    const ref = createRef<HTMLHeadingElement>();
    render(<AppBar title="Pagamento" titleRef={ref} />);
    expect(ref.current).toHaveAttribute("tabindex", "-1");
    ref.current?.focus();
    expect(ref.current).toHaveFocus();
  });

  it("sem titleRef, o título não aceita foco", () => {
    render(<AppBar title="Início" />);
    expect(screen.getByRole("heading")).not.toHaveAttribute("tabindex");
  });

  it("centralizado, os três lugares existem mesmo sem botão; no começo, só os usados", () => {
    const { container, rerender } = render(<AppBar title="Início" />);
    expect(container.querySelector("header > div")?.children).toHaveLength(3);
    rerender(<AppBar title="Início" titleAlign="start" />);
    expect(container.querySelector("header > div")?.children).toHaveLength(1);
  });

  // Com a letra do navegador em 200% num celular, a barra fica abaixo de 16rem:
  // o título vai para a linha de baixo, inteira, e não vira uma letra por linha
  it("a barra mede o próprio espaço: estreita, o título ganha uma linha só dele", () => {
    const { container } = render(<AppBar title="Mensagens" navigation={back} />);
    expect(container.querySelector("header")).toHaveClass("@container");
    expect(container.querySelector("header > div")).toHaveClass(
      "@max-3xs:grid",
      "@max-3xs:grid-cols-[auto_minmax(0,1fr)_auto]",
    );
    // wrap-anywhere: a palavra longa quebra em vez de alargar as colunas
    expect(screen.getByRole("heading")).toHaveClass(
      "@max-3xs:col-span-3",
      "@max-3xs:row-start-2",
      "wrap-anywhere",
    );
  });

  it("sticky prende a barra no alto; className entra no fim", () => {
    const { container } = render(<AppBar title="Início" sticky className="extra" />);
    expect(container.querySelector("header")).toHaveClass("sticky", "top-0", "extra");
  });
});
