import { act, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Calendar } from "../components/calendar.tsx";

/*
 * O CALENDÁRIO NO HTML DO SERVIDOR. No teste de instalação de 2026-12-09, o
 * `next build` de um Next 16 novo (Cache Components ligado) falhou com
 * "encountered the unstable value new Date() in a Client Component": o
 * react-day-picker lê a data de hoje ao desenhar o mês. O mês agora só é
 * desenhado no navegador; no servidor fica o nome e um espaço do mesmo tamanho.
 */

/** O HTML do servidor, anotando cada leitura do relógio (new Date() e Date.now()). */
function serverHtml(ui: React.ReactElement) {
  const RealDate = Date;
  const reads: string[] = [];
  class WatchedDate extends RealDate {
    constructor(...args: [] | [string | number | Date]) {
      if (args.length === 0) reads.push("new Date()");
      // @ts-expect-error: o construtor do Date aceita de 0 a 7 argumentos
      super(...args);
    }
    static override now() {
      reads.push("Date.now()");
      return RealDate.now();
    }
  }
  globalThis.Date = WatchedDate as DateConstructor;
  try {
    return { html: renderToString(ui), reads };
  } finally {
    globalThis.Date = RealDate;
  }
}

/** As semanas do espaço do mês, lidas do HTML do servidor. */
function weekBlocks(html: string) {
  const host = document.createElement("div");
  host.innerHTML = html;
  return [...host.querySelectorAll("[data-calendar-week]")];
}

describe("Calendar no servidor", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("não lê a data de hoje: o build do Next com Cache Components não quebra", () => {
    const { html, reads } = serverHtml(<Calendar label="Dia da visita" navLabel="Meses" />);
    expect(reads).toEqual([]);
    // o nome do calendário já vem no HTML; o mês, não
    expect(html).toContain("Dia da visita");
    expect(html).toContain("data-calendar-placeholder");
    expect(html).not.toContain('role="grid"');
  });

  it("o espaço do mês tem as semanas do mês que vai aparecer", () => {
    // fevereiro de 2026 começa num domingo: 4 semanas; agosto de 2026, num sábado: 6
    const weeks = (month: Date) =>
      weekBlocks(serverHtml(<Calendar label="Dia" navLabel="Meses" defaultMonth={month} />).html)
        .length;
    expect(weeks(new Date(2026, 1, 10))).toBe(4);
    expect(weeks(new Date(2026, 7, 10))).toBe(6);
    // sem mês conhecido, 5 semanas (o caso mais comum)
    expect(weekBlocks(serverHtml(<Calendar label="Dia" navLabel="Meses" />).html)).toHaveLength(5);
  });

  it("conta as semanas pelo primeiro dia da semana do idioma", () => {
    // semana começando na segunda (inglês britânico, alemão): fevereiro de 2026
    // começa num domingo, que vira o fim da primeira semana: 5 semanas, e não 4
    const { html } = serverHtml(
      <Calendar
        label="Dia"
        navLabel="Meses"
        defaultMonth={new Date(2026, 1, 10)}
        locale={{ options: { weekStartsOn: 1 } }}
      />,
    );
    expect(weekBlocks(html)).toHaveLength(5);
  });

  // Revisão de 2026-12-09: o respiro do dia mudava num ponto de quebra da tela
  // e o espaço do servidor, não. Numa tela de 480 a 600 px, o espaço ficava
  // 20 px mais alto que o mês, e a página pulava ao desenhar o mês. O jsdom não
  // mede o tamanho, então o teste confere que cada semana do espaço tem as
  // mesmas medidas do dia desenhado, e nada que dependa da largura da tela.
  it("cada semana do espaço tem a altura de um dia do mês desenhado", async () => {
    const ui = <Calendar label="Dia" navLabel="Meses" defaultMonth={new Date(2026, 1, 10)} />;
    const [week] = weekBlocks(serverHtml(ui).html);
    const host = document.createElement("div");
    host.innerHTML = renderToString(ui);
    document.body.append(host);
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      const day = within(host).getByRole("button", { name: /10/ });
      const dayClasses = day.className.split(/\s+/);
      const cellClasses = day.closest("td")?.className.split(/\s+/) ?? [];
      const sizes = (week?.className.split(/\s+/) ?? []).filter((name) => name !== "col-start-1");
      expect(sizes.length).toBeGreaterThan(0);
      for (const name of sizes) expect(dayClasses).toContain(name);
      // nenhuma medida que muda com a tela (sm:, md:...) no dia nem na célula
      const responsive = /^(sm|md|lg|xl|2xl):/;
      expect([...dayClasses, ...cellClasses].filter((name) => responsive.test(name))).toEqual([]);
    } finally {
      act(() => root?.unmount());
    }
  });

  it("no navegador, o mês aparece depois da hidratação, sem erro de hidratação", async () => {
    const ui = <Calendar label="Dia da visita" navLabel="Meses" name="dia" />;
    const host = document.createElement("div");
    host.innerHTML = renderToString(ui);
    document.body.append(host);
    const recoverable = vi.fn();
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(host, ui, { onRecoverableError: recoverable });
      });
      expect(recoverable).not.toHaveBeenCalled();
      expect(within(host).getByRole("grid")).toBeInTheDocument();
      expect(host.querySelector("[data-calendar-placeholder]")).toBeNull();
      // o nome e o campo do formulário continuam os mesmos
      expect(within(host).getByRole("group", { name: "Dia da visita" })).toBeInTheDocument();
      expect(host.querySelector('input[type="hidden"][name="dia"]')).not.toBeNull();
    } finally {
      act(() => root?.unmount());
    }
  });
});
