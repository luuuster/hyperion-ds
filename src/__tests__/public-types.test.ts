import { describe, expect, it } from "vitest";
import type { ColorFieldTexts, ControlSize, ControlTone, SliderTone } from "../index.ts";

/*
 * OS TIPOS COMUNS DOS CONTROLES SAEM DO PACOTE (auditoria de 2026-12-09, C6).
 * NumberField, CodeField e Slider usam o mesmo tamanho e o mesmo tom; quem
 * monta um controle próprio importa os mesmos tipos. Quem confere é o tsc
 * (pnpm typecheck): sem a exportação no index, a importação acima não compila.
 */
describe("tipos dos controles", () => {
  it("ControlSize e ControlTone saem do pacote, com os valores dos controles", () => {
    const sizes: ControlSize[] = ["md", "lg"];
    const tones: ControlTone[] = ["default", "accent-2"];
    // o tom do Slider é o mesmo tipo
    const sliderTones: SliderTone[] = tones;
    // @ts-expect-error "sm" não é um tamanho dos controles
    const small: ControlSize = "sm";
    // @ts-expect-error "accent" não é um tom dos controles
    const accent: ControlTone = "accent";
    expect([...sizes, ...sliderTones, small, accent]).toEqual([
      "md",
      "lg",
      "default",
      "accent-2",
      "sm",
      "accent",
    ]);
  });
});

describe("textos do ColorField", () => {
  // quem traduz o seletor para outro idioma escreve os textos com o tipo do
  // pacote, e o tsc avisa se faltar um nome de matiz
  it("ColorFieldTexts sai do pacote, para escrever a prop texts com o tipo conferido", () => {
    const spanish: Partial<ColorFieldTexts> = {
      open: "Elegir en el selector:",
      close: "Cerrar",
      hueValue: (degrees, name) => `${degrees} grados, ${name}`,
    };
    // @ts-expect-error 11 nomes: uma faixa de cores ficaria sem nome
    const short: ColorFieldTexts["hueNames"] = [
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "11",
    ];
    expect(spanish.hueValue?.(220, "azul")).toBe("220 grados, azul");
    expect(short).toHaveLength(11);
  });
});
