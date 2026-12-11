import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cn } from "../lib/cn";

/**
 * A última classe escrita precisa vencer, inclusive com os nomes próprios do
 * sistema (gutter, section, fast, press…). Sem isso, trocar um estilo pelo
 * `className` falharia em silêncio.
 */
describe("cn", () => {
  it.each([
    ["px-gutter", "px-0", "px-0"],
    ["py-section", "py-0", "py-0"],
    ["max-w-content", "max-w-wide", "max-w-wide"],
    ["duration-fast", "duration-base", "duration-base"],
    ["h-stage", "h-64", "h-64"],
    ["active:scale-press", "active:scale-100", "active:scale-100"],
    ["leading-body", "leading-heading", "leading-heading"],
    ["z-overlay", "z-header", "z-header"],
    ["rounded-pill", "rounded-md", "rounded-md"],
    ["shadow-brand", "shadow-lg", "shadow-lg"],
    ["on-accent", "on-inverse", "on-inverse"],
  ])("%s + %s = %s", (first, second, result) => {
    expect(cn(first, second)).toBe(result);
  });

  it("não confunde tamanho de texto com cor de texto", () => {
    expect(cn("text-fg-strong", "text-display")).toBe("text-fg-strong text-display");
  });
});

/*
 * O cn() junta classes com o tailwind-merge, que só sabe quais classes
 * disputam a mesma coisa se conhecer os nomes. Um nome próprio do Hyperion que
 * ele não conhece é tratado como outra coisa: border-l-bar virava "cor de
 * borda", e o border-brand-strong ao lado a apagava (a barra do Alerta sumiu assim,
 * em 2026-11-28). Este teste lê os nomes do CSS do sistema e confere que o
 * cn() conhece cada um.
 */
const css = readFileSync(join(__dirname, "../styles/index.css"), "utf8");
const theme = css.slice(
  css.indexOf("@theme inline {"),
  css.indexOf("\n}\n", css.indexOf("@theme inline {")),
);

/**
 * Os nomes de um grupo do @theme (ex.: "container" → content, wide, media…),
 * sem as linhas auxiliares de cada estilo de texto (text-display--line-height).
 */
function namesOf(group: string) {
  return [...theme.matchAll(new RegExp(`--${group}-([a-z0-9-]+):`, "g"))]
    .map((match) => match[1] ?? "")
    .filter((name) => !name.includes("--"));
}

/** Os nomes das classes próprias (@utility) com um começo (ex.: "z" → behind, header…). */
function utilitiesOf(prefix: string) {
  return [...css.matchAll(new RegExp(`@utility ${prefix}-([a-z0-9-]+) \\{`, "g"))].map(
    (match) => match[1] ?? "",
  );
}

// Para cada grupo: a classe do sistema, uma classe padrão do mesmo grupo (que
// ela precisa substituir) e uma de outro grupo com o mesmo começo (que ela
// nunca pode apagar).
const groups = [
  { group: "container", make: (n: string) => `max-w-${n}`, same: "max-w-full" },
  { group: "spacing", make: (n: string) => `p-${n}`, same: "p-4" },
  {
    group: "border-width",
    make: (n: string) => `border-l-${n}`,
    same: "border-l-2",
    other: "border-brand-strong",
  },
  { group: "radius", make: (n: string) => `rounded-${n}`, same: "rounded-full" },
  { group: "shadow", make: (n: string) => `shadow-${n}`, same: "shadow-none" },
  { group: "text", make: (n: string) => `text-${n}`, same: "text-base", other: "text-fg-strong" },
  { group: "leading", make: (n: string) => `leading-${n}`, same: "leading-none" },
  { group: "tracking", make: (n: string) => `tracking-${n}`, same: "tracking-wide" },
  { group: "font-weight", make: (n: string) => `font-${n}`, same: "font-light" },
  { group: "opacity", make: (n: string) => `opacity-${n}`, same: "opacity-50" },
  { group: "scale", make: (n: string) => `scale-${n}`, same: "scale-50" },
];

