import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackLink } from "../components/back-link";
import { ModeToggle } from "../components/mode-toggle";
import { SkipLink } from "../components/skip-link";
import { modeStorageKey, storedMode } from "../lib/mode";

/** Faz o papel do Link do Next: um <a> com uma marca para o teste achar. */
function FakeLink(props: ComponentProps<"a">) {
  return <a data-router="sim" {...props} />;
}

describe("SkipLink", () => {
  it("é um link para o conteúdo, escondido até receber o foco", () => {
    render(<SkipLink href="#conteudo">Pular para o conteúdo</SkipLink>);
    const link = screen.getByRole("link", { name: "Pular para o conteúdo" });
    expect(link).toHaveAttribute("href", "#conteudo");
    expect(link).toHaveClass("sr-only", "focus:not-sr-only");
  });
});

describe("BackLink", () => {
  it("é um link com o texto como nome; a seta é só desenho", () => {
    render(<BackLink href="/projetos">Todos os projetos</BackLink>);
    const link = screen.getByRole("link", { name: "Todos os projetos" });
    expect(link).toHaveAttribute("href", "/projetos");
    expect(link.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it("usa o componente de link de quem usa (linkAs)", () => {
    render(
      <BackLink href="/" linkAs={FakeLink} tone="brand" className="extra">
        Início
      </BackLink>,
    );
    const link = screen.getByRole("link", { name: "Início" });
    expect(link).toHaveAttribute("data-router", "sim");
    expect(link).toHaveClass("extra", "hover:border-brand");
  });
});

describe("ModeToggle", () => {
  beforeEach(() => {
    document.documentElement.setAttribute("data-mode", "light");
    // o jsdom não tem matchMedia (o botão consulta o movimento reduzido)
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute("data-mode");
    localStorage.clear();
  });

  it("é um botão de alternância: o nome fica, o estado vai no aria-pressed", async () => {
    render(<ModeToggle label="Modo escuro" />);
    const button = screen.getByRole("button", { name: "Modo escuro" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
    expect(button).toHaveAccessibleName("Modo escuro");
  });

  it("troca o data-mode do <html> e guarda a escolha com o nome do pacote", () => {
    render(<ModeToggle label="Modo escuro" />);
    fireEvent.click(screen.getByRole("button"));
    expect(document.documentElement.getAttribute("data-mode")).toBe("dark");
    expect(localStorage.getItem(modeStorageKey)).toBe("dark");
    expect(modeStorageKey).toBe("hyperion-mode");
    fireEvent.click(screen.getByRole("button"));
    expect(document.documentElement.getAttribute("data-mode")).toBe("light");
  });

  it("acompanha o modo trocado por outro código (o app, outra aba, o sistema)", async () => {
    render(<ModeToggle label="Modo escuro" />);
    const button = screen.getByRole("button", { name: "Modo escuro" });
    document.documentElement.setAttribute("data-mode", "dark");
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
  });

  it("lê a escolha guardada no nome antigo (mode) e passa para o novo", () => {
    localStorage.setItem("mode", "dark");
    expect(storedMode()).toBe("dark");
    render(<ModeToggle label="Modo escuro" />);
    fireEvent.click(screen.getByRole("button"));
    expect(localStorage.getItem("mode")).toBeNull();
    expect(localStorage.getItem(modeStorageKey)).toBe("dark");
  });
});
