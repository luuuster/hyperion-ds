import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Container, Section } from "../components/container";
import { DeviceFrame } from "../components/device-frame";
import { Eyebrow, Heading, Text } from "../components/typography";

/**
 * Os componentes de texto e de página: a tag certa (o que o leitor de tela e
 * o Google leem) separada da aparência, e o className de quem usa sempre
 * chegando. Antes eles não tinham teste nenhum (auditoria de 2026-12-01).
 */

describe("Heading", () => {
  it("a tag vem de as e a aparência de size, separadas", () => {
    render(
      <Heading as="h1" size="heading-sm" className="extra">
        Projetos
      </Heading>,
    );
    const heading = screen.getByRole("heading", { level: 1, name: "Projetos" });
    expect(heading).toHaveClass("text-heading-sm", "extra");
    expect(heading).not.toHaveClass("text-heading-xl");
  });

  it("sem as, é um h2 no tamanho padrão", () => {
    render(<Heading>Contato</Heading>);
    expect(screen.getByRole("heading", { level: 2 })).toHaveClass(
      "text-heading-xl",
      "text-fg-strong",
    );
  });

  it("o className de quem usa ganha da variante (tom)", () => {
    render(
      <Heading tone="accent" className="text-bg-brand">
        Frase
      </Heading>,
    );
    const heading = screen.getByRole("heading");
    expect(heading).toHaveClass("text-bg-brand");
    expect(heading).not.toHaveClass("text-fg-brand-strong");
  });
});

describe("Heading tone brand", () => {
  it("só em título grande: o tipo recusa os tamanhos abaixo de 24 px", () => {
    // o typecheck do pacote confere esta linha: sem o erro esperado, ele falha
    // @ts-expect-error tom brand com 20 px, abaixo da letra grande da WCAG
    const small = <Heading tone="brand" size="heading-md" />;
    expect(small).toBeTruthy();
    render(
      <Heading tone="brand" size="heading-lg">
        Grande
      </Heading>,
    );
    // fg-brand: a cor da marca ou, se ela for clara demais, o passo da
    // mesma escala com 3:1 sobre a página (erro 8, createBrand)
    expect(screen.getByRole("heading")).toHaveClass("text-fg-brand", "text-heading-lg");
  });
});

describe("Text", () => {
  it("é um parágrafo no tom secundário por padrão", () => {
    render(<Text>Um texto.</Text>);
    const text = screen.getByText("Um texto.");
    expect(text.tagName).toBe("P");
    expect(text).toHaveClass("text-body-md", "text-fg-mid");
  });

  it("com as='label' e htmlFor, nomeia o campo", () => {
    render(
      <>
        <Text as="label" htmlFor="nome" size="label-md" tone="default">
          Nome
        </Text>
        <input id="nome" />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Nome" })).toBeInTheDocument();
    expect(screen.getByText("Nome")).toHaveClass("text-label-md", "text-fg-strong");
  });
});

describe("Eyebrow", () => {
  it("é um rótulo em caixa normal, na fonte do texto, e aceita span", () => {
    const { rerender } = render(<Eyebrow>Estudo de caso</Eyebrow>);
    expect(screen.getByText("Estudo de caso").tagName).toBe("P");
    expect(screen.getByText("Estudo de caso")).toHaveClass("text-eyebrow");
    expect(screen.getByText("Estudo de caso")).not.toHaveClass("uppercase");
    rerender(<Eyebrow as="span">Estudo de caso</Eyebrow>);
    expect(screen.getByText("Estudo de caso").tagName).toBe("SPAN");
  });
});

describe("Container e Section", () => {
  it("o Container limita a largura pela medida escolhida", () => {
    render(
      <Container size="narrow" data-testid="caixa" className="extra">
        Conteúdo
      </Container>,
    );
    expect(screen.getByTestId("caixa")).toHaveClass(
      "mx-auto",
      "max-w-narrow",
      "px-gutter",
      "extra",
    );
  });

  it("a Section é um section, com o fundo e a linha que vierem", () => {
    render(
      <Section tone="band" divider aria-labelledby="t">
        <h2 id="t">Dúvidas</h2>
      </Section>,
    );
    const section = screen.getByRole("region", { name: "Dúvidas" });
    expect(section.tagName).toBe("SECTION");
    expect(section).toHaveClass("py-section", "bg-band", "border-t", "border-soft");
  });
});

describe("DeviceFrame", () => {
  it("o celular mostra a tela e esconde os enfeites (barra de status e botões)", () => {
    const { container } = render(
      <DeviceFrame data-testid="moldura">
        <p>Tela do app</p>
      </DeviceFrame>,
    );
    expect(screen.getByText("Tela do app")).toBeVisible();
    // tudo o que não é a tela fica escondido do leitor de tela
    const decorations = container.querySelectorAll('[aria-hidden="true"]');
    expect(decorations.length).toBeGreaterThanOrEqual(4);
    for (const item of decorations)
      expect(item).not.toContainElement(screen.getByText("Tela do app"));
  });

  it("o navegador não desenha barra nem botões de janela", () => {
    const { container } = render(
      <DeviceFrame device="browser">
        <p>Página</p>
      </DeviceFrame>,
    );
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0);
    expect(screen.getByText("Página")).toBeVisible();
  });
});
