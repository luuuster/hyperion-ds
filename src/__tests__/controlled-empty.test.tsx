import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NumberField } from "../components/number-field";
import { RadioGroup } from "../components/radio";
import { Slider } from "../components/slider";
import { ToggleChipChoice } from "../components/toggle-chip";

// a barra do Slider mede o próprio tamanho; o jsdom não tem o ResizeObserver
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", NoopObserver);
  // o aviso de quem volta a undefined (R-009) fica guardado para os testes
  // conferirem, e não no meio da saída
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

// relatório de 2026-11-30, item 72: com value={null}, o grupo fica nas mãos
// de quem usa e começa sem nada marcado (antes, sem value, ele guardava sozinho)
describe("RadioGroup controlado e vazio", () => {
  const options = [
    { value: "cao", label: "Cão" },
    { value: "gato", label: "Gato" },
  ];

  it("começa sem nada marcado e só marca quando quem usa muda o value", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <RadioGroup label="Espécie" options={options} value={null} onValueChange={onValueChange} />,
    );
    const cao = screen.getByRole("radio", { name: "Cão" });
    expect(cao).not.toBeChecked();
    fireEvent.click(cao);
    expect(onValueChange).toHaveBeenCalledWith("cao");
    // quem usa ainda não mudou: continua vazio
    expect(cao).not.toBeChecked();
    rerender(
      <RadioGroup label="Espécie" options={options} value="cao" onValueChange={onValueChange} />,
    );
    expect(cao).toBeChecked();
    // e volta a ficar vazio, por exemplo ao limpar o formulário
    rerender(
      <RadioGroup label="Espécie" options={options} value={null} onValueChange={onValueChange} />,
    );
    expect(cao).not.toBeChecked();
  });
});

// Auditoria de 2026-12-09 (Parte 2): limpar por fora deixava o valor antigo na
// tela. Quem usa guarda o valor num estado que começa vazio (undefined), o
// campo guarda sozinho até a primeira escolha e depois segue esse estado; o
// botão "Limpar" volta o estado a undefined. Antes, o campo voltava a mostrar a
// primeira escolha que tinha guardado. Agora volta ao de partida, e null (ou a
// lista vazia, no Slider) limpa um campo controlado.
//
// Cada tela de teste fica fora dos testes: um componente criado dentro de uma
// função seria outro a cada chamada, e o React montaria tudo de novo.
const species = [
  { value: "all", label: "Todos" },
  { value: "dog", label: "Cães" },
] as const;

function Filter() {
  const [chosen, setChosen] = useState<"all" | "dog">();
  return (
    <>
      <ToggleChipChoice
        label="Espécie"
        options={species}
        value={chosen}
        onValueChange={setChosen}
      />
      <button type="button" onClick={() => setChosen(undefined)}>
        Limpar
      </button>
    </>
  );
}

const people = {
  label: "Pessoas",
  min: 1,
  max: 10,
  locale: "pt-BR",
  decrementLabel: "Menos uma pessoa",
  incrementLabel: "Mais uma pessoa",
  roleDescription: "campo de número",
};

function Booking() {
  const [count, setCount] = useState<number | null>();
  return (
    <>
      <NumberField {...people} value={count} onValueChange={setCount} />
      <button type="button" onClick={() => setCount(undefined)}>
        Limpar
      </button>
    </>
  );
}

const minutesText = (n: number) => `${n} minutos`;

function Workout() {
  const [minutes, setMinutes] = useState<number>();
  return (
    <>
      <Slider
        thumbLabels="Tempo"
        max={60}
        valueText={minutesText}
        value={minutes}
        onValueChange={setMinutes}
      />
      <button type="button" onClick={() => setMinutes(undefined)}>
        Limpar
      </button>
    </>
  );
}

describe("Limpar por fora: ToggleChipChoice", () => {
  it("value={null} deixa o grupo controlado e sem escolha", () => {
    const { rerender } = render(<ToggleChipChoice label="Espécie" options={species} value="dog" />);
    const dog = screen.getByRole("radio", { name: "Cães" });
    expect(dog).toHaveAttribute("aria-checked", "true");
    rerender(<ToggleChipChoice label="Espécie" options={species} value={null} />);
    expect(dog).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "false");
  });

  it("o estado de quem usa volta a undefined: nenhum chip fica marcado", () => {
    render(<Filter />);
    const dog = screen.getByRole("radio", { name: "Cães" });
    fireEvent.click(dog);
    expect(dog).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
    expect(dog).toHaveAttribute("aria-checked", "false");
  });
});

