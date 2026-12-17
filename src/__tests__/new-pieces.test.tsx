import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Backdrop } from "../components/backdrop";
import { Chapter } from "../components/chapter";
import { Disclosure } from "../components/disclosure";
import { listItemVariants } from "../components/overlay-parts";
import { ToggleChip, ToggleChipChoice, ToggleChipGroup } from "../components/toggle-chip";

/**
 * Testes das peças novas da versão 0.2.0: Disclosure, ToggleChip, Backdrop e
 * Chapter. Conferem o que a documentação promete sobre acessibilidade.
 */
describe("Disclosure", () => {
  it("na caixa, o título tem os cantos dela escritos direto (inherit falha pelo slot do <details>)", () => {
    render(<Disclosure summary="Quanto custa adotar?">Grátis.</Disclosure>);
    const summary = screen.getByText("Quanto custa adotar?").closest("summary");
    expect(summary).toHaveClass("rounded-card", "hover:bg-surface-soft");
    expect(summary).not.toHaveClass("rounded-[inherit]");
  });

  it('hover="icon" tira o fundo do título e põe o círculo na seta padrão', () => {
    render(
      <Disclosure hover="icon" summary="Quanto custa adotar?">
        Grátis.
      </Disclosure>,
    );
    const summary = screen.getByText("Quanto custa adotar?").closest("summary");
    expect(summary).not.toHaveClass("hover:bg-surface-soft");
    const arrow = summary?.querySelector("span[aria-hidden]");
    expect(arrow).toHaveClass(
      "rounded-pill",
      "[@media(hover:hover)]:[summary:hover>&]:bg-surface-soft",
    );
  });

  it('hover="icon" com desenho próprio deixa o retorno com o desenho', () => {
    render(
      <Disclosure hover="icon" icon={<span>v</span>} summary="Quanto custa adotar?">
        Grátis.
      </Disclosure>,
    );
    const arrow = screen
      .getByText("Quanto custa adotar?")
      .closest("summary")
      ?.querySelector("span[aria-hidden]");
    expect(arrow).not.toHaveClass("[@media(hover:hover)]:[summary:hover>&]:bg-surface-soft");
  });

  it("é um <details> com o título num <summary>", () => {
    const { container } = render(<Disclosure summary="Quanto custa adotar?">Grátis.</Disclosure>);
    const details = container.querySelector("details");
    expect(details).not.toBeNull();
    expect(details?.querySelector("summary")).toHaveTextContent("Quanto custa adotar?");
  });

  it("começa fechado e abre e fecha ao clicar no título", () => {
    const { container } = render(<Disclosure summary="Quanto custa adotar?">Grátis.</Disclosure>);
    const details = container.querySelector("details") as HTMLDetailsElement;
    const summary = screen.getByText("Quanto custa adotar?");
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    fireEvent.click(summary);
    expect(details.open).toBe(false);
  });

  it("começa aberto com defaultOpen", () => {
    const { container } = render(
      <Disclosure defaultOpen summary="Aberto">
        Conteúdo
      </Disclosure>,
    );
    expect((container.querySelector("details") as HTMLDetailsElement).open).toBe(true);
  });

  it("passa o name para o <details>, para formar um acordeão", () => {
    const { container } = render(
      <Disclosure name="duvidas" summary="Pergunta">
        Resposta
      </Disclosure>,
    );
    expect(container.querySelector("details")).toHaveAttribute("name", "duvidas");
  });

  it("esconde a seta dos leitores de tela", () => {
    const { container } = render(<Disclosure summary="Pergunta">Resposta</Disclosure>);
    const arrow = container.querySelector("summary > span");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  it("o título tem pelo menos 44 px de altura", () => {
    const { container } = render(<Disclosure summary="Pergunta">Resposta</Disclosure>);
    expect(container.querySelector("summary")?.className).toContain("min-h-target");
  });

  it('variant="plain" tira a caixa com borda', () => {
    const { container } = render(
      <Disclosure variant="plain" summary="Ver a versão em texto">
        Texto
      </Disclosure>,
    );
    expect(container.querySelector("details")?.className).not.toContain("border");
  });
});

describe("ToggleChip", () => {
  it('é um botão do tipo "button" com aria-pressed', () => {
    const { rerender } = render(<ToggleChip pressed={false}>Cães</ToggleChip>);
    const button = screen.getByRole("button", { name: "Cães" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("aria-pressed", "false");
    rerender(<ToggleChip pressed>Cães</ToggleChip>);
    expect(button).toHaveAttribute("aria-pressed", "true");
  });

  it("avisa o novo estado em onPressedChange", () => {
    const onPressedChange = vi.fn();
    const { rerender } = render(
      <ToggleChip pressed={false} onPressedChange={onPressedChange}>
        Cães
      </ToggleChip>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onPressedChange).toHaveBeenLastCalledWith(true);
    rerender(
      <ToggleChip pressed onPressedChange={onPressedChange}>
        Cães
      </ToggleChip>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onPressedChange).toHaveBeenLastCalledWith(false);
  });

  it("onClick com preventDefault impede a troca de estado", () => {
    const onPressedChange = vi.fn();
    render(
      <ToggleChip
        pressed={false}
        onClick={(event) => event.preventDefault()}
        onPressedChange={onPressedChange}
      >
        Cães
      </ToggleChip>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it("desativado não muda de estado", () => {
    const onPressedChange = vi.fn();
    render(
      <ToggleChip pressed={false} disabled onPressedChange={onPressedChange}>
        Pássaros
      </ToggleChip>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it("tem pelo menos 44 px de altura", () => {
    render(<ToggleChip pressed={false}>Cães</ToggleChip>);
    expect(screen.getByRole("button").className).toContain("min-h-target");
  });

  it("ligado, mostra o visto, escondido do leitor de tela e fora do nome", () => {
    // o visto é o que separa o chip que soma da escolha única (decisão do
    // Franklin, 2026-12-02), e um sinal além da cor (WCAG 1.4.1)
    const { rerender } = render(<ToggleChip pressed={false}>Cães</ToggleChip>);
    const button = screen.getByRole("button", { name: "Cães" });
    expect(button.querySelector("svg")).toBeNull();
    rerender(<ToggleChip pressed>Cães</ToggleChip>);
    const check = button.querySelector("svg");
    // é o desenho do "certo", e não outro ícone trocado por engano
    expect(check).toHaveClass("lucide-check");
    expect(check).toHaveAttribute("aria-hidden", "true");
    // vem antes do texto, como no chip de filtro do Material, puxado para a
    // borda pela margem (o padding de quem usa continua valendo)
    expect(button.firstChild).toBe(check);
    expect(check).toHaveClass("-ms-1");
    expect(button.className).not.toMatch(/aria-pressed:ps-/);
    expect(screen.getByRole("button", { name: "Cães" })).toBe(button);
  });
});

describe("foco do chip ligado no alto contraste", () => {
  it("o anel de foco vai para a cor do sistema, também com forced-color-adjust: none", () => {
    // o chip ligado desliga as cores do sistema (forced-selected), e o anel na
    // cor do tema ficava a 2,5:1 do fundo do sistema (auditoria de 2026-12-02)
    const css = readFileSync(join(__dirname, "../styles/index.css"), "utf8").replace(/\s+/g, " ");
    expect(css).toContain(
      "@media (forced-colors: active) { :root { --forced-ring: CanvasText; } :focus-visible { outline-color: var(--forced-ring) !important; } }",
    );
    // por dentro de um item cheio da cor de seleção, o anel usa a cor do texto dela
    expect(css).toContain(
      "@utility forced-ring-on-selected { @media (forced-colors: active) { --forced-ring: HighlightText; } }",
    );
    // o anel sempre ligado do item em destaque das listas segue a mesma cor
    expect(css).toContain(
      "@utility focus-ring-on-inset { outline: var(--ds-focus-width) solid var(--ds-color-border-focus); outline-offset: calc(var(--ds-focus-width) * -1); @media (forced-colors: active) { outline-color: var(--forced-ring); } }",
    );
  });

  it("o item em destaque das listas (Menu, Select, Autocomplete) troca a cor do anel", () => {
    expect(listItemVariants()).toContain("data-highlighted:forced-ring-on-selected");
  });
});

describe("ToggleChipGroup", () => {
  it("é um grupo com o nome do rótulo, e os chips ficam dentro dele", () => {
    render(
      <ToggleChipGroup label="Espécie">
        <ToggleChip pressed>Cães</ToggleChip>
        <ToggleChip pressed={false}>Gatos</ToggleChip>
      </ToggleChipGroup>,
    );
    const group = screen.getByRole("group", { name: "Espécie" });
    expect(group).toContainElement(screen.getByRole("button", { name: "Cães" }));
    expect(group).toContainElement(screen.getByRole("button", { name: "Gatos" }));
  });

  it("a ajuda aparece embaixo e é lida junto com o grupo", () => {
    render(
      <ToggleChipGroup label="Espécie" description="Nenhum pássaro para adoção agora.">
        <ToggleChip pressed={false} disabled>
          Pássaros
        </ToggleChip>
      </ToggleChipGroup>,
    );
    expect(screen.getByRole("group", { name: "Espécie" })).toHaveAccessibleDescription(
      "Nenhum pássaro para adoção agora.",
    );
  });

  it('weight="bold" deixa o nome em negrito, com 4 px a mais só quando empilhado', () => {
    const { rerender } = render(
      <ToggleChipGroup label="Porte" weight="bold">
        <ToggleChip pressed={false}>Pequeno</ToggleChip>
      </ToggleChipGroup>,
    );
    const name = () => screen.getByText("Porte");
    expect(name().className).toContain("font-bold");
    expect(name().className).toContain("pb-1");
    rerender(
      <ToggleChipGroup label="Porte" weight="bold" layout="inline">
        <ToggleChip pressed={false}>Pequeno</ToggleChip>
      </ToggleChipGroup>,
    );
    expect(name().className).not.toContain("pb-1");
    rerender(
      <ToggleChipGroup label="Porte">
        <ToggleChip pressed={false}>Pequeno</ToggleChip>
      </ToggleChipGroup>,
    );
    expect(name().className).toContain("font-semibold");
  });

  it("sem ajuda, o grupo não aponta para um texto que não existe", () => {
    render(
      <ToggleChipGroup label="Porte">
        <ToggleChip pressed={false}>Pequeno</ToggleChip>
      </ToggleChipGroup>,
    );
    expect(screen.getByRole("group", { name: "Porte" })).not.toHaveAttribute("aria-describedby");
  });

  it('layout="inline" põe o nome e os chips na mesma linha', () => {
    const { rerender } = render(
      <ToggleChipGroup label="Tema">
        <ToggleChip pressed>Claro</ToggleChip>
      </ToggleChipGroup>,
    );
    expect(screen.getByRole("group").className).toContain("flex-col");
    rerender(
      <ToggleChipGroup label="Tema" layout="inline">
        <ToggleChip pressed>Claro</ToggleChip>
      </ToggleChipGroup>,
    );
    expect(screen.getByRole("group").className).toContain("items-center");
    expect(screen.getByRole("group").className).not.toContain("flex-col");
  });
});

describe("Backdrop", () => {
  it("é só enfeite: escondido dos leitores de tela e sem receber clique", () => {
    const { container } = render(<Backdrop />);
    const root = container.firstElementChild;
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("com hues, desenha uma camada por tema, e só a primeira começa visível", () => {
    const { container } = render(<Backdrop hues={["portfolio", "viagens", "pet"]} />);
    const layers = [...container.querySelectorAll(".motion-hue")];
    expect(layers.map((layer) => layer.getAttribute("data-theme"))).toEqual([
      "portfolio",
      "viagens",
      "pet",
    ]);
    expect(layers[0]?.className).not.toContain("opacity-0");
    expect(layers[1]?.className).toContain("opacity-0");
    expect(layers[2]?.className).toContain("opacity-0");
  });

  it("sem hues, o brilho que segue o cursor tem uma camada só, sem tema próprio", () => {
    const { container } = render(<Backdrop />);
    const follow = container.querySelector(".motion-follow");
    expect(follow?.children).toHaveLength(1);
    expect(follow?.firstElementChild).not.toHaveAttribute("data-theme");
    expect(container.querySelector(".motion-hue")).toBeNull();
  });

  it('glow="static" não segue o cursor, e glow="none" não tem brilho', () => {
    const { container, rerender } = render(<Backdrop glow="static" />);
    expect(container.querySelector(".motion-follow")).toBeNull();
    expect(container.querySelector(".bg-glow")).not.toBeNull();
    rerender(<Backdrop glow="none" />);
    expect(container.querySelector(".bg-glow")).toBeNull();
  });

  it("dots e fade ligam e desligam a grade e o esmaecer nas bordas", () => {
    const { container, rerender } = render(<Backdrop glow="none" />);
    expect(container.querySelector(".bg-dots")?.className).toContain("mask-fade");
    rerender(<Backdrop glow="none" fade={false} />);
    expect(container.querySelector(".bg-dots")?.className).not.toContain("mask-fade");
    rerender(<Backdrop glow="none" dots={false} />);
    expect(container.querySelector(".bg-dots")).toBeNull();
  });

  it('tone="neutral" troca a cor do brilho pela cor do texto', () => {
    const { container } = render(<Backdrop glow="static" tone="neutral" />);
    expect(container.querySelector(".bg-fg-strong\\/5")).not.toBeNull();
    expect(container.querySelector(".bg-glow")).toBeNull();
  });
});

describe("Chapter", () => {
  it("é uma região com o nome do título, que é um h2", () => {
    render(<Chapter id="metodo" title="Como eu trabalho" lead="Do rascunho à tela." />);
    const region = screen.getByRole("region", { name: "Como eu trabalho" });
    expect(region).toHaveAttribute("id", "metodo");
    expect(region).toHaveAttribute("aria-labelledby", "metodo-titulo");
    const heading = screen.getByRole("heading", { level: 2, name: "Como eu trabalho" });
    expect(heading).toHaveAttribute("id", "metodo-titulo");
    expect(screen.getByText("Do rascunho à tela.")).toBeInTheDocument();
  });

  it('no layout "split", o título continua ligado e o body aparece', () => {
    render(
      <Chapter id="pesquisa" layout="split" title="O que a pesquisa mostrou" body={<p>Texto</p>} />,
    );
    expect(screen.getByRole("region", { name: "O que a pesquisa mostrou" })).toHaveAttribute(
      "aria-labelledby",
      "pesquisa-titulo",
    );
    expect(screen.getByText("Texto")).toBeInTheDocument();
  });

  it("o título centralizado vem na cor do texto; em split e media, na cor de destaque", () => {
    // O roxo cheio no título grande disputava com o botão principal (auditoria
    // de 2026-12-05); nos estudos de caso, o título veste a marca do projeto
    const { rerender } = render(<Chapter id="c" title="Centralizado" />);
    expect(screen.getByRole("heading", { name: "Centralizado" })).toHaveClass("text-fg-strong");
    rerender(<Chapter id="c" title="Lado a lado" layout="split" />);
    expect(screen.getByRole("heading", { name: "Lado a lado" })).toHaveClass(
      "text-fg-brand-strong",
    );
    rerender(<Chapter id="c" title="Texto e tela" layout="media" media={<p>Tela</p>} />);
    expect(screen.getByRole("heading", { name: "Texto e tela" })).toHaveClass(
      "text-fg-brand-strong",
    );
  });

  it("a faixa de cor troca o fundo do capítulo", () => {
    const { rerender } = render(<Chapter id="c" title="Título" band="accent" />);
    expect(screen.getByRole("region").className).toContain("bg-brand-strong");
    rerender(<Chapter id="c" title="Título" band="inverse" />);
    expect(screen.getByRole("region").className).toContain("bg-fg-strong");
  });

  it("o TypeScript recusa a combinação de layout que não funcionaria", () => {
    // conferido pelo typecheck: se a combinação passar a ser aceita, a marca
    // de erro esperado de cada linha sobra e o pnpm typecheck falha
    const bandInSplit = (
      // @ts-expect-error band só existe no layout centralizado
      <Chapter id="c" title="Título" layout="split" band="accent" />
    );
    const bodyInCenter = (
      // @ts-expect-error body só existe no layout "split"
      <Chapter id="c" title="Título" body={<p>Texto</p>} />
    );
    expect([bandInSplit, bodyInCenter]).toHaveLength(2);
  });

  it("mostra o conteúdo de children embaixo do título", () => {
    render(
      <Chapter id="c" title="Título">
        <p>Conteúdo do capítulo</p>
      </Chapter>,
    );
    expect(screen.getByText("Conteúdo do capítulo")).toBeInTheDocument();
  });
});

describe("ToggleChipChoice", () => {
  const options = [
    { value: "all", label: "Todos" },
    { value: "dog", label: "Cães" },
    { value: "cat", label: "Gatos" },
  ] as const;

  it("é um grupo de rádio com nome, com a escolhida marcada", () => {
    render(
      <ToggleChipChoice label="Espécie" options={options} value="dog" onValueChange={() => {}} />,
    );
    expect(screen.getByRole("radiogroup", { name: "Espécie" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Cães" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Gatos" })).toHaveAttribute("aria-checked", "false");
  });

  it("a escolhida não tem visto: o visto é só do chip que soma (ToggleChip)", () => {
    render(
      <ToggleChipChoice label="Espécie" options={options} value="dog" onValueChange={() => {}} />,
    );
    expect(screen.getByRole("radiogroup").querySelector("svg")).toBeNull();
  });

  it("avisa a escolha nova ao clicar", () => {
    const onValueChange = vi.fn();
    render(
      <ToggleChipChoice
        label="Espécie"
        options={options}
        value="all"
        onValueChange={onValueChange}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Gatos" }));
    expect(onValueChange).toHaveBeenCalledWith("cat");
  });

  it("tem uma parada só no Tab: só a escolhida recebe o foco pelo Tab", () => {
    render(
      <ToggleChipChoice label="Espécie" options={options} value="dog" onValueChange={() => {}} />,
    );
    const tabbable = screen
      .getAllByRole("radio")
      .filter((radio) => radio.getAttribute("tabindex") === "0");
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toHaveAccessibleName("Cães");
  });

  it("a seta para a direita passa para a próxima opção e escolhe", async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleChipChoice
        label="Espécie"
        options={options}
        value="dog"
        onValueChange={onValueChange}
      />,
    );
    const current = screen.getByRole("radio", { name: "Cães" });
    act(() => current.focus());
    fireEvent.keyDown(current, { key: "ArrowRight" });
    await waitFor(() => expect(screen.getByRole("radio", { name: "Gatos" })).toHaveFocus());
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("cat"));
  });

  it("tocar de novo na escolhida não desmarca", () => {
    const onValueChange = vi.fn();
    render(
      <ToggleChipChoice
        label="Espécie"
        options={options}
        value="dog"
        onValueChange={onValueChange}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Cães" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "Cães" })).toHaveAttribute("aria-checked", "true");
  });

  it("com error, o grupo fica inválido, lê a mensagem e os chips ficam com a borda de sempre", () => {
    render(
      <ToggleChipChoice
        label="Tamanho"
        description="Do 35 ao 44."
        options={options}
        value={null}
        onValueChange={() => {}}
        error="Escolha um tamanho."
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Tamanho" });
    expect(group).toHaveAttribute("aria-invalid", "true");
    // a ajuda e o erro, nessa ordem, como nos outros campos
    expect(group).toHaveAccessibleDescription("Do 35 ao 44. Escolha um tamanho.");
    expect(screen.getByRole("alert")).toHaveTextContent("Escolha um tamanho.");
    const chip = screen.getByRole("radio", { name: "Cães" });
    // com a borda de erro em todos, os chips pareciam fora de uso
    // (Franklin, Dia 11, 2026-12-17): a mensagem embaixo já diz o erro
    expect(chip).toHaveClass("border-mid");
    expect(chip).not.toHaveClass("border-field-border-invalid");
  });

  it("sem error, o grupo não fica inválido e os chips têm a borda de sempre", () => {
    render(
      <ToggleChipChoice label="Espécie" options={options} value="dog" onValueChange={() => {}} />,
    );
    expect(screen.getByRole("radiogroup")).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).toBeNull();
    const chip = screen.getByRole("radio", { name: "Gatos" });
    expect(chip).not.toHaveClass("border-thick");
    expect(chip).toHaveClass("border-mid");
  });

  it("cada chip separa as partes do texto com o mesmo espaço do ToggleChip", () => {
    render(
      <ToggleChipChoice label="Espécie" options={options} value="dog" onValueChange={() => {}} />,
    );
    // sem o gap, "Favoritos" e o número colavam ("Favoritos1")
    expect(screen.getByRole("radio", { name: "Todos" })).toHaveClass("gap-2");
  });
});
