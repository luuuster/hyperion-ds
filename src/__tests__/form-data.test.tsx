import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Autocomplete } from "../components/autocomplete";
import { Checkbox } from "../components/checkbox";
import { CodeField } from "../components/code-field";
import { ColorField } from "../components/color-field";
import { Switch, TextField } from "../components/field";
import { FileUpload } from "../components/file-upload";
import { NumberField } from "../components/number-field";
import { RadioGroup } from "../components/radio";
import { Select } from "../components/select";
import { Slider } from "../components/slider";
import { ToggleChipChoice } from "../components/toggle-chip";

/**
 * FORMULÁRIO DE VERDADE: o que vai no envio (FormData, o mesmo que o
 * navegador e o <form action> do React 19 leem) e a limpeza (form.reset(),
 * o <button type="reset"> e o React 19 depois de enviar). Cada campo com
 * `name` manda o próprio valor e volta ao de partida junto com os nativos
 * (auditoria de 2026-12-01: antes, só os nativos voltavam).
 */

class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeEach(() => vi.stubGlobal("ResizeObserver", NoopObserver));
afterEach(() => vi.unstubAllGlobals());

const numberTexts = {
  min: 1,
  max: 10,
  locale: "pt-BR",
  decrementLabel: "Menos uma pessoa",
  incrementLabel: "Mais uma pessoa",
  roleDescription: "campo de número",
};

function Form() {
  return (
    <form aria-label="Pedido">
      <TextField name="nome" label="Nome" defaultValue="Ana" />
      <Checkbox name="aceito" value="sim" label="Aceito" defaultChecked />
      <Switch name="avisos" label="Avisos" />
      <RadioGroup
        name="contato"
        label="Contato"
        defaultValue="email"
        options={[
          { value: "email", label: "E-mail" },
          { value: "tel", label: "Telefone" },
        ]}
      />
      <Select
        name="porte"
        label="Porte"
        defaultValue="g"
        options={[
          { value: "p", label: "Pequeno" },
          { value: "g", label: "Grande" },
        ]}
      />
      <NumberField name="pessoas" label="Pessoas" defaultValue={2} {...numberTexts} />
      <Slider
        name="tempo"
        thumbLabels="Tempo"
        defaultValue={30}
        max={60}
        valueText={(n) => `${n} anos`}
      />
      <CodeField name="codigo" label="Código" length={4} defaultValue="12" />
      <ColorField name="cor" label="Cor" locale="pt-BR" defaultValue="#7C3AED" />
    </form>
  );
}

const sent = () => {
  const form = screen.getByRole("form", { name: "Pedido" });
  if (!(form instanceof HTMLFormElement)) throw new Error("teste: o formulário não foi montado");
  return { form, data: Object.fromEntries(new FormData(form)) };
};

// Busca pelo id, e não pelo papel: com a lista do Autocomplete aberta, a
// Base UI esconde do leitor de tela (aria-hidden) o que fica fora dela, e o
// formulário vazio, ao lado dos campos, é um desses
const outside = () => {
  const form = document.getElementById("pedido");
  if (!(form instanceof HTMLFormElement)) throw new Error("teste: o formulário não foi montado");
  return { form, data: Object.fromEntries(new FormData(form)) };
};

const starting = {
  nome: "Ana",
  aceito: "sim",
  contato: "email",
  porte: "g",
  pessoas: "2",
  tempo: "30",
  codigo: "12",
  cor: "#7C3AED",
};

