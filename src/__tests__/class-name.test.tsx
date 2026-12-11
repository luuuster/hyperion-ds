import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Tab, Tabs, TabsList } from "../components/tabs";

describe("className em texto nas peças da Base UI (relatório de 2026-11-30, item 71)", () => {
  it("a classe de quem usa chega junto com as do Hyperion", () => {
    render(
      <Tabs defaultValue={0}>
        <TabsList aria-label="Seções">
          <Tab value={0} className="extra">
            Resumo
          </Tab>
        </TabsList>
      </Tabs>,
    );
    expect(screen.getByRole("tab", { name: "Resumo" })).toHaveClass("extra");
  });

  it("uma função no className não passa na conferência de tipos (antes sumia sem aviso)", () => {
    // @ts-expect-error: no Hyperion, className é sempre texto
    const tab = <Tab value={0} className={() => "extra"} />;
    expect(tab).toBeTruthy();
  });
});
