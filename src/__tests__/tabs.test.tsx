import { render, screen } from "@testing-library/react";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import { Tab, Tabs, TabsList } from "../components/tabs";

/**
 * O CSS que o Tailwind gera para as classes da barra da aba ativa. O jsdom não
 * desenha nem calcula a posição: o teste confere a regra, e a posição de
 * verdade foi medida no Chrome (abas quebradas em 3 linhas, receita R-027).
 */
async function barCss() {
  render(
    <Tabs defaultValue="b">
      <TabsList aria-label="Seções">
        <Tab value="a">Uso</Tab>
        <Tab value="b">Código</Tab>
      </TabsList>
    </Tabs>,
  );
  const bar = screen.getByRole("tablist").querySelector('[role="presentation"]');
  const classes = bar?.className.split(" ") ?? [];
  return { classes, css: (await compile("@tailwind utilities;")).build(classes) };
}

describe("Tabs: a barra da aba ativa", () => {
  it("sobe até o pé da aba ativa quando as abas quebram em mais de uma linha (DS-1, R-027)", async () => {
    const { classes, css } = await barCss();
    // parte do pé da fileira e sobe a distância que a Base UI dá: numa linha
    // só, --active-tab-bottom é 0 e a barra fica onde sempre ficou
    expect(classes).toContain("bottom-0");
    expect(css).toContain("--tw-translate-y: calc(var(--active-tab-bottom) * -1);");
    expect(css).toContain("--tw-translate-x: var(--active-tab-left);");
  });

  it("anda nos dois eixos pela mesma propriedade, e só ela anima: ao trocar de linha, desliza na diagonal", async () => {
    const { css } = await barCss();
    expect(css).toContain("translate: var(--tw-translate-x) var(--tw-translate-y);");
    expect(css).toContain("transition-property: translate;");
  });
});
