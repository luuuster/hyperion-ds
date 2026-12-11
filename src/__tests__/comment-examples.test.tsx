import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Pagination } from "../components/pagination.tsx";

/*
 * OS COMENTÁRIOS DIZEM O QUE O CÓDIGO FAZ (auditoria de 2026-12-09). O
 * comentário aparece no editor de quem usa, ao passar o mouse no componente:
 * um exemplo que não compila, ou uma frase que o código desmente, ensina
 * errado.
 */
const source = (file: string) => readFileSync(join(__dirname, "../components", file), "utf8");

describe("comentários dos componentes", () => {
  it("o exemplo das abas dá nome à fileira: TabsList pede aria-label ou aria-labelledby", () => {
    // as linhas de comentário (" * ...") com a abertura de um <TabsList>
    const tags = [...source("tabs.tsx").matchAll(/^\s*\*.*<TabsList\b[^>]*>/gm)].map(
      ([line]) => line,
    );
    expect(tags.length).toBeGreaterThan(0);
    for (const tag of tags) expect(tag).toMatch(/aria-label(?:ledby)?="[^"]+"/);
  });

  it("a Pagination: com href, a página atual é um link, e o comentário diz isso", () => {
    render(
      <Pagination
        label="Páginas"
        previousLabel="Anterior"
        nextLabel="Próxima"
        pageLabel="Página {page}"
        page={2}
        pageCount={4}
        href="/pets?pagina={page}"
      />,
    );
    const current = screen.getByRole("link", { name: "Página 2" });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current).toHaveAttribute("href", "/pets?pagina=2");
    // o comentário de quem escolhe o desenho do item não pode dizer o contrário
    const comment = source("pagination.tsx").match(/((?:\s*\/\/.*\n)+)\s*let state/)?.[1] ?? "";
    expect(comment).toContain('aria-current="page"');
    expect(comment).not.toMatch(/nunca é um link/);
  });
});
