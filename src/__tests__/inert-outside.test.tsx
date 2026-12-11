import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Autocomplete } from "../components/autocomplete";
import { Button } from "../components/button";
import { ColorField } from "../components/color-field";
import { Dialog, DialogContent, DialogTrigger } from "../components/dialog";
import { Drawer, DrawerContent } from "../components/drawer";
import { TextField } from "../components/field";
import { InfoTip } from "../components/info-tip";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../components/menu";
import { useInertOutside } from "../lib/inert-outside";

/**
 * O RESTO DA PÁGINA INERTE SÓ QUANDO A CAMADA ESCONDE A PÁGINA
 * (lib/inert-outside.ts). O jsdom não aplica o efeito do `inert` (o clique e o
 * Tab continuam), então o teste confere o atributo: quem está dentro de um
 * `[inert]` fica sem foco e sem clique num navegador de verdade.
 *
 * O primeiro teste é o defeito de 2026-11-30: o campo do Autocomplete ficava
 * inerte depois da primeira letra, porque a marca da Base UI vale para tudo o
 * que está fora da lista, inclusive o próprio campo.
 */

// Liga o observador, como o menu do celular faz em todas as páginas do site.
function Watcher() {
  useInertOutside();
  return null;
}

// Digitar de verdade: a Base UI só abre a lista quando o evento diz que foi digitação.
async function type(field: HTMLElement, value: string) {
  await act(async () => {
    fireEvent.input(field, { target: { value }, inputType: "insertText" });
  });
}

const breeds = ["Vira-lata", "Labrador", "Poodle", "Siamês", "Persa"];

