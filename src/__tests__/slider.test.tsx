import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Slider } from "../components/slider";

const years = (n: number) => `${n} anos`;

describe("Slider", () => {
  it("uma alça: um controle com nome e valor em texto", () => {
    render(
      <Slider value={30} onValueChange={() => {}} max={60} thumbLabels="Tempo" valueText={years} />,
    );
    const thumb = screen.getByRole("slider", { name: "Tempo" });
    expect(thumb).toHaveAttribute("aria-valuetext", "30 anos");
  });

  it("intervalo: duas alças, cada uma com o próprio nome", () => {
    render(
      <Slider
        value={[2, 8]}
        onValueChange={() => {}}
        max={15}
        thumbLabels={["Idade mínima", "Idade máxima"]}
        valueText={years}
      />,
    );
    expect(screen.getByRole("slider", { name: "Idade mínima" })).toHaveAttribute(
      "aria-valuetext",
      "2 anos",
    );
    expect(screen.getByRole("slider", { name: "Idade máxima" })).toHaveAttribute(
      "aria-valuetext",
      "8 anos",
    );
  });

  it("anda pelo teclado e avisa o valor novo no mesmo formato", () => {
    const onValueChange = vi.fn();
    render(
      <Slider
        value={[2, 8]}
        onValueChange={onValueChange}
        max={15}
        thumbLabels={["Idade mínima", "Idade máxima"]}
        valueText={years}
      />,
    );
    fireEvent.keyDown(screen.getByRole("slider", { name: "Idade máxima" }), { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenLastCalledWith([2, 9]);
  });
});

// Auditoria de 2026-12-09: o Slider não tinha nome visível, ajuda, erro nem
// onBlur, e a página das peças de campo dizia que tinha.
describe("Slider como campo: nome, ajuda, erro e saída", () => {
  const range = (props: { error?: string; onBlur?: () => void }) => (
    <Slider
      label="Idade"
      hint="opcional"
      description="De 0 a 15 anos."
      defaultValue={[2, 8]}
      max={15}
      thumbLabels={["Idade mínima", "Idade máxima"]}
      valueText={years}
      {...props}
    />
  );

  it("o nome visível (label) dá nome ao grupo da barra, e o hint aparece ao lado", () => {
    render(range({}));
    // o jsdom não aplica o flex do rótulo, então junta os dois textos sem espaço
    expect(screen.getByRole("group", { name: /^Idade\s?opcional$/ })).toBeInTheDocument();
    expect(screen.getByText("opcional")).toHaveClass("text-fg-mid");
    // cada alça continua com o próprio nome
    expect(screen.getByRole("slider", { name: "Idade mínima" })).toBeInTheDocument();
  });

  it("tocar no nome leva o foco à alça, quando há uma só", () => {
    render(
      <Slider label="Tempo" defaultValue={30} max={60} thumbLabels="Tempo" valueText={years} />,
    );
    fireEvent.click(screen.getByText("Tempo"));
    expect(screen.getByRole("slider", { name: "Tempo" })).toHaveFocus();
  });

  it("a ajuda e o erro entram no aria-describedby de cada alça", () => {
    render(range({ error: "Escolha uma idade mínima menor que a máxima." }));
    for (const name of ["Idade mínima", "Idade máxima"]) {
      expect(screen.getByRole("slider", { name })).toHaveAccessibleDescription(
        "De 0 a 15 anos. Escolha uma idade mínima menor que a máxima.",
      );
    }
  });

  it("com erro, as alças ficam inválidas; sem erro, deixam de ficar", () => {
    const { rerender } = render(range({ error: "Escolha uma idade mínima menor." }));
    for (const name of ["Idade mínima", "Idade máxima"]) {
      expect(screen.getByRole("slider", { name })).toHaveAttribute("aria-invalid", "true");
    }
    expect(screen.getByText("Escolha uma idade mínima menor.")).toBeInTheDocument();
    rerender(range({}));
    for (const name of ["Idade mínima", "Idade máxima"]) {
      expect(screen.getByRole("slider", { name })).not.toHaveAttribute("aria-invalid");
    }
  });

  it("onBlur: chamado quando o foco sai da barra, e não ao passar de uma alça para a outra", () => {
    const onBlur = vi.fn();
    render(
      <>
        {range({ onBlur })}
        <button type="button">Depois</button>
      </>,
    );
    const min = screen.getByRole("slider", { name: "Idade mínima" });
    const max = screen.getByRole("slider", { name: "Idade máxima" });
    fireEvent.blur(min, { relatedTarget: max });
    expect(onBlur).not.toHaveBeenCalled();
    fireEvent.blur(max, { relatedTarget: screen.getByRole("button", { name: "Depois" }) });
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("desativado: a alça não recebe foco, e a barra fica apagada com o cursor de não dá", () => {
    render(
      <Slider
        value={30}
        onValueChange={() => {}}
        max={60}
        thumbLabels="Tempo"
        valueText={years}
        disabled
      />,
    );
    const thumb = screen.getByRole("slider", { name: "Tempo" });
    // input desativado: fora do Tab, e sem foco nem teclado no navegador
    expect(thumb).toBeDisabled();
    act(() => thumb.focus());
    expect(thumb).not.toHaveFocus();
    // o apagado e o cursor vêm do data-disabled que a Base UI põe na barra
    const bar = thumb.closest('[data-disabled][class~="data-disabled:opacity-disabled"]');
    expect(bar).toHaveClass("data-disabled:cursor-not-allowed");
  });
});

// R-011: a receita da Base UI para o nome. Uma alça, o Slider.Label; duas, um
// <fieldset> com <legend>. A ajuda e o erro chegam ao <input type="range"> de
// cada alça, o controle que o leitor de tela anuncia
describe("Slider: o nome com uma e com duas alças", () => {
  it("duas alças: um fieldset com legend, e cada alça só com o próprio nome", () => {
    render(
      <Slider
        label="Idade"
        description="De 0 a 15 anos."
        error="Escolha uma idade mínima menor."
        defaultValue={[2, 8]}
        max={15}
        thumbLabels={["Idade mínima", "Idade máxima"]}
        valueText={years}
      />,
    );
    const group = screen.getByRole("group", { name: "Idade" });
    expect(group.tagName).toBe("FIELDSET");
    expect(group.querySelector(":scope > legend")).toHaveTextContent("Idade");
    for (const name of ["Idade mínima", "Idade máxima"]) {
      const thumb = screen.getByRole("slider", { name });
      // o nome é só o da alça (o do grupo vem do fieldset, uma vez)
      expect(thumb).toHaveAccessibleName(name);
      expect(thumb.tagName).toBe("INPUT");
      expect(thumb).toHaveAccessibleDescription("De 0 a 15 anos. Escolha uma idade mínima menor.");
    }
  });

  it("uma alça: o rótulo da Base UI dá nome ao grupo, e a alça leva a ajuda", () => {
    render(
      <Slider
        label="Tempo por treino"
        description="De 10 a 90 minutos."
        defaultValue={30}
        max={90}
        thumbLabels="Minutos por treino"
        valueText={years}
      />,
    );
    const group = screen.getByRole("group", { name: "Tempo por treino" });
    expect(group.tagName).toBe("DIV");
    expect(group.querySelector("legend")).toBeNull();
    const thumb = screen.getByRole("slider", { name: "Minutos por treino" });
    expect(thumb).toHaveAccessibleName("Minutos por treino");
    expect(thumb).toHaveAccessibleDescription("De 10 a 90 minutos.");
  });
});

describe("Slider com o atributo form", () => {
  it("liga as alças a um formulário de fora: envia o valor e volta ao de partida ao limpar", () => {
    render(
      <>
        <form id="filtro" aria-label="Filtro" />
        <Slider
          name="idade"
          form="filtro"
          defaultValue={[2, 8]}
          max={15}
          thumbLabels={["Idade mínima", "Idade máxima"]}
          valueText={years}
        />
      </>,
    );
    const form = screen.getByRole("form", { name: "Filtro" });
    if (!(form instanceof HTMLFormElement)) throw new Error("teste: o formulário não foi montado");
    for (const thumb of screen.getAllByRole("slider"))
      expect(thumb).toHaveAttribute("form", "filtro");
    expect(new FormData(form).getAll("idade")).toEqual(["2", "8"]);
    fireEvent.keyDown(screen.getByRole("slider", { name: "Idade máxima" }), { key: "ArrowRight" });
    expect(new FormData(form).getAll("idade")).toEqual(["2", "9"]);
    act(() => form.reset());
    expect(screen.getByRole("slider", { name: "Idade máxima" })).toHaveAttribute(
      "aria-valuenow",
      "8",
    );
  });
});
