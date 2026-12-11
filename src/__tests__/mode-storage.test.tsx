import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMode } from "../components/mode-toggle.tsx";
import { modeStorageKey } from "../lib/mode.ts";

/*
 * O MODO ESCOLHIDO EM OUTRA ABA. O navegador avisa as outras abas do mesmo
 * site com o evento "storage" quando o localStorage muda; quem usa o useMode
 * acompanha a escolha sem recarregar. O jsdom não tem matchMedia: o de mentira
 * diz que o sistema está no claro.
 */
beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  document.documentElement.setAttribute("data-mode", "light");
  localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("data-mode");
  localStorage.clear();
});

function ShowMode() {
  return <p>Modo: {useMode()}</p>;
}

/** O que a outra aba faz: grava a escolha e o navegador avisa esta aba. */
function otherTabChooses(key: string, value: string) {
  localStorage.setItem(key, value);
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key, newValue: value }));
  });
}

describe("useMode com outra aba", () => {
  it("a escolha feita em outra aba chega aqui; uma chave que não é a do modo, não", async () => {
    render(<ShowMode />);
    expect(screen.getByText("Modo: light")).toBeInTheDocument();

    otherTabChooses("carrinho", "dark");
    expect(document.documentElement).toHaveAttribute("data-mode", "light");

    otherTabChooses(modeStorageKey, "dark");
    expect(document.documentElement).toHaveAttribute("data-mode", "dark");
    await waitFor(() => expect(screen.getByText("Modo: dark")).toBeInTheDocument());
  });
});
