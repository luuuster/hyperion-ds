import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Disclosure } from "../index.ts";

/*
 * A DISCLOSURE CONTROLADA. Com `open`, o `onOpenChange` é obrigatório: sem ele,
 * o estado de quem usa ficaria parado enquanto a pessoa abre e fecha. Quem
 * confere os tipos é o tsc (pnpm typecheck): cada @ts-expect-error abaixo
 * falha a conferência se o erro esperado sumir.
 *
 * Controlada, quem manda é o `open` de quem usa (a ideia do Disclosure do React
 * Aria e do `value` dos campos do React). O jsdom faz o clique no <summary>
 * abrir e fechar o <details>, como o navegador, e avisa pelo evento toggle,
 * numa tarefa à parte (por isso os waitFor). O Enter e o Espaço no título viram
 * clique no navegador, mas não no jsdom. Por isso eles, e o acordeão de verdade,
 * foram conferidos à mão no Chrome (com o componente de verdade): o Enter e o
 * Espaço pedem a troca uma vez, e não abrem se quem usa não muda o open.
 */

afterEach(() => {
  vi.restoreAllMocks();
});

// quem usa guarda o estado e conta ao teste cada troca que a Disclosure avisou
function Controlled({
  onSeen,
  initial = false,
  name,
}: {
  onSeen: (open: boolean) => void;
  initial?: boolean;
  name?: string;
}) {
  const [open, setOpen] = useState(initial);
  return (
    <Disclosure
      open={open}
      onOpenChange={(next) => {
        onSeen(next);
        setOpen(next);
      }}
      name={name}
      summary="Quanto custa adotar?"
    >
      Grátis.
    </Disclosure>
  );
}

/** Espera as tarefas do toggle e a conferência que vem depois delas. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

const detailsOf = (container: HTMLElement) => {
  const details = container.querySelector("details");
  if (!details) throw new Error("Disclosure sem <details>");
  return details;
};

/**
 * O acordeão do navegador: quando um <details> com name abre, o navegador fecha
 * os outros do mesmo name na mesma hora. O jsdom não faz isso; aqui, abrir
 * `mine` por código fecha `other` na hora, como no navegador. É o caso que
 * importa ao teste: a volta do `open` pelo código da Disclosure.
 */
function closeOtherWhenOpened(mine: HTMLDetailsElement, other: HTMLDetailsElement) {
  Object.defineProperty(mine, "open", {
    configurable: true,
    get: () => mine.hasAttribute("open"),
    set: (value: boolean) => {
      mine.toggleAttribute("open", value);
      if (value) other.toggleAttribute("open", false);
    },
  });
}

