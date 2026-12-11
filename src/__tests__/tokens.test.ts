import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  brandId,
  brandNeutralPalette,
  brandNeutrals,
  brandTokensJson,
  CHART_NAMES,
  checkPairs,
  componentTokens,
  contrast,
  createBrand,
  createPalette,
  fromHex,
  harmonySchemes,
  inGamut,
  lightnessOf,
  PAIRS,
  type PaletteSource,
  palette,
  paletteNames,
  palettes,
  parseColor,
  parseOklch,
  resolveTheme,
  SEMANTIC_NAMES,
  SLOTS,
  STEPS,
  type Step,
  SUPPORT_COLOR_NAMES,
  SUPPORT_NAMES,
  SUPPORT_PAIRS,
  suggestHarmony,
  systemFontStacks,
  themeCss,
  themes,
  toHex,
} from "../tokens/index.ts";

const styles = join(__dirname, "../styles");
const modes = ["light", "dark"] as const;

describe("fonte única das cores", () => {
  it(`toda marca preenche os 6 papéis de paleta e resolve as ${SEMANTIC_NAMES.length} cores nos dois modos`, () => {
    for (const theme of themes) {
      for (const slot of SLOTS) expect(theme.slots[slot], `${theme.id}: ${slot}`).toBeTruthy();
      for (const mode of modes) {
        const colors = resolveTheme(theme, mode);
        for (const name of SEMANTIC_NAMES) expect(colors[name].value.l).toBeTypeOf("number");
      }
    }
  });

  it("AdotaPet: texto principal e secundário sobre band e highlight (as faixas e os resumos com texto) chegam a 7:1", () => {
    const pet = themes.find((theme) => theme.id === "pet");
    expect(pet).toBeDefined();
    if (!pet) return;
    for (const mode of modes)
      for (const fg of ["fg-strong", "fg-mid"] as const)
        for (const bg of ["bg-band", "bg-brand-tertiary"] as const) {
          const [result] = checkPairs(pet, mode, [[fg, bg, 4.5, "", ""]]);
          expect(result?.ratio, `pet ${mode}: ${fg} sobre ${bg}`).toBeGreaterThanOrEqual(7);
        }
    // o resumo da página de cada pet tem um link sobre o realce: no Pet ele
    // passa no AA (desde 2026-12-09 o par vale para toda marca, em PAIRS)
    for (const mode of modes) {
      const [link] = checkPairs(pet, mode, [["fg-brand-strong", "bg-brand-tertiary", 4.5, "", ""]]);
      expect(link?.ok, `pet ${mode}: fg-brand-strong sobre bg-brand-tertiary`).toBe(true);
    }
  });

  it("o escolhido (selected) passa de 3:1 sobre a página, a seção e o cartão, também numa marca de botão claro", () => {
    // a pílula do Carousel, o chip ligado, a caixa marcada e a página atual
    // usam todos o mesmo papel (auditoria de 2026-12-01)
    const yellow = createBrand({ id: "amarela", name: "Amarela", color: "#ffe14d" });
    const white = createBrand({ id: "branca", name: "Branca", color: "#ffffff" });
    const generated = [yellow?.theme, white?.theme].filter((t) => t !== undefined);
    expect(generated).toHaveLength(2);
    for (const theme of [...themes, ...generated])
      for (const mode of modes)
        for (const surface of ["bg-page", "bg-soft", "bg-surface"] as const) {
          const [result] = checkPairs(theme, mode, [["bg-selected", surface, 3, "", ""]]);
          expect(
            result?.ratio,
            `${theme.id} ${mode}: bg-selected/${surface}`,
          ).toBeGreaterThanOrEqual(3);
        }
  });

  it("a estrela da nota (Rating) passa de 3:1 onde é usada, também no bloco invertido (on-inverse)", () => {
    // a cheia tem miolo gold.300 e contorno gold.600: o contorno dá os 3:1 em
    // todo lugar; a vazia é border-strong, e no on-inverse (styles/index.css) vira bg
    const gold = palette("gold")[600];
    for (const theme of themes)
      for (const mode of modes) {
        const colors = resolveTheme(theme, mode);
        const page = colors["bg-page"].value;
        for (const surface of ["bg-page", "bg-soft", "bg-surface", "fg-strong"] as const) {
          expect(
            contrast(gold, colors[surface].value, page),
            `${theme.id} ${mode} estrela/${surface}`,
          ).toBeGreaterThanOrEqual(3);
        }
        for (const surface of ["bg-page", "bg-soft", "bg-surface"] as const) {
          expect(
            contrast(colors["border-strong"].value, colors[surface].value, page),
            `${theme.id} ${mode} vazia/${surface}`,
          ).toBeGreaterThanOrEqual(3);
        }
        expect(
          contrast(colors["bg-page"].value, colors["fg-strong"].value, page),
          `${theme.id} ${mode} vazia invertida`,
        ).toBeGreaterThanOrEqual(3);
      }
    const css = readFileSync(join(styles, "components.css"), "utf8");
    expect(css).toContain("--ds-rating-star: var(--ds-gold-300);");
    expect(css).toContain("--ds-rating-star-edge: var(--ds-gold-600);");
  });

  it("toda cor de apoio e de gráfico vira classe do Tailwind (styles/index.css)", () => {
    const css = readFileSync(join(styles, "index.css"), "utf8");
    for (const name of [...SUPPORT_NAMES, ...CHART_NAMES])
      expect(css, name).toContain(`--color-${name}: var(--ds-color-${name});`);
  });

  it("o contorno de foco tem classe própria, outline-focus (styles/index.css)", () => {
    // o atalho --outline-color-* dá a classe outline-focus; sem ele, os
    // contornos desenhados com essa classe caem na cor do texto
    const css = readFileSync(join(styles, "index.css"), "utf8");
    expect(css).toContain("--outline-color-focus: var(--ds-color-border-focus);");
  });

  it("as cores de apoio têm os mesmos tons em toda marca: o forte passa de 7:1 sobre a página", () => {
    // uma para cada paleta de cor da biblioteca (19) e o cinza
    expect(SUPPORT_COLOR_NAMES).toHaveLength(20);
    for (const theme of themes)
      for (const mode of modes) {
        const colors = resolveTheme(theme, mode);
        for (const color of SUPPORT_COLOR_NAMES) {
          const strong = colors[`fg-accent-${color}-strong`].value;
          const page = colors["bg-page"].value;
          expect(
            contrast(strong, page, page),
            `${theme.id} ${mode} ${color}`,
          ).toBeGreaterThanOrEqual(7);
        }
      }
  });

  it("a cor de cada marca entra EXATA na paleta (a semente não muda)", () => {
    for (const name of paletteNames) {
      const source: PaletteSource = palettes[name];
      if (!source.seed) continue;
      const p = palette(name);
      expect(p.seedStep, name).toBeDefined();
      if (p.seedStep) expect(p[p.seedStep]).toEqual(parseOklch(source.seed));
      // e aparece igual no CSS gerado
      expect(readFileSync(join(styles, "primitives.css"), "utf8")).toContain(source.seed);
    }
  });

  it("toda paleta vai do mais claro (50) ao mais escuro (950)", () => {
    for (const name of paletteNames) {
      const p = palette(name);
      let lighter: Step | undefined;
      for (const step of STEPS) {
        if (lighter)
          expect(lightnessOf(p[step]), `${name} ${step}`).toBeLessThan(lightnessOf(p[lighter]));
        lighter = step;
      }
    }
  });

  it("todos os tons, a semente também, cabem na tela comum (sRGB)", () => {
    // antes a semente podia passar, e o magenta e o teal passavam: o teste
    // media a cor cortada, e a tela P3 mostrava outra (auditoria de 2026-12-01)
    for (const name of paletteNames) {
      const p = palette(name);
      for (const step of STEPS) expect(inGamut(p[step]), `${name} ${step}`).toBe(true);
    }
  });

  it("2304 pares de contraste (marca e cores de apoio) no piso AA e nenhum texto das marcas prontas abaixo de AAA", () => {
    let total = 0;
    // pelo nome inteiro: desde a 0.8.0 outras cores também começam com fg-
    const bodyText = new Set<string>(["fg-strong", "fg-mid", "fg-soft"]);
    for (const theme of themes)
      for (const mode of modes)
        for (const r of checkPairs(theme, mode, [...PAIRS, ...SUPPORT_PAIRS])) {
          total++;
          expect(
            r.ok,
            `${theme.id} ${mode}: ${r.pair[0]} sobre ${r.pair[1]} = ${r.ratio.toFixed(2)}`,
          ).toBe(true);
          // os pares que sempre foram de texto corrido (fg-strong, fg-mid, fg-soft)
          // continuam chegando a 7:1 nas marcas prontas
          if (bodyText.has(r.pair[0]) && r.aaa !== null)
            expect(r.aaa, `${theme.id} ${mode}: ${r.pair[0]} sobre ${r.pair[1]}`).toBe(true);
          // e todo par de texto das cores de apoio (a página Cores de destaque promete 7:1)
          if (SUPPORT_PAIRS.includes(r.pair) && r.aaa !== null)
            expect(r.aaa, `${theme.id} ${mode}: ${r.pair[0]} sobre ${r.pair[1]}`).toBe(true);
        }
    expect(total).toBe(2304);
  });
});