describe("Limpar por fora: NumberField", () => {
  it("value={null} deixa o campo controlado e vazio", () => {
    const { rerender } = render(<NumberField {...people} value={5} onValueChange={() => {}} />);
    const input = screen.getByRole("textbox", { name: "Pessoas" });
    expect(input).toHaveValue("5");
    rerender(<NumberField {...people} value={null} onValueChange={() => {}} />);
    expect(input).toHaveValue("");
  });

  it("o estado de quem usa volta a undefined: o campo fica vazio, e não com o número antigo", () => {
    render(<Booking />);
    const input = screen.getByRole("textbox", { name: "Pessoas" });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "7" } });
    fireEvent.blur(input);
    expect(input).toHaveValue("7");
    fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
    expect(input).toHaveValue("");
  });
});

describe("Limpar por fora: Slider", () => {
  const now = (name: string) => screen.getByRole("slider", { name }).getAttribute("aria-valuenow");

  it("value={null} mostra o começo da barra (o mínimo)", () => {
    const { rerender } = render(
      <Slider thumbLabels="Tempo" min={5} max={60} valueText={minutesText} value={30} />,
    );
    expect(now("Tempo")).toBe("30");
    rerender(<Slider thumbLabels="Tempo" min={5} max={60} valueText={minutesText} value={null} />);
    expect(now("Tempo")).toBe("5");
  });

  it("no intervalo, a lista vazia ([]) mostra as duas pontas", () => {
    const labels = ["Idade mínima", "Idade máxima"] as const;
    const { rerender } = render(
      <Slider thumbLabels={labels} max={20} valueText={minutesText} value={[4, 8]} />,
    );
    expect([now("Idade mínima"), now("Idade máxima")]).toEqual(["4", "8"]);
    rerender(<Slider thumbLabels={labels} max={20} valueText={minutesText} value={[]} />);
    expect([now("Idade mínima"), now("Idade máxima")]).toEqual(["0", "20"]);
  });

  it("o estado de quem usa volta a undefined: a alça volta ao começo, e não ao valor antigo", () => {
    render(<Workout />);
    fireEvent.keyDown(screen.getByRole("slider", { name: "Tempo" }), { key: "ArrowRight" });
    expect(now("Tempo")).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
    expect(now("Tempo")).toBe("0");
  });
});

// R-009: undefined não é o jeito de limpar um campo controlado. A tela segue
// quem usa (volta ao de partida), e em desenvolvimento um aviso diz para usar null
describe("Limpar por fora: o aviso de desenvolvimento", () => {
  const chooseAndClear = () => {
    fireEvent.click(screen.getByRole("radio", { name: "Cães" }));
    fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
  };

  it("de controlado para undefined, avisa uma vez só, pedindo null", () => {
    render(<Filter />);
    expect(console.warn).not.toHaveBeenCalled();
    chooseAndClear();
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("passe null"));
    // a segunda vez, no mesmo campo, não repete
    chooseAndClear();
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it("no build de produção não avisa", () => {
    vi.stubEnv("NODE_ENV", "production");
    render(<Filter />);
    chooseAndClear();
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("limpar com null não avisa", () => {
    const { rerender } = render(<ToggleChipChoice label="Espécie" options={species} value="dog" />);
    rerender(<ToggleChipChoice label="Espécie" options={species} value={null} />);
    rerender(<ToggleChipChoice label="Espécie" options={species} value="all" />);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("o campo que sempre guardou o próprio valor não avisa", () => {
    render(<ToggleChipChoice label="Espécie" options={species} defaultValue="all" />);
    fireEvent.click(screen.getByRole("radio", { name: "Cães" }));
    expect(screen.getByRole("radio", { name: "Cães" })).toHaveAttribute("aria-checked", "true");
    expect(console.warn).not.toHaveBeenCalled();
  });
});

describe("ToggleChipChoice com o atributo form", () => {
  it("liga o grupo a um formulário de fora: envia a escolha e volta à de partida ao limpar", () => {
    render(
      <>
        <form id="filtro" aria-label="Filtro" />
        <ToggleChipChoice
          label="Espécie"
          options={species}
          name="especie"
          form="filtro"
          defaultValue="all"
        />
      </>,
    );
    const form = screen.getByRole("form", { name: "Filtro" });
    if (!(form instanceof HTMLFormElement)) throw new Error("teste: o formulário não foi montado");
    // os campos escondidos de cada chip apontam para o formulário
    const inputs = [...document.querySelectorAll('input[name="especie"]')];
    expect(inputs).toHaveLength(species.length);
    for (const input of inputs) expect(input).toHaveAttribute("form", "filtro");
    fireEvent.click(screen.getByRole("radio", { name: "Cães" }));
    expect(Object.fromEntries(new FormData(form))).toEqual({ especie: "dog" });
    act(() => form.reset());
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveAttribute("aria-checked", "true");
    expect(Object.fromEntries(new FormData(form))).toEqual({ especie: "all" });
  });
});