describe("Disclosure controlada", () => {
  it("o tipo pede onOpenChange junto com open, e não aceita open com defaultOpen", () => {
    const change = () => {};
    const loose = (
      // @ts-expect-error open sem onOpenChange: a pessoa clicaria e o estado de quem usa não mudaria
      <Disclosure open summary="Título">
        Conteúdo
      </Disclosure>
    );
    const both = (
      // @ts-expect-error open e defaultOpen juntos: o defaultOpen seria ignorado
      <Disclosure open defaultOpen onOpenChange={change} summary="Título">
        Conteúdo
      </Disclosure>
    );
    const controlled = (
      <Disclosure open={false} onOpenChange={change} summary="Título">
        Conteúdo
      </Disclosure>
    );
    const free = (
      <Disclosure defaultOpen summary="Título">
        Conteúdo
      </Disclosure>
    );
    const listening = (
      <Disclosure onOpenChange={change} summary="Título">
        Conteúdo
      </Disclosure>
    );
    expect([loose, both, controlled, free, listening]).toHaveLength(5);
  });

  it("o clique no título pede a troca uma vez, e a tela mostra o estado de quem usa", async () => {
    const seen = vi.fn();
    const { container } = render(<Controlled onSeen={seen} />);
    const details = detailsOf(container);
    expect(details.open).toBe(false);
    fireEvent.click(screen.getByText("Quanto custa adotar?"));
    await settle();
    expect(details.open).toBe(true);
    fireEvent.click(screen.getByText("Quanto custa adotar?"));
    await settle();
    expect(details.open).toBe(false);
    // um pedido por clique: o toggle que o React causa ao desenhar não repete
    expect(seen.mock.calls).toEqual([[true], [false]]);
  });

  it("se quem usa não muda o open, o clique no título não abre", async () => {
    const change = vi.fn();
    const { container } = render(
      <Disclosure open={false} onOpenChange={change} summary="Quanto custa adotar?">
        Grátis.
      </Disclosure>,
    );
    fireEvent.click(screen.getByText("Quanto custa adotar?"));
    await settle();
    expect(change).toHaveBeenCalledWith(true);
    // a tela e o estado de quem usa contam a mesma história: fechado
    expect(detailsOf(container).open).toBe(false);
  });

  it("o <details> mudou sem o título (acordeão, busca do navegador): avisa e volta se quem usa não acompanha", async () => {
    const change = vi.fn();
    const { container } = render(
      <Disclosure open onOpenChange={change} summary="Quanto custa adotar?">
        Grátis.
      </Disclosure>,
    );
    const details = detailsOf(container);
    // o que o navegador faz quando outro do mesmo name abre
    details.open = false;
    await waitFor(() => expect(change).toHaveBeenCalledWith(false));
    await waitFor(() => expect(details.open).toBe(true));
    await settle();
    // a volta dispara outro toggle, que não vira outro pedido (sem laço)
    expect(change).toHaveBeenCalledTimes(1);
  });

  it("no acordeão (mesmo name), abrir o vizinho fecha este, e quem acompanha fica com o vizinho aberto", async () => {
    const seen = vi.fn();
    const { container } = render(
      <>
        <Controlled onSeen={seen} initial name="duvidas" />
        <Disclosure name="duvidas" summary="Posso visitar antes?">
          Pode.
        </Disclosure>
      </>,
    );
    const [mine, neighbour] = [...container.querySelectorAll("details")];
    if (!mine || !neighbour) throw new Error("acordeão sem os dois <details>");
    closeOtherWhenOpened(mine, neighbour);
    expect(mine.open).toBe(true);
    // o que o navegador faz quando a pessoa abre o vizinho: abre ele e fecha este
    neighbour.open = true;
    mine.open = false;
    await waitFor(() => expect(seen).toHaveBeenCalledWith(false));
    await settle();
    // quem usa acompanhou: este fica fechado, e o vizinho que a pessoa abriu
    // continua aberto. Se a Disclosure devolvesse o `open` antigo na hora, antes
    // de o React desenhar o novo, este reabriria e fecharia o vizinho
    expect(mine.open).toBe(false);
    expect(neighbour.open).toBe(true);
    expect(seen.mock.calls).toEqual([[false]]);
  });
});

describe("Disclosure sem open (o próprio <details> cuida)", () => {
  it("abre e fecha no clique e avisa cada troca, como antes", async () => {
    const change = vi.fn();
    const { container } = render(
      <Disclosure onOpenChange={change} summary="Quanto custa adotar?">
        Grátis.
      </Disclosure>,
    );
    const details = detailsOf(container);
    fireEvent.click(screen.getByText("Quanto custa adotar?"));
    expect(details.open).toBe(true);
    await waitFor(() => expect(change).toHaveBeenLastCalledWith(true));
    fireEvent.click(screen.getByText("Quanto custa adotar?"));
    expect(details.open).toBe(false);
    await waitFor(() => expect(change).toHaveBeenLastCalledWith(false));
  });

  it("open sem onOpenChange (JavaScript sem tipos) avisa uma vez no console, em desenvolvimento", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const loose = { open: true, summary: "Quanto custa adotar?", children: "Grátis." };
    // @ts-expect-error de propósito, como faria quem usa sem TypeScript
    const { rerender } = render(<Disclosure {...loose} />);
    // @ts-expect-error de propósito, como faria quem usa sem TypeScript
    rerender(<Disclosure {...loose} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("onOpenChange");
  });
});