describe("camadas", () => {
  it("nenhum componente usa uma cor primitiva (só os papéis)", () => {
    const dir = join(__dirname, "../components");
    const names = [...paletteNames, ...SLOTS].join("|");
    const primitive = new RegExp(`--ds-(${names})-\\d{2,3}\\b`);
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".tsx")))
      expect(readFileSync(join(dir, file), "utf8"), file).not.toMatch(primitive);
  });

  it("os tokens de componente documentados batem com o CSS", () => {
    // os escritos à mão (tokens.css) e os que moram nos fundamentos (foundations.css)
    const base = [
      readFileSync(join(styles, "tokens.css"), "utf8"),
      readFileSync(join(styles, "foundations.css"), "utf8"),
    ]
      .join(" ")
      .replace(/\s+/g, " ");
    // um valor comprido sai em várias linhas: a quebra dentro dos parênteses não conta
    const generated = readFileSync(join(styles, "components.css"), "utf8")
      .replace(/\s+/g, " ")
      .replace(/\( /g, "(")
      .replace(/ \)/g, ")");
    for (const group of Object.values(componentTokens))
      for (const t of group.tokens) {
        const where = t.external ? base : generated;
        expect(where, `--ds-${t.name}`).toContain(
          `--ds-${t.name}: ${(t.cssValue ?? t.value).replace(/\s+/g, " ")};`,
        );
      }
  });
});

