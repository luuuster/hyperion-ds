import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "../components/header";

// O jsdom não mede nada: este ResizeObserver guarda o aviso de cada
// elemento observado, para o teste dizer a largura do cabeçalho (a gaveta
// aberta também observa as partes dela).
type Measure = (entries: { contentRect: { width: number } }[]) => void;
const observed = new Map<Element, Measure>();
class FakeResizeObserver {
  constructor(private readonly callback: Measure) {}
  observe(element: Element) {
    observed.set(element, this.callback);
  }
  unobserve() {}
  disconnect() {}
}
function resizeHeader(width: number) {
  const header = document.querySelector("header");
  if (header) observed.get(header)?.([{ contentRect: { width } }]);
}
beforeEach(() => vi.stubGlobal("ResizeObserver", FakeResizeObserver));
afterEach(() => {
  observed.clear();
  vi.unstubAllGlobals();
});

const props: ComponentProps<typeof Header> = {
  logo: (
    <a href="/" aria-label="Minha marca, início">
      M
    </a>
  ),
  navLabel: "Navegação principal",
  links: [
    { href: "#inicio", label: "Início", current: true },
    { href: "#sobre", label: "Sobre" },
  ],
  actions: <button type="button">Modo escuro</button>,
  menuLabel: "Menu",
  closeLabel: "Fechar o menu",
};

/** O link de um app (como o Link do Next), para o teste do linkAs. */
function AppLink(linkProps: ComponentProps<"a">) {
  return <a data-app-link="" {...linkProps} />;
}

describe("Header", () => {
  it("é um header com a navegação nomeada e a página atual marcada", () => {
    const { container } = render(<Header {...props} />);
    const nav = container.querySelector('nav[aria-label="Navegação principal"]');
    const links = nav?.querySelectorAll("a") ?? [];
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("aria-current", "page");
    expect(links[1]).not.toHaveAttribute("aria-current");
  });

  it("o botão Menu abre a gaveta com os links e as ações; escolher um link fecha", async () => {
    render(<Header {...props} />);
    const trigger = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(trigger);
    const menu = await screen.findByRole("dialog", { name: "Menu" });
    const nav = within(menu).getByRole("navigation", { name: "Navegação principal" });
    expect(within(nav).getByRole("link", { name: "Início" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(menu).getByRole("button", { name: "Modo escuro" })).toBeInTheDocument();
    // o jsdom só avisa a troca de endereço (#sobre) depois do clique. O teste
    // espera o aviso: sem isso, ele chegava no teste seguinte e fechava o menu
    // de lá, às vezes (auditoria de 2026-12-16)
    const addressChanged = new Promise((done) => {
      window.addEventListener("popstate", done, { once: true });
    });
    fireEvent.click(within(nav).getByRole("link", { name: "Sobre" }));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await act(() => addressChanged);
  });

  it("o menu fecha sozinho quando o cabeçalho fica largo (64rem no padrão)", async () => {
    render(<Header {...props} />);
    const trigger = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(trigger);
    await screen.findByRole("dialog", { name: "Menu" });
    act(() => resizeHeader(800));
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    act(() => resizeHeader(1100));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    // o botão Menu some no espaço largo: o foco vai para a logo
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Minha marca, início" })).toHaveFocus(),
    );
  });

  // Com o cabeçalho no layout, o voltar do navegador troca a página sem
  // clicar em link nenhum: o menu não pode ficar aberto por cima
  it("o voltar do navegador (popstate) fecha o menu", async () => {
    render(<Header {...props} />);
    const trigger = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(trigger);
    await screen.findByRole("dialog", { name: "Menu" });
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("collapseBelow troca a largura: md vira menu abaixo de 48rem", () => {
    const { container } = render(<Header {...props} collapseBelow="md" />);
    expect(container.querySelector("nav")).toHaveClass("hidden", "@3xl:block");
    expect(screen.getByRole("button", { name: "Menu" })).toHaveClass("@3xl:hidden");
  });

  it("linkAs troca o <a> pelo link do app", () => {
    const { container } = render(<Header {...props} linkAs={AppLink} />);
    expect(container.querySelectorAll("nav [data-app-link]")).toHaveLength(2);
  });

  // No Next, linkAs={Link} num layout (servidor) só funciona se o Header não
  // for "use client": um componente não passa do servidor para o navegador
  // como valor, e a montagem do site parava (achado no next build, 2026-12-11).
  // Só o menu roda no navegador.
  it("roda no servidor: só a peça do menu é use client", () => {
    const read = (file: string) => readFileSync(join(__dirname, "../components", file), "utf8");
    expect(read("header.tsx").startsWith('"use client"')).toBe(false);
    expect(read("header-menu.tsx").startsWith('"use client"')).toBe(true);
  });

  it("sticky prende o cabeçalho no alto", () => {
    const { container } = render(<Header {...props} sticky />);
    expect(container.querySelector("header")).toHaveClass("sticky", "top-0", "z-header");
  });
});
