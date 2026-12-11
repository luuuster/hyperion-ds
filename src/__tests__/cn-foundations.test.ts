import { describe, expect, it } from "vitest";
import { cn } from "../lib/cn";

describe("cn conhece os fundamentos do Hyperion", () => {
  it("peso regular não apaga a fonte de título", () => {
    expect(cn("font-display", "font-regular")).toBe("font-display font-regular");
    expect(cn("font-semibold", "font-regular")).toBe("font-regular");
  });
  it("estilo de texto troca outro estilo, e não a cor", () => {
    expect(cn("text-heading-xl text-fg-strong", "text-heading-md")).toBe(
      "text-fg-strong text-heading-md",
    );
  });
  it("borda grossa troca a espessura, e não a cor", () => {
    expect(cn("border border-field-border", "border-thick")).toBe(
      "border-field-border border-thick",
    );
  });
  it("opacidade de desativado troca outra opacidade", () => {
    expect(cn("opacity-50", "opacity-disabled")).toBe("opacity-disabled");
    expect(cn("opacity-25", "opacity-track")).toBe("opacity-track");
  });
});
