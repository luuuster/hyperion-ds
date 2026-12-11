import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Limpa a tela simulada depois de cada teste, para um não interferir no outro
afterEach(() => cleanup());

// No pool vmThreads (vitest.config.ts) o jsdom não traz a lista de entradas de
// desempenho do navegador; o módulo de movimento lê a da abertura da página.
// Sem entradas, ele usa o endereço atual, como num navegador sem a lista.
if (typeof performance.getEntriesByType !== "function")
  Object.defineProperty(performance, "getEntriesByType", { value: () => [], configurable: true });
