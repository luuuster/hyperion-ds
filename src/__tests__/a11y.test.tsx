import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "../components/button";
import { ColorField } from "../components/color-field";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "../components/dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../components/menu";
import { Tab, Tabs, TabsList, TabsPanel } from "../components/tabs";
import { ToastProvider, useToast } from "../components/toast";
import { Tooltip } from "../components/tooltip";
import { audit } from "./audit";

/**
 * ACESSIBILIDADE DOS COMPONENTES QUE ABREM POR CIMA E DAS ABAS
 * O AccessLint (WCAG 2.2, A e AA) confere o que está na tela, e os testes de
 * teclado conferem o que ele não vê: Esc fecha, o foco volta para quem abriu,
 * as setas trocam de aba e o aviso é anunciado. A auditoria de cada componente
 * fechado está em a11y-all.test.tsx.
 */

describe("Janela (Dialog)", () => {
  it("abre com nome, fecha com Esc e devolve o foco para o botão", async () => {
    render(
      <Dialog>
        <DialogTrigger render={<Button>Abrir janela</Button>} />
        <DialogContent
          title="Excluir projeto"
          description="Essa ação não pode ser desfeita."
          closeLabel="Fechar"
        >
          <DialogClose render={<Button variant="secondary">Cancelar</Button>} />
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByRole("button", { name: "Abrir janela" });
    act(() => trigger.focus());
    fireEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "Excluir projeto" });
    expect(dialog).toHaveAccessibleDescription("Essa ação não pode ser desfeita.");
    expect(audit()).toEqual([]);
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});

describe("Menu", () => {
  it("abre com itens de menu nomeados e fecha com Esc", async () => {
    render(
      <Menu>
        <MenuTrigger render={<Button variant="secondary">Opções</Button>} />
        <MenuContent>
          <MenuItem>Editar</MenuItem>
          <MenuItem>Duplicar</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: "Opções" });
    fireEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual([
      "Editar",
      "Duplicar",
    ]);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(audit()).toEqual([]);
    fireEvent.keyDown(menu, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });
});

describe("Abas (Tabs)", () => {
  it("a seta para a direita troca de aba e o painel acompanha", async () => {
    render(
      <Tabs defaultValue="uso">
        <TabsList aria-label="Seções">
          <Tab value="uso">Uso</Tab>
          <Tab value="codigo">Código</Tab>
        </TabsList>
        <TabsPanel value="uso">Como usar</TabsPanel>
        <TabsPanel value="codigo">O código</TabsPanel>
      </Tabs>,
    );
    const uso = screen.getByRole("tab", { name: "Uso" });
    expect(uso).toHaveAttribute("aria-selected", "true");
    expect(audit()).toEqual([]);
    act(() => uso.focus());
    fireEvent.keyDown(uso, { key: "ArrowRight" });
    const codigo = screen.getByRole("tab", { name: "Código" });
    await waitFor(() => expect(codigo).toHaveFocus());
    await waitFor(() => expect(codigo).toHaveAttribute("aria-selected", "true"));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("O código");
  });
});

/** Botão que dispara um aviso (fora do teste: componente não nasce dentro de função) */
function Send() {
  const toast = useToast();
  return <Button onClick={() => toast.add({ title: "Mensagem enviada" })}>Enviar</Button>;
}

describe("Aviso (Toast)", () => {
  it("o aviso aparece numa área com nome e tem botão de fechar nomeado", async () => {
    render(
      <ToastProvider closeLabel="Fechar aviso" regionLabel="Avisos">
        <Send />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByText("Mensagem enviada")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Avisos (F6)" })).toHaveAttribute(
      "aria-live",
      "polite",
    );
    // o botão de fechar só fica escondido do leitor de tela enquanto a pilha de
    // avisos está fechada; com o foco nele, ele aparece com nome
    const close = screen.getByLabelText("Fechar aviso");
    act(() => close.focus());
    await waitFor(() => expect(screen.getByRole("button", { name: "Fechar aviso" })).toHaveFocus());
    expect(audit()).toEqual([]);
  });
});

describe("Dica (Tooltip)", () => {
  it("o elemento continua com o próprio nome e a página passa no AccessLint", () => {
    render(
      <Tooltip content="Copiar o e-mail">
        <Button aria-label="Copiar">c</Button>
      </Tooltip>,
    );
    expect(screen.getByRole("button", { name: "Copiar" })).toBeInTheDocument();
    expect(audit()).toEqual([]);
  });
});

describe("Campo de cor (ColorField)", () => {
  it("fechado e com o seletor aberto, sem violações; Esc devolve o foco", async () => {
    render(
      <ColorField
        locale="pt-BR"
        label="Cor da marca"
        defaultValue="#7C3AED"
        description="Cole o código."
      />,
    );
    expect(audit()).toEqual([]);
    const trigger = screen.getByRole("button", { name: "Escolher no seletor: Cor da marca" });
    fireEvent.click(trigger);
    const picker = await screen.findByRole("dialog", { name: "Seletor de cor: Cor da marca" });
    expect(audit()).toEqual([]);
    fireEvent.keyDown(picker, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
