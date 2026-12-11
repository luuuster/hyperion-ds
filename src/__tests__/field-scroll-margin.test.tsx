import { render, screen } from "@testing-library/react";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import { Autocomplete } from "../components/autocomplete";
import { Checkbox } from "../components/checkbox";
import { CodeField } from "../components/code-field";
import { ColorField } from "../components/color-field";
import { Switch, TextField } from "../components/field";
import { fieldScrollMargin } from "../components/field-parts";
import { FileUpload } from "../components/file-upload";
import { NumberField } from "../components/number-field";
import { RadioGroup } from "../components/radio";
import { Select } from "../components/select";

/**
 * Cada campo e a peça que recebe o foco quando o envio para nele. O jsdom não
 * rola a página: o teste confere a classe e a regra que o Tailwind gera, e a
 * rolagem de verdade foi medida no Chrome (receita R-028, os 4 casos, e o
 * Select, o RadioGroup e o Switch vindo de cima e de baixo).
 */
const fields: [string, () => HTMLElement][] = [
  [
    "TextField",
    () => {
      render(<TextField label="Nome" required />);
      return screen.getByRole("textbox", { name: "Nome" });
    },
  ],
  [
    "TextField de várias linhas",
    () => {
      render(<TextField label="Mensagem" multiline required />);
      return screen.getByRole("textbox", { name: "Mensagem" });
    },
  ],
  [
    "Select",
    () => {
      render(
        <Select
          label="Porte"
          required
          options={[
            { value: "p", label: "Pequeno" },
            { value: "g", label: "Grande" },
          ]}
        />,
      );
      return screen.getByRole("combobox", { name: "Porte" });
    },
  ],
  [
    "Autocomplete",
    () => {
      render(
        <Autocomplete label="Raça" required options={["Labrador"]} emptyText="Nada encontrado." />,
      );
      return screen.getByRole("combobox", { name: "Raça" });
    },
  ],
  [
    "NumberField",
    () => {
      render(
        <NumberField
          label="Pessoas"
          min={1}
          max={10}
          locale="pt-BR"
          decrementLabel="Menos uma pessoa"
          incrementLabel="Mais uma pessoa"
          roleDescription="campo de número"
          required
        />,
      );
      return screen.getByRole("textbox", { name: "Pessoas" });
    },
  ],
  [
    "CodeField",
    () => {
      render(<CodeField label="Código do SMS" length={6} required />);
      return screen.getByRole("textbox", { name: "Código do SMS" });
    },
  ],
  [
    "ColorField",
    () => {
      render(<ColorField locale="pt-BR" label="Cor da marca" defaultValue="#7C3AED" />);
      return screen.getByRole("textbox", { name: "Cor da marca" });
    },
  ],
  [
    "FileUpload",
    () => {
      render(
        <FileUpload
          label="Documentos"
          required
          buttonText="Escolher arquivos"
          dropText="ou arraste os arquivos para cá"
          removeLabel="Remover {name}"
          listText="Arquivos na lista: {count}."
          removedText="{name} saiu da lista."
          typeErrorText="{name} não é PDF."
          sizeErrorText="{name} é grande demais."
        />,
      );
      return screen.getByLabelText(/^Documentos/);
    },
  ],
  [
    "Checkbox",
    () => {
      render(<Checkbox label="Aceito os termos" required />);
      return screen.getByRole("checkbox", { name: "Aceito os termos" });
    },
  ],
  [
    "Switch",
    () => {
      render(<Switch label="Receber avisos" required />);
      return screen.getByRole("switch", { name: "Receber avisos" });
    },
  ],
  [
    "RadioGroup (a opção)",
    () => {
      render(<RadioGroup label="Porte" required options={porte} />);
      return screen.getByRole("radio", { name: "Pequeno" });
    },
  ],
];

const porte = [
  { value: "p", label: "Pequeno" },
  { value: "g", label: "Grande" },
];

describe("Campos: a frase de erro aparece junto quando a página rola até o campo (R-028)", () => {
  it.each(fields)("%s: a peça que recebe o foco tem a folga de rolagem", (_, focusable) => {
    expect(focusable()).toHaveClass(fieldScrollMargin);
  });

  it("RadioGroup: a folga vale também no campo escondido da Base UI, até onde o navegador rola", async () => {
    const { container } = render(<RadioGroup label="Porte" required options={porte} />);
    const hidden = container.querySelectorAll('input[type="radio"]');
    expect(hidden).toHaveLength(2);
    // a regra mora no <label> de cada opção e vale para o input filho dele
    // o nome sai da constante: se fieldScrollMargin mudar e o radio.tsx não,
    // o teste quebra
    const inputRule = `[&>input]:${fieldScrollMargin}`;
    for (const input of hidden) {
      expect(input.parentElement).toHaveClass(inputRule);
    }
    const css = (await compile("@theme { --spacing: 0.25rem; } @tailwind utilities;")).build([
      inputRule,
    ]);
    // a regra vale para o input filho direto do <label>, com a mesma folga
    // dos outros campos. O seletor também sai da constante, com os sinais
    // escapados como o Tailwind escreve
    const selector = `.${inputRule.replace(/[[\]&>:]/g, (sign) => `\\${sign}`)} > input {`;
    expect(css).toContain(selector);
    const block = css.slice(css.indexOf(selector));
    expect(block.slice(0, block.indexOf("}"))).toContain(
      "scroll-margin-block: calc(var(--spacing) * 16);",
    );
  });

  it("a folga vale acima e abaixo, na escala de espaço do tema (4rem com a escala padrão)", async () => {
    // sem a escala de espaço (--spacing, que o tema do Hyperion liga a --ds-space),
    // o Tailwind não gera a classe
    const css = (await compile("@theme { --spacing: 0.25rem; } @tailwind utilities;")).build([
      fieldScrollMargin,
    ]);
    expect(css).toContain("scroll-margin-block: calc(var(--spacing) * 16);");
  });
});