/** Janela ou gaveta controlada, aberta por um botão comum (sem aria-haspopup). */
function EditProfile({ layer }: { layer: "janela" | "gaveta" }) {
  const [open, setOpen] = useState(false);
  const body = <p>Seu nome aparece no projeto.</p>;
  return (
    <>
      <Button onClick={() => setOpen(true)}>Editar perfil</Button>
      {layer === "janela" ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent title="Editar perfil" closeLabel="Fechar">
            {body}
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent title="Editar perfil" closeLabel="Fechar">
            {body}
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}

describe("inert fora da camada", () => {
  it("o campo do Autocomplete e o resto da página continuam livres com a lista aberta", async () => {
    render(
      <>
        <Watcher />
        <Autocomplete label="Raça" options={breeds} emptyText="Nada encontrado." />
        <Button>Próximo campo</Button>
      </>,
    );
    const field = screen.getByRole("combobox", { name: "Raça" });
    const next = screen.getByRole("button", { name: "Próximo campo" });
    act(() => field.focus());
    await type(field, "la");
    await screen.findByRole("option", { name: "Labrador" });
    // a lista abriu: a Base UI já marcou o resto da página
    expect(document.querySelector("[data-base-ui-inert]")).not.toBeNull();
    expect(field.closest("[inert]")).toBeNull();
    // o foco ficou no campo: o Tab precisa continuar chegando ao que vem depois
    expect(next.closest("[inert]")).toBeNull();
    // e continua digitável
    await type(field, "lab");
    expect(field).toHaveValue("lab");
    expect(field.closest("[inert]")).toBeNull();
    // o Tab leva o foco ao botão seguinte com a lista ainda aberta: ele não pode
    // ficar inerte, senão o foco cairia no vazio
    act(() => next.focus());
    expect(next.closest("[inert]")).toBeNull();
  });

  it("com a janela aberta, o resto da página fica inerte; ao fechar, volta", async () => {
    render(
      <>
        <Watcher />
        <Button>Botão da página</Button>
        <Dialog>
          <DialogTrigger render={<Button>Abrir janela</Button>} />
          <DialogContent title="Excluir projeto" closeLabel="Fechar">
            <p>Essa ação não pode ser desfeita.</p>
          </DialogContent>
        </Dialog>
      </>,
    );
    const outside = screen.getByRole("button", { name: "Botão da página" });
    const opener = screen.getByRole("button", { name: "Abrir janela" });
    fireEvent.click(opener);
    const dialog = await screen.findByRole("dialog", { name: "Excluir projeto" });
    await waitFor(() => expect(outside.closest("[inert]")).not.toBeNull());
    // a própria janela nunca fica inerte
    expect(dialog.closest("[inert]")).toBeNull();
    // o foco no botão que abriu, com a janela aberta (o instante antes de o
    // foco entrar nela): a página continua inerte (A11Y-5)
    act(() => opener.focus());
    expect(outside.closest("[inert]")).not.toBeNull();

    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(outside.closest("[inert]")).toBeNull());
    expect(document.querySelector("[data-ds-inert]")).toBeNull();
  });

  it("Autocomplete dentro da janela: a página de trás continua inerte, a janela continua livre", async () => {
    render(
      <>
        <Watcher />
        <Button>Botão da página</Button>
        <Dialog>
          <DialogTrigger render={<Button>Abrir janela</Button>} />
          <DialogContent title="Escolher raça" closeLabel="Fechar">
            <Autocomplete label="Raça" options={breeds} emptyText="Nada encontrado." />
            <Button>Salvar</Button>
          </DialogContent>
        </Dialog>
      </>,
    );
    const outside = screen.getByRole("button", { name: "Botão da página" });
    fireEvent.click(screen.getByRole("button", { name: "Abrir janela" }));
    await screen.findByRole("dialog", { name: "Escolher raça" });
    await waitFor(() => expect(outside.closest("[inert]")).not.toBeNull());
    const field = screen.getByRole("combobox", { name: "Raça" });
    act(() => field.focus());
    await type(field, "la");
    await screen.findByRole("option", { name: "Labrador" });
    // a lista abriu dentro da janela: a página de trás não pode voltar a ser focável
    expect(outside.closest("[inert]")).not.toBeNull();
    // e a janela continua livre por dentro (o Salvar fica escondido do leitor de
    // tela pela Base UI enquanto a lista está aberta, mas o Tab ainda chega nele)
    expect(field.closest("[inert]")).toBeNull();
    const save = screen.getByText("Salvar");
    expect(save.closest("[inert]")).toBeNull();
  });

  it("com o Menu aberto, as sentinelas de foco da Base UI não ficam inertes", async () => {
    render(
      <>
        <Watcher />
        <Menu>
          <MenuTrigger render={<Button variant="secondary">Opções</Button>} />
          <MenuContent>
            <MenuItem>Editar</MenuItem>
          </MenuContent>
        </Menu>
        <Button>Depois do menu</Button>
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Opções" }));
    const item = await screen.findByRole("menuitem", { name: "Editar" });
    act(() => item.focus());
    // são elas que levam o Tab ao próximo controle; inertes, o foco sumia
    const guards = document.querySelectorAll("[data-base-ui-focus-guard]");
    expect(guards.length).toBeGreaterThan(0);
    for (const guard of guards) expect(guard.closest("[inert]")).toBeNull();
  });

  // Auditoria de 2026-12-09 (achado 5): com o seletor de cor aberto, o axe
  // contou controles da página com aria-hidden e ainda focáveis. A causa: entre
  // abrir o seletor e o foco entrar nele, o foco fica no botão da amostra, que
  // a Base UI já escondeu, e a página ficava livre. Numa aba em segundo plano,
  // esse intervalo durou até um segundo no Chromium
  it("com o seletor de cor aberto, nenhum controle escondido da página continua focável (A11Y-5)", async () => {
    render(
      <>
        <Watcher />
        <nav aria-label="Você está em">
          <a href="/">Início</a>
        </nav>
        <Button>Botão da página</Button>
        <section>
          <TextField label="Nome" />
          <ColorField locale="pt-BR" label="Cor primária" defaultValue="#6d28d9" />
          <Button>Salvar</Button>
        </section>
      </>,
    );
    const swatch = screen.getByRole("button", { name: "Escolher no seletor: Cor primária" });
    fireEvent.click(swatch);
    const picker = await screen.findByRole("dialog", { name: "Seletor de cor: Cor primária" });
    const focusable = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
    // os controles da página que o leitor de tela não vê e o Tab ainda alcança
    const exposed = () =>
      [...document.querySelectorAll<HTMLElement>(focusable)]
        .filter(
          (node) =>
            !picker.contains(node) &&
            !node.hasAttribute("data-base-ui-focus-guard") &&
            node.closest('[aria-hidden="true"]') !== null &&
            node.closest("[inert]") === null,
        )
        .map((node) => node.outerHTML.slice(0, 60));
    await waitFor(() => expect(exposed()).toEqual([]));
    // a página de fato ficou escondida: sem isso o teste passaria sem conferir nada
    const home = screen.getByRole("link", { name: "Início", hidden: true });
    expect(home.closest("[inert]")).not.toBeNull();

    // o instante entre abrir e o foco entrar no seletor: o foco no botão da
    // amostra, que fica numa área marcada pela Base UI. A página continua inerte
    expect(swatch.closest("[data-base-ui-inert]")).not.toBeNull();
    expect(swatch).toHaveAttribute("aria-expanded", "true");
    act(() => swatch.focus());
    expect(exposed()).toEqual([]);
    expect(home.closest("[inert]")).not.toBeNull();
  });

  // Revisão de acessibilidade de 2026-12-09: a regra do achado 5 olhava só o
  // gatilho do Hyperion (aria-haspopup="dialog"). Uma janela controlada, aberta
  // por um botão comum, deixava a página livre no instante antes de o foco
  // entrar nela
  it.each(["janela", "gaveta"] as const)(
    "%s controlada, aberta por um botão comum: a página fica inerte antes de o foco entrar nela",
    async (layer) => {
      render(
        <>
          <Watcher />
          <Button>Botão da página</Button>
          <EditProfile layer={layer} />
        </>,
      );
      const outside = screen.getByRole("button", { name: "Botão da página" });
      const opener = screen.getByRole("button", { name: "Editar perfil" });
      expect(opener).not.toHaveAttribute("aria-haspopup");
      fireEvent.click(opener);
      await screen.findByRole("dialog", { name: "Editar perfil" });
      await waitFor(() => expect(outside.closest("[inert]")).not.toBeNull());
      // o foco ainda no botão que abriu, numa área que a Base UI já escondeu
      act(() => opener.focus());
      expect(document.activeElement).toBe(opener);
      expect(opener.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(outside.closest("[inert]")).not.toBeNull();
    },
  );

  // A mesma revisão: o balão do InfoTip não esconde a página (não é modal),
  // mas o botão (i) também tem aria-haspopup="dialog". Com o foco nele e o
  // balão aberto, a regra antiga deixava inerte o que a página tinha de
  // decorativo (aria-hidden), sem nenhuma janela por perto
  it("com o balão do InfoTip aberto e o foco no (i), nada da página fica inerte", async () => {
    render(
      <>
        <Watcher />
        <p>
          CPF <InfoTip label="Sobre o CPF">Só os números, sem pontos.</InfoTip>
        </p>
        <span aria-hidden="true">*</span>
        <Button>Botão da página</Button>
      </>,
    );
    const info = screen.getByRole("button", { name: "Sobre o CPF" });
    fireEvent.click(info);
    await screen.findByRole("dialog", { name: "Sobre o CPF" });
    // o foco volta ao (i) com o balão aberto (Shift+Tab, ou o balão aberto
    // pelo mouse com o foco já no botão)
    act(() => info.focus());
    expect(info).toHaveAttribute("aria-expanded", "true");
    expect(document.activeElement).toBe(info);
    // a Base UI marcou a página, mas não a escondeu
    expect(document.querySelector("[data-base-ui-inert]")).not.toBeNull();
    expect(document.querySelector("[inert]")).toBeNull();
  });
});
