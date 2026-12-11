import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRef } from "react";
import { ptBR } from "react-day-picker/locale";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../components/button";
import { Calendar } from "../components/calendar";
import { Checkbox, CheckboxGroup } from "../components/checkbox";
import { Dialog, DialogContent } from "../components/dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../components/menu";
import { Rating } from "../components/rating";
import { type ToastManager, ToastProvider, useToast } from "../components/toast";
import { Tooltip } from "../components/tooltip";

/**
 * Os comportamentos que ainda não tinham teste (auditoria de 2026-12-01):
 * dica aberta e Esc, setas do menu e o foco de volta, tipo e limite dos
 * avisos, meia estrela, janela num trecho com tema próprio, caixa
 * parcialmente marcada, grupo de caixas e o calendário obrigatório e no envio.
 */

describe("Dica (Tooltip)", () => {
  it("aberta mostra o texto; Esc pede para fechar", async () => {
    const onOpenChange = vi.fn();
    render(
      <Tooltip content="Copiar o link" open onOpenChange={onOpenChange}>
        <Button aria-label="Copiar o link">c</Button>
      </Tooltip>,
    );
    expect(await screen.findByText("Copiar o link")).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("texto além do nome vira descrição do botão; igual ao nome, não se repete", () => {
    render(
      <>
        <Tooltip content="Atalho: Ctrl+C">
          <Button aria-label="Copiar">c</Button>
        </Tooltip>
        <Tooltip content="Excluir">
          <Button aria-label="Excluir">x</Button>
        </Tooltip>
      </>,
    );
    expect(screen.getByRole("button", { name: "Copiar" })).toHaveAccessibleDescription(
      "Atalho: Ctrl+C",
    );
    expect(screen.getByRole("button", { name: "Excluir" })).not.toHaveAttribute("aria-describedby");
  });

  it("a descrição própria do elemento continua, e a da dica vem junto", () => {
    render(
      <>
        <p id="ajuda">Envia o arquivo.</p>
        <Tooltip content="Atalho: Ctrl+S">
          <Button aria-label="Salvar" aria-describedby="ajuda">
            s
          </Button>
        </Tooltip>
        <Tooltip content="Mais opções">
          <Button>Menu</Button>
        </Tooltip>
      </>,
    );
    expect(screen.getByRole("button", { name: "Salvar" })).toHaveAccessibleDescription(
      "Envia o arquivo. Atalho: Ctrl+S",
    );
    // sem aria-label, o nome é o texto do botão; a dica diferente vira descrição
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAccessibleDescription("Mais opções");
  });

  it("label, o nome antigo, ainda funciona", async () => {
    render(
      <Tooltip label="Nome antigo" defaultOpen>
        <Button aria-label="Ação">a</Button>
      </Tooltip>,
    );
    // o balão aberto e a descrição escondida do botão, com o mesmo texto
    expect(await screen.findAllByText("Nome antigo")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Ação" })).toHaveAccessibleDescription("Nome antigo");
  });
});

describe("Menu", () => {
  it("as setas andam pelos itens, e Esc devolve o foco para o botão", async () => {
    render(
      <Menu>
        <MenuTrigger render={<Button variant="secondary">Opções</Button>} />
        <MenuContent>
          <MenuItem>Editar</MenuItem>
          <MenuItem>Duplicar</MenuItem>
          <MenuItem>Excluir</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: "Opções" });
    act(() => trigger.focus());
    fireEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    const [editar, duplicar] = within(menu).getAllByRole("menuitem");
    if (!editar || !duplicar) throw new Error("teste: itens do menu não montados");
    act(() => editar.focus());
    fireEvent.keyDown(editar, { key: "ArrowDown" });
    await waitFor(() => expect(duplicar).toHaveFocus());
    fireEvent.keyDown(duplicar, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});

/** Dispara avisos (fora do teste: componente não nasce dentro de função) */
function Notify() {
  const toast = useToast();
  return (
    <>
      <Button onClick={() => toast.add({ type: "success", title: "Conta criada" })}>Sucesso</Button>
      <Button onClick={() => toast.add({ title: "Aviso comum" })}>Comum</Button>
      <Button onClick={() => toast.add({ title: "Aviso urgente", priority: "high" })}>
        Urgente
      </Button>
    </>
  );
}

describe("Aviso (Toast)", () => {
  it("o de sucesso é marcado como sucesso; o comum, não", async () => {
    render(
      <ToastProvider closeLabel="Fechar aviso" regionLabel="Avisos">
        <Notify />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sucesso" }));
    fireEvent.click(screen.getByRole("button", { name: "Comum" }));
    // cada aviso é uma caixa (role="dialog" da Base UI, sem prender o foco)
    const success = (await screen.findByText("Conta criada")).closest('[role="dialog"]');
    expect(success).toHaveAttribute("data-type", "success");
    const plain = (await screen.findByText("Aviso comum")).closest('[role="dialog"]');
    expect(plain).not.toHaveAttribute("data-type", "success");
  });

  it("além do limite, o mais antigo sai da tela (fica marcado como limitado)", async () => {
    render(
      <ToastProvider closeLabel="Fechar aviso" regionLabel="Avisos" limit={2}>
        <Notify />
      </ToastProvider>,
    );
    const comum = screen.getByRole("button", { name: "Comum" });
    fireEvent.click(screen.getByRole("button", { name: "Sucesso" }));
    fireEvent.click(comum);
    fireEvent.click(comum);
    const oldest = (await screen.findByText("Conta criada")).closest('[role="dialog"]');
    await waitFor(() => expect(oldest).toHaveAttribute("data-limited"));
    expect(oldest).toHaveClass("data-limited:hidden");
    // e sai do caminho do teclado e do leitor de tela
    expect(oldest).toHaveAttribute("inert");
  });

  // Auditoria de 2026-12-09 (axe aria-hidden-focus): antes do F6, o Fechar
  // tinha aria-hidden="true" e tabindex="0" ao mesmo tempo
  it("o Fechar escondido do leitor de tela fica fora do Tab, e volta quando o foco chega aos avisos (A11Y-3)", async () => {
    render(
      <ToastProvider closeLabel="Fechar aviso" regionLabel="Avisos">
        <Notify />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Comum" }));
    fireEvent.click(screen.getByRole("button", { name: "Urgente" }));
    const toast = (await screen.findByText("Aviso comum")).closest<HTMLElement>('[role="dialog"]');
    const close = toast?.querySelector<HTMLButtonElement>('button[aria-label="Fechar aviso"]');
    expect(close).toHaveAttribute("aria-hidden", "true");
    expect(close).toHaveAttribute("tabindex", "-1");
    // o urgente inteiro também fica escondido até o foco chegar (a Base UI o
    // lê por outro caminho), e por isso fora do Tab
    const urgent = (await screen.findAllByText("Aviso urgente"))
      .map((node) => node.closest<HTMLElement>('[role="alertdialog"]'))
      .find(Boolean);
    expect(urgent).toHaveAttribute("aria-hidden", "true");
    expect(urgent).toHaveAttribute("tabindex", "-1");
    // nada escondido do leitor de tela (aria-hidden, nele ou em volta) na ordem
    // do Tab, em toda a página: botões e campos entram mesmo sem tabindex escrito
    const exposed = () =>
      [
        ...document.querySelectorAll<HTMLElement>(
          "a[href], button, input, select, textarea, [tabindex]",
        ),
      ]
        .filter((node) => node.tabIndex >= 0 && node.closest('[aria-hidden="true"]') !== null)
        .map((node) => node.outerHTML.slice(0, 60));
    expect(exposed()).toEqual([]);
    // o mouse em cima abre a lista: o Fechar aparece e volta para o Tab
    const region = screen.getByRole("region", { name: "Avisos (F6)" });
    fireEvent.mouseEnter(region);
    await waitFor(() => expect(close).toHaveAttribute("aria-hidden", "false"));
    expect(close).toHaveAttribute("tabindex", "0");
    // O urgente continua escondido até o foco chegar (o mouse não o traz de
    // volta), e o Fechar dele, mesmo à mostra para o mouse, fica fora do Tab
    // (revisão de 2026-12-09)
    expect(urgent).toHaveAttribute("aria-hidden", "true");
    const urgentClose = urgent?.querySelector('button[aria-label="Fechar aviso"]');
    expect(urgentClose).toHaveAttribute("aria-hidden", "false");
    expect(urgentClose).toHaveAttribute("tabindex", "-1");
    expect(exposed()).toEqual([]);
  });

  // Auditoria de 2026-12-09 (R-002): sem o F6, o Tab não chegava ao aviso
  // urgente. Agora a área entra no Tab quando há aviso, e o foco nela faz o
  // mesmo que o F6
  it("o Tab chega ao aviso urgente: a área entra no Tab e, com o foco nela, o urgente aparece", async () => {
    render(
      <ToastProvider closeLabel="Fechar aviso" regionLabel="Avisos">
        <Notify />
      </ToastProvider>,
    );
    // o atalho entra no nome da área, e sem aviso ela fica fora do Tab
    const region = screen.getByRole("region", { name: "Avisos (F6)" });
    expect(region).toHaveAttribute("tabindex", "-1");
    const trigger = screen.getByRole("button", { name: "Urgente" });
    act(() => trigger.focus());
    fireEvent.click(trigger);
    const urgent = (await screen.findAllByText("Aviso urgente"))
      .map((node) => node.closest<HTMLElement>('[role="alertdialog"]'))
      .find(Boolean);
    await waitFor(() => expect(region).toHaveAttribute("tabindex", "0"));
    expect(urgent).toHaveAttribute("aria-hidden", "true");
    // o Tab para na área: o urgente deixa de ser escondido e entra no Tab,
    // junto com o Fechar dele
    act(() => region.focus());
    await waitFor(() => expect(urgent).not.toHaveAttribute("aria-hidden"));
    expect(urgent).toHaveAttribute("tabindex", "0");
    expect(urgent?.querySelector('button[aria-label="Fechar aviso"]')).toHaveAttribute(
      "tabindex",
      "0",
    );
    // e o Shift+Tab volta para de onde o foco veio, em vez de ficar preso na área
    fireEvent.keyDown(region, { key: "Tab", shiftKey: true });
    expect(trigger).toHaveFocus();
    // mesmo depois de um F6 antigo, feito de outro lugar: a Base UI voltava
    // para onde estava o foco no F6, não para de onde ele veio agora
    const other = screen.getByRole("button", { name: "Sucesso" });
    act(() => other.focus());
    fireEvent.keyDown(window, { key: "F6" });
    await waitFor(() => expect(region).toHaveFocus());
    act(() => trigger.focus());
    act(() => region.focus());
    fireEvent.keyDown(region, { key: "Tab", shiftKey: true });
    expect(trigger).toHaveFocus();
  });
});

/** Dispara um aviso com o que o teste pedir e mostra o tempo de cada aviso na lista */
function TimeProbe({ run }: { run: (toast: ToastManager) => void }) {
  const toast = useToast();
  return (
    <>
      <Button onClick={() => run(toast)}>Disparar</Button>
      <output data-testid="timeouts">
        {toast.toasts.map((item) => String(item.timeout)).join(",")}
      </output>
    </>
  );
}

function renderProbe(run: (toast: ToastManager) => void) {
  render(
    <ToastProvider closeLabel="Fechar aviso" regionLabel="Avisos">
      <TimeProbe run={run} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Disparar" }));
  return screen.getByTestId("timeouts");
}

// Auditoria de 2026-12-09 (R-003, WCAG 2.2.1): o aviso fica pelo menos 5 s, e
// o aviso com ação só sai quando a pessoa fecha
describe("Aviso (Toast): tempo na tela", () => {
  it("um tempo menor que 5 s vira 5 s; o 0 e os tempos maiores ficam como estão", () => {
    const shown = renderProbe((toast) => {
      toast.add({ title: "Curto", timeout: 1000 });
      toast.add({ title: "Fica", timeout: 0 });
      toast.add({ title: "Longo", timeout: 12000 });
    });
    // a lista vem do mais novo para o mais antigo
    expect(shown.textContent).toBe("12000,0,5000");
  });

  it("o aviso com botão de ação não some sozinho, e o botão aparece com o nome", () => {
    const shown = renderProbe((toast) => {
      toast.add({ title: "Item apagado", timeout: 8000, actionProps: { children: "Desfazer" } });
    });
    expect(shown.textContent).toBe("0");
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
  });

  it("o update também respeita o mínimo, e não dá tempo a um aviso com ação", () => {
    const shown = renderProbe((toast) => {
      const plain = toast.add({ title: "Comum" });
      const action = toast.add({ title: "Com ação", actionProps: { children: "Desfazer" } });
      toast.update(plain, { timeout: 1000 });
      toast.update(action, { timeout: 3000 });
    });
    expect(shown.textContent).toBe("0,5000");
  });

  it("o sucesso do promise também respeita o mínimo", async () => {
    const shown = renderProbe((toast) => {
      void toast.promise(Promise.resolve("ok"), {
        loading: "Enviando",
        success: () => ({ title: "Enviado", timeout: 1000 }),
        error: "Não deu para enviar",
      });
    });
    await waitFor(() => expect(shown.textContent).toBe("5000"));
  });

  it("o tempo do provider também tem o piso: com timeout 1000, o aviso continua na tela depois de 4,9 s", () => {
    vi.useFakeTimers();
    try {
      render(
        <ToastProvider closeLabel="Fechar aviso" regionLabel="Avisos" timeout={1000}>
          <Notify />
        </ToastProvider>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Comum" }));
      const toast = screen.getByText("Aviso comum").closest<HTMLElement>('[role="dialog"]');
      act(() => vi.advanceTimersByTime(4900));
      expect(toast?.isConnected && !toast.hasAttribute("data-ending-style")).toBe(true);
      act(() => vi.advanceTimersByTime(200));
      expect(!toast?.isConnected || toast.hasAttribute("data-ending-style")).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Nota (Rating)", () => {
  it("4,5 mostra quatro estrelas cheias e uma meia", () => {
    const { container } = render(<Rating value={4.5} label="Nota 4,5 de 5" />);
    const rating = screen.getByRole("img", { name: "Nota 4,5 de 5" });
    expect(rating.children).toHaveLength(5);
    // a meia é a vazia com a cheia cortada por cima
    expect(container.querySelectorAll('[class*="clip-path"]')).toHaveLength(1);
    expect(container.querySelectorAll(".fill-rating-star")).toHaveLength(5);
  });

  it("fora da faixa, fica no limite", () => {
    const { container } = render(<Rating value={9} label="Nota máxima" />);
    expect(container.querySelectorAll(".fill-rating-star")).toHaveLength(5);
    expect(container.querySelectorAll('[class*="clip-path"]')).toHaveLength(0);
  });
});

describe("Janela num trecho com tema próprio", () => {
  it("leva a marca e o modo do trecho, e o ref de quem usa recebe a janela", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <div data-theme="pet" data-mode="dark">
        <Dialog defaultOpen>
          <DialogContent ref={ref} title="Filtros" closeLabel="Fechar">
            Conteúdo
          </DialogContent>
        </Dialog>
      </div>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Filtros" });
    await waitFor(() => expect(dialog).toHaveAttribute("data-theme", "pet"));
    expect(dialog).toHaveAttribute("data-mode", "dark");
    expect(ref.current).toBe(dialog);
  });
});

describe("Caixa parcialmente marcada e grupo de caixas", () => {
  it("indeterminate liga e desliga o estado do próprio campo", () => {
    const ref = createRef<HTMLInputElement>();
    const { rerender } = render(<Checkbox ref={ref} label="Todos" indeterminate />);
    const box = screen.getByRole("checkbox", { name: "Todos" });
    expect(box).toBePartiallyChecked();
    expect(ref.current).toBe(box);
    rerender(<Checkbox ref={ref} label="Todos" indeterminate={false} />);
    expect(box).not.toBePartiallyChecked();
  });

  it("o grupo tem nome, ajuda e erro ligados, e desativa todas as caixas", () => {
    render(
      <CheckboxGroup
        label="Porte"
        description="Pode marcar mais de um."
        error="Escolha um."
        disabled
      >
        <Checkbox name="porte" value="p" label="Pequeno" />
        <Checkbox name="porte" value="g" label="Grande" />
      </CheckboxGroup>,
    );
    const group = screen.getByRole("group", { name: "Porte" });
    expect(group.tagName).toBe("FIELDSET");
    expect(group).toHaveAccessibleDescription(/Pode marcar mais de um\..*Escolha um\./);
    // aria-invalid não vale num grupo (ARIA 1.2): o erro chega pela descrição
    expect(group).not.toHaveAttribute("aria-invalid");
    for (const box of within(group).getAllByRole("checkbox")) expect(box).toBeDisabled();
  });
});

describe("Calendário obrigatório e no envio", () => {
  const texts = { label: "Dia da visita", navLabel: "Trocar o mês", locale: ptBR };
  const day = (n: string) => {
    const button = within(screen.getByRole("grid"))
      .getAllByRole("button")
      .find((b) => b.textContent === n);
    if (!button) throw new Error(`teste: dia ${n} não encontrado`);
    return button;
  };

  it("required: tocar de novo no dia escolhido não desmarca", () => {
    const onSelect = vi.fn();
    const chosen = new Date(2026, 10, 15);
    render(
      <Calendar {...texts} required selected={chosen} onSelect={onSelect} defaultMonth={chosen} />,
    );
    fireEvent.click(day("15"));
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(day("16"));
    expect(onSelect).toHaveBeenCalledWith(expect.any(Date));
  });

  it("sem required, tocar de novo desmarca", () => {
    const onSelect = vi.fn();
    const chosen = new Date(2026, 10, 15);
    render(<Calendar {...texts} selected={chosen} onSelect={onSelect} defaultMonth={chosen} />);
    fireEvent.click(day("15"));
    expect(onSelect).toHaveBeenCalledWith(undefined);
  });

  it("com name, o dia vai no envio no formato da data (AAAA-MM-DD)", () => {
    const chosen = new Date(2026, 10, 5);
    render(
      <form aria-label="Visita">
        <Calendar {...texts} name="visita" selected={chosen} defaultMonth={chosen} />
      </form>,
    );
    const form = screen.getByRole("form", { name: "Visita" });
    if (!(form instanceof HTMLFormElement)) throw new Error("teste: sem formulário");
    expect(new FormData(form).get("visita")).toBe("2026-11-05");
  });
});
