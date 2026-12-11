import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar, AvatarGroup } from "../components/avatar";
import { BackLink } from "../components/back-link";
import { Chapter } from "../components/chapter";
import { Checkbox, CheckboxGroup } from "../components/checkbox";
import { Switch, TextField } from "../components/field";
import { NumberField } from "../components/number-field";
import { Progress } from "../components/progress";
import { RadioGroup } from "../components/radio";
import { Rating } from "../components/rating";

/*
 * LETRA GRANDE NO CELULAR (WCAG 1.4.4 e 1.4.10)
 * Com a letra do navegador em 200%, num celular de 320 ou 390 px, estes
 * componentes passavam da borda da tela (conferência de 2026-12-11, no Chrome,
 * nas páginas da documentação). O jsdom não mede nada: este teste guarda a
 * receita de cada um, para ela não sumir numa mudança. A medida de verdade é
 * no Chrome real.
 */

describe("rótulo dos campos com a letra grande", () => {
  it("a dica desce para o começo da linha de baixo, e o rótulo quebra na própria linha", () => {
    // grow e basis-0: a dica só desce quando não cabe ao lado da palavra mais
    // longa do rótulo; até ali, fica à direita, como antes
    render(<TextField label="Nome do pet" hint="opcional" />);
    expect(screen.getByText("opcional").parentElement).toHaveClass("flex-wrap");
    expect(screen.getByText("Nome do pet")).toHaveClass(
      "max-w-full",
      "grow",
      "basis-0",
      "wrap-break-word",
    );
  });

  it("o nome do CheckboxGroup tem o mesmo desenho do rótulo dos campos", () => {
    // O <legend> copia o FieldLabel (ele não aceita o <p> dele): mudou um, muda o outro
    render(
      <>
        <TextField label="Nome do pet" hint="opcional" />
        <CheckboxGroup label="Porte" hint="opcional">
          <Checkbox name="porte" value="pequeno" label="Pequeno" />
        </CheckboxGroup>
      </>,
    );
    const [fieldHint, groupHint] = screen.getAllByText("opcional");
    const fieldRow = [...(fieldHint?.parentElement?.classList ?? [])];
    expect(fieldRow).toContain("flex-wrap");
    expect(groupHint?.parentElement?.tagName).toBe("LEGEND");
    expect(groupHint?.parentElement).toHaveClass(...fieldRow);
    const fieldLabel = [...screen.getByText("Nome do pet").classList];
    expect(fieldLabel).toEqual(
      expect.arrayContaining(["max-w-full", "grow", "basis-0", "wrap-break-word"]),
    );
    expect(screen.getByText("Porte")).toHaveClass(...fieldLabel);
  });

  it("o valor do Progress desce para o começo da linha de baixo, como a dica dos campos", () => {
    render(<Progress label="Enviando documentos" value={60} locale="pt-BR" />);
    expect(screen.getByText("60%").parentElement).toHaveClass("flex-wrap");
    expect(screen.getByText("Enviando documentos")).toHaveClass(
      "max-w-full",
      "grow",
      "basis-0",
      "wrap-break-word",
    );
  });
});

describe("texto ao lado de um controle, com a letra grande", () => {
  it("a opção do RadioGroup com amostra quebra o texto e deixa a bolinha na tela", () => {
    render(
      <RadioGroup
        label="Cantos"
        options={[
          { value: "redondo", label: "Arredondados", preview: <span>amostra</span> },
          { value: "reto", label: "Retos", preview: <span>amostra</span> },
        ]}
      />,
    );
    expect(screen.getByText("Arredondados").parentElement).toHaveClass(
      "min-w-0",
      "wrap-break-word",
    );
  });

  it("o Switch e o Checkbox quebram o texto e deixam o controle na tela", () => {
    render(
      <>
        <Switch label="Avisos por e-mail" />
        <Checkbox label="Aceito receber as novidades" />
      </>,
    );
    expect(screen.getByText("Avisos por e-mail")).toHaveClass("min-w-0", "wrap-break-word");
    expect(screen.getByText("Aceito receber as novidades")).toHaveClass(
      "min-w-0",
      "wrap-break-word",
    );
  });
});

describe("fileiras que descem de linha com a letra grande", () => {
  it("os avatares do AvatarGroup descem para a linha de baixo", () => {
    render(
      <AvatarGroup label="Pets disponíveis">
        <Avatar name="Thor" />
        <Avatar name="Mel" />
      </AvatarGroup>,
    );
    expect(screen.getByRole("group", { name: "Pets disponíveis" })).toHaveClass(
      "flex-wrap",
      "gap-y-2",
    );
  });

  it("as estrelas do Rating descem para a linha de baixo, sem passar da largura que têm", () => {
    render(<Rating value={4} label="Nota 4 de 5" />);
    expect(screen.getByRole("img", { name: "Nota 4 de 5" })).toHaveClass("flex-wrap", "max-w-full");
  });

  it("o BackLink quebra o texto dentro da pílula, e a bolinha da seta não encolhe", () => {
    render(<BackLink href="/design-system">Voltar ao Hyperion</BackLink>);
    const link = screen.getByRole("link", { name: "Voltar ao Hyperion" });
    expect(link).toHaveClass("max-w-full", "wrap-anywhere", "shrink-0");
    expect(link.firstElementChild).toHaveClass("shrink-0");
  });
});

