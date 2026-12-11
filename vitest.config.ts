import { defineConfig } from "vitest/config";

/**
 * Testes automáticos dos componentes do design system.
 * Rodam num navegador simulado (jsdom): servem para garantir que rótulos,
 * estados e ligações de acessibilidade não quebrem quando o código muda.
 * Rodar: pnpm --filter hyperion-ds test
 */
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    environment: "jsdom",
    // Um jsdom por linha de execução, reaproveitado entre os arquivos: a suíte
    // caiu de 27 s para 8 s (o próprio Vitest sugere para jsdom; auditoria de
    // 2026-12-01). Cada arquivo continua isolado num contexto próprio.
    pool: "vmThreads",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/__tests__/setup.ts"],
  },
});
