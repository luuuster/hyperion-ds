import { act, fireEvent, render, screen } from "@testing-library/react";
import { type FormEvent, type KeyboardEvent, useState } from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Autocomplete } from "../components/autocomplete";
import { Calendar } from "../components/calendar";
import { Checkbox } from "../components/checkbox";
import { TextField } from "../components/field";
import { FileUpload } from "../components/file-upload";
import { NumberField } from "../components/number-field";
import { ptBR } from "../locale";

/**
 * AUDITORIA DE 2026-12-09, CAMPOS DE FORMULÁRIO: cada teste aqui falha com o
 * código de antes da correção (conferido trocando o arquivo pelo antigo).
 */

class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeEach(() => vi.stubGlobal("ResizeObserver", NoopObserver));
afterEach(() => vi.unstubAllGlobals());

const formOf = (name: string) => {
  const form = screen.getByRole("form", { name });
  if (!(form instanceof HTMLFormElement)) throw new Error("teste: o formulário não foi montado");
  return form;
};
const data = (form: HTMLFormElement) => Object.fromEntries(new FormData(form));

const people = {
  label: "Pessoas",
  min: 1,
  max: 10,
  locale: "pt-BR",
  decrementLabel: "Menos uma pessoa",
  incrementLabel: "Mais uma pessoa",
  roleDescription: "campo de número",
};
const weight = {
  label: "Peso",
  min: 1,
  max: 10,
  digits: 1,
  decrementLabel: "Menos um quilo",
  incrementLabel: "Mais um quilo",
  roleDescription: "campo de número",
};

// As telas de teste com estado ficam fora dos testes: um componente criado
// dentro de uma função seria outro a cada chamada, e o React montaria tudo de novo

/** Reserva que confere a faixa no envio e mostra o erro do Hyperion. */
function Reservation() {
  const [error, setError] = useState<string>();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const count = Number(new FormData(event.currentTarget).get("pessoas"));
    setError(count > 10 ? "Use um número de 1 a 10." : undefined);
  };
  return (
    <form aria-label="Reserva" onSubmit={submit}>
      <NumberField {...people} name="pessoas" defaultValue={2} error={error} />
    </form>
  );
}

/** Digita no campo e sai dele, como a pessoa faz. */
function typeNumber(name: string, text: string) {
  const input = screen.getByRole("textbox", { name });
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: text } });
  fireEvent.blur(input);
  return input;
}

// Erro 6: o campo escondido da Base UI recebia o passo dos botões (1) e a
// faixa, e o navegador barrava um número que o próprio campo aceita
describe("NumberField num formulário de verdade (erro 6)", () => {
  it("1,5 em português, com uma casa, deixa o formulário válido e vai como 1.5", () => {
    render(
      <form aria-label="Peso">
        <NumberField {...weight} locale="pt-BR" name="peso" defaultValue={2} />
      </form>,
    );
    typeNumber("Peso", "1,5");
    const form = formOf("Peso");
    expect(form.checkValidity()).toBe(true);
    expect(data(form)).toEqual({ peso: "1.5" });
  });

  it("1.5 em inglês, com uma casa, deixa o formulário válido e vai como 1.5", () => {
    render(
      <form aria-label="Weight">
        <NumberField {...weight} label="Weight" locale="en-US" name="weight" defaultValue={2} />
      </form>,
    );
    typeNumber("Weight", "1.5");
    const form = formOf("Weight");
    expect(form.checkValidity()).toBe(true);
    expect(data(form)).toEqual({ weight: "1.5" });
  });

  it("um número fora da faixa não é barrado pelo navegador e vai como foi digitado", () => {
    render(
      <form aria-label="Reserva">
        <NumberField {...people} name="pessoas" defaultValue={2} />
      </form>,
    );
    expect(typeNumber("Pessoas", "20")).toHaveValue("20");
    const form = formOf("Reserva");
    expect(form.checkValidity()).toBe(true);
    expect(data(form)).toEqual({ pessoas: "20" });
  });

  it("fora da faixa, o envio chega a quem usa, e o erro do Hyperion aparece ligado ao campo", () => {
    render(<Reservation />);
    const input = typeNumber("Pessoas", "20");
    act(() => formOf("Reserva").requestSubmit());
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Use um número de 1 a 10.");
  });

  it("o passo continua nas setas e nos botões: soma 1, e não um número qualquer", () => {
    render(
      <form aria-label="Reserva">
        <NumberField {...people} name="pessoas" defaultValue={2} />
      </form>,
    );
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Pessoas" }), { key: "ArrowUp" });
    expect(data(formOf("Reserva"))).toEqual({ pessoas: "3" });
    fireEvent.click(screen.getByRole("button", { name: "Mais uma pessoa" }));
    expect(data(formOf("Reserva"))).toEqual({ pessoas: "4" });
  });
});

