import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { componentNames } from "../components-list";
import { modeScript } from "../lib/mode";
import { themeIds } from "../tokens/themes";

// O README vai dentro do pacote e é o primeiro texto que uma pessoa de fora
// lê. O teste de instalação de 2026-12-09 achou o passo do Vite pedindo o
// modeScript num <script> sem mostrar o texto para colar: aqui, o texto do
// README é conferido contra o código, para não ficar velho sem ninguém ver.
const root = join(__dirname, "../..");
const { version }: { version: string } = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
);

describe.each(["README.md", "README.en.md"])("%s", (file) => {
  const text = readFileSync(join(root, file), "utf8");

  it("o <script> para colar no index.html do Vite é o mesmo texto do modeScript", () => {
    const pasted = [...text.matchAll(/```html\n\s*<script>(.*)<\/script>\n\s*```/g)].map(
      (m) => m[1],
    );
    expect(pasted).toEqual([modeScript]);
  });

  it("o caminho pelo .tgz usa o nome do arquivo da versão atual", () => {
    expect(text).toContain(`npm install ./hyperion-ds-${version}.tgz lucide-react`);
    const named = new Set([...text.matchAll(/hyperion-ds-(\d+\.\d+\.\d+)\.tgz/g)].map((m) => m[1]));
    expect(named).toEqual(new Set([version]));
  });

  // Relatório da QA de 2026-12-09 (QA-04): o subcaminho exporta nomes (Menu,
  // MenuTrigger...), não um default, e o import direto no dynamic() trava.
  // O README mostra o caminho que funciona: um arquivo com "use client" que
  // chama o dynamic() e pega o nome com .then()
  it("o exemplo do next/dynamic pega a exportação nomeada, num arquivo com use client (QA-04)", () => {
    const blocks = [...text.matchAll(/```tsx\n([\s\S]*?)```/g)].map((m) => m[1] ?? "");
    const lazy = blocks.filter((code) => code.includes('import dynamic from "next/dynamic"'));
    expect(lazy).toHaveLength(1);
    expect(lazy[0]).toMatch(/^\s*(\/\/.*\n\s*)?"use client";/);
    expect(lazy[0]).toMatch(/dynamic\(\(\) =>\s*import\("\.\/[\w-]+"\)\.then\(\(m\) => m\.\w+\)/);
    for (const code of blocks) expect(code).not.toContain('import("hyperion-ds');
  });
});

// Auditoria de acessibilidade de 2026-12-09 (achado 8): o README não ensinava
// os nomes que o leitor de tela lê, nem o render={<Button />} nos gatilhos, e o
// A11Y.md só aparecia na árvore de pastas
describe.each([
  ["README.md", "## Acessibilidade", "(./A11Y.md)"],
  ["README.en.md", "## Accessibility", "(./A11Y.en.md)"],
])("%s, seção de acessibilidade (A11Y-8)", (file, heading, guide) => {
  const text = readFileSync(join(root, file), "utf8");
  const start = text.indexOf(`\n${heading}\n`);
  const section = text.slice(start, text.indexOf("\n## ", start + 1));

  it("tem a seção, com o link para o guia de acessibilidade do pacote", () => {
    expect(start).toBeGreaterThan(-1);
    expect(section).toContain(guide);
  });

  it("lista os nomes obrigatórios de cada componente", () => {
    const required: [string, string[]][] = [
      ["ToastProvider", ["closeLabel", "regionLabel"]],
      ["DialogContent", ["title", "closeLabel"]],
      ["InfoTip", ["label"]],
      ["TabsList", ["aria-label"]],
      ["Autocomplete", ["emptyText"]],
      ["Stepper", ["label", "completeLabel"]],
      ["Button", ["aria-label"]],
    ];
    for (const [component, props] of required) {
      // a primeira coluna tem o nome do componente ("Icon-only `Button`" em inglês)
      const row = section
        .split("\n")
        .find((line) => line.split("|")[1]?.includes(`\`${component}\``));
      expect(row, component).toBeDefined();
      for (const prop of props) expect(row, `${component} ${prop}`).toContain(`\`${prop}\``);
    }
  });

  it("mostra o Button passado pelo render nos gatilhos do menu e da janela", () => {
    expect(section).toContain("<MenuTrigger render={<Button");
    expect(section).toContain("<DialogTrigger render={<Button");
  });
});

// O topo do leia-me (versão 0.9.1) escreve os números e mostra a grade das
// quatro marcas. Os números saem do código, para o leia-me não ficar velho
// quando entrar um componente ou uma marca, e as imagens precisam existir
// na pasta media/, na língua do leia-me, uma clara e uma escura
const tops = [
  ["README.md", "pt", "componentes", "marcas prontas"],
  ["README.en.md", "en", "components", "ready-made brands"],
] as const;

describe.each(tops)("o topo do %s", (file, lang, components, brands) => {
  const text = readFileSync(join(root, file), "utf8");

  it("conta os componentes e as marcas do pacote", () => {
    expect(text).toContain(`**${componentNames.length} ${components}**`);
    expect(text).toContain(`**${themeIds.length} ${brands}**`);
  });

  it("mostra a grade clara e a escura da língua do leia-me, e as duas existem", () => {
    const images = [...text.matchAll(/\/media\/([\w-]+\.png)/g)].map((m) => m[1] ?? "");
    expect(images.toSorted()).toEqual([`marcas-dark-${lang}.png`, `marcas-light-${lang}.png`]);
    for (const image of images) expect(existsSync(join(root, "media", image)), image).toBe(true);
  });
});
