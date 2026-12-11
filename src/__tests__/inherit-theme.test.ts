import { describe, expect, it } from "vitest";
import { inheritTheme } from "../lib/inherit-theme";

describe("inheritTheme", () => {
  it("leva a marca e o modo de um bloco para a janela desenhada no fim da página", () => {
    document.documentElement.setAttribute("data-mode", "dark");
    const block = document.createElement("div");
    block.setAttribute("data-theme", "pet");
    block.setAttribute("data-mode", "light");
    const anchor = document.createElement("span");
    block.append(anchor);
    document.body.append(block);
    const popup = document.createElement("div");
    inheritTheme({ current: anchor })(popup);
    expect(popup.getAttribute("data-theme")).toBe("pet");
    expect(popup.getAttribute("data-mode")).toBe("light");
    block.remove();
  });

  it("não copia o modo da página (a janela já herda do <html>)", () => {
    document.documentElement.setAttribute("data-mode", "dark");
    const anchor = document.createElement("span");
    document.body.append(anchor);
    const popup = document.createElement("div");
    popup.setAttribute("data-mode", "light");
    inheritTheme({ current: anchor })(popup);
    expect(popup.hasAttribute("data-mode")).toBe(false);
    expect(popup.hasAttribute("data-theme")).toBe(false);
    anchor.remove();
  });
});
