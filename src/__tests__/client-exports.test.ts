import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Auditoria de 2026-12-01: tudo o que sai de um arquivo "use client" vira, numa
// página de servidor do Next, uma referência ao navegador, e não o valor.
// Chamar avatarVariants() ou initialsOf() numa página de servidor derrubava a
// montagem do projeto de quem usa o pacote. Num arquivo de navegador, só pode
// sair componente (Nome), hook (useAlgo) e tipo.
const src = join(__dirname, "..");
const folders = ["components", "lib", "motion"];

// Funções que só fazem sentido no navegador (leem a janela ou o armazenamento),
// e por isso podem morar num arquivo "use client". Cada uma com o motivo.
const browserOnly = new Set([
  // motion/preference.ts: leem e gravam a escolha de movimento da pessoa
  "isMotionAllowed",
  "setMotionChoice",
  "subscribeMotion",
  "motionQuery",
  // lib/text-wrap.tsx: peças internas do TextWrap, fora do índice do pacote
  "hasWidow",
  "spacesOf",
  "hydrated",
  "gluedTooFar",
  "glueWords",
  "unglueWords",
  "copyWithoutJoiner",
]);

function exportedNames(text: string): string[] {
  const direct = [...text.matchAll(/^export (?:const|let|function|class) (\w+)/gm)].map(
    ([, name]) => name ?? "",
  );
  const listed = [...text.matchAll(/^export \{([^}]*)\}/gm)].flatMap(([, list]) =>
    (list ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part && !part.startsWith("type "))
      .map((part) => part.split(/\s+as\s+/).at(-1) ?? ""),
  );
  return [...direct, ...listed];
}

describe('arquivos "use client" só exportam componente, hook e tipo', () => {
  for (const folder of folders)
    for (const file of readdirSync(join(src, folder))) {
      if (!/\.tsx?$/.test(file)) continue;
      const text = readFileSync(join(src, folder, file), "utf8");
      if (!text.startsWith('"use client"')) continue;
      it(`${folder}/${file}`, () => {
        const wrong = exportedNames(text).filter(
          (name) => !/^[A-Z]/.test(name) && !/^use[A-Z]/.test(name) && !browserOnly.has(name),
        );
        expect(wrong, "mover para um arquivo sem a diretiva (ex.: avatar-styles.ts)").toEqual([]);
      });
    }
});
