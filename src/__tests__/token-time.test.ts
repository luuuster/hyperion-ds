import { afterEach, describe, expect, it } from "vitest";
import { tokenSeconds } from "../lib/token-time";
import { type Token, tokenMs } from "../tokens/index.ts";

/** Uma lista de tempos de mentira, só para o teste. */
const times: Token[] = [
  { name: "rapido", value: "250ms", pt: "", en: "" },
  { name: "longo", value: "1.6s", pt: "", en: "" },
  { name: "encurtado", value: ".5s", pt: "", en: "" },
];

describe("tokenMs: o tempo de um token da fonte, em milissegundos", () => {
  // O Dia 4 lia os tempos do CSS de produção, que sai encurtado ("250ms" vira
  // ".25s"), e tratava 0,25 como milissegundos: as trocas não animavam
  // (2026-12-02). Os dias do 365 dias leem da fonte por esta função; o módulo
  // de movimento do Hyperion lê do CSS pelo tokenSeconds (acima), que já
  // entende ".25s" e deixa uma marca trocar o tempo.
  it("lê milissegundos e segundos", () => {
    expect(tokenMs(times, "rapido")).toBe(250);
    expect(tokenMs(times, "longo")).toBe(1600);
    expect(tokenMs(times, "encurtado")).toBe(500);
  });

  it("tempo que não existe avisa, em vez de animar com um tempo inventado", () => {
    expect(() => tokenMs(times, "nao-existe")).toThrow("nao-existe");
  });
});

afterEach(() => {
  document.documentElement.removeAttribute("style");
});

describe("tokenSeconds: o tempo de um token, em segundos", () => {
  it("lê milissegundos e segundos", () => {
    document.documentElement.style.setProperty("--ds-duration-slow", "500ms");
    document.documentElement.style.setProperty("--ds-duration-count", "1.6s");
    expect(tokenSeconds("--ds-duration-slow")).toBe(0.5);
    expect(tokenSeconds("--ds-duration-count")).toBe(1.6);
  });

  it("vale o valor do trecho, quando uma marca troca o tempo só ali", () => {
    document.documentElement.style.setProperty("--ds-duration-slower", "700ms");
    const trecho = document.createElement("div");
    trecho.style.setProperty("--ds-duration-slower", "300ms");
    document.body.append(trecho);
    expect(tokenSeconds("--ds-duration-slower", trecho)).toBe(0.3);
    trecho.remove();
  });

  it("token sem valor avisa, em vez de animar com um tempo inventado", () => {
    expect(() => tokenSeconds("--ds-duration-nao-existe")).toThrow("--ds-duration-nao-existe");
  });
});
