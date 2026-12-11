import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Breadcrumb } from "../components/breadcrumb";
import { Pagination, paginationRange } from "../components/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/table";

// Tabela pequena de pedidos de adoção, usada em vários testes
function Pedidos(props: Partial<ComponentProps<typeof Table>> & { onSort?: () => void }) {
  const { onSort, ...rest } = props;
  return (
    <Table caption="Pedidos de adoção" {...rest}>
      <TableHeader>
        <TableRow>
          <TableHead sort="ascending" onSort={onSort}>
            Pet
          </TableHead>
          <TableHead sort="none">Abrigo</TableHead>
          <TableHead numeric>Idade</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Thor</TableCell>
          <TableCell>Abrigo Sol</TableCell>
          <TableCell numeric>3</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

describe("Table", () => {
  it("é uma tabela com nome vindo da legenda", () => {
    render(<Pedidos />);
    expect(screen.getByRole("table", { name: "Pedidos de adoção" })).toBeInTheDocument();
  });

  it("fica numa região com foco e o mesmo nome, para rolar de lado pelo teclado", () => {
    render(<Pedidos />);
    const region = screen.getByRole("region", { name: "Pedidos de adoção" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toContainElement(screen.getByRole("table"));
  });

  it("esconde a legenda só da tela com hideCaption", () => {
    render(<Pedidos hideCaption />);
    expect(screen.getByText("Pedidos de adoção")).toHaveClass("sr-only");
    expect(screen.getByRole("table", { name: "Pedidos de adoção" })).toBeInTheDocument();
  });

  it("marca os cabeçalhos de coluna com scope e aria-sort só na coluna que ordena", () => {
    render(<Pedidos />);
    const [pet, abrigo, idade] = screen.getAllByRole("columnheader");
    expect(pet).toHaveAttribute("scope", "col");
    expect(pet).toHaveAttribute("aria-sort", "ascending");
    expect(abrigo).not.toHaveAttribute("aria-sort");
    expect(idade).not.toHaveAttribute("aria-sort");
  });

  it("coluna ordenável tem um botão com o nome da coluna", () => {
    const onSort = vi.fn();
    render(<Pedidos onSort={onSort} />);
    fireEvent.click(screen.getByRole("button", { name: "Pet" }));
    expect(onSort).toHaveBeenCalledTimes(1);
    // coluna sem sort não vira botão
    expect(screen.queryByRole("button", { name: "Idade" })).not.toBeInTheDocument();
  });

  it("alinha números à direita, com algarismos de mesma largura", () => {
    render(<Pedidos />);
    expect(screen.getByRole("cell", { name: "3" })).toHaveClass("text-right", "tabular-nums");
  });

  it("aceita cabeçalho de linha com scope row", () => {
    render(
      <Table caption="Ficha">
        <TableBody>
          <TableRow>
            <TableHead scope="row">Peso</TableHead>
            <TableCell>12 kg</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole("rowheader", { name: "Peso" })).toHaveAttribute("scope", "row");
  });
});

/**
 * O jsdom não mede largura nenhuma. Aqui a caixa da tabela ganha uma largura
 * inventada (que o teste pode mudar), a tabela tem 600 px, e o ResizeObserver
 * vira um que guarda a função de medir, para o teste avisar "a tela mudou".
 */
function fakeWidths(start: number) {
  let box = start;
  const remeasure: Array<() => void> = [];
  const isBox = (el: Element) => el.firstElementChild?.tagName === "TABLE";
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
    return isBox(this) ? box : 0;
  });
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function (this: Element) {
    return isBox(this) ? Math.max(box, 600) : 0;
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        remeasure.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  return (width: number) => {
    box = width;
    act(() => {
      for (const callback of remeasure) callback();
    });
  };
}

describe("Table: caixa que rola", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("cabe, então não vira região nem parada de Tab", () => {
    fakeWidths(800);
    render(<Pedidos />);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.getByRole("table").parentElement).not.toHaveAttribute("tabindex");
  });

  it("passa da largura, então vira região com o nome da legenda", () => {
    fakeWidths(320);
    render(<Pedidos />);
    expect(screen.getByRole("region", { name: "Pedidos de adoção" })).toHaveAttribute(
      "tabindex",
      "0",
    );
  });

  it("deixa de rolar com o foco nela: o foco fica até sair, e só então a parada some", () => {
    const resize = fakeWidths(320);
    render(<Pedidos />);
    const box = screen.getByRole("region", { name: "Pedidos de adoção" });
    act(() => box.focus());
    // a pessoa alargou a janela: a tabela passou a caber
    resize(800);
    expect(box).toHaveFocus();
    expect(box).toHaveAttribute("tabindex", "0");
    // o foco foi para o botão da coluna: agora a caixa deixa de ser parada de Tab
    act(() => screen.getByRole("button", { name: "Pet" }).focus());
    expect(box).not.toHaveAttribute("tabindex");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});

const labels = {
  label: "Páginas da lista",
  previousLabel: "Anterior",
  nextLabel: "Próxima",
  pageLabel: "Página {page}",
};

describe("Pagination", () => {
  it("é uma navegação com nome e marca a página atual", () => {
    render(<Pagination {...labels} page={3} pageCount={10} onPageChange={() => {}} />);
    const nav = screen.getByRole("navigation", { name: "Páginas da lista" });
    const current = within(nav).getByRole("button", { name: "Página 3" });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("button", { name: "Página 4" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("com botões, avisa a página escolhida", () => {
    const onPageChange = vi.fn();
    render(<Pagination {...labels} page={3} pageCount={10} onPageChange={onPageChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));
    fireEvent.click(screen.getByRole("button", { name: "Página 10" }));
    expect(onPageChange).toHaveBeenNthCalledWith(1, 4);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 10);
  });

  it("desativa Anterior na primeira página e Próxima na última", () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <Pagination {...labels} page={1} pageCount={5} onPageChange={onPageChange} />,
    );
    const previous = screen.getByRole("button", { name: "Anterior" });
    // continua focável (o foco não se perde), mas não faz nada
    expect(previous).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(previous);
    expect(onPageChange).not.toHaveBeenCalled();
    rerender(<Pagination {...labels} page={5} pageCount={5} onPageChange={onPageChange} />);
    expect(screen.getByRole("button", { name: "Próxima" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("com href, as páginas viram links com o número no endereço", () => {
    render(<Pagination {...labels} page={2} pageCount={4} href="/pets?pagina={page}" />);
    expect(screen.getByRole("link", { name: "Página 3" })).toHaveAttribute(
      "href",
      "/pets?pagina=3",
    );
    expect(screen.getByRole("link", { name: "Página 2" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Anterior" })).toHaveAttribute(
      "href",
      "/pets?pagina=1",
    );
  });

  it("link desativado não tem destino", () => {
    render(<Pagination {...labels} page={1} pageCount={4} href="/pets?pagina={page}" />);
    const previous = screen.getByRole("link", { name: "Anterior" });
    expect(previous).not.toHaveAttribute("href");
    expect(previous).toHaveAttribute("aria-disabled", "true");
  });

  it("mostra o resumo com os números quando recebe summaryLabel", () => {
    render(
      <Pagination
        {...labels}
        page={3}
        pageCount={10}
        onPageChange={() => {}}
        summaryLabel="Página {page} de {total}"
      />,
    );
    expect(screen.getByText("Página 3 de 10")).toBeInTheDocument();
  });

  it("encurta listas longas com reticências, sempre com a primeira e a última", () => {
    expect(paginationRange(1, 10)).toEqual([1, 2, 3, 4, 5, "gap-end", 10]);
    expect(paginationRange(5, 10)).toEqual([1, "gap-start", 4, 5, 6, "gap-end", 10]);
    expect(paginationRange(10, 10)).toEqual([1, "gap-start", 6, 7, 8, 9, 10]);
    expect(paginationRange(3, 6)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("todos os itens têm pelo menos 44 px", () => {
    render(<Pagination {...labels} page={3} pageCount={10} onPageChange={() => {}} />);
    for (const button of screen.getAllByRole("button")) {
      // altura e largura vêm do token do botão pequeno (2,75rem = 44 px)
      expect(button).toHaveClass("min-h-(--ds-button-height-sm)", "min-w-(--ds-button-height-sm)");
    }
  });
});

// faz o papel do Link do Next nos testes
function AppLink(props: ComponentProps<"a">) {
  return <a data-app-link="" {...props} />;
}

describe("Breadcrumb", () => {
  const items = [
    { label: "Início", href: "/pet" },
    { label: "Pets", href: "/pet/pets" },
    { label: "Thor", href: "/pet/pets/thor" },
  ];

  it("é uma navegação com nome e uma lista ordenada", () => {
    render(<Breadcrumb label="Você está aqui" items={items} />);
    const nav = screen.getByRole("navigation", { name: "Você está aqui" });
    expect(within(nav).getByRole("list").tagName).toBe("OL");
    expect(within(nav).getAllByRole("listitem")).toHaveLength(3);
  });

  it("os níveis acima são links e o último é a página atual, sem link", () => {
    render(<Breadcrumb label="Você está aqui" items={items} />);
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("href", "/pet");
    expect(screen.getByRole("link", { name: "Pets" })).toHaveAttribute("href", "/pet/pets");
    expect(screen.queryByRole("link", { name: "Thor" })).not.toBeInTheDocument();
    expect(screen.getByText("Thor")).toHaveAttribute("aria-current", "page");
  });

  it("aceita o componente de link do app", () => {
    render(<Breadcrumb label="Você está aqui" items={items} linkAs={AppLink} />);
    expect(screen.getByRole("link", { name: "Pets" })).toHaveAttribute("data-app-link");
  });

  it("os separadores ficam escondidos de leitores de tela", () => {
    const { container } = render(<Breadcrumb label="Você está aqui" items={items} />);
    const icons = container.querySelectorAll("svg");
    expect(icons).toHaveLength(2);
    for (const icon of icons) expect(icon).toHaveAttribute("aria-hidden", "true");
  });
});