describe("crie sua marca (o gerador da documentação)", () => {
  const brand = (color: string, extra = {}) =>
    createBrand({ id: "minha-marca", name: "Minha marca", color, ...extra });

  it("hexadecimal vai e volta sem mudar", () => {
    for (const hex of ["#7c3aed", "#0f9d58", "#facc15", "#ffffff", "#000000", "#808080", "#e11d48"])
      expect(toHex(fromHex(hex))).toBe(hex);
    expect(toHex(fromHex("#f0f"))).toBe("#ff00ff");
  });

  it("a cor da marca entra exata no botão principal", () => {
    const r = brand("#2f9e6e");
    expect(r).toBeDefined();
    if (!r) return;
    const colors = resolveTheme(r.theme, "light");
    expect(toHex(colors["bg-brand"].value)).toBe("#2f9e6e");
    expect(colors["bg-brand"].primitive).toBe(`minha-marca.${r.seedStep}`);
  });

  it("o hover do botão vai para o tom vizinho mais escuro, se o texto continuar legível", () => {
    // decisão do Franklin (2026-11-28): também nas cores claras, com texto escuro
    const hover = (color: string) => {
      const r = brand(color);
      if (!r) throw new Error(`a marca ${color} não saiu`);
      const at = STEPS.indexOf(r.seedStep);
      return { r, darker: STEPS[at + 1], lighter: STEPS[at - 1] };
    };
    for (const color of ["#c8f43a", "#7c3aed"]) {
      const { r, darker } = hover(color);
      expect(resolveTheme(r.theme, "light")["bg-brand-hover"].primitive, color).toBe(
        `minha-marca.${darker}`,
      );
    }
    // um verde médio com texto escuro: no tom mais escuro o texto perderia o
    // contraste (4,5:1), então o hover vai para o mais claro
    const { r, lighter } = hover("#2f9e6e");
    expect(resolveTheme(r.theme, "light")["bg-brand-hover"].primitive).toBe(
      `minha-marca.${lighter}`,
    );
  });

  it("primária bem clara com secundária: destaque na secundária, botão na primária", () => {
    // o verde-limão escurecido até ter contraste virava oliva (o Pulo, 2026-11-29)
    const r = brand("#c8f43a", { secondary: "#7a5af0" });
    if (!r) throw new Error("a marca não saiu");
    const light = resolveTheme(r.theme, "light");
    expect(light["fg-brand-strong"].primitive).toMatch(/^minha-marca-secondary\./);
    expect(light["border-focus"].primitive).toMatch(/^minha-marca-secondary\./);
    expect(light["bg-brand"].primitive).toBe(`minha-marca.${r.seedStep}`);
    expect(toHex(light["bg-brand"].value)).toBe("#c8f43a");
    expect(resolveTheme(r.theme, "dark")["bg-brand"].primitive).toMatch(/^minha-marca\./);
  });

  it("sem secundária, ou com primária média, o destaque fica na primária", () => {
    const semSecundaria = brand("#c8f43a");
    const media = brand("#f97352", { secondary: "#7a5af0" });
    if (!semSecundaria || !media) throw new Error("a marca não saiu");
    expect(resolveTheme(semSecundaria.theme, "light")["fg-brand-strong"].primitive).toMatch(
      /^minha-marca\./,
    );
    expect(resolveTheme(media.theme, "light")["fg-brand-strong"].primitive).toMatch(
      /^minha-marca\./,
    );
  });

  it("qualquer cor passa no piso AA, nos dois modos", () => {
    // 12 matizes × 4 claridades, mais os extremos
    const colors = ["#ffffff", "#000000", "#808080"];
    for (let h = 0; h < 360; h += 30)
      for (const l of [0.35, 0.5, 0.65, 0.85]) colors.push(`oklch(${l} 0.15 ${h})`);
    for (const color of colors) {
      const r = brand(color);
      expect(r, color).toBeDefined();
      const fails = [...(r?.checks.light ?? []), ...(r?.checks.dark ?? [])].filter((x) => !x.ok);
      expect(fails.map((f) => `${color}: ${f.pair[0]}/${f.pair[1]} ${f.ratio.toFixed(2)}`)).toEqual(
        [],
      );
    }
  });

  it("lê rgb() como os manuais de marca escrevem", () => {
    expect(toHex(parseColor("rgb(225, 29, 72)") ?? fromHex("#000"))).toBe("#e11d48");
    expect(toHex(parseColor("rgb(225 29 72 / 50%)") ?? fromHex("#000"))).toBe("#e11d48");
    expect(parseColor("rgb(300, 0, 0)")).toBeUndefined();
  });

  it("cor que não dá para ler não gera marca", () => {
    expect(brand("verde")).toBeUndefined();
    expect(brand("#12")).toBeUndefined();
  });

  it("o nome vira um id de data-theme", () => {
    expect(brandId("Minha Marca São João!")).toBe("minha-marca-sao-joao");
    expect(brandId("123 abc")).toBe("abc");
    expect(brandId("!!!")).toBe("");
  });

  it("o CSS leva a paleta própria e o JSON os apelidos", () => {
    const r = brand("#2f9e6e", { buttons: "soft", corners: "round" });
    if (!r) throw new Error("marca não criada");
    const css = themeCss(r.theme);
    expect(css).toContain('[data-theme="minha-marca"]');
    expect(css).toContain(`--ds-minha-marca-${r.seedStep}: #2f9e6e;`);
    expect(css).toContain("--ds-accent-500: var(--ds-minha-marca-500);");
    expect(css).toContain("--ds-button-radius: 0.75rem;");
    const json = brandTokensJson(r.theme, "teste");
    // no JSON, o canto do botão sai com o valor final
    expect(JSON.stringify(json.theme["minha-marca"])).toContain(
      '"button":{"radius":{"$type":"dimension","$value":{"value":0.75,"unit":"rem"}}}',
    );
    expect(Object.keys(json.primitive.color)).toContain("minha-marca");
    // só as paletas que a marca usa: os cinzas da biblioteca ficam de fora
    expect(Object.keys(json.primitive.color)).not.toContain("warm-gray");
  });

  it("as fontes do sistema do gerador são as mesmas do tokens.css", () => {
    const css = readFileSync(join(styles, "tokens.css"), "utf8");
    expect(css).toContain(`--ds-font-display: ${systemFontStacks.sans};`);
    expect(css).toContain(`--ds-font-body: ${systemFontStacks.sans};`);
  });

  it("a amostra de cada cinza sai, e o tingido segue a cor da marca", () => {
    const seed = fromHex("#2f9e6e");
    for (const neutral of brandNeutrals)
      expect(Object.keys(brandNeutralPalette(neutral, seed))).toEqual(
        expect.arrayContaining(STEPS.map(String)),
      );
    // o tingido existe mesmo quando o cinza escolhido é outro
    const warm = brand("#2f9e6e", { neutral: "warm-gray" });
    expect(warm?.theme.palettes?.["minha-marca-neutral"]).toBeUndefined();
    expect(brandNeutralPalette("tinted", seed)[500]).toBeDefined();
  });

  it("os botões têm três formas, e a pílula é o padrão (não troca nada)", () => {
    const button = (buttons?: "sharp" | "soft" | "pill") =>
      brand("#2f9e6e", buttons ? { buttons } : {})?.theme.extra?.both?.["--ds-button-radius"];
    expect(button("sharp")).toBe("0.25rem");
    expect(button("soft")).toBe("0.75rem");
    expect(button("pill")).toBeUndefined();
    expect(button()).toBeUndefined();
  });

  it("as fontes escolhidas entram no CSS e no JSON; a do sistema não muda nada", () => {
    const r = brand("#2f9e6e", { displayFont: "fraunces", bodyFont: "inter" });
    if (!r) throw new Error("marca não criada");
    const css = themeCss(r.theme);
    expect(css).toContain(
      '--ds-font-display: var(--font-brand-display, "Fraunces"), ui-serif, Georgia, serif;',
    );
    expect(css).toContain(
      '--ds-font-body: var(--font-brand-body, "Inter"), ui-sans-serif, system-ui, sans-serif;',
    );
    const tree = JSON.stringify(brandTokensJson(r.theme, "teste").theme["minha-marca"]);
    expect(tree).toContain(
      '"display":{"$type":"fontFamily","$value":["Fraunces","ui-serif","Georgia","serif"]}',
    );
    expect(tree).toContain('"body":{"$type":"fontFamily","$value":["Inter","ui-sans-serif"');
    const system = brand("#2f9e6e", { displayFont: "system", bodyFont: "system" });
    expect(themeCss(system?.theme ?? r.theme)).not.toContain("--ds-font-");
  });

  it("secundária nos fundos de seção e terciária nos realces, nos dois modos", () => {
    const r = brand("#2f9e6e", { secondary: "#e0a64b", tertiary: "#d9608f" });
    if (!r) throw new Error("marca não criada");
    expect(r.secondary?.paletteName).toBe("minha-marca-secondary");
    expect(r.tertiary?.paletteName).toBe("minha-marca-tertiary");
    const light = resolveTheme(r.theme, "light");
    const dark = resolveTheme(r.theme, "dark");
    expect(light["bg-soft"].primitive).toBe("minha-marca-secondary.100");
    expect(dark["bg-soft"].primitive).toBe("minha-marca-secondary.950");
    expect(light["brand-secondary"].primitive).toBe("minha-marca-secondary.600");
    expect(light["bg-brand-tertiary"].primitive).toBe("minha-marca-tertiary.200");
    // no escuro o realce nasce no 800, mas a trilha do Slider ficava abaixo
    // de 3:1 sobre ele: o gerador anda o realce para o escuro até todos os
    // pares dele passarem (auditoria de 2026-12-09)
    expect(r.highlightStep.light).toBeNull();
    expect(r.highlightStep.dark).toMatchObject({ from: 800, to: 950 });
    expect(r.highlightStep.dark?.pair.slice(0, 2)).toEqual(["bg-track", "bg-brand-tertiary"]);
    expect(dark["bg-brand-tertiary"].primitive).toBe("minha-marca-tertiary.950");
    expect(r.passed).toBe(true);
  });

  it("sem secundária nem terciária, os fundos ficam cinza e o realce segue o mapa", () => {
    const r = brand("#2f9e6e", { secondary: "", tertiary: "  " });
    if (!r) throw new Error("marca não criada");
    expect(r.secondary).toBeUndefined();
    expect(r.tertiary).toBeUndefined();
    const light = resolveTheme(r.theme, "light");
    expect(light["bg-soft"].primitive).toBe("minha-marca-neutral.100");
    expect(light["bg-brand-tertiary"].primitive).toBe(light["bg-brand-soft"].primitive);
    expect(light["brand-secondary"].primitive).toBe("blue.600");
  });

  it("secundária ou terciária ilegível não gera marca", () => {
    expect(brand("#2f9e6e", { secondary: "laranja" })).toBeUndefined();
    expect(brand("#2f9e6e", { tertiary: "#12" })).toBeUndefined();
  });

  it("as três cores passam no piso AA em qualquer combinação da roda", () => {
    for (let h = 0; h < 360; h += 45)
      for (const scheme of harmonySchemes) {
        const color = `oklch(0.55 0.15 ${h})`;
        const suggestion = suggestHarmony(color, scheme);
        if (!suggestion) throw new Error("sem sugestão");
        const r = brand(color, suggestion);
        if (!r) throw new Error(`marca não criada: ${h} ${scheme}`);
        const fails = [...r.checks.light, ...r.checks.dark].filter((x) => !x.ok);
        expect(fails.map((f) => `${h} ${scheme}: ${f.pair[0]}/${f.pair[1]}`)).toEqual([]);
      }
  });

  it("as sugestões giram o matiz da primária", () => {
    const base = fromHex("#2f9e6e");
    const s = suggestHarmony("#2f9e6e", "complementary");
    if (!s) throw new Error("sem sugestão");
    const turn = (hex: string) => (fromHex(hex).h - base.h + 360) % 360;
    expect(Math.round(turn(s.secondary))).toBeGreaterThan(170);
    expect(Math.round(turn(s.secondary))).toBeLessThan(190);
    // a terciária fica ao lado da primária, longe da secundária
    expect(Math.round(turn(s.tertiary))).toBeGreaterThan(20);
    expect(Math.round(turn(s.tertiary))).toBeLessThan(40);
    expect(suggestHarmony("verde", "triadic")).toBeUndefined();
  });

  it("número malformado ou fora do intervalo não é cor (a página não quebra)", () => {
    for (const color of [
      "oklch(0.5.5 0.1 150)",
      "oklch(. 0.1 150)",
      "oklch(50 0.1 150)",
      "oklch(0.5 0.1 1.5.0)",
    ])
      expect(brand(color), color).toBeUndefined();
    expect(brand("oklch(50% 0.1 150)")).toBeDefined();
  });

  it("os nomes White e Black não colidem com o branco e o preto", () => {
    for (const id of ["white", "black"]) {
      const r = createBrand({ id, name: id, color: "#2f9e6e" });
      if (!r) throw new Error("marca não criada");
      expect(r.paletteName).toBe(`brand-${id}`);
      expect(() => brandTokensJson(r.theme, "teste")).not.toThrow();
    }
  });

  it("a cor da marca sai normalizada no CSS de um tema escrito à mão", () => {
    const base = themes[0];
    if (!base) throw new Error("sem marcas");
    const theme = {
      ...base,
      id: "acme",
      palettes: { acme: { kind: "color" as const, hue: 155, seed: "0F9D58" } },
      slots: { ...base.slots, accent: "acme" },
    };
    expect(themeCss(theme)).toMatch(/--ds-acme-\d+: #0f9d58;/);
  });

  it("o CSS nunca leva o texto digitado, nem transparência", () => {
    // sobra depois da cor: não é uma cor
    expect(brand("oklch(0.6 0.1 150) } body { display: none } x {")).toBeUndefined();
    const r = brand("oklch(0.6 0.15 150 / 40%)");
    if (!r) throw new Error("marca não criada");
    expect(r.seed.alpha).toBeUndefined();
    expect(themeCss(r.theme)).toContain(`--ds-minha-marca-${r.seedStep}: oklch(0.6 0.15 150);`);
  });

  it("a paleta própria leva o nome da marca, sem repetir nome da biblioteca", () => {
    expect(createBrand({ id: "coral", name: "Coral", color: "#ff5a36" })?.paletteName).toBe(
      "brand-coral",
    );
    expect(createBrand({ id: "brand", name: "Brand", color: "#ff5a36" })?.paletteName).toBe(
      "brand-brand",
    );
    expect(createBrand({ id: "acme", name: "Acme", color: "#ff5a36" })?.paletteName).toBe("acme");
  });

  it("paleta própria não pode ter nome da biblioteca nem de papel", () => {
    const base = themes[0];
    if (!base) throw new Error("sem marcas");
    for (const name of ["violet", "accent", "fg-brand-strong", "bg-brand", "Com Espaço"])
      expect(() =>
        resolveTheme({ ...base, palettes: { [name]: { kind: "color", hue: 10 } } }, "light"),
      ).toThrow();
  });
});

describe("régua de fora (as contas conferidas contra valores conhecidos)", () => {
  // O teste de contraste usa as mesmas contas que confere; estes valores vêm
  // de fora (o verificador de contraste do WebAIM e a conversão do CSS Color
  // 4) e pegam um erro que estaria nos dois lados (auditoria de 2026-12-01).
  const white = fromHex("#ffffff");
  const on = (text: string, background = white) =>
    Math.round(contrast(fromHex(text), background, background) * 100) / 100;

  it("contraste igual ao do WebAIM", () => {
    expect(on("#767676")).toBe(4.54);
    expect(on("#777777")).toBe(4.48);
    expect(on("#595959")).toBe(7);
    expect(on("#0000ff")).toBe(8.59);
    expect(on("#ffffff", fromHex("#000000"))).toBe(21);
  });

  it("hexadecimal para OKLCH igual ao do CSS Color 4", () => {
    const red = fromHex("#ff0000");
    expect(red.l).toBeCloseTo(0.628, 3);
    expect(red.c).toBeCloseTo(0.2577, 4);
    expect(red.h).toBeCloseTo(29.23, 2);
    expect(toHex(parseOklch("oklch(0.628 0.2577 29.23)"))).toBe("#ff0000");
  });
});

describe("leitor de oklch() (como o CSS escreve)", () => {
  it("aceita porcentagem, ângulos, matiz negativo e none", () => {
    expect(parseOklch("oklch(46% 55% 285deg / 10%)")).toEqual({
      l: 0.46,
      c: 0.22000000000000003,
      h: 285,
      alpha: 0.1,
    });
    expect(parseOklch("oklch(0.5 0.1 -30)").h).toBe(330);
    expect(parseOklch("oklch(0.5 0.1 400)").h).toBe(40);
    expect(parseOklch("oklch(0.5 0.1 0.5turn)").h).toBe(180);
    expect(parseOklch("OKLCH(0.9 0 none)")).toEqual({ l: 0.9, c: 0, h: 0 });
    expect(parseColor("oklch(0.5 0.1 -30deg)")?.h).toBe(330);
  });

  it("recusa o que não é cor", () => {
    for (const bad of [
      "oklch(0.5 0.1 30%)",
      "oklch(0.5deg 0.1 30)",
      "oklch(1.2 0.1 30)",
      "oklch(0.5 -0.1 30)",
      "oklch(0.5 0.1 30 / 2)",
      "oklch(0.5 0.1 30 / 10deg)",
      "oklch(0.5.5 0.1 30)",
    ])
      expect(() => parseOklch(bad), bad).toThrow();
  });
});

describe("referências do mapa de cores", () => {
  it("paleta própria com nome de algo que todo objeto tem não engana a conta", () => {
    expect(() => palette("constructor", { palettes: {} })).toThrow(/Paleta desconhecida/);
  });

  it("transparência só de 0 a 100", () => {
    const theme = themes[0];
    expect(theme).toBeDefined();
    if (!theme) return;
    const withAlpha = (ref: string) =>
      resolveTheme({ ...theme, overrides: { light: { "bg-brand-soft": ref } } }, "light")[
        "bg-brand-soft"
      ].value.alpha;
    expect(withAlpha("accent.400/12")).toBe(0.12);
    expect(withAlpha("accent.400/100")).toBe(1);
    for (const bad of ["accent.400/150", "accent.400/abc", "accent.400/-5", "accent.400/1/2"])
      expect(() => withAlpha(bad), bad).toThrow(/Transparência inválida/);
  });
});

describe("paleta com o tom da semente forçado (at)", () => {
  it("um at que deixa a paleta fora de ordem para com o motivo", () => {
    // quase branco forçado no tom 900: os tons de baixo não têm para onde ir
    expect(() => createPalette({ kind: "color", hue: 250, seed: "#fafafa", at: 900 })).toThrow(
      /Paleta fora de ordem/,
    );
  });

  it("um at perto da claridade da cor funciona", () => {
    const p = createPalette({ kind: "color", hue: 25, seed: "#e11d48", at: 600 });
    expect(p.seedStep).toBe(600);
  });
});

describe("nome da marca no comentário do CSS", () => {
  it("um fim de comentário no nome não vira CSS (item 227)", () => {
    const r = createBrand({
      id: "marca-x",
      name: "Marca */ body { display: none } /*",
      color: "#7c3aed",
    });
    if (!r) throw new Error("marca não criada");
    const css = themeCss(r.theme);
    // o único fim de comentário do topo é o do próprio comentário
    const banner = css.slice(0, css.indexOf("*/") + 2);
    expect(banner).toContain("Marca * / body { display: none } /*");
    expect(css).not.toMatch(/\*\/ body \{ display: none \}/);
  });
});

describe("CSS da marca no idioma da página", () => {
  it("em inglês, os comentários saem em inglês", () => {
    const r = createBrand({ id: "acme", name: "Acme", color: "#2f9e6e" });
    if (!r) throw new Error("marca não criada");
    const en = themeCss(r.theme, { lang: "en" });
    expect(en).toContain("/* ---------- LIGHT MODE ---------- */");
    expect(en).toContain("/* palettes of the 6 roles */");
    expect(en).not.toMatch(/paletas|papéis|MODO/);
    expect(themeCss(r.theme)).toContain("/* paletas dos 6 papéis */");
  });
});

describe("o escolhido do Pet", () => {
  it("no claro é o coral do botão; no escuro, o coral claro (decisão de 2026-12-01)", () => {
    const pet = themes.find((theme) => theme.id === "pet");
    if (!pet) throw new Error("sem o Pet");
    const light = resolveTheme(pet, "light");
    const dark = resolveTheme(pet, "dark");
    expect(light["bg-selected"].value).toEqual(light["bg-brand"].value);
    expect(dark["bg-selected"].value).toEqual(dark["fg-brand-strong"].value);
  });
});

/**
 * AS CORES QUE COPIAM OUTRA (0.8.0). Sete nomes novos existem para a classe
 * dizer o que pinta (border-danger, bg-brand-strong…) e têm sempre a cor de
 * outro papel. O teste de contraste mede o papel de origem: se uma marca
 * trocasse só a cópia, a borda ou o fundo dela ficaria sem medida nenhuma.
 */
describe("cores que copiam outra", () => {
  const copies = [
    ["bg-brand-strong", "fg-brand-strong"],
    ["border-brand-strong", "fg-brand-strong"],
    ["border-brand", "bg-brand"],
    ["border-danger", "fg-danger"],
    ["border-success", "fg-success"],
    ["border-warning", "fg-warning"],
    ["border-info", "fg-info"],
  ] as const;
  const generated = ["#6d28d9", "#ffe14d", "#ff5a36"].map((color, index) => {
    const brand = createBrand({ id: `copia-${index}`, name: `Cópia ${index}`, color });
    if (!brand) throw new Error(`createBrand recusou ${color}`);
    return brand.theme;
  });

  for (const theme of [...themes, ...generated]) {
    it(`${theme.id}: cada cópia tem a cor de origem, no claro e no escuro`, () => {
      for (const mode of ["light", "dark"] as const) {
        const colors = resolveTheme(theme, mode);
        for (const [copy, source] of copies)
          expect(colors[copy].value, `${mode} ${copy}`).toEqual(colors[source].value);
      }
    });
  }
});
