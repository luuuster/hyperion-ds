import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Icon } from "../components/icon";
import { ToggleButton } from "../components/toggle-button";

/** Quem usa guarda o estado. */
function Controlled() {
  const [on, setOn] = useState(true);
  return (
    <ToggleButton pressed={on} onPressedChange={setOn}>
      Negrito
    </ToggleButton>
  );
}

describe("ToggleButton", () => {
  it("é um botão com aria-pressed, e o nome não muda com o estado", () => {
    render(<ToggleButton>Favoritar</ToggleButton>);
    const button = screen.getByRole("button", { name: "Favoritar", pressed: false });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAccessibleName("Favoritar");
  });

  it("avisa o estado novo a cada clique", () => {
    const onPressedChange = vi.fn();
    render(<ToggleButton onPressedChange={onPressedChange}>Salvar</ToggleButton>);
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(onPressedChange.mock.lastCall?.[0]).toBe(true);
  });

  it("segue o estado de quem usa (pressed)", () => {
    render(<Controlled />);
    const button = screen.getByRole("button", { name: "Negrito", pressed: true });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
  });

  it("dentro de um formulário, não envia (type button)", () => {
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <ToggleButton>Lembrar de mim</ToggleButton>
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Lembrar de mim" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("desativado, não liga", () => {
    render(<ToggleButton disabled>Curtir</ToggleButton>);
    const button = screen.getByRole("button", { name: "Curtir" });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toBeDisabled();
  });

  it("só com ícone: quadrado, com o nome no aria-label e o ícone cheio quando ligado", () => {
    render(
      <ToggleButton iconOnly fillIcon aria-label="Favoritar" defaultPressed className="extra">
        <Icon name="heart" />
      </ToggleButton>,
    );
    const button = screen.getByRole("button", { name: "Favoritar", pressed: true });
    expect(button.className).toContain("w-(--ds-button-height-md)");
    expect(button.className).toContain("aria-pressed:[&_svg]:fill-current");
    expect(button).toHaveClass("extra");
  });

  it("ligado, usa a cor do escolhido, a mesma do filtro e da caixa marcada", () => {
    render(<ToggleButton>Negrito</ToggleButton>);
    const { className } = screen.getByRole("button", { name: "Negrito" });
    expect(className).toContain("aria-pressed:bg-control-selected");
    expect(className).toContain("aria-pressed:text-control-selected-fg");
    expect(className).toContain("aria-pressed:forced-selected");
  });

  it("fullWidth ocupa a largura toda, como o Button", () => {
    render(
      <>
        <ToggleButton fullWidth>Me avise</ToggleButton>
        <ToggleButton>Salvar</ToggleButton>
      </>,
    );
    expect(screen.getByRole("button", { name: "Me avise" })).toHaveClass("w-full");
    expect(screen.getByRole("button", { name: "Salvar" })).not.toHaveClass("w-full");
  });
});