describe("cn(): conhece os nomes próprios do Hyperion", () => {
  for (const { group, make, same, other } of groups) {
    const names = namesOf(group);
    it(`grupo ${group} (${names.length} nomes)`, () => {
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        const mine = make(name);
        // substitui a classe padrão do mesmo grupo
        expect(cn(same, mine), mine).toBe(mine);
        // e não apaga uma classe de outro grupo com o mesmo começo
        if (other) expect(cn(mine, other), mine).toBe(`${mine} ${other}`);
      }
    });
  }

  it("camadas (z-*) e tempos (duration-*) das classes próprias", () => {
    for (const name of utilitiesOf("z")) expect(cn("z-10", `z-${name}`)).toBe(`z-${name}`);
    for (const name of utilitiesOf("duration")) {
      expect(cn("duration-100", `duration-${name}`)).toBe(`duration-${name}`);
    }
  });

  // relatório de 2026-11-30, item 78: cada @utility do CSS tem aqui o par que
  // mostra se ele convive (os dois ficam) ou disputa (o último vence). Um
  // @utility novo sem par faz o teste falhar.
  const utilityPairs: Record<string, [other: string, result: string]> = {
    "bg-dots": ["bg-page", "bg-dots bg-page"],
    "bg-gradient": ["bg-page", "bg-gradient bg-page"],
    "text-gradient": ["text-fg-strong", "text-gradient text-fg-strong"],
    "hover-gradient": ["hover:bg-page", "hover-gradient hover:bg-page"],
    "mask-fade": ["mask-none", "mask-none"],
    "scroll-hint": ["rounded-lg", "scroll-hint rounded-lg"],
    "grid-columns": ["grid-cols-2", "grid-cols-2"],
    "max-w-prose": ["max-w-sm", "max-w-sm"],
    "on-accent": ["on-inverse", "on-inverse"],
    "on-brand": ["on-accent", "on-accent"],
    "on-inverse": ["on-image", "on-image"],
    "on-image": ["on-brand", "on-brand"],
    "forced-mark": ["bg-brand-strong", "forced-mark bg-brand-strong"],
    // o anel e o véu são uma sombra: a sombra que vem depois toma o lugar
    spotlight: ["shadow-md", "shadow-md"],
    "forced-selected": ["bg-brand-strong", "forced-selected bg-brand-strong"],
    "forced-on-selected": ["text-fg-strong", "forced-on-selected text-fg-strong"],
    "forced-ring-on-selected": ["forced-selected", "forced-ring-on-selected forced-selected"],
    // o contorno do sistema convive com um ajuste de quem usa, como a distância
    "focus-ring": ["focus-visible:outline-offset-4", "focus-ring focus-visible:outline-offset-4"],
    "focus-ring-within": ["rounded-lg", "focus-ring-within rounded-lg"],
    "focus-ring-inset": ["rounded-lg", "focus-ring-inset rounded-lg"],
    "focus-ring-on": ["rounded-lg", "focus-ring-on rounded-lg"],
    "focus-ring-on-inset": ["rounded-lg", "focus-ring-on-inset rounded-lg"],
    // a área de toque só desenha o ::before: convive com a posição de quem usa
    "target-area": ["relative", "target-area relative"],
  };
  const utilities = [...css.matchAll(/@utility ([a-z0-9-]+) \{/g)]
    .map((match) => match[1] ?? "")
    // camadas e tempos têm o próprio teste acima
    .filter((name) => !/^(z|duration)-/.test(name));

  it.each(utilities)("@utility %s convive ou disputa como deve", (name) => {
    const pair = utilityPairs[name];
    expect(pair, `falta o par de ${name} em utilityPairs`).toBeDefined();
    if (!pair) return;
    expect(cn(name, pair[0])).toBe(pair[1]);
  });

  it("a barra do Alerta continua junto com a cor dela", () => {
    expect(cn("border-l-bar", "border-brand-strong")).toBe("border-l-bar border-brand-strong");
  });
});
