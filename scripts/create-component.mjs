// MONTA O COMEÇO DE UM COMPONENTE NOVO
//   pnpm --filter hyperion-ds create-component NomeDoComponente
//
// Cria o arquivo do componente (com cva, className e só tokens), um teste que
// já confere nome e papel, a exportação no índice do pacote e a entrada na
// lista dos componentes. Depois mostra o que falta fazer à mão: a página da
// documentação, o movimento, a classificação (base ou composto) e a versão.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const name = process.argv[2] ?? "";

function fail(message) {
  console.error(
    `\n${message}\n\nUso: pnpm --filter hyperion-ds create-component NomeDoComponente\n`,
  );
  process.exit(1);
}

// PascalCase: "PriceTag", "Rating". O nome é o mesmo da importação.
if (!/^[A-Z][a-zA-Z0-9]+$/.test(name))
  fail(`"${name}" não serve: use letras e números, começando com maiúscula (ex.: PriceTag).`);

const kebab = name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const camel = name[0].toLowerCase() + name.slice(1);
const componentFile = join(root, "src/components", `${kebab}.tsx`);
const testFile = join(root, "src/__tests__", `${kebab}.test.tsx`);
const indexFile = join(root, "src/index.ts");
const listFile = join(root, "src/components-list.ts");

// Tudo o que pode dar errado é conferido antes de escrever o primeiro arquivo:
// antes, uma lista ilegível só era notada depois de o componente e o teste
// existirem, e o script parava no meio (auditoria de 2026-12-01).
const list = readFileSync(listFile, "utf8");
if (list.includes(`"${name}"`)) fail(`${name} já está na lista dos componentes.`);
for (const file of [componentFile, testFile])
  if (existsSync(file)) fail(`Já existe ${relative(root, file)}.`);
const names = [...list.matchAll(/^ {2}"(\w+)",$/gm)].map(([, n]) => n);
// sem nenhum nome lido, o formato do arquivo mudou: melhor parar que apagar a lista
if (names.length === 0 || !/export const componentNames = \[[\s\S]*?\] as const;/.test(list))
  fail("Não consegui ler a lista de src/components-list.ts. Acrescente o nome à mão.");

writeFileSync(
  componentFile,
  `import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

/**
 * ${name}: escreva aqui, em uma frase, para que ele serve e quando usar.
 * Use só tokens (classes de papel como bg-surface e text-fg-strong), nunca um valor
 * solto. Área de toque de 44 px em tudo o que for clicável.
 */
export const ${camel}Variants = cva("rounded-md border border-soft bg-surface p-4 text-fg-strong", {
  variants: {
    variant: {
      /** Escreva quando escolher esta variante. */
      default: "",
    },
  },
  defaultVariants: { variant: "default" },
});

export type ${name}Props = ComponentProps<"div"> & VariantProps<typeof ${camel}Variants>;

export function ${name}({ className, variant, ...props }: ${name}Props) {
  return <div className={cn(${camel}Variants({ variant }), className)} {...props} />;
}
`,
);

writeFileSync(
  testFile,
  `import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ${name} } from "../components/${kebab}";

describe("${name}", () => {
  it("mostra o conteúdo e aceita className", () => {
    render(<${name} className="extra">Conteúdo</${name}>);
    expect(screen.getByText("Conteúdo")).toHaveClass("extra");
  });

  // Troque por testes do que importa para quem usa: o papel (getByRole), o
  // nome acessível, os estados (aria-pressed, aria-expanded) e o teclado.
});
`,
);

// exportação no índice (o Biome põe na ordem certa logo abaixo)
writeFileSync(
  indexFile,
  `${readFileSync(indexFile, "utf8").trimEnd()}\nexport { ${name}, type ${name}Props, ${camel}Variants } from "./components/${kebab}.tsx";\n`,
);

// entrada na lista dos componentes, em ordem alfabética
const sorted = [...names, name].sort((a, b) => a.localeCompare(b, "en"));
writeFileSync(
  listFile,
  list.replace(
    /export const componentNames = \[[\s\S]*?\] as const;/,
    `export const componentNames = [\n${sorted.map((n) => `  "${n}",`).join("\n")}\n] as const;`,
  ),
);

// o Biome achado pelo Node, como o tsc do build.mjs: funciona no monorepo do
// portfolio e na cópia pública do Hyperion, que tem o próprio node_modules
const biome = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");
execFileSync(
  process.execPath,
  [biome, "check", "--write", componentFile, testFile, indexFile, listFile],
  {
    // só os erros aparecem: se o Biome reclamar, a pessoa vê o motivo
    stdio: ["ignore", "ignore", "inherit"],
  },
);

console.log(`Pronto: ${name}

Criados:
  ${relative(root, componentFile)}
  ${relative(root, testFile)}
Atualizados:
  src/index.ts (exportação)
  src/components-list.ts (lista dos componentes)

Falta fazer:
  1. Desenhar o componente com tokens e escrever os estados (hover, foco, ativo, desativado).
  2. Página na documentação (apps/portfolio/src/content/ds-pages/): exemplo, quando usar,
     faça e não faça, acessibilidade, propriedades e relacionados, nos dois idiomas.
  3. Movimento em apps/portfolio/src/content/ds-motion.ts (sem ele a montagem do site falha).
  4. Base ou composto em apps/portfolio/src/content/ds-kinds.ts e o grupo do menu.
  5. Tokens do componente, se uma marca puder trocar algo só nele (src/tokens/components.ts).
  6. Entrada no CHANGELOG.md e na página Novidades (componente novo sobe o segundo número).
  7. pnpm check, e os revisores de acessibilidade, design system e documentação.
`);
