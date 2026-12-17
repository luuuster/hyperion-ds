import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Rocket } from "lucide-react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Alert } from "../components/alert";
import { Badge, badgeVariants } from "../components/badge";
import { Button } from "../components/button";
import { Calendar } from "../components/calendar";
import { Card } from "../components/card";
import { Checkbox, Switch, TextField } from "../components/field";
import { Icon, iconNames } from "../components/icon";
import { TextLink } from "../components/link";
import { RadioGroup } from "../components/radio";
import { Select } from "../components/select";
import { Skeleton } from "../components/skeleton";
import { Spinner } from "../components/spinner";
import { enUS, ptBR } from "../locale";
import { componentTokens } from "../tokens/components.ts";

describe("Button", () => {
  it("o ghost parado pinta pelo token button-quiet-fg, e o on-image troca esse token pelo texto forte", () => {
    render(<Button variant="ghost">Buscar</Button>);
    const className = screen.getByRole("button", { name: "Buscar" }).className;
    expect(className).toContain("text-button-quiet-fg");
    expect(className).not.toContain("text-fg-mid");
    // fora do on-image, o mesmo cinza de antes; dentro, o texto forte (em cima de uma foto)
    const tokens = readFileSync(join(__dirname, "../styles/components.css"), "utf8");
    expect(tokens).toContain("--ds-button-quiet-fg: var(--ds-color-fg-mid);");
    const css = readFileSync(join(__dirname, "../styles/index.css"), "utf8");
    const onImage = css.slice(css.indexOf("@utility on-image {"));
    expect(onImage.slice(0, onImage.indexOf("}"))).toContain(
      "--ds-button-quiet-fg: var(--ds-color-fg-strong);",
    );
  });

  it('é um botão do tipo "button" por padrão, para não enviar formulários sem querer', () => {
    render(<Button>Salvar</Button>);
    expect(screen.getByRole("button", { name: "Salvar" })).toHaveAttribute("type", "button");
  });

  it("tem pelo menos 44 px de altura do sm para cima", () => {
    for (const size of ["sm", "md", "lg", "icon"] as const) {
      const { unmount } = render(
        <Button size={size} aria-label="Ação">
          x
        </Button>,
      );
      // a altura vem dos tokens do botão (conferidos abaixo); size-target = 44 px
      expect(screen.getByRole("button").className).toMatch(
        /min-h-\(--ds-button-height-(sm|md|lg)\)|size-target/,
      );
      unmount();
    }
    // do sm para cima, os tokens de altura nunca ficam abaixo de 44 px (2,75rem)
    const { button } = componentTokens;
    const heights = button?.tokens.filter((t) => t.name.startsWith("button-height")) ?? [];
    expect(heights.map((t) => t.name)).toEqual([
      "button-height-xs",
      "button-height-sm",
      "button-height-md",
      "button-height-lg",
    ]);
    for (const t of heights.slice(1)) {
      expect(Number.parseFloat(t.value)).toBeGreaterThanOrEqual(2.75);
    }
  });

  // O xs tem 36 px à vista (2,25rem). O toque não encolhe junto: a classe
  // target-area põe uma área invisível de 44 px em volta, e ela precisa do
  // botão posicionado (relative). Com texto ou só com ícone.
  it("no xs, de 36 px, mantém a área de toque de 44 px", () => {
    const { button } = componentTokens;
    const xs = button?.tokens.find((t) => t.name === "button-height-xs");
    expect(xs?.value).toBe("2.25rem");
    for (const iconOnly of [false, true]) {
      const { unmount } = render(
        <Button size="xs" iconOnly={iconOnly} aria-label="Ação">
          x
        </Button>,
      );
      const classes = screen.getByRole("button").className.split(" ");
      expect(classes).toEqual(
        expect.arrayContaining(["target-area", "relative", "min-h-(--ds-button-height-xs)"]),
      );
      unmount();
    }
  });

  it("só com ícone, fica quadrado no tamanho escolhido, sem a folga do texto", () => {
    for (const size of ["xs", "sm", "md", "lg"] as const) {
      const { unmount } = render(
        <Button size={size} iconOnly aria-label="Fechar">
          x
        </Button>,
      );
      const classes = screen.getByRole("button", { name: "Fechar" }).className.split(" ");
      // a largura é a altura do tamanho
      expect(classes).toEqual(
        expect.arrayContaining([
          `min-h-(--ds-button-height-${size})`,
          `w-(--ds-button-height-${size})`,
          "p-0",
        ]),
      );
      expect(classes).not.toContain(`px-(--ds-button-padding-x-${size})`);
      expect(classes).not.toContain("py-2");
      unmount();
    }
  });

  it('o nome antigo size="icon" continua valendo, com 44 px', () => {
    render(
      <Button size="icon" aria-label="Fechar">
        x
      </Button>,
    );
    const classes = screen.getByRole("button", { name: "Fechar" }).className.split(" ");
    expect(classes).toEqual(expect.arrayContaining(["size-target", "p-0"]));
  });

  it("carregando, mostra o círculo, para de responder e avisa que está ocupado", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button loading onClick={onClick}>
        Enviando
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Enviando" });
    // aria-disabled, e não disabled: o foco do teclado continua no botão
    expect(button).not.toHaveAttribute("disabled");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAttribute("aria-busy", "true");
    // o círculo é só desenho: há um svg, e nenhuma região de status que o
    // leitor de tela anunciaria (o nome do botão continua só "Enviando")
    expect(button.querySelectorAll("svg")).toHaveLength(1);
    expect(button.querySelector("[role='status']")).toBeNull();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();

    // acabou: volta a responder, sem o círculo e sem o aviso
    rerender(<Button onClick={onClick}>Enviar</Button>);
    const ready = screen.getByRole("button", { name: "Enviar" });
    expect(ready).toBeEnabled();
    expect(ready).not.toHaveAttribute("aria-disabled");
    expect(ready).not.toHaveAttribute("aria-busy");
    expect(ready.querySelector("svg")).toBeNull();
    fireEvent.click(ready);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("carregando, o foco continua no botão e o formulário não é enviado de novo", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const onAround = vi.fn();
    const form = (busy: boolean) => (
      // biome-ignore lint/a11y/noStaticElementInteractions: o clique no pai só existe para provar que o do botão carregando não sobe até ele
      // biome-ignore lint/a11y/useKeyWithClickEvents: idem
      <div onClick={onAround}>
        <form onSubmit={onSubmit}>
          <Button type="submit" loading={busy}>
            {busy ? "Enviando" : "Enviar"}
          </Button>
        </form>
      </div>
    );
    const { rerender } = render(form(false));
    const button = screen.getByRole("button", { name: "Enviar" });
    button.focus();
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onAround).toHaveBeenCalledTimes(1);

    // Carregando, ele continua sendo o botão de enviar do formulário (é nele
    // que o navegador "clica" quando alguém aperta Enter num campo), e o
    // clique para no botão: nada é enviado e nada sobe para quem está em volta
    rerender(form(true));
    const busy = screen.getByRole("button", { name: "Enviando" });
    expect(busy).toBe(button);
    expect(busy).toHaveFocus();
    expect(busy).toHaveAttribute("type", "submit");
    fireEvent.click(busy);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onAround).toHaveBeenCalledTimes(1);

    rerender(form(false));
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("carregando só com ícone, o círculo fica no lugar do ícone e o nome continua", () => {
    for (const props of [{ iconOnly: true }, { size: "icon" }] as const) {
      const { unmount } = render(
        <Button {...props} loading aria-label="Salvar">
          <span data-testid="icone" />
        </Button>,
      );
      const button = screen.getByRole("button", { name: "Salvar" });
      expect(screen.queryByTestId("icone")).toBeNull();
      expect(button.querySelectorAll("svg")).toHaveLength(1);
      unmount();
    }
  });

  it("desativado continua desativado, mesmo sem estar carregando", () => {
    render(
      <Button disabled loading={false}>
        Salvar
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  });

  it("fullWidth ocupa a largura toda", () => {
    render(<Button fullWidth>Entrar</Button>);
    expect(screen.getByRole("button").className.split(" ")).toContain("w-full");
  });

  // O canto vem do token --ds-button-radius (rounded-button), que a marca
  // escolhe. O radius troca o token só naquele botão: a classe rounded-button
  // continua, e nada disputa com ela.
  it("radius troca o canto de um botão só, sem tirar o canto da marca dos outros", () => {
    render(<Button>Sem radius</Button>);
    const plain = screen.getByRole("button", { name: "Sem radius" }).className;
    expect(plain.split(" ")).toContain("rounded-button");
    expect(plain).not.toContain("--ds-button-radius:");
    for (const radius of ["none", "md", "pill"] as const) {
      const { unmount } = render(<Button radius={radius}>Canto</Button>);
      const classes = screen.getByRole("button", { name: "Canto" }).className.split(" ");
      expect(classes).toContain("rounded-button");
      expect(classes).toContain(`[--ds-button-radius:var(--ds-radius-${radius})]`);
      unmount();
    }
  });

  it("aceita uma classe extra, e ela vence a do sistema", () => {
    render(<Button className="px-0">Salvar</Button>);
    const classes = screen.getByRole("button").className.split(" ");
    expect(classes).toContain("px-0");
    expect(classes).not.toContain("px-(--ds-button-padding-x-md)");
  });

  // Com a letra do navegador em 200% num celular, o texto passava da borda do
  // botão (WCAG 1.4.4; 2026-12-02). O jsdom não desenha a tela, então aqui se
  // confere a receita; a prova na tela de verdade fica no Playwright
  // (apps/portfolio/tests/visual/robustez.spec.ts, letra em 200% em 320 px).
  it("deixa o texto descer para a linha de baixo, em vez de passar da borda", () => {
    for (const size of ["xs", "sm", "md", "lg"] as const) {
      const { unmount } = render(<Button size={size}>Ver 11 pets</Button>);
      const classes = screen.getByRole("button").className.split(" ");
      expect(classes).not.toContain("whitespace-nowrap");
      // flex-wrap: ícone, texto e selo também descem; wrap-anywhere: uma palavra
      // maior que o botão quebra no meio; max-w-full: nunca mais largo que o
      // lugar dele; py-2: com duas linhas ou mais, o texto não encosta na borda
      expect(classes).toEqual(
        expect.arrayContaining(["flex-wrap", "wrap-anywhere", "max-w-full", "py-2"]),
      );
      unmount();
    }
  });

  it("tem a folga dos lados fixa, em px, que não cresce com a letra do navegador", () => {
    const { button } = componentTokens;
    const padding = button?.tokens.filter((t) => t.name.startsWith("button-padding-x")) ?? [];
    expect(padding.map((t) => [t.name, t.value])).toEqual([
      ["button-padding-x-xs", "12px"],
      ["button-padding-x-sm", "16px"],
      ["button-padding-x-md", "24px"],
      ["button-padding-x-lg", "32px"],
    ]);
    for (const size of ["xs", "sm", "md", "lg"] as const) {
      const { unmount } = render(<Button size={size}>Salvar</Button>);
      expect(screen.getByRole("button").className.split(" ")).toContain(
        `px-(--ds-button-padding-x-${size})`,
      );
      unmount();
    }
  });
});

describe("TextField", () => {
  it("liga o rótulo ao campo", () => {
    render(<TextField label="Nome" />);
    expect(screen.getByLabelText("Nome")).toBeInTheDocument();
  });

  it("liga a ajuda e o erro ao campo, e marca o campo como inválido", () => {
    render(<TextField label="E-mail" description="Só para responder." error="Falta o @." />);
    const field = screen.getByLabelText("E-mail");
    expect(field).toHaveAccessibleDescription("Só para responder. Falta o @.");
    expect(field).toHaveAttribute("aria-invalid", "true");
  });

  it("anuncia o erro quando ele aparece", () => {
    render(<TextField label="E-mail" error="Falta o @." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Falta o @.");
    // o atributo escrito: com uma janela aberta, a Base UI só poupa quem o tem
    expect(screen.getByRole("alert")).toHaveAttribute("aria-live", "assertive");
  });

  it("vira uma caixa de várias linhas com multiline", () => {
    render(<TextField label="Mensagem" multiline />);
    expect(screen.getByLabelText("Mensagem").tagName).toBe("TEXTAREA");
  });

  it("a ação de apagar só aparece com texto, apaga e devolve o foco ao campo", () => {
    const onClear = vi.fn();
    const { rerender } = render(
      <TextField
        label="Busca"
        value=""
        onChange={() => {}}
        onClear={onClear}
        clearLabel="Apagar a busca"
      />,
    );
    // sem texto, não há o que apagar
    expect(screen.queryByRole("button", { name: "Apagar a busca" })).toBeNull();

    rerender(
      <TextField
        label="Busca"
        value="Thor"
        onChange={() => {}}
        onClear={onClear}
        clearLabel="Apagar a busca"
      />,
    );
    const button = screen.getByRole("button", { name: "Apagar a busca" });
    // 44 px de toque, como todo botão do Hyperion
    expect(button.className).toMatch(/size-target/);
    fireEvent.click(button);
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Busca")).toHaveFocus();
  });

  it("sem clearLabel ou com o campo desativado, não mostra a ação de apagar", () => {
    render(
      <>
        <TextField label="Sem nome" value="x" onChange={() => {}} onClear={() => {}} />
        <TextField label="Desativado" value="x" disabled onClear={() => {}} clearLabel="Apagar" />
      </>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Checkbox e Switch", () => {
  it("o Checkbox é uma caixa de seleção com nome", () => {
    render(<Checkbox label="Quero novidades" />);
    expect(screen.getByRole("checkbox", { name: "Quero novidades" })).not.toBeChecked();
  });

  it('o Switch é anunciado como interruptor ("switch")', () => {
    render(<Switch label="Animações" defaultChecked />);
    expect(screen.getByRole("switch", { name: "Animações" })).toBeChecked();
  });
});

describe("Campos falam a mesma língua", () => {
  it("TextField: className vai para o bloco e controlClassName para a caixa", () => {
    const { container } = render(
      <TextField label="Nome" className="bloco" controlClassName="caixa" />,
    );
    expect(container.firstElementChild).toHaveClass("bloco");
    expect(screen.getByLabelText("Nome")).toHaveClass("caixa");
  });

  it("o hint aparece ao lado do rótulo", () => {
    render(<TextField label="Telefone" hint="opcional" />);
    expect(screen.getByText("opcional")).toBeInTheDocument();
  });

  it("Checkbox e Switch aceitam ajuda e erro, ligados ao controle", () => {
    render(
      <>
        <Checkbox label="Aceito os termos" error="Aceite os termos para continuar." />
        <Switch label="Avisos por e-mail" description="Uma vez por semana." />
      </>,
    );
    const box = screen.getByRole("checkbox", { name: "Aceito os termos" });
    expect(box).toHaveAccessibleDescription("Aceite os termos para continuar.");
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("switch")).toHaveAccessibleDescription("Uma vez por semana.");
  });

  it("RadioGroup mostra o erro e liga ao grupo", () => {
    render(
      <RadioGroup
        label="Como prefere o contato?"
        error="Escolha uma forma de contato."
        options={[
          { value: "email", label: "E-mail" },
          { value: "telefone", label: "Telefone" },
        ]}
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Como prefere o contato?" });
    expect(group).toHaveAccessibleDescription("Escolha uma forma de contato.");
    expect(screen.getByRole("alert")).toHaveTextContent("Escolha uma forma de contato.");
  });

  it("a amostra (preview) de uma opção é enfeite: o nome continua só o texto", async () => {
    render(
      <>
        <RadioGroup
          label="Cantos"
          options={[
            { value: "retos", label: "Mais retos", preview: <span data-testid="forma-reta" /> },
            { value: "redondos", label: "Mais redondos" },
          ]}
        />
        <Select
          label="Fonte"
          options={[{ value: "inter", label: "Inter", preview: <span data-testid="aa">Aa</span> }]}
        />
      </>,
    );
    expect(screen.getByRole("radio", { name: "Mais retos" })).toBeInTheDocument();
    expect(screen.getByTestId("forma-reta").parentElement).toHaveAttribute("aria-hidden", "true");
    fireEvent.click(screen.getByRole("combobox", { name: /Fonte/ }));
    const option = await screen.findByRole("option", { name: "Inter" });
    expect(screen.getByTestId("aa").parentElement).toHaveAttribute("aria-hidden", "true");
    expect(option).toBeInTheDocument();
  });

  it("Select tem rótulo, ajuda e erro iguais aos outros campos", () => {
    render(
      <Select
        label="Assunto"
        hint="opcional"
        description="Ajuda a responder mais rápido."
        error="Escolha um assunto."
        options={[{ value: "projeto", label: "Projeto novo" }]}
      />,
    );
    expect(screen.getByText("opcional")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Escolha um assunto.");
  });
});

describe("RadioGroup: levar o foco ao grupo pelo ref", () => {
  // o jeito oficial de levar o foco ao grupo num erro ao enviar (WCAG 3.3.1)
  const options = [
    { value: "email", label: "E-mail" },
    { value: "telefone", label: "Telefone" },
  ];

  it("sem opção marcada, foca a primeira e não marca nada", () => {
    const ref = createRef<HTMLInputElement>();
    const onValueChange = vi.fn();
    render(
      <RadioGroup ref={ref} label="Contato" options={options} onValueChange={onValueChange} />,
    );
    act(() => ref.current?.focus());
    const first = screen.getByRole("radio", { name: "E-mail" });
    expect(first).toHaveFocus();
    expect(first).not.toBeChecked();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("com uma opção marcada, foca a marcada", () => {
    const ref = createRef<HTMLInputElement>();
    render(<RadioGroup ref={ref} label="Contato" options={options} defaultValue="telefone" />);
    act(() => ref.current?.focus());
    expect(screen.getByRole("radio", { name: "Telefone" })).toHaveFocus();
  });

  it("pula a opção desativada, como o Tab", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <RadioGroup
        ref={ref}
        label="Horário"
        options={[{ value: "9h", label: "9h", disabled: true }, ...options]}
      />,
    );
    act(() => ref.current?.focus());
    expect(screen.getByRole("radio", { name: "E-mail" })).toHaveFocus();
  });
});

// A linha ref da tabela do TextField (ds-guides.ts): o ref é da caixa de
// digitar, para levar o foco a ela depois de um erro ao enviar
describe("TextField: levar o foco ao campo pelo ref", () => {
  it("o ref é a caixa de digitar, e focus() leva o foco a ela", () => {
    const ref = createRef<HTMLInputElement>();
    render(<TextField ref={ref} label="E-mail" error="Escreva o e-mail." />);
    const box = screen.getByRole("textbox", { name: "E-mail" });
    expect(ref.current).toBe(box);
    act(() => ref.current?.focus());
    expect(box).toHaveFocus();
  });

  it("com multiline, o ref é a caixa de várias linhas", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<TextField ref={ref} label="Mensagem" multiline />);
    const box = screen.getByRole("textbox", { name: "Mensagem" });
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
    expect(ref.current).toBe(box);
  });
});

describe("errorLive (erro que não se anuncia sozinho)", () => {
  // Cada campo leva o erro ao FieldError. Com errorLive={false} ele deixa de ser
  // alerta, mas continua ligado ao controle; e a prop nunca chega ao HTML.
  const options = [
    { value: "email", label: "E-mail" },
    { value: "telefone", label: "Telefone" },
  ];
  const cases = [
    ["TextField", <TextField key="t" label="Nome" error="Preencha o nome." errorLive={false} />],
    [
      "TextField multiline",
      <TextField key="m" label="Nome" multiline error="Preencha o nome." errorLive={false} />,
    ],
    ["Checkbox", <Checkbox key="c" label="Nome" error="Preencha o nome." errorLive={false} />],
    ["Switch", <Switch key="s" label="Nome" error="Preencha o nome." errorLive={false} />],
    [
      "Select",
      <Select key="se" label="Nome" options={options} error="Preencha o nome." errorLive={false} />,
    ],
    [
      "RadioGroup",
      <RadioGroup
        key="r"
        label="Nome"
        options={options}
        error="Preencha o nome."
        errorLive={false}
      />,
    ],
  ] as const;

  it.each(cases)("%s: com errorLive={false}, o erro não é alerta e segue ligado", (_, field) => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(field);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    const error = screen.getByText("Preencha o nome.");
    const described = container.querySelector(`[aria-describedby~="${error.id}"]`);
    expect(described).not.toBeNull();
    // nada de "errorlive" no HTML nem aviso do React de prop desconhecida
    expect(container.innerHTML.toLowerCase()).not.toContain("errorlive");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it.each([
    ["TextField", <TextField key="t" label="Nome" error="Preencha o nome." errorLive />],
    ["Checkbox", <Checkbox key="c" label="Nome" error="Preencha o nome." errorLive />],
    ["Switch", <Switch key="s" label="Nome" error="Preencha o nome." errorLive />],
  ] as const)("%s: com errorLive={true}, o erro é alerta e a prop não vaza", (_, field) => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(field);
    expect(screen.getByRole("alert")).toHaveTextContent("Preencha o nome.");
    expect(container.innerHTML.toLowerCase()).not.toContain("errorlive");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("Alert", () => {
  it("espera a vez de ser anunciado (status) nos tons comuns", () => {
    render(<Alert title="Rascunho salvo" />);
    expect(screen.getByRole("status")).toHaveTextContent("Rascunho salvo");
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
  });

  it("interrompe a leitura (alert) no tom de erro", () => {
    render(<Alert tone="danger" title="Não deu para enviar" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não deu para enviar");
    expect(screen.getByRole("alert")).toHaveAttribute("aria-live", "assertive");
  });

  it("aceita outro papel quando já nasce com a página", () => {
    render(<Alert title="Aviso" role="note" />);
    expect(screen.getByRole("note")).toBeInTheDocument();
    expect(screen.getByRole("note")).not.toHaveAttribute("aria-live");
  });

  it("com o papel escrito à mão, o aria-live vem junto", () => {
    render(<Alert title="Salvo" role="status" />);
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
  });
});

describe("Icon", () => {
  it("fica escondido de leitores de tela quando é enfeite", () => {
    const { container } = render(<Icon name="check" />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("vira uma imagem com nome quando recebe label", () => {
    render(<Icon name="warning" label="Atenção" />);
    expect(screen.getByRole("img", { name: "Atenção" })).toBeInTheDocument();
  });

  it("aceita qualquer ícone do Lucide pela propriedade icon, com o tamanho padrão de 24 px", () => {
    const { container } = render(<Icon icon={Rocket} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg?.getAttribute("class")).toContain("size-6");
  });

  it("todos os ícones têm desenho", () => {
    for (const name of iconNames) {
      const { container, unmount } = render(<Icon name={name} />);
      expect(container.querySelector("svg")?.childElementCount).toBeGreaterThan(0);
      unmount();
    }
  });
});

describe("TextLink", () => {
  it("é um link de verdade e sempre sublinhado", () => {
    render(<TextLink href="/sobre">Sobre mim</TextLink>);
    const link = screen.getByRole("link", { name: "Sobre mim" });
    expect(link).toHaveAttribute("href", "/sobre");
    expect(link.className).toContain("underline");
  });

  it("pode ser em negrito (weight)", () => {
    render(
      <TextLink href="/ajuda" weight="bold">
        Ajuda
      </TextLink>,
    );
    expect(screen.getByRole("link", { name: "Ajuda" }).className).toContain("font-bold");
  });

  // conferência de 2026-12-02 (D044, D076, D108): o min-w-target alargava o
  // link curto ("Cor": 44 px de caixa para 27 de texto) e a sobra ficava à
  // direita, com vãos desiguais nas listas de Relacionados
  it("sozinho (standalone), tem 44 px de toque sem alargar o texto", () => {
    render(
      <TextLink href="/cor" standalone>
        Cor
      </TextLink>,
    );
    const link = screen.getByRole("link", { name: "Cor" });
    expect(link).toHaveClass("target-area", "relative", "min-h-target");
    expect(link).not.toHaveClass("min-w-target");
  });

  it("a área de toque invisível tem 44 × 44 px no mínimo e fica centrada", () => {
    const css = readFileSync(join(__dirname, "../styles/index.css"), "utf8");
    const area = css.match(/@utility target-area \{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(area).toContain("width: max(100%, var(--ds-target-min))");
    expect(area).toContain("height: max(100%, var(--ds-target-min))");
    expect(area).toContain("translate: -50% -50%");
  });
});

describe("Card", () => {
  it("o cartão clicável sobe com o mouse em cima", () => {
    const { container } = render(<Card interactive>Conteúdo</Card>);
    expect(container.firstElementChild?.className).toContain("hover:-translate-y-1");
  });
});

describe("Spinner e Skeleton", () => {
  it("o Spinner é anunciado (status) com o texto, mesmo escondido", () => {
    render(<Spinner label="Carregando projetos" />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Carregando projetos");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("Carregando projetos")).toHaveClass("sr-only");
  });

  it("com outro papel (note), o Spinner não é anunciado", () => {
    render(<Spinner label="Enviando" role="note" />);
    expect(screen.getByRole("note")).not.toHaveAttribute("aria-live");
  });

  it("com showLabel, o texto do Spinner aparece na tela", () => {
    render(<Spinner label="Enviando" showLabel />);
    expect(screen.getByText("Enviando")).not.toHaveClass("sr-only");
  });

  it("decorativo, o Spinner é só desenho: sem status e sem texto", () => {
    const { container } = render(<Spinner decorative tone="current" />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("o Skeleton fica escondido de leitores de tela", () => {
    const { container } = render(<Skeleton shape="block" />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Calendar", () => {
  // novembro de 2026: o dia 8 é um domingo
  const novembro = new Date(2026, 10, 1);
  // os textos vêm de quem usa, como nos outros componentes
  const texts = { label: "Dia da visita", navLabel: "Trocar o mês da visita", locale: ptBR };

  it("é um grupo com o nome do label, com o mês numa grade", () => {
    render(<Calendar {...texts} defaultMonth={novembro} />);
    expect(screen.getByRole("group", { name: "Dia da visita" })).toBeInTheDocument();
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });

  it("a barra de trocar de mês tem o nome de navLabel", () => {
    render(<Calendar {...texts} defaultMonth={novembro} />);
    expect(screen.getByRole("navigation", { name: "Trocar o mês da visita" })).toBeInTheDocument();
  });

  it("cada dia é lido com a data completa, no idioma de locale (inglês sem ele)", () => {
    const { unmount } = render(<Calendar {...texts} defaultMonth={novembro} />);
    expect(screen.getByRole("button", { name: /10 de novembro de 2026/ })).toBeInTheDocument();
    unmount();
    const english = render(
      <Calendar
        label="Visit day"
        navLabel="Change the visit month"
        locale={enUS}
        defaultMonth={novembro}
      />,
    );
    expect(screen.getByRole("button", { name: /November 10, 2026/ })).toBeInTheDocument();
    english.unmount();
    render(
      <Calendar label="Visit day" navLabel="Change the visit month" defaultMonth={novembro} />,
    );
    expect(screen.getByRole("button", { name: /November 10, 2026/ })).toBeInTheDocument();
  });

  // Auditoria de 2026-12-09 (achado 6): em inglês o nome dizia "December 1st",
  // e quem usa comando de voz fala o número que vê na tela (WCAG 2.5.3)
  it("o nome de cada dia tem o número que aparece no botão, sem ordinal (A11Y-6)", () => {
    const chosen = new Date(2026, 10, 3);
    render(
      <Calendar
        label="Visit day"
        navLabel="Change the visit month"
        locale={enUS}
        defaultMonth={novembro}
        selected={chosen}
      />,
    );
    const days = screen
      .getAllByRole("button")
      .filter((button) => /\d{4}/.test(button.getAttribute("aria-label") ?? ""));
    expect(days).toHaveLength(30);
    for (const day of days) {
      const name = day.getAttribute("aria-label") ?? "";
      expect(name).not.toMatch(/\d(st|nd|rd|th)\b/);
      expect(name).toMatch(new RegExp(`\\b${day.textContent}\\b`));
    }
    // o resto do nome continua o da biblioteca, no idioma escolhido
    expect(
      screen.getByRole("button", { name: "Tuesday, November 3, 2026, selected" }),
    ).toBeInTheDocument();
  });

  // Auditoria de 2026-12-09 (achado 7): numa tela de 320 px, dentro de um Card,
  // o respiro da célula deixava o dia com 23 px, abaixo dos 24 px do WCAG
  // 2.5.8. Agora o dia tem a largura inteira da coluna, até 44 px, em qualquer
  // tela (no navegador, 27,3 px nesse caso). O jsdom não mede o tamanho, então
  // o teste confere as classes da célula e do dia.
  it("o dia tem a largura da coluna até 44 px, sem respiro dos lados (A11Y-7)", () => {
    render(<Calendar {...texts} defaultMonth={novembro} />);
    const day = screen.getByRole("button", { name: /10 de novembro de 2026/ });
    const cell = day.closest("td")?.className.split(/\s+/) ?? [];
    expect(cell).toContain("p-0");
    // nada que mude com a largura da tela: o mês desenhado e o lugar dele no
    // HTML do servidor têm sempre a mesma altura
    expect(cell.some((name) => name.includes(":p"))).toBe(false);
    const own = day.className.split(/\s+/);
    for (const name of ["w-full", "max-w-target", "aspect-square", "my-0.5"]) {
      expect(own).toContain(name);
    }
  });

  it("em português, o dia escolhido continua com o nome traduzido", () => {
    render(<Calendar {...texts} defaultMonth={novembro} selected={new Date(2026, 10, 3)} />);
    expect(
      screen.getByRole("button", { name: "terça-feira, 3 de novembro de 2026, selecionado" }),
    ).toBeInTheDocument();
  });

  it("escolher um dia chama onSelect com a data", () => {
    const onSelect = vi.fn();
    render(<Calendar {...texts} defaultMonth={novembro} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: /10 de novembro de 2026/ }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toEqual(new Date(2026, 10, 10));
  });

  it("dia indisponível fica desativado e não chama onSelect", () => {
    const onSelect = vi.fn();
    render(
      <Calendar
        {...texts}
        defaultMonth={novembro}
        onSelect={onSelect}
        disabled={{ dayOfWeek: [0] }}
      />,
    );
    const domingo = screen.getByRole("button", { name: /^domingo, 8 de novembro de 2026/ });
    expect(domingo).toBeDisabled();
    fireEvent.click(domingo);
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe("Badge", () => {
  it("variant={null} sai igual ao padrão (neutral), com espaço e tamanho de letra", () => {
    const { container } = render(
      <>
        <Badge>Padrão</Badge>
        <Badge variant={null}>Nulo</Badge>
      </>,
    );
    const [padrao, nulo] = Array.from(container.querySelectorAll("span"));
    expect(nulo?.className).toBe(padrao?.className);
    expect(nulo?.className).toContain("px-3");
  });

  it("highlight usa a cor de realce da marca, com o mesmo tamanho das outras", () => {
    render(<Badge variant="highlight">Novo</Badge>);
    const badge = screen.getByText("Novo");
    expect(badge).toHaveClass("bg-brand-tertiary", "text-fg-strong", "px-3");
  });

  it("color troca o fundo pela cor de apoio e vence o contorno e o texto da variante", () => {
    render(<Badge color="blue">Macho</Badge>);
    const badge = screen.getByText("Macho");
    expect(badge).toHaveClass("bg-accent-blue-mid", "text-fg-strong", "border-transparent", "px-3");
    expect(badge).not.toHaveClass("text-fg-mid", "border-mid");
    // a função exportada também resolve a troca sozinha (quem usa sem o Badge)
    expect(badgeVariants({ color: "blue" }).split(" ")).not.toContain("text-fg-mid");
  });

  it("size={null} sai igual ao padrão (sm); md é maior e em negrito; o contador não usa os dois", () => {
    const { container } = render(
      <>
        <Badge>Padrão</Badge>
        <Badge size={null}>Nulo</Badge>
        <Badge size="md">Grande</Badge>
        <Badge variant="count">3</Badge>
      </>,
    );
    const [padrao, nulo, grande, contador] = Array.from(container.querySelectorAll("span"));
    expect(nulo?.className).toBe(padrao?.className);
    expect(padrao).toHaveClass("px-3", "text-xs");
    expect(grande).toHaveClass("px-3", "py-1.5", "text-label-sm", "font-bold");
    expect(contador).not.toHaveClass("px-3");
  });

  it("as cores de estado usam o fundo suave, o texto principal e o ícone na cor do estado", () => {
    render(
      <Badge color="danger">
        <svg aria-hidden="true" />
        Recusada
      </Badge>,
    );
    const badge = screen.getByText("Recusada");
    expect(badge).toHaveClass(
      "bg-danger-soft",
      "text-fg-strong",
      "[&_svg]:text-fg-danger",
      "border-transparent",
    );
    // a cor de estado vence o texto e o contorno da variante, como a de destaque
    expect(badge).not.toHaveClass("text-fg-mid", "border-mid");
    expect(badgeVariants({ color: "success" }).split(" ")).toContain("bg-success-soft");
  });

  it("quebra a linha quando o texto não cabe; o contador fica numa linha só", () => {
    const { container } = render(
      <>
        <Badge>Aguardando o banco</Badge>
        <Badge variant="count">12</Badge>
      </>,
    );
    const [etiqueta, contador] = Array.from(container.querySelectorAll("span"));
    // antes, whitespace-nowrap fazia a etiqueta passar da borda com a letra em 200%
    expect(etiqueta).not.toHaveClass("whitespace-nowrap");
    expect(etiqueta).toHaveClass("max-w-full", "wrap-anywhere", "shrink-0");
    // o ícone desce antes de a palavra quebrar no meio, como no Button
    expect(etiqueta).toHaveClass("flex-wrap");
    expect(contador).toHaveClass("whitespace-nowrap");
  });
});