describe("Chapter com a letra grande", () => {
  it("centralizado, uma palavra maior que a tela quebra, em vez de passar dos dois lados", () => {
    render(<Chapter id="contato" title="Vamos conversar?" />);
    expect(screen.getByRole("heading", { name: "Vamos conversar?" })).toHaveClass("wrap-anywhere");
  });

  it("lado a lado e com tela, a coluna única não cresce além da tela abaixo de lg", () => {
    // sem grid-cols-1, a coluna automática crescia até a palavra mais longa;
    // com ela, a palavra que não cabe na coluna quebra no título
    render(
      <>
        <Chapter
          id="pesquisa"
          layout="split"
          title="O que a pesquisa mostrou"
          body={<p>Texto</p>}
        />
        <Chapter id="tela" layout="media" title="Como ficou" media={<p>Tela</p>} />
      </>,
    );
    for (const name of ["O que a pesquisa mostrou", "Como ficou"]) {
      const heading = screen.getByRole("heading", { name });
      expect(heading.closest(".grid")).toHaveClass("grid-cols-1");
      expect(heading).toHaveClass("wrap-break-word");
    }
  });
});

describe("NumberField com a letra grande", () => {
  const base = {
    label: "Pessoas",
    min: 1,
    max: 10,
    locale: "pt-BR",
    decrementLabel: "Menos uma pessoa",
    incrementLabel: "Mais uma pessoa",
    roleDescription: "campo de número",
  };

  /** A fileira, a caixa e os botões de menos e mais. */
  function parts() {
    const input = screen.getByRole("textbox", { name: "Pessoas" });
    return {
      row: input.closest("[role=group]"),
      box: input.parentElement,
      steppers: [
        screen.getByRole("button", { name: "Menos uma pessoa" }),
        screen.getByRole("button", { name: "Mais uma pessoa" }),
      ],
    };
  }

  it("empilha as peças quando a fileira não cabe: os botões vão para uma linha só deles", () => {
    render(<NumberField {...base} defaultValue={2} />);
    const { row, box, steppers } = parts();
    expect(row).toHaveClass("w-fit", "max-w-full", "flex-wrap");
    expect(box).toHaveClass("grow");
    for (const button of steppers) {
      expect(button).toHaveClass("min-w-target");
      expect(button.className).toContain("var(--number-row)");
    }
  });

  it("a ordem do Tab não muda ao empilhar: os botões ficam fora do Tab", () => {
    // Empilhada, a fileira fica menos, caixa e mais, de cima para baixo, na
    // ordem do código; e só o campo recebe o Tab (as setas mudam o número)
    render(<NumberField {...base} defaultValue={2} />);
    for (const button of parts().steppers) expect(button).toHaveAttribute("tabindex", "-1");
  });

  it("a conta da fileira usa as medidas das peças (md)", () => {
    // Mudou o espaço, a caixa ou o botão? Mude a conta junto: senão a fileira
    // empilha cedo demais, ou passa da tela antes de empilhar
    render(<NumberField {...base} defaultValue={2} />);
    const { row, box, steppers } = parts();
    expect(row).toHaveClass("gap-2");
    expect(box).toHaveClass("basis-20", "grow");
    for (const button of steppers) expect(button).toHaveClass("size-target");
    expect(row?.getAttribute("style")).toContain(
      "--number-row: calc(var(--ds-target-min) * 2 + var(--ds-space) * 24)",
    );
  });

  it("a conta da fileira usa as medidas das peças (lg)", () => {
    // No lg, a conta mede os algarismos do maior número (10: 2 caracteres)
    // em ch, na letra do número: os botões usam essa letra, porque o ch vale
    // a letra de quem usa a variável. A fileira para nos 13rem da caixa
    render(<NumberField {...base} size="lg" defaultValue={2} />);
    const { row, box, steppers } = parts();
    expect(row).toHaveClass("gap-4", "mx-auto");
    expect(row?.className).toContain("var(--ds-field-width-lg)");
    expect(box).toHaveClass("min-w-0", "basis-0", "grow");
    for (const button of steppers) expect(button).toHaveClass("font-display", "text-heading-xl");
    const style = row?.getAttribute("style");
    expect(style).toContain("--number-digits: 2ch");
    expect(style).toContain(
      "--number-row: calc(var(--ds-target-min) * 2 + var(--ds-space) * 8 + var(--number-digits) + var(--ds-border-width-thick) * 2)",
    );
  });
});
