import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Avatar, AvatarGroup } from "../components/avatar";
import { initialsOf } from "../components/avatar-styles";
import { Button } from "../components/button";
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from "../components/drawer";
import { Stepper } from "../components/stepper";

/* Testes da gaveta, do avatar e dos passos (componentes novos de 2026-11-26) */

function FiltersDrawer({ side }: { side?: "left" | "right" | "bottom" }) {
  return (
    <Drawer>
      <DrawerTrigger render={<Button />}>Filtros</DrawerTrigger>
      <DrawerContent
        title="Filtrar pets"
        description="Escolha o que combina com a sua casa."
        closeLabel="Fechar"
        side={side}
        footer={<DrawerClose render={<Button />}>Ver resultados</DrawerClose>}
      >
        <button type="button">Cachorro</button>
      </DrawerContent>
    </Drawer>
  );
}

/**
 * O jsdom não calcula altura nenhuma. Aqui elas são inventadas para o painel,
 * o cabeçalho, o rodapé e o conteúdo do corpo, e o ResizeObserver (que o
 * jsdom também não tem) vira um que não faz nada: a gaveta mede uma vez, ao abrir.
 */
function fakeHeights({
  panel,
  header = 80,
  footer = 260,
  content = 300,
}: {
  panel: number;
  header?: number;
  footer?: number;
  content?: number;
}) {
  const isBody = (el: Element | null) => Boolean(el?.hasAttribute("data-drawer-body"));
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (isBody(this.nextElementSibling)) return header;
    if (isBody(this.previousElementSibling)) return footer;
    return 0;
  });
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
    if (this.getAttribute("role") === "dialog") return panel;
    if (isBody(this)) return Math.max(0, panel - header - footer);
    return 0;
  });
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    return isBody(this) ? content : 0;
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
}

async function openFilters() {
  render(<FiltersDrawer />);
  fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
  const drawer = await screen.findByRole("dialog");
  const body = drawer.querySelector("[data-drawer-body]") as HTMLElement;
  return { drawer, body };
}

describe("Drawer: altura da tela", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("com altura sobrando, cabeçalho e rodapé ficam fixos e só o corpo rola", async () => {
    fakeHeights({ panel: 900 });
    const { drawer, body } = await openFilters();
    expect(drawer).not.toHaveAttribute("data-compact");
    expect(body.className).toContain("flex-1");
    expect(body.className).toContain("overflow-y-auto");
    // o conteúdo cabe: o corpo não vira região nem entra no Tab
    expect(body).not.toHaveAttribute("tabindex");
  });

  it("quando o corpo rola, vira uma região com o nome da gaveta e entra no Tab", async () => {
    fakeHeights({ panel: 900, content: 1200 });
    const { body } = await openFilters();
    await waitFor(() => expect(body).toHaveAttribute("tabindex", "0"));
    expect(body).toHaveRole("region");
    expect(body).toHaveAccessibleName("Filtrar pets");
  });

  it("em tela baixa (celular deitado), o painel inteiro rola e o rodapé vai junto", async () => {
    // 375 px de altura: cabeçalho e rodapé deixariam só 35 px para o corpo
    fakeHeights({ panel: 375 });
    const { drawer, body } = await openFilters();
    await waitFor(() => expect(drawer).toHaveAttribute("data-compact"));
    expect(drawer.className).toContain("overflow-y-auto");
    expect(body.className).toContain("flex-none");
    expect(body.className).not.toContain("flex-1");
    // quem rola é o painel: o corpo não precisa de foco próprio
    expect(body).not.toHaveAttribute("tabindex");
    expect(screen.getByRole("button", { name: "Ver resultados" })).toBeInTheDocument();
  });
});

