import { fireEvent, render, screen } from "@testing-library/react";
import { House, LibraryBig, Search } from "lucide-react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { BottomNavigation } from "../components/bottom-navigation";

const links = [
  { label: "Início", icon: House, href: "/", current: true },
  { label: "Buscar", icon: Search, href: "/buscar" },
  { label: "Biblioteca", icon: LibraryBig, href: "/biblioteca" },
];

// faz o papel do Link do Next: um link do app, marcado para o teste achar
function AppLink(props: ComponentProps<"a">) {
  return <a data-app-link="" {...props} />;
}

describe("BottomNavigation", () => {
  it("é uma navegação com nome e uma lista de destinos", () => {
    render(<BottomNavigation aria-label="Navegação principal" items={links} />);
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    expect(nav).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("com href, cada destino é um link, e só o aberto tem aria-current", () => {
    render(<BottomNavigation aria-label="Navegação principal" items={links} />);
    const home = screen.getByRole("link", { name: "Início" });
    expect(home).toHaveAttribute("href", "/");
    expect(home).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Buscar" })).not.toHaveAttribute("aria-current");
  });

  it("o ícone é desenho: o nome do destino vem só do texto à vista", () => {
    render(<BottomNavigation aria-label="Navegação principal" items={links} />);
    const home = screen.getByRole("link", { name: "Início" });
    expect(home.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(home).toHaveTextContent("Início");
  });

  it("aceita o link do app (linkAs), como o Link do Next", () => {
    render(<BottomNavigation aria-label="Navegação principal" items={links} linkAs={AppLink} />);
    expect(screen.getByRole("link", { name: "Buscar" })).toHaveAttribute("data-app-link");
  });

  it("sem href, cada destino é um botão que chama o onClick", () => {
    const go = vi.fn();
    render(
      <BottomNavigation
        aria-label="Navegação do app"
        items={[
          { label: "Início", icon: House, current: true, onClick: () => go("home") },
          { label: "Buscar", icon: Search, onClick: () => go("search") },
          { label: "Biblioteca", icon: LibraryBig, onClick: () => go("library") },
        ]}
      />,
    );
    const search = screen.getByRole("button", { name: "Buscar" });
    expect(search).toHaveAttribute("type", "button");
    expect(screen.getByRole("button", { name: "Início" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(search);
    expect(go).toHaveBeenCalledWith("search");
  });

  it("sticky prende a barra no pé da tela, e className vence", () => {
    render(
      <BottomNavigation aria-label="Navegação principal" items={links} sticky className="pb-6" />,
    );
    const nav = screen.getByRole("navigation");
    expect(nav).toHaveClass("sticky", "bottom-0", "pb-6");
    expect(nav).not.toHaveClass("pb-[env(safe-area-inset-bottom)]");
  });
});