// Decisão do Franklin (2026-12-09): apagar o número deixa o campo vazio, sem
// voltar ao número de antes; com required, o vazio segura o envio
describe("NumberField: a pessoa pode apagar o número", () => {
  it("opcional e apagado: fica vazio, o formulário é válido e vai o valor vazio", () => {
    render(
      <form aria-label="Reserva">
        <NumberField {...people} name="pessoas" defaultValue={2} />
      </form>,
    );
    expect(typeNumber("Pessoas", "")).toHaveValue("");
    const form = formOf("Reserva");
    expect(form.checkValidity()).toBe(true);
    // o mesmo de um TextField vazio: o nome vai, com o valor vazio
    expect(data(form)).toEqual({ pessoas: "" });
  });

  it("obrigatório e apagado: o formulário fica inválido", () => {
    render(
      <form aria-label="Reserva">
        <NumberField {...people} name="pessoas" defaultValue={2} required />
      </form>,
    );
    expect(typeNumber("Pessoas", "")).toHaveValue("");
    expect(formOf("Reserva").checkValidity()).toBe(false);
  });

  it("controlado: apagar chama onValueChange com null", () => {
    const onValueChange = vi.fn();
    render(<NumberField {...people} value={2} onValueChange={onValueChange} />);
    typeNumber("Pessoas", "");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("limpar o formulário depois de apagar volta ao número de partida", () => {
    render(
      <form aria-label="Reserva">
        <NumberField {...people} name="pessoas" defaultValue={2} />
      </form>,
    );
    typeNumber("Pessoas", "");
    const form = formOf("Reserva");
    act(() => form.reset());
    expect(screen.getByRole("textbox", { name: "Pessoas" })).toHaveValue("2");
    expect(data(form)).toEqual({ pessoas: "2" });
  });
});

// novembro de 2026: o dia 8 é um domingo
const novembro = new Date(2026, 10, 1);
const visitTexts = { label: "Dia da visita", navLabel: "Trocar o mês da visita", locale: ptBR };

/** Calendário controlado por estado; conta a quem testa cada onSelect. */
function Visit({ onDay }: { onDay: (day: Date | undefined) => void }) {
  const [day, setDay] = useState<Date | null>(null);
  return (
    <form aria-label="Visita">
      <Calendar
        {...visitTexts}
        name="dia"
        defaultMonth={novembro}
        selected={day}
        onSelect={(next) => {
          onDay(next);
          setDay(next ?? null);
        }}
      />
    </form>
  );
}

/** O par da documentação: `useState<Date>()` com `onSelect={setDia}`. */
function Plain() {
  const [day, setDay] = useState<Date>();
  return (
    <form aria-label="Visita">
      <Calendar
        {...visitTexts}
        name="dia"
        defaultMonth={novembro}
        selected={day}
        onSelect={setDay}
      />
    </form>
  );
}

// Erro 7: sem `selected`, o toque no dia não marcava nada e o formulário ia
// com a data vazia
describe("Calendar guardando o dia sozinho (erro 7)", () => {
  const texts = visitTexts;
  const dayButton = (day: number) =>
    screen.getByRole("button", { name: new RegExp(`^[^,]+, ${day} de novembro de 2026`) });
  const selectedCell = (day: number) => dayButton(day).closest("td");

  it("o toque marca o dia (aria-selected) e o campo escondido leva a data", () => {
    render(
      <form aria-label="Visita">
        <Calendar {...texts} name="dia" defaultMonth={novembro} />
      </form>,
    );
    fireEvent.click(dayButton(10));
    expect(selectedCell(10)).toHaveAttribute("aria-selected", "true");
    expect(dayButton(10)).toHaveAccessibleName("terça-feira, 10 de novembro de 2026, selecionado");
    expect(data(formOf("Visita"))).toEqual({ dia: "2026-11-10" });
  });

  it("o envio leva o dia escolhido", () => {
    const received = vi.fn();
    render(
      <form
        aria-label="Visita"
        onSubmit={(event) => {
          event.preventDefault();
          received(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        <Calendar {...texts} name="dia" defaultMonth={novembro} />
      </form>,
    );
    fireEvent.click(dayButton(24));
    act(() => formOf("Visita").requestSubmit());
    expect(received).toHaveBeenCalledWith({ dia: "2026-11-24" });
  });

  it("defaultSelected marca o dia de partida, e limpar o formulário volta a ele", () => {
    render(
      <form aria-label="Visita">
        <Calendar {...texts} name="dia" defaultSelected={new Date(2026, 10, 3)} />
      </form>,
    );
    // sem defaultMonth, o mês aberto é o do dia de partida
    expect(selectedCell(3)).toHaveAttribute("aria-selected", "true");
    fireEvent.click(dayButton(10));
    const form = formOf("Visita");
    expect(data(form)).toEqual({ dia: "2026-11-10" });
    act(() => form.reset());
    expect(data(form)).toEqual({ dia: "2026-11-03" });
    expect(selectedCell(3)).toHaveAttribute("aria-selected", "true");
    expect(selectedCell(10)).not.toHaveAttribute("aria-selected");
  });

  it("sem defaultSelected, limpar o formulário deixa a data vazia", () => {
    render(
      <form aria-label="Visita">
        <Calendar {...texts} name="dia" defaultMonth={novembro} />
      </form>,
    );
    fireEvent.click(dayButton(10));
    const form = formOf("Visita");
    expect(data(form)).toEqual({ dia: "2026-11-10" });
    act(() => form.reset());
    expect(data(form)).toEqual({ dia: "" });
    expect(selectedCell(10)).not.toHaveAttribute("aria-selected");
  });

  it("required: tocar de novo no dia escolhido não desmarca", () => {
    render(
      <form aria-label="Visita">
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
      </form>,
    );
    fireEvent.click(dayButton(10));
    fireEvent.click(dayButton(10));
    expect(data(formOf("Visita"))).toEqual({ dia: "2026-11-10" });
  });

  it("controlado continua igual: o dia marcado é o de selected, e o toque só chama onSelect", () => {
    const onSelect = vi.fn();
    render(
      <form aria-label="Visita">
        <Calendar
          {...texts}
          name="dia"
          defaultMonth={novembro}
          selected={new Date(2026, 10, 3)}
          onSelect={onSelect}
        />
      </form>,
    );
    fireEvent.click(dayButton(10));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toEqual(new Date(2026, 10, 10));
    // quem usa não trocou o selected: o dia 3 continua marcado
    expect(selectedCell(3)).toHaveAttribute("aria-selected", "true");
    expect(selectedCell(10)).not.toHaveAttribute("aria-selected");
    expect(data(formOf("Visita"))).toEqual({ dia: "2026-11-03" });
  });

  it("controlado com estado: o dia segue quem usa, e desmarcar chama onSelect com undefined", () => {
    const seen: Array<Date | undefined> = [];
    render(<Visit onDay={(day) => seen.push(day)} />);
    fireEvent.click(dayButton(10));
    expect(data(formOf("Visita"))).toEqual({ dia: "2026-11-10" });
    fireEvent.click(dayButton(10));
    expect(seen).toEqual([new Date(2026, 10, 10), undefined]);
    expect(data(formOf("Visita"))).toEqual({ dia: "" });
  });

  // O par da documentação: o undefined do onSelect volta direto para o
  // selected. Pela regra dos outros campos, ele soltaria o controle e daria o
  // aviso de desenvolvimento a cada dia desmarcado
  it("useState<Date>() com onSelect={setDia}: desmarca sem o aviso de desenvolvimento", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      render(<Plain />);
      fireEvent.click(dayButton(10));
      expect(selectedCell(10)).toHaveAttribute("aria-selected", "true");
      expect(data(formOf("Visita"))).toEqual({ dia: "2026-11-10" });
      fireEvent.click(dayButton(10));
      expect(selectedCell(10)).not.toHaveAttribute("aria-selected");
      expect(data(formOf("Visita"))).toEqual({ dia: "" });
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("selected escrito com undefined é controlado: sem onSelect que troque, o toque não marca", () => {
    render(
      <form aria-label="Visita">
        <Calendar {...visitTexts} name="dia" defaultMonth={novembro} selected={undefined} />
      </form>,
    );
    fireEvent.click(dayButton(10));
    expect(selectedCell(10)).not.toHaveAttribute("aria-selected");
    expect(data(formOf("Visita"))).toEqual({ dia: "" });
  });
});

// R-008: o dia ia num campo type="hidden", que o navegador não confere, e um
// Calendar obrigatório deixava o formulário ir sem dia
describe("Calendar obrigatório num formulário (R-008)", () => {
  const texts = visitTexts;
  const dayButton = (day: number) =>
    screen.getByRole("button", { name: new RegExp(`^[^,]+, ${day} de novembro de 2026`) });
  // o campo de conferência: fora do Tab e do leitor de tela, por isso pelo seletor
  const checkField = (form: HTMLFormElement) => {
    const check = form.ownerDocument.querySelector("textarea[required]");
    if (!(check instanceof HTMLTextAreaElement)) {
      throw new Error("teste: sem o campo de conferência");
    }
    return check;
  };

  it("com o dia escolhido, o envio leva só a data (o campo de conferência não tem nome)", () => {
    const received = vi.fn();
    render(
      <form
        aria-label="Visita"
        onSubmit={(event) => {
          event.preventDefault();
          received([...new FormData(event.currentTarget)]);
        }}
      >
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
      </form>,
    );
    fireEvent.click(dayButton(24));
    act(() => formOf("Visita").requestSubmit());
    expect(received).toHaveBeenCalledWith([["dia", "2026-11-24"]]);
  });

  // A tentativa de enviar: o clique no botão. O jsdom manda o formulário para
  // a conferência dentro do clique, como o navegador
  const send = () => fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
  const inCalendar = () => document.activeElement?.closest("table") ?? null;

  it("sem dia, o formulário não vai, o erro aparece embaixo do mês e o foco vai para o primeiro dia livre", () => {
    const received = vi.fn();
    render(
      <form
        aria-label="Visita"
        onSubmit={(event) => {
          event.preventDefault();
          received();
        }}
      >
        <Calendar
          {...texts}
          name="dia"
          defaultMonth={novembro}
          disabled={{ before: new Date(2026, 10, 5) }}
          required
        />
        <button type="submit">Enviar</button>
      </form>,
    );
    const form = formOf("Visita");
    let valid = true;
    act(() => {
      valid = form.checkValidity();
    });
    expect(valid).toBe(false);
    // conferir pelo código mostra o erro, mas o foco não sai de onde está
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(inCalendar()).toBeNull();
    send();
    expect(received).not.toHaveBeenCalled();
    // o dia 5 é o primeiro livre de novembro (hoje não está no mês aberto)
    expect(dayButton(5)).toHaveFocus();
    // a mensagem do navegador, embaixo do mês e ligada ao grupo
    const check = checkField(form);
    const message = screen.getByRole("alert");
    expect(message).toHaveTextContent(check.validationMessage);
    expect(screen.getByRole("group", { name: "Dia da visita" })).toHaveAccessibleDescription(
      check.validationMessage,
    );
    // sem o balão do navegador: o aviso de inválido é cancelado
    expect(fireEvent.invalid(check)).toBe(false);
    // escolher um dia tira o erro e libera o envio
    fireEvent.click(dayButton(12));
    expect(screen.queryByRole("alert")).toBeNull();
    act(() => form.requestSubmit());
    expect(received).toHaveBeenCalledTimes(1);
  });

  it("o error de quem usa vem antes da mensagem do navegador", () => {
    render(
      <form aria-label="Visita">
        <Calendar
          {...texts}
          name="dia"
          defaultMonth={novembro}
          required
          error="Escolha o dia da visita."
        />
      </form>,
    );
    act(() => formOf("Visita").requestSubmit());
    expect(screen.getByRole("alert")).toHaveTextContent(/^Escolha o dia da visita\.$/);
  });

  it("limpar o formulário tira a mensagem", () => {
    render(
      <form aria-label="Visita">
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
      </form>,
    );
    const form = formOf("Visita");
    act(() => form.requestSubmit());
    expect(screen.getByRole("alert")).toBeInTheDocument();
    act(() => form.reset());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("com outro campo inválido antes, o foco não vai para o calendário", () => {
    render(
      <form aria-label="Visita">
        <input aria-label="Nome" required />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <button type="submit">Enviar</button>
      </form>,
    );
    send();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(inCalendar()).toBeNull();
  });

  it("com um campo obrigatório vazio depois, o foco volta para o dia", async () => {
    render(
      <form aria-label="Visita">
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <input aria-label="Nome" required />
        <button type="submit">Enviar</button>
      </form>,
    );
    // o Chrome foca o Nome depois dos avisos, porque o do calendário foi
    // cancelado (prova de 2026-12-10); o jsdom não faz esse passo, então o
    // teste faz no lugar dele
    act(() => {
      send();
      screen.getByRole("textbox", { name: "Nome" }).focus();
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(inCalendar()).not.toBeNull();
  });

  it("com um Select obrigatório vazio depois, o foco também volta para o dia", async () => {
    // o Select da Base UI faz assim: o campo escondido recebe o foco do
    // navegador e passa para o botão do Select, que não é um campo inválido
    render(
      <form aria-label="Visita">
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <input
          aria-label="Plano"
          required
          onFocus={() => document.getElementById("gatilho")?.focus()}
        />
        <button id="gatilho" type="button">
          Escolha o plano
        </button>
        <button type="submit">Enviar</button>
      </form>,
    );
    act(() => {
      send();
      screen.getByRole("textbox", { name: "Plano" }).focus();
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(inCalendar()).not.toBeNull();
  });

  it("o foco que o app põe de propósito depois da conferência fica onde está", async () => {
    render(
      <form
        aria-label="Visita"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!event.currentTarget.checkValidity()) document.getElementById("resumo")?.focus();
        }}
      >
        <p id="resumo" tabIndex={-1}>
          Confira os campos marcados.
        </p>
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <button type="submit">Enviar</button>
      </form>,
    );
    send();
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(document.activeElement).toBe(screen.getByText("Confira os campos marcados."));
  });

  // Auditoria de acessibilidade de 2026-12-10, G2: um formulário que confere
  // os campos a cada tecla levava o foco ao calendário na primeira letra
  it("checkValidity() a cada tecla num TextField: o erro aparece e o foco fica no TextField", () => {
    render(
      <form aria-label="Visita">
        <TextField
          label="Nome"
          onInput={(event: FormEvent<HTMLInputElement>) =>
            event.currentTarget.form?.checkValidity()
          }
        />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <button type="submit">Enviar</button>
      </form>,
    );
    const name = screen.getByRole("textbox", { name: "Nome" });
    act(() => name.focus());
    for (const value of ["F", "Fr", "Fra"]) {
      fireEvent.keyDown(name, { key: value.at(-1) });
      fireEvent.input(name, { target: { value } });
      fireEvent.keyUp(name, { key: value.at(-1) });
    }
    expect(name).toHaveFocus();
    expect(name).toHaveValue("Fra");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    // o clique no Enviar continua levando o foco ao dia
    send();
    expect(inCalendar()).not.toBeNull();
  });

  it("Enter num campo de digitar é tentativa de envio: o foco vai para o dia", () => {
    render(
      <form aria-label="Visita">
        <TextField label="Nome" />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <button type="submit">Enviar</button>
      </form>,
    );
    const name = screen.getByRole("textbox", { name: "Nome" });
    act(() => name.focus());
    // depois do keypress do Enter, o navegador envia com um clique no botão de
    // enviar; o jsdom não faz esse clique, então o teste faz no lugar dele
    act(() => {
      fireEvent.keyDown(name, { key: "Enter" });
      fireEvent.keyPress(name, { key: "Enter", charCode: 13 });
      send();
    });
    expect(inCalendar()).not.toBeNull();
  });

  // Sem o clique do navegador: um envio no próprio keypress do Enter (como o
  // de um formulário sem botão de enviar) conta como tentativa só pelo Enter
  it("requestSubmit() no keypress do Enter, sem clique: o foco vai para o dia", () => {
    render(
      <form aria-label="Visita">
        <TextField label="Nome" />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
      </form>,
    );
    const name = screen.getByRole("textbox", { name: "Nome" });
    name.addEventListener("keypress", (event) => {
      if (event.key === "Enter") formOf("Visita").requestSubmit();
    });
    act(() => name.focus());
    act(() => {
      fireEvent.keyDown(name, { key: "Enter" });
      fireEvent.keyPress(name, { key: "Enter", charCode: 13 });
    });
    expect(inCalendar()).not.toBeNull();
  });

  // Auditoria de acessibilidade de 2026-12-10, A1: com o requestSubmit() no
  // keydown, o foco ia ao dia ainda no keydown, e o keypress do mesmo Enter
  // caía no botão do dia e o escolhia sem a pessoa querer
  it("requestSubmit() no keydown do Enter: o foco fica no campo até o keypress, e nenhum dia é escolhido", () => {
    const onSelect = vi.fn();
    render(
      <form aria-label="Visita">
        <TextField
          label="Nome"
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === "Enter") event.currentTarget.form?.requestSubmit();
          }}
        />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required onSelect={onSelect} />
        <button type="submit">Enviar</button>
      </form>,
    );
    const name = screen.getByRole("textbox", { name: "Nome" });
    act(() => name.focus());
    act(() => {
      fireEvent.keyDown(name, { key: "Enter" });
    });
    // o keypress do navegador vai para quem tem o foco: o campo, e não um dia
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(name).toHaveFocus();
    // o envio do navegador, com o clique no botão de enviar depois do
    // keypress, leva o foco ao dia
    act(() => {
      fireEvent.keyPress(name, { key: "Enter", charCode: 13 });
      send();
    });
    expect(inCalendar()).not.toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    expect(data(formOf("Visita"))).toEqual({ dia: "" });
  });

  // A receita da documentação para o formulário em etapas e para um atalho
  // do app (auditoria de 2026-12-10, A2)
  it("formulário em etapas: o Próximo como botão de enviar leva o foco ao dia", () => {
    const next = vi.fn();
    render(
      <form
        aria-label="Visita"
        onSubmit={(event) => {
          event.preventDefault();
          next();
        }}
      >
        <TextField label="Nome" />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <button type="submit">Próximo</button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    expect(next).not.toHaveBeenCalled();
    expect(inCalendar()).not.toBeNull();
  });

  it("atalho do app (Ctrl+Enter numa caixa de várias linhas) com o click() do botão de enviar leva o foco ao dia", () => {
    render(
      <form aria-label="Visita">
        <TextField
          label="Recado"
          multiline
          onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
            if (event.key !== "Enter" || !event.ctrlKey) return;
            event.preventDefault();
            event.currentTarget.form
              ?.querySelector<HTMLButtonElement>('button[type="submit"]')
              ?.click();
          }}
        />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <button type="submit">Enviar</button>
      </form>,
    );
    const note = screen.getByRole("textbox", { name: "Recado" });
    act(() => note.focus());
    act(() => {
      fireEvent.keyDown(note, { key: "Enter", ctrlKey: true });
    });
    expect(inCalendar()).not.toBeNull();
  });

  // O Enter que o campo usa e cancela não é envio. O cancelado no keydown,
  // como o do Autocomplete ao escolher uma opção, nem tem keypress no
  // navegador; o cancelado no keypress chega ao calendário, que confere se
  // ele foi cancelado
  it("Enter cancelado pelo campo no keypress não leva o foco", () => {
    render(
      <form aria-label="Visita">
        <TextField label="Raça" />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <button type="submit">Enviar</button>
      </form>,
    );
    const breed = screen.getByRole("textbox", { name: "Raça" });
    breed.addEventListener("keypress", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      formOf("Visita").checkValidity();
    });
    act(() => breed.focus());
    act(() => {
      fireEvent.keyDown(breed, { key: "Enter" });
      fireEvent.keyPress(breed, { key: "Enter", charCode: 13 });
    });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(breed).toHaveFocus();
  });

  it("reportValidity() no onSubmit de um formulário noValidate leva o foco ao dia", () => {
    render(
      <form
        aria-label="Visita"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          event.currentTarget.reportValidity();
        }}
      >
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <button type="submit">Enviar</button>
      </form>,
    );
    send();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(inCalendar()).not.toBeNull();
  });

  it("fora de um clique ou Enter, reportValidity() e requestSubmit() do código só mostram o erro", () => {
    render(
      <form aria-label="Visita">
        <TextField label="Nome" />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
      </form>,
    );
    const name = screen.getByRole("textbox", { name: "Nome" });
    act(() => name.focus());
    act(() => {
      formOf("Visita").reportValidity();
    });
    act(() => formOf("Visita").requestSubmit());
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(name).toHaveFocus();
  });

  it("o botão de enviar de fora do formulário (atributo form) também leva o foco ao dia", () => {
    render(
      <>
        <form id="visita" aria-label="Visita" />
        <Calendar {...texts} name="dia" form="visita" defaultMonth={novembro} required />
        <button type="submit" form="visita">
          Enviar
        </button>
      </>,
    );
    send();
    expect(inCalendar()).not.toBeNull();
  });

  it.each([
    ["submit", { type: "submit", value: "Enviar" }],
    ["image", { type: "image", alt: "Enviar" }],
  ] as const)("o clique num <input type=%s> também é tentativa de envio", (_, attrs) => {
    render(
      <form aria-label="Visita">
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <input {...attrs} />
      </form>,
    );
    send();
    expect(inCalendar()).not.toBeNull();
  });

  it("o gesto de enviar acaba com a tarefa: depois do envio, as teclas noutro campo não levam o foco", async () => {
    render(
      <form aria-label="Visita">
        <TextField
          label="Nome"
          onInput={(event: FormEvent<HTMLInputElement>) =>
            event.currentTarget.form?.checkValidity()
          }
        />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
        <button type="submit">Enviar</button>
      </form>,
    );
    send();
    expect(inCalendar()).not.toBeNull();
    // a tarefa seguinte: o gesto do clique já acabou
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    const name = screen.getByRole("textbox", { name: "Nome" });
    act(() => name.focus());
    fireEvent.keyDown(name, { key: "F" });
    fireEvent.input(name, { target: { value: "F" } });
    fireEvent.keyUp(name, { key: "F" });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(name).toHaveFocus();
  });

  it("o atributo form liga o calendário a um formulário de fora: confere, envia e limpa", () => {
    render(
      <>
        <form id="visita" aria-label="Visita" />
        <Calendar {...texts} name="dia" form="visita" defaultMonth={novembro} required />
      </>,
    );
    const form = formOf("Visita");
    // o campo do envio e o de conferência
    const fields = [...form.ownerDocument.querySelectorAll("fieldset input, fieldset textarea")];
    expect(fields).toHaveLength(2);
    for (const field of fields) expect(field).toHaveAttribute("form", "visita");
    let valid = true;
    act(() => {
      valid = form.checkValidity();
    });
    expect(valid).toBe(false);
    fireEvent.click(dayButton(24));
    expect(form.checkValidity()).toBe(true);
    expect(data(form)).toEqual({ dia: "2026-11-24" });
    act(() => form.reset());
    expect(data(form)).toEqual({ dia: "" });
  });

  // Num formulário sem botão de enviar, o Enter num campo envia só quando o
  // formulário tem no máximo um campo de digitar de uma linha (HTML, "implicit
  // submission"). Com um <input type="text"> de conferência, o Enter parava de
  // enviar (revisão de 2026-12-10, G2). O jsdom não faz esse envio pelo
  // teclado: o teste conta os campos que barram o Enter, pela lista da norma
  it("o campo de conferência não barra o Enter: sem botão de enviar e com um campo de digitar, só ele conta", () => {
    render(
      <form aria-label="Visita">
        <TextField label="Nome" name="nome" />
        <Calendar {...texts} name="dia" defaultMonth={novembro} required />
      </form>,
    );
    const form = formOf("Visita");
    // os botões do calendário (mês e dias) não são de enviar
    expect(
      form.querySelector('button[type="submit"], button:not([type]), input[type="submit"]'),
    ).toBeNull();
    const blocksEnter = new Set([
      "text",
      "search",
      "url",
      "tel",
      "email",
      "password",
      "date",
      "month",
      "week",
      "time",
      "datetime-local",
      "number",
    ]);
    const blockers = [...form.elements].filter(
      (element) => element instanceof HTMLInputElement && blocksEnter.has(element.type),
    );
    expect(blockers).toEqual([screen.getByRole("textbox", { name: "Nome" })]);
    // a conferência continua de pé: sem dia, o formulário não é válido
    let valid = true;
    act(() => {
      valid = form.checkValidity();
    });
    expect(valid).toBe(false);
    expect(checkField(form).form).toBe(form);
  });
});

// O nome do arquivo entrava nas mensagens pelo replace com texto, e "$&" no
// nome virava o próprio "{name}"
describe("FileUpload com $ no nome do arquivo", () => {
  const texts = {
    buttonText: "Escolher arquivos",
    dropText: "ou arraste os arquivos para cá",
    removeLabel: "Remover {name}",
    listText: "Arquivos na lista: {count}.",
    removedText: "{name} saiu da lista.",
  };
  const png = (name: string) => new File(["x"], name, { type: "image/png" });

  it("foto$&.png aparece igual na mensagem de erro de tipo", () => {
    render(
      <FileUpload
        label="Fotos"
        multiple
        accept=".pdf"
        typeErrorText="{name} não é PDF. Escolha outro arquivo."
        {...texts}
      />,
    );
    const input = screen.getByLabelText(/^Fotos/);
    fireEvent.change(input, { target: { files: [png("foto$&.png")] } });
    expect(screen.getByText("foto$&.png não é PDF. Escolha outro arquivo.")).toBeInTheDocument();
  });

  it("foto$&.png e foto$'.png: o botão de remover e o aviso de saída levam o nome como está", () => {
    render(<FileUpload label="Fotos" multiple {...texts} />);
    const input = screen.getByLabelText(/^Fotos/);
    fireEvent.change(input, { target: { files: [png("foto$&.png"), png("foto$'.png")] } });
    fireEvent.click(screen.getByRole("button", { name: "Remover foto$&.png" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "foto$&.png saiu da lista. Arquivos na lista: 1.",
    );
    expect(screen.getByRole("button", { name: "Remover foto$'.png" })).toBeInTheDocument();
  });
});

// Correção antiga sem teste: uma sugestão repetida virava duas linhas iguais,
// com a mesma chave (o texto), e o React misturava as duas
describe("Autocomplete com sugestões repetidas", () => {
  it("uma sugestão repetida aparece uma vez só, na ordem da primeira", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(
        <Autocomplete
          label="Raça"
          options={["Labrador", "Poodle", "Labrador", "Lhasa", "Poodle"]}
          emptyText="Nada encontrado."
        />,
      );
      const field = screen.getByRole("combobox", { name: "Raça" });
      await act(async () => {
        fireEvent.input(field, { target: { value: "l" }, inputType: "insertText" });
      });
      const options = await screen.findAllByRole("option");
      // sem o aviso de chave repetida do React
      const keyWarnings = errors.mock.calls.filter(([message]) =>
        String(message).includes("same key"),
      );
      expect(keyWarnings).toEqual([]);
      expect(options.map((option) => option.textContent)).toEqual(["Labrador", "Poodle", "Lhasa"]);
    } finally {
      errors.mockRestore();
    }
  });
});

/** "Todos" que sai do parcial e fica marcado no primeiro clique. */
function SelectAll() {
  const [all, setAll] = useState<"some" | "all">("some");
  return (
    <Checkbox
      label="Todos"
      checked={all === "all"}
      indeterminate={all === "some"}
      onChange={() => setAll("all")}
    />
  );
}

/** "Todos" que tira o parcial com flushSync, ainda dentro do onChange. */
function SelectAllNow() {
  const [mixed, setMixed] = useState(true);
  return (
    <Checkbox
      label="Todos"
      indeterminate={mixed}
      onChange={() => flushSync(() => setMixed(false))}
    />
  );
}

// O navegador tira o parcial a cada clique; a prop continuava true, o ref não
// rodava de novo e o traço sumia enquanto quem usa ainda dizia "parcial"
describe("Checkbox parcialmente marcada depois do clique", () => {
  it("quem usa continua dizendo parcial: o traço fica depois do clique", () => {
    const onChange = vi.fn();
    render(<Checkbox label="Todos" indeterminate onChange={onChange} />);
    const box = screen.getByRole("checkbox", { name: "Todos" });
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(box).toBePartiallyChecked();
    // de novo, pelo teclado (o Espaço vira clique no navegador)
    fireEvent.click(box);
    expect(box).toBePartiallyChecked();
  });

  it("quem usa sai do parcial no onChange: o traço sai e a caixa fica marcada", () => {
    render(<SelectAll />);
    const box = screen.getByRole("checkbox", { name: "Todos" });
    expect(box).toBePartiallyChecked();
    fireEvent.click(box);
    expect(box).not.toBePartiallyChecked();
    expect(box).toBeChecked();
  });

  it("quem usa troca o parcial com flushSync dentro do onChange: vale o valor novo", () => {
    render(<SelectAllNow />);
    const box = screen.getByRole("checkbox", { name: "Todos" });
    fireEvent.click(box);
    expect(box).not.toBePartiallyChecked();
  });
});