describe("Drawer", () => {
  it("abre como janela com nome e descrição", async () => {
    render(<FiltersDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    const drawer = await screen.findByRole("dialog", { name: "Filtrar pets" });
    expect(drawer).toHaveAccessibleDescription("Escolha o que combina com a sua casa.");
  });

  it("tem o botão de fechar com o nome passado em closeLabel", async () => {
    render(<FiltersDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    await screen.findByRole("dialog");
    expect(screen.getByRole("button", { name: "Fechar" })).toBeInTheDocument();
  });

  it("mostra o rodapé com as ações", async () => {
    render(<FiltersDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    await screen.findByRole("dialog");
    expect(screen.getByRole("button", { name: "Ver resultados" })).toBeInTheDocument();
  });

  it("fecha com Esc", async () => {
    render(<FiltersDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    const drawer = await screen.findByRole("dialog");
    fireEvent.keyDown(drawer, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("fecha pelo botão de fechar", async () => {
    render(<FiltersDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    await screen.findByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("entra pelo lado escolhido", async () => {
    render(<FiltersDrawer side="left" />);
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    const drawer = await screen.findByRole("dialog");
    expect(drawer.className).toContain("left-0");
    expect(drawer.className).not.toContain("right-0");
  });
});

describe("Avatar", () => {
  it("tira as iniciais do primeiro e do último nome", () => {
    expect(initialsOf("Marina Souza")).toBe("MS");
    expect(initialsOf("Ana Clara de Lima")).toBe("AL");
    expect(initialsOf("thor")).toBe("T");
    expect(initialsOf("  ")).toBe("");
  });

  it("sem foto, mostra as iniciais e é lido pelo nome inteiro", () => {
    render(<Avatar name="Marina Souza" />);
    const avatar = screen.getByRole("img", { name: "Marina Souza" });
    expect(avatar).toHaveTextContent("MS");
  });

  it("com alt vazio, some dos leitores de tela", () => {
    render(<Avatar name="Marina Souza" alt="" />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("com foto, a imagem leva o alt e as iniciais ficam por baixo até ela carregar", () => {
    const { container } = render(
      <Avatar name="Thor" src="/thor.jpg" alt="Thor, cachorro caramelo" />,
    );
    const image = container.querySelector("img");
    expect(image).toHaveAttribute("alt", "Thor, cachorro caramelo");
    // enquanto não carrega, quem dá o nome são as iniciais
    expect(screen.getByRole("img", { name: "Thor, cachorro caramelo" })).toHaveTextContent("T");
  });

  it("se a foto falhar, esconde a imagem e mantém as iniciais", async () => {
    const { container } = render(<Avatar name="Thor" src="/quebrada.jpg" alt="Thor" />);
    const image = container.querySelector("img");
    if (!image) throw new Error("a imagem não foi desenhada");
    act(() => {
      fireEvent.error(image);
    });
    await waitFor(() => expect(image).toHaveAttribute("data-error"));
    expect(image.className).toContain("data-error:invisible");
    expect(screen.getByText("T")).toBeInTheDocument();
  });

  it("aceita uma classe extra, e ela vence a do sistema", () => {
    const { container } = render(<Avatar name="Thor" size="lg" className="size-20" />);
    const classes = (container.firstElementChild as HTMLElement).className.split(" ");
    expect(classes).toContain("size-20");
    expect(classes).not.toContain("size-12");
  });

  it("color pinta as iniciais na cor de apoio cheia, no lugar do tom de destaque", () => {
    const { container } = render(<Avatar name="Ana Pires" color="indigo" />);
    const classes = (container.firstElementChild as HTMLElement).className.split(" ");
    expect(classes).toContain("bg-accent-indigo");
    expect(classes).toContain("text-fg-on-accent");
    expect(classes).not.toContain("bg-brand-soft");
    expect(classes).not.toContain("text-fg-strong");
  });
});

describe("AvatarGroup", () => {
  it("passa o tamanho e a borda para os avatares e tem nome", () => {
    render(
      <AvatarGroup label="Pets disponíveis" size="lg">
        <Avatar name="Thor" />
        <Avatar name="Mel" />
      </AvatarGroup>,
    );
    const group = screen.getByRole("group", { name: "Pets disponíveis" });
    for (const avatar of group.children) {
      expect(avatar.className).toContain("size-12");
      expect(avatar.className).toContain("border-bg-page");
    }
  });

  it("mostra só os primeiros e conta os outros num círculo, com texto para leitores de tela", () => {
    render(
      <AvatarGroup max={2} moreLabel="mais {n} pets">
        <Avatar name="Thor" />
        <Avatar name="Mel" />
        <Avatar name="Luna" />
        <Avatar name="Simba" />
      </AvatarGroup>,
    );
    expect(screen.getByRole("img", { name: "Thor" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Luna" })).not.toBeInTheDocument();
    expect(screen.getByText("+2")).toBeInTheDocument();
    expect(screen.getByText("mais 2 pets")).toBeInTheDocument();
  });
});

const steps = [
  { label: "Dados" },
  { label: "Sua casa", description: "Perguntas sobre onde o pet vai morar." },
  { label: "Confirmação" },
];

describe("Stepper", () => {
  it("é uma lista ordenada com nome", () => {
    render(
      <Stepper label="Etapas do pedido" completeLabel="concluído" current={1} steps={steps} />,
    );
    const list = screen.getByRole("list", { name: "Etapas do pedido" });
    expect(list.tagName).toBe("OL");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it('marca só o passo atual com aria-current="step"', () => {
    render(<Stepper label="Etapas" completeLabel="concluído" current={1} steps={steps} />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).not.toHaveAttribute("aria-current");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[2]).not.toHaveAttribute("aria-current");
  });

  it("diz em texto que o passo foi concluído e mostra o ícone de feito", () => {
    render(<Stepper label="Etapas" completeLabel="concluído" current={1} steps={steps} />);
    const [done, now] = screen.getAllByRole("listitem");
    expect(done).toHaveTextContent("Dados, concluído");
    expect(done?.querySelector("svg")).not.toBeNull();
    expect(now).not.toHaveTextContent("concluído");
  });

  it("com current igual ao total, todos os passos ficam concluídos", () => {
    render(<Stepper label="Etapas" completeLabel="concluído" current={3} steps={steps} />);
    for (const item of screen.getAllByRole("listitem")) {
      expect(item).toHaveTextContent("concluído");
      expect(item).not.toHaveAttribute("aria-current");
    }
  });

  it("mostra a descrição do passo", () => {
    render(
      <Stepper
        label="Etapas"
        completeLabel="concluído"
        current={0}
        orientation="vertical"
        steps={steps}
      />,
    );
    expect(screen.getByText("Perguntas sobre onde o pet vai morar.")).toBeInTheDocument();
  });

  it("os passos não são clicáveis", () => {
    render(<Stepper label="Etapas" completeLabel="concluído" current={1} steps={steps} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