describe("Formulário (envio e limpeza)", () => {
  it("cada campo com name vai no envio com o valor de partida", () => {
    render(<Form />);
    expect(sent().data).toEqual(starting);
  });

  it("depois de mudar tudo, limpar o formulário volta cada campo ao de partida", async () => {
    render(<Form />);
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), { target: { value: "Bia" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Aceito" }));
    fireEvent.click(screen.getByRole("switch", { name: "Avisos" }));
    fireEvent.click(screen.getByRole("radio", { name: "Telefone" }));
    fireEvent.click(screen.getByRole("combobox", { name: /Porte/ }));
    const small = await screen.findByRole("option", { name: "Pequeno" });
    // a Base UI ignora o clique logo depois de abrir a lista (o mesmo toque que
    // abriu não escolhe uma opção sem querer): espera como uma pessoa faria
    await act(() => new Promise((done) => setTimeout(done, 450)));
    // o toque inteiro, como no navegador: apertar, soltar e o clique
    fireEvent.pointerDown(small, { pointerType: "mouse" });
    fireEvent.mouseDown(small);
    fireEvent.pointerUp(small, { pointerType: "mouse" });
    fireEvent.mouseUp(small);
    fireEvent.click(small);
    fireEvent.click(screen.getByRole("button", { name: "Mais uma pessoa" }));
    const thumb = screen.getByRole("slider", { name: "Tempo" });
    act(() => thumb.focus());
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    fireEvent.change(screen.getByRole("textbox", { name: "Código" }), {
      target: { value: "1234" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Cor" }), {
      target: { value: "#000000" },
    });

    await waitFor(() =>
      expect(sent().data).toMatchObject({
        nome: "Bia",
        avisos: "on",
        contato: "tel",
        porte: "p",
        pessoas: "3",
        tempo: "31",
        codigo: "1234",
        cor: "#000000",
      }),
    );
    expect(sent().data).not.toHaveProperty("aceito");

    act(() => sent().form.reset());
    await waitFor(() => expect(sent().data).toEqual(starting));
    // e a tela acompanha o valor (não só o campo escondido)
    expect(screen.getByRole("radio", { name: "E-mail" })).toBeChecked();
    expect(screen.getByRole("textbox", { name: "Pessoas" })).toHaveValue("2");
    expect(screen.getByRole("textbox", { name: "Código" })).toHaveValue("12");
  });

  it("Autocomplete e FileUpload também voltam ao de partida", async () => {
    render(
      <form aria-label="Pedido">
        <Autocomplete
          name="raca"
          label="Raça"
          defaultValue="Poodle"
          options={["Poodle", "Persa"]}
          emptyText="Nada encontrado."
        />
        <FileUpload
          name="docs"
          label="Documentos"
          buttonText="Escolher arquivos"
          dropText="ou arraste para cá"
          removeLabel="Remover {name}"
          listText="Arquivos na lista: {count}."
          removedText="{name} saiu da lista."
          typeErrorText="{name} não serve."
          sizeErrorText="{name} é grande demais."
        />
      </form>,
    );
    const field = screen.getByRole("combobox", { name: "Raça" });
    await act(async () => {
      fireEvent.input(field, { target: { value: "Pe" }, inputType: "insertText" });
    });
    fireEvent.change(screen.getByLabelText(/Documentos/), {
      target: { files: [new File(["x"], "rg.pdf", { type: "application/pdf" })] },
    });
    expect(await screen.findByText("rg.pdf")).toBeInTheDocument();
    act(() => sent().form.reset());
    await waitFor(() => expect(field).toHaveValue("Poodle"));
    await waitFor(() => expect(screen.queryByText("rg.pdf")).toBeNull());
  });

  it("um campo fora do <form>, ligado pelo atributo form, volta junto", async () => {
    render(
      <>
        <form id="pedido" aria-label="Pedido" />
        <NumberField
          name="pessoas"
          label="Pessoas"
          defaultValue={2}
          form="pedido"
          {...numberTexts}
        />
        <CodeField name="codigo" label="Código" length={4} defaultValue="12" form="pedido" />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mais uma pessoa" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Código" }), {
      target: { value: "1234" },
    });
    await waitFor(() => expect(sent().data).toMatchObject({ pessoas: "3", codigo: "1234" }));
    act(() => sent().form.reset());
    await waitFor(() => expect(sent().data).toEqual({ pessoas: "2", codigo: "12" }));
  });

  // Os quatro campos que o CHANGELOG da 0.5.0 citava e não aceitavam o
  // atributo form (conferência de 2026-12-02): fora do <form>, o valor vai
  // no envio e volta ao de partida quando ele é limpo
  it("Select, RadioGroup, Autocomplete e FileUpload fora do <form> vão no envio e voltam", async () => {
    render(
      <>
        <form id="pedido" aria-label="Pedido" />
        <RadioGroup
          name="contato"
          label="Contato"
          form="pedido"
          defaultValue="email"
          options={[
            { value: "email", label: "E-mail" },
            { value: "tel", label: "Telefone" },
          ]}
        />
        <Select
          name="porte"
          label="Porte"
          form="pedido"
          defaultValue="g"
          options={[
            { value: "p", label: "Pequeno" },
            { value: "g", label: "Grande" },
          ]}
        />
        <Autocomplete
          name="raca"
          label="Raça"
          form="pedido"
          defaultValue="Poodle"
          options={["Poodle", "Persa"]}
          emptyText="Nada encontrado."
        />
        <FileUpload
          name="docs"
          label="Documentos"
          form="pedido"
          buttonText="Escolher arquivos"
          dropText="ou arraste para cá"
          removeLabel="Remover {name}"
          listText="Arquivos na lista: {count}."
          removedText="{name} saiu da lista."
          typeErrorText="{name} não serve."
          sizeErrorText="{name} é grande demais."
        />
      </>,
    );
    await waitFor(() =>
      expect(outside().data).toMatchObject({ contato: "email", porte: "g", raca: "Poodle" }),
    );
    fireEvent.click(screen.getByRole("radio", { name: "Telefone" }));
    // o Select troca de valor antes da limpeza, para o teste provar que ele volta
    fireEvent.click(screen.getByRole("combobox", { name: /Porte/ }));
    const small = await screen.findByRole("option", { name: "Pequeno" });
    // a Base UI ignora o clique logo depois de abrir a lista: espera como uma pessoa
    await act(() => new Promise((done) => setTimeout(done, 450)));
    fireEvent.pointerDown(small, { pointerType: "mouse" });
    fireEvent.mouseDown(small);
    fireEvent.pointerUp(small, { pointerType: "mouse" });
    fireEvent.mouseUp(small);
    fireEvent.click(small);
    await waitFor(() => expect(outside().data).toMatchObject({ porte: "p" }));
    const breed = screen.getByRole("combobox", { name: "Raça" });
    await act(async () => {
      fireEvent.input(breed, { target: { value: "Pe" }, inputType: "insertText" });
    });
    const rg = new File(["x"], "rg.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText(/Documentos/), { target: { files: [rg] } });
    expect(await screen.findByText("rg.pdf")).toBeInTheDocument();
    await waitFor(() =>
      expect(outside().data).toMatchObject({ contato: "tel", porte: "p", raca: "Pe" }),
    );
    // o arquivo de verdade está no campo que o formulário envia
    expect(screen.getByLabelText<HTMLInputElement>(/Documentos/).form).toBe(outside().form);

    act(() => outside().form.reset());
    await waitFor(() =>
      expect(outside().data).toMatchObject({ contato: "email", porte: "g", raca: "Poodle" }),
    );
    // a lista do Autocomplete ainda aberta esconde o resto (hidden: true)
    expect(screen.getByRole("radio", { name: "E-mail", hidden: true })).toBeChecked();
    expect(breed).toHaveValue("Poodle");
    await waitFor(() => expect(screen.queryByText("rg.pdf")).toBeNull());
  });

  it("a escolha única (ToggleChipChoice) volta à de partida, na tela e no envio", async () => {
    render(
      <form aria-label="Pedido">
        <ToggleChipChoice
          name="especie"
          label="Espécie"
          defaultValue="all"
          options={[
            { value: "all", label: "Todos" },
            { value: "dog", label: "Cães" },
          ]}
        />
      </form>,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Cães" }));
    await waitFor(() => expect(sent().data).toEqual({ especie: "dog" }));
    act(() => sent().form.reset());
    await waitFor(() => expect(screen.getByRole("radio", { name: "Todos" })).toBeChecked());
    expect(screen.getByRole("radio", { name: "Cães" })).not.toBeChecked();
    expect(sent().data).toEqual({ especie: "all" });
  });

  it("limpar o formulário não tira o foco do campo de número", async () => {
    render(
      <form aria-label="Pedido">
        <NumberField name="pessoas" label="Pessoas" defaultValue={2} {...numberTexts} />
      </form>,
    );
    const field = screen.getByRole("textbox", { name: "Pessoas" });
    fireEvent.click(screen.getByRole("button", { name: "Mais uma pessoa" }));
    act(() => field.focus());
    act(() => sent().form.reset());
    await waitFor(() => expect(field).toHaveValue("2"));
    // o mesmo campo, ainda com o foco (antes ele era montado de novo)
    expect(screen.getByRole("textbox", { name: "Pessoas" })).toBe(field);
    expect(field).toHaveFocus();
  });
});

// Com required e sem name, cada opção escondida da Base UI ficava sem nome. O
// Chrome não confere opção obrigatória sem nome, e o formulário ia sem nada
// marcado; o jsdom segue a regra do HTML, em que cada opção desmarcada fica
// inválida (revisão de 2026-12-10, G3). Agora o grupo cria um nome (useId)
describe("RadioGroup obrigatório sem name", () => {
  const payment = [
    { value: "pix", label: "Pix" },
    { value: "boleto", label: "Boleto" },
  ];
  const delivery = [
    { value: "casa", label: "Em casa" },
    { value: "loja", label: "Na loja" },
  ];
  // os campos escondidos das opções, que o navegador confere e envia
  const namesIn = (group: string) =>
    [
      ...screen
        .getByRole("radiogroup", { name: group })
        .querySelectorAll<HTMLInputElement>('input[type="radio"]'),
    ].map((radio) => radio.name);
  const valid = (form: HTMLFormElement) => {
    let result = true;
    act(() => {
      result = form.checkValidity();
    });
    return result;
  };

  it("o grupo cria um nome: sem opção o formulário não vai, e o nome criado vai no envio", async () => {
    render(
      <form aria-label="Pedido">
        <RadioGroup label="Pagamento" options={payment} required />
      </form>,
    );
    const names = namesIn("Pagamento");
    const name = names[0] ?? "";
    expect(name).not.toBe("");
    expect(names).toEqual([name, name]);
    expect(valid(sent().form)).toBe(false);
    fireEvent.click(screen.getByRole("radio", { name: "Boleto" }));
    await waitFor(() => expect(sent().data).toEqual({ [name]: "boleto" }));
    expect(valid(sent().form)).toBe(true);
  });

  it("dois grupos sem name ganham nomes diferentes: um não responde pelo outro", async () => {
    render(
      <form aria-label="Pedido">
        <RadioGroup label="Pagamento" options={payment} required />
        <RadioGroup label="Entrega" options={delivery} required />
      </form>,
    );
    expect(namesIn("Pagamento")[0]).not.toBe(namesIn("Entrega")[0]);
    fireEvent.click(screen.getByRole("radio", { name: "Pix" }));
    await waitFor(() => expect(screen.getByRole("radio", { name: "Pix" })).toBeChecked());
    expect(valid(sent().form)).toBe(false);
  });

  it("o name de quem usa continua, e sem required nada muda: sem nome, fora do envio", async () => {
    render(
      <form aria-label="Pedido">
        <RadioGroup label="Pagamento" name="pagamento" options={payment} required />
        <RadioGroup label="Entrega" options={delivery} />
      </form>,
    );
    expect(namesIn("Pagamento")).toEqual(["pagamento", "pagamento"]);
    expect(namesIn("Entrega")).toEqual(["", ""]);
    fireEvent.click(screen.getByRole("radio", { name: "Pix" }));
    fireEvent.click(screen.getByRole("radio", { name: "Na loja" }));
    await waitFor(() => expect(sent().data).toEqual({ pagamento: "pix" }));
  });

  // O balão do navegador nasce no campo escondido, e o foco passa para a
  // bolinha: no Chrome, a mensagem não chegava ao leitor de tela (auditoria de
  // acessibilidade de 2026-12-10). Ela vai para o erro embaixo do grupo
  it("sem opção, a mensagem do navegador fica embaixo do grupo, ligada a ele, e some ao marcar e ao limpar", async () => {
    render(
      <form aria-label="Pedido">
        <RadioGroup label="Pagamento" options={payment} required />
      </form>,
    );
    const group = screen.getByRole("radiogroup", { name: "Pagamento" });
    const firstHidden = group.querySelector<HTMLInputElement>('input[type="radio"]');
    expect(screen.queryByRole("alert")).toBeNull();
    expect(valid(sent().form)).toBe(false);
    const browserMessage = firstHidden?.validationMessage ?? "";
    expect(browserMessage).not.toBe("");
    expect(await screen.findByRole("alert")).toHaveTextContent(browserMessage);
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAccessibleDescription(browserMessage);
    // marcar uma opção apaga o erro
    fireEvent.click(screen.getByRole("radio", { name: "Boleto" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(group).not.toHaveAttribute("aria-invalid");
    // limpar o formulário também: volta sem opção e sem erro
    act(() => sent().form.reset());
    expect(valid(sent().form)).toBe(false);
    expect(await screen.findByRole("alert")).toHaveTextContent(browserMessage);
    act(() => sent().form.reset());
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("o error de quem usa vem antes da mensagem do navegador", async () => {
    render(
      <form aria-label="Pedido">
        <RadioGroup label="Pagamento" options={payment} required error="Escolha como pagar." />
      </form>,
    );
    expect(valid(sent().form)).toBe(false);
    expect(await screen.findByRole("alert")).toHaveTextContent("Escolha como pagar.");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });
});
