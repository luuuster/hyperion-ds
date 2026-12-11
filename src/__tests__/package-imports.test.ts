import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * O pacote compilado (dist/) é JavaScript de módulo ("type": "module"), e o
 * webpack do Next e o Node exigem a extensão em cada importação interna. O
 * TypeScript troca ".ts"/".tsx" por ".js" ao compilar, mas não inventa uma
 * extensão que não foi escrita: uma importação sem extensão funcionaria aqui
 * no monorepo e quebraria no projeto de quem instala (auditoria de 2026-12-01).
 */
const src = join(__dirname, "..");

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("importações internas do pacote", () => {
  it("toda importação relativa diz a extensão do arquivo", () => {
    const missing = sourceFiles(src).flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/(?:from|import\()\s*["'](\.{1,2}\/[^"']+)["']/g)]
        .map(([, spec]) => spec ?? "")
        .filter((spec) => !/\.(tsx?|css|json)$/.test(spec))
        .map((spec) => `${relative(src, file)}: ${spec}`),
    );
    expect(missing).toEqual([]);
  });
});
