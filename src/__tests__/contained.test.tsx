import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { type ReactNode, type RefObject, useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Autocomplete } from "../components/autocomplete.tsx";
import { Button } from "../components/button.tsx";
import { ColorField } from "../components/color-field.tsx";
import { DeviceFrame } from "../components/device-frame.tsx";
import { Dialog, DialogContent, DialogTrigger } from "../components/dialog.tsx";
import { dialogVariants, overlayBackdropVariants } from "../components/dialog-styles.ts";
import { Drawer, DrawerContent, DrawerTrigger } from "../components/drawer.tsx";
import { drawerVariants } from "../components/drawer-styles.ts";
import { InfoTip } from "../components/info-tip.tsx";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../components/menu.tsx";
import { overlayCollisionPadding, useAreaCollisionPadding } from "../components/overlay-parts.tsx";
import { Select } from "../components/select.tsx";
import { Tooltip } from "../components/tooltip.tsx";

/*
 * O QUE ABRE DENTRO DE UMA ÁREA (container), como a tela de um celular
 * desenhada na página (2026-12-02: o Dia 5 do 365 dias de interface montava
 * o menu, a folha e a barra de status por fora do Hyperion). E a barra de
 * status da moldura: os ganchos, a altura do token e o tom das figuras.
 * Desde 2026-12-09, também a lista do Select e a do Autocomplete, a dica
 * (Tooltip) e o seletor do ColorField.
 */

/** Uma "tela de celular": a área onde as camadas abrem. */
function Screen({ children }: { children: (area: RefObject<HTMLDivElement | null>) => ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  return (
    <div ref={area} data-testid="tela" className="relative overflow-hidden">
      {children(area)}
    </div>
  );
}

/** Um ícone que se segura, como na tela de início do celular: abre o menu sem MenuTrigger. */
function HeldIcon() {
  const icon = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <Screen>
      {(area) => (
        <>
          <button ref={icon} type="button" onClick={() => setOpen(true)}>
            Ícone
          </button>
          <Menu open={open} onOpenChange={setOpen}>
            <MenuContent anchor={icon} container={area} finalFocus={icon}>
              <MenuItem>Trocar o ícone</MenuItem>
            </MenuContent>
          </Menu>
        </>
      )}
    </Screen>
  );
}

/** Uma janela de confirmação, dentro da área ou na página inteira. */
function AreaDialog({ inArea }: { inArea: boolean }) {
  return (
    <Screen>
      {(area) => (
        <Dialog>
          <DialogTrigger render={<Button>Excluir</Button>} />
          <DialogContent
            title="Excluir o cartão?"
            closeLabel="Fechar"
            container={inArea ? area : undefined}
          >
            <p>O cartão sai da carteira.</p>
          </DialogContent>
        </Dialog>
      )}
    </Screen>
  );
}

describe("Menu com container e anchor", () => {
  it("com container, o menu abre dentro da área, e não no fim da página", async () => {
    render(
      <Screen>
        {(area) => (
          <Menu>
            <MenuTrigger render={<Button variant="secondary">Opções</Button>} />
            <MenuContent container={area}>
              <MenuItem>Duplicar</MenuItem>
            </MenuContent>
          </Menu>
        )}
      </Screen>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Opções" }));
    const menu = await screen.findByRole("menu");
    expect(screen.getByTestId("tela")).toContainElement(menu);
  });

  it("sem container, continua abrindo no fim da página", async () => {
    render(
      <Screen>
        {() => (
          <Menu>
            <MenuTrigger render={<Button variant="secondary">Opções</Button>} />
            <MenuContent>
              <MenuItem>Duplicar</MenuItem>
            </MenuContent>
          </Menu>
        )}
      </Screen>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Opções" }));
    const menu = await screen.findByRole("menu");
    expect(screen.getByTestId("tela")).not.toContainElement(menu);
  });

  it("o menu se posiciona pelo anchor, e não pelo MenuTrigger", async () => {
    // uma função espiã: a Base UI chama o anchor para saber de onde o menu sai.
    // Se o MenuContent deixasse de passar o anchor ao Positioner, ela não seria chamada
    const row = document.createElement("div");
    document.body.append(row);
    const anchor = vi.fn(() => row);
    render(
      <Menu defaultOpen>
        <MenuTrigger render={<Button variant="secondary">Opções</Button>} />
        <MenuContent anchor={anchor}>
          <MenuItem>Duplicar</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await screen.findByRole("menu");
    await waitFor(() => expect(anchor).toHaveBeenCalled());
    row.remove();
  });

  it("com anchor e sem MenuTrigger, abre a partir de outro elemento e o Esc devolve o foco a ele", async () => {
    render(<HeldIcon />);
    const icon = screen.getByRole("button", { name: "Ícone" });
    act(() => icon.focus());
    fireEvent.click(icon);
    const menu = await screen.findByRole("menu");
    expect(screen.getByTestId("tela")).toContainElement(menu);
    const item = within(menu).getByRole("menuitem", { name: "Trocar o ícone" });
    act(() => item.focus());
    fireEvent.keyDown(item, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(icon).toHaveFocus());
  });
});

describe("Dialog com container", () => {
  it("a janela e o fundo escuro ficam dentro da área, medidos por ela (absolute)", async () => {
    render(<AreaDialog inArea />);
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    const dialog = await screen.findByRole("dialog", { name: "Excluir o cartão?" });
    const area = screen.getByTestId("tela");
    expect(area).toContainElement(dialog);
    expect(dialog).toHaveClass("absolute", "w-[calc(100%-var(--ds-overlay-inset)*2)]", "p-6");
    // a folga de dentro não cresce com a janela do navegador (sm:), que não é a área
    // um de cada vez: com duas classes, o not passaria faltando só uma
    expect(dialog).not.toHaveClass("fixed");
    expect(dialog).not.toHaveClass("sm:p-8");
    const backdrop = area.querySelector(".bg-scrim");
    expect(backdrop).toHaveClass("absolute", "inset-0");
    expect(backdrop).not.toHaveClass("fixed");
  });

  it("sem container, cobre a página inteira (fixed), como sempre", async () => {
    render(<AreaDialog inArea={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    const dialog = await screen.findByRole("dialog", { name: "Excluir o cartão?" });
    expect(screen.getByTestId("tela")).not.toContainElement(dialog);
    expect(dialog).toHaveClass("fixed", "w-[calc(100vw-var(--ds-overlay-inset)*2)]", "sm:p-8");
    expect(document.querySelector(".bg-scrim")).toHaveClass("fixed");
  });
});

describe("receitas para montar direto com a Base UI", () => {
  it("dialogVariants sem contained dá só a largura, como antes; com ele, o lugar na tela ou na área", () => {
    expect(dialogVariants({ size: "sm" })).toBe("max-w-(--ds-dialog-width-sm)");
    const page = dialogVariants({ contained: false }).split(" ");
    expect(page).toEqual(
      expect.arrayContaining(["fixed", "w-[calc(100vw-var(--ds-overlay-inset)*2)]", "sm:p-8"]),
    );
    const area = dialogVariants({ contained: true }).split(" ");
    expect(area).toEqual(
      expect.arrayContaining(["absolute", "w-[calc(100%-var(--ds-overlay-inset)*2)]", "p-6"]),
    );
    expect(area).not.toContain("sm:p-8");
  });

  it("overlayBackdropVariants cobre a tela (fixed) ou só a área (absolute)", () => {
    expect(overlayBackdropVariants().split(" ")).toEqual(
      expect.arrayContaining(["fixed", "inset-0", "bg-scrim"]),
    );
    const area = overlayBackdropVariants({ contained: true }).split(" ");
    expect(area).toContain("absolute");
    expect(area).not.toContain("fixed");
  });
});

describe("Drawer com container", () => {
  it('a folha de baixo (side="bottom") sobe dentro da área e deixa a faixa de cima à vista', async () => {
    render(
      <Screen>
        {(area) => (
          <Drawer>
            <DrawerTrigger render={<Button>Parcelas</Button>} />
            <DrawerContent
              title="Em quantas vezes?"
              closeLabel="Fechar"
              side="bottom"
              container={area}
            >
              <p>Escolha as parcelas.</p>
            </DrawerContent>
          </Drawer>
        )}
      </Screen>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Parcelas" }));
    const sheet = await screen.findByRole("dialog", { name: "Em quantas vezes?" });
    const area = screen.getByTestId("tela");
    expect(area).toContainElement(sheet);
    expect(sheet).toHaveClass(
      "absolute",
      "bottom-0",
      "max-h-[min(calc(100%-var(--ds-drawer-gap)),calc(100dvh-var(--ds-drawer-gap)))]",
    );
    expect(sheet).not.toHaveClass("fixed");
    expect(sheet).not.toHaveClass("max-h-(--ds-drawer-max-height)");
    expect(area.querySelector(".bg-scrim")).toHaveClass("absolute");
    // cabeçalho, corpo e rodapé com a folga menor: o sm: olha a janela, não a área
    expect(sheet.querySelector(".sm\\:px-8")).toBeNull();
    expect(sheet.querySelector("[data-drawer-body]")).toHaveClass("px-6");
  });

  it("drawerVariants mede pela tela na página e pela área com contained", () => {
    const page = drawerVariants({ side: "right" }).split(" ");
    expect(page).toEqual(
      expect.arrayContaining(["fixed", "h-dvh", "w-[calc(100vw-var(--ds-drawer-gap))]"]),
    );
    const inArea = drawerVariants({ side: "right", contained: true }).split(" ");
    expect(inArea).toEqual(
      expect.arrayContaining(["absolute", "w-[calc(100%-var(--ds-drawer-gap))]"]),
    );
    expect(inArea).not.toContain("h-dvh");
    expect(inArea).not.toContain("fixed");
    const full = drawerVariants({ side: "left", size: "full", contained: true }).split(" ");
    expect(full).toContain("w-full");
    expect(full).not.toContain("w-screen");
    const bottom = drawerVariants({ side: "bottom" }).split(" ");
    expect(bottom).toContain("max-h-(--ds-drawer-max-height)");
  });
});

/** O Select, com a lista dentro da área ou na página inteira. */
function AreaSelect({ inArea }: { inArea: boolean }) {
  return (
    <Screen>
      {(area) => (
        <Select
          label="Pagamento"
          options={[
            { value: "pix", label: "Pix" },
            { value: "cartao", label: "Cartão de crédito" },
          ]}
          container={inArea ? area : undefined}
        />
      )}
    </Screen>
  );
}

/** O Autocomplete, com a lista dentro da área ou na página inteira. */
function AreaAutocomplete({ inArea }: { inArea: boolean }) {
  return (
    <Screen>
      {(area) => (
        <Autocomplete
          label="Raça"
          options={["Vira-lata", "Labrador", "Persa"]}
          emptyText="Nada encontrado."
          container={inArea ? area : undefined}
        />
      )}
    </Screen>
  );
}

/** A dica, aberta por fora (open), dentro da área ou na página inteira. */
function AreaTooltip({ open, inArea }: { open: boolean; inArea: boolean }) {
  return (
    <Screen>
      {(area) => (
        <Tooltip content="Copiar o link" open={open} container={inArea ? area : undefined}>
          <Button aria-label="Copiar o link">c</Button>
        </Tooltip>
      )}
    </Screen>
  );
}

/** O campo de cor, com o seletor dentro da área ou na página inteira. */
function AreaColorField({ inArea }: { inArea: boolean }) {
  return (
    <Screen>
      {(area) => (
        <ColorField
          locale="pt-BR"
          label="Cor primária"
          defaultValue="#99006E"
          container={inArea ? area : undefined}
        />
      )}
    </Screen>
  );
}

/** O Select de pagamento direto na página, numa janela (Dialog) ou numa gaveta (Drawer). */
function PaymentIn({ layer }: { layer: "na página" | "num Dialog" | "num Drawer" }) {
  const field = (
    <Select
      label="Pagamento"
      options={[
        { value: "pix", label: "Pix" },
        { value: "cartao", label: "Cartão de crédito" },
      ]}
    />
  );
  if (layer === "num Dialog") {
    return (
      <Dialog>
        <DialogTrigger render={<Button>Pagar</Button>} />
        <DialogContent title="Pagar o pedido" closeLabel="Fechar">
          {field}
        </DialogContent>
      </Dialog>
    );
  }
  if (layer === "num Drawer") {
    return (
      <Drawer>
        <DrawerTrigger render={<Button>Pagar</Button>} />
        <DrawerContent title="Pagar o pedido" closeLabel="Fechar">
          {field}
        </DrawerContent>
      </Drawer>
    );
  }
  return field;
}

// Digitar de verdade: a Base UI só abre a lista quando o evento diz que foi
// digitação (inputType), e não preenchimento automático do navegador.
async function typeInto(field: HTMLElement, value: string) {
  await act(async () => {
    fireEvent.input(field, { target: { value }, inputType: "insertText" });
  });
}

describe("Select com container", () => {
  it("com container, a lista abre dentro da área e não passa da largura que sobra nela", async () => {
    render(<AreaSelect inArea />);
    fireEvent.click(screen.getByRole("combobox", { name: /Pagamento/ }));
    const option = await screen.findByRole("option", { name: "Pix" });
    const area = screen.getByTestId("tela");
    expect(area).toContainElement(option);
    // a janela da lista (popupVariants), e não só a opção
    const popup = option.closest<HTMLElement>(".rounded-popover");
    expect(area).toContainElement(popup);
    expect(popup).toHaveClass(
      "max-w-(--available-width)",
      "min-w-[min(var(--anchor-width),var(--available-width))]",
    );
    expect(popup).not.toHaveClass("min-w-(--anchor-width)");
  });

  it("sem container, abre no fim da página e também não passa da largura que sobra na janela", async () => {
    render(<AreaSelect inArea={false} />);
    fireEvent.click(screen.getByRole("combobox", { name: /Pagamento/ }));
    const option = await screen.findByRole("option", { name: "Pix" });
    expect(screen.getByTestId("tela")).not.toContainElement(option);
    // numa janela estreita (320 px, zoom de 400%), a opção comprida quebra a
    // linha em vez de passar da borda (WCAG 1.4.10): antes, só numa área
    const popup = option.closest<HTMLElement>(".rounded-popover");
    expect(popup).toHaveClass(
      "max-w-(--available-width)",
      "min-w-[min(var(--anchor-width),var(--available-width))]",
    );
    expect(popup).not.toHaveClass("min-w-(--anchor-width)");
  });
});

describe("Autocomplete com container", () => {
  it("com container, a lista de sugestões abre dentro da área", async () => {
    render(<AreaAutocomplete inArea />);
    await typeInto(screen.getByRole("combobox", { name: "Raça" }), "pe");
    const option = await screen.findByRole("option", { name: "Persa" });
    expect(screen.getByTestId("tela")).toContainElement(option);
  });

  it("sem container, continua abrindo no fim da página", async () => {
    render(<AreaAutocomplete inArea={false} />);
    await typeInto(screen.getByRole("combobox", { name: "Raça" }), "pe");
    const option = await screen.findByRole("option", { name: "Persa" });
    expect(screen.getByTestId("tela")).not.toContainElement(option);
  });
});

// Numa janela de 320 x 256 (zoom de 400%), com o controle perto da borda, o
// menu ficava com 20 px e o item focado sumia no corte (auditoria de
// acessibilidade de 2026-12-09, WCAG 1.4.10, 2.5.8 e 2.4.11)
describe("O piso de altura das listas (A11Y-4)", () => {
  const floor =
    "max-h-[min(var(--ds-list-max-height),max(var(--available-height),calc(var(--ds-target-min)+--spacing(4))))]";

  it("Menu, Select e Autocomplete nunca ficam mais baixos que um item e um respiro", async () => {
    const menu = render(
      <Menu defaultOpen>
        <MenuTrigger render={<Button variant="secondary">Opções</Button>} />
        <MenuContent>
          <MenuItem>Editar</MenuItem>
        </MenuContent>
      </Menu>,
    );
    expect(await screen.findByRole("menu")).toHaveClass(floor, "overflow-y-auto");
    menu.unmount();

    const select = render(<AreaSelect inArea={false} />);
    fireEvent.click(screen.getByRole("combobox", { name: /Pagamento/ }));
    const option = await screen.findByRole("option", { name: "Pix" });
    expect(option.closest(".overflow-y-auto")).toHaveClass(floor);
    select.unmount();

    render(<AreaAutocomplete inArea={false} />);
    await typeInto(screen.getByRole("combobox", { name: "Raça" }), "pe");
    const suggestion = await screen.findByRole("option", { name: "Persa" });
    expect(suggestion.closest(".overflow-y-auto")).toHaveClass(floor);
  });
});

describe("Tooltip com container", () => {
  it("com container, a dica abre dentro da área e não passa da largura que sobra nela", async () => {
    // começa fechada: a Base UI lê o ref da área uma vez, quando o portal
    // monta, e na primeira montagem o ref da área ainda está vazio
    const { rerender } = render(<AreaTooltip open={false} inArea />);
    rerender(<AreaTooltip open inArea />);
    // o texto igual ao nome do botão não se repete: ele só existe no balão
    const tip = await screen.findByText("Copiar o link");
    expect(screen.getByTestId("tela")).toContainElement(tip);
    expect(tip).toHaveClass("max-w-[min(var(--ds-tooltip-width),var(--available-width))]");
    expect(tip).not.toHaveClass("max-w-(--ds-tooltip-width)");
  });

  it("sem container, abre no fim da página e também não passa da largura que sobra na janela", async () => {
    render(<AreaTooltip open inArea={false} />);
    const tip = await screen.findByText("Copiar o link");
    expect(screen.getByTestId("tela")).not.toContainElement(tip);
    expect(tip).toHaveClass("max-w-[min(var(--ds-tooltip-width),var(--available-width))]");
    expect(tip).not.toHaveClass("max-w-(--ds-tooltip-width)");
  });

  it("o balão do InfoTip, na página, também não passa da largura que sobra na janela", async () => {
    render(
      <InfoTip label="Sobre o prazo" defaultOpen>
        O prazo conta a partir do pagamento.
      </InfoTip>,
    );
    const tip = await screen.findByRole("dialog", { name: "Sobre o prazo" });
    expect(tip).toHaveClass("max-w-[min(var(--ds-info-tip-width),var(--available-width))]");
    expect(tip).not.toHaveClass("max-w-(--ds-info-tip-width)");
  });

  it("a dica e o balão do InfoTip usam a sombra das camadas (token overlay-shadow)", async () => {
    render(
      <>
        <AreaTooltip open inArea={false} />
        <InfoTip label="Sobre o prazo" defaultOpen>
          O prazo conta a partir do pagamento.
        </InfoTip>
      </>,
    );
    const balloons = [
      await screen.findByText("Copiar o link"),
      await screen.findByRole("dialog", { name: "Sobre o prazo" }),
    ];
    for (const balloon of balloons) {
      expect(balloon).toHaveClass("shadow-overlay");
      expect(balloon).not.toHaveClass("shadow-md");
    }
  });
});

describe("ColorField com container", () => {
  // até o espaço que sobra, nunca menos que uma área de toque e um respiro
  const pickerMaxHeight =
    "max-h-[max(var(--available-height),calc(var(--ds-target-min)+--spacing(4)))]";

  it("com container, o seletor abre dentro da área e rola por dentro se ela for baixa", async () => {
    render(<AreaColorField inArea />);
    // a propriedade é do seletor: não vira atributo do campo de digitar (conferido
    // antes de abrir, porque o seletor aberto esconde o resto da área)
    expect(screen.getByRole("textbox", { name: "Cor primária" })).not.toHaveAttribute("container");
    fireEvent.click(screen.getByRole("button", { name: "Escolher no seletor: Cor primária" }));
    const picker = await screen.findByRole("dialog", { name: "Seletor de cor: Cor primária" });
    expect(screen.getByTestId("tela")).toContainElement(picker);
    // com piso: sem espaço nenhum, a altura da Base UI é negativa e não vale
    expect(picker).toHaveClass(pickerMaxHeight, "overflow-y-auto");
    expect(picker).toHaveAttribute("data-lenis-prevent");
  });

  it("sem container, abre no fim da página e também rola por dentro numa janela baixa (A11Y-1)", async () => {
    render(<AreaColorField inArea={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Escolher no seletor: Cor primária" }));
    const picker = await screen.findByRole("dialog", { name: "Seletor de cor: Cor primária" });
    expect(screen.getByTestId("tela")).not.toContainElement(picker);
    // em 320 x 256 (zoom de 400%), ele abria com 410 px e metade fora da tela
    expect(picker).toHaveClass(pickerMaxHeight, "overflow-y-auto");
    expect(picker).toHaveAttribute("data-lenis-prevent");
  });
});

// Antes da primeira posição, a Base UI calculava o lugar a partir da página, e
// a lista do Select e o seletor do ColorField faziam a página pular ao abrir
// numa área (achado no Chrome em 2026-12-09). A camada do Portal é a
// referência da posição desde o primeiro quadro.
describe("A camada dentro da área (container)", () => {
  const layerClasses = [
    "absolute",
    "inset-0",
    "z-overlay",
    "contain-layout",
    "pointer-events-none",
  ];
  // o filho direto da área que guarda o que flutua (o elemento do Portal)
  const layerOf = (el: HTMLElement) => {
    const area = screen.getByTestId("tela");
    let node: HTMLElement | null = el;
    while (node && node.parentElement !== area) node = node.parentElement;
    return node;
  };

  it("Select, ColorField, Tooltip e InfoTip abrem numa camada que cobre a área e deixa o clique passar", async () => {
    const select = render(<AreaSelect inArea />);
    fireEvent.click(screen.getByRole("combobox", { name: /Pagamento/ }));
    const option = await screen.findByRole("option", { name: "Pix" });
    expect(layerOf(option)).toHaveClass(...layerClasses);
    // o que flutua volta a receber o clique
    expect(option.closest(".pointer-events-auto")).not.toBeNull();
    select.unmount();

    const color = render(<AreaColorField inArea />);
    fireEvent.click(screen.getByRole("button", { name: "Escolher no seletor: Cor primária" }));
    const picker = await screen.findByRole("dialog", { name: "Seletor de cor: Cor primária" });
    expect(layerOf(picker)).toHaveClass(...layerClasses);
    color.unmount();

    const { rerender, unmount } = render(<AreaTooltip open={false} inArea />);
    rerender(<AreaTooltip open inArea />);
    const tip = await screen.findByText("Copiar o link");
    expect(layerOf(tip)).toHaveClass(...layerClasses);
    unmount();

    // o InfoTip, que ficou de fora até a revisão de 2026-12-09 (começa
    // fechado, como a dica, para o ref da área já existir ao abrir)
    const areaInfoTip = (open: boolean) => (
      <Screen>
        {(area) => (
          <InfoTip label="Sobre o CPF" container={area} open={open}>
            Pedimos o CPF para emitir a nota.
          </InfoTip>
        )}
      </Screen>
    );
    const infoTip = render(areaInfoTip(false));
    infoTip.rerender(areaInfoTip(true));
    // o balão (o texto aparece também na descrição escondida do botão)
    const info = await screen.findByRole("dialog", { name: "Sobre o CPF" });
    expect(info).toHaveTextContent("Pedimos o CPF para emitir a nota.");
    expect(layerOf(info)).toHaveClass(...layerClasses);
    expect(info.closest(".pointer-events-auto")).not.toBeNull();
    expect(info).toHaveClass("max-w-[min(var(--ds-info-tip-width),var(--available-width))]");
  });

  it("sem container, o Portal não ganha a camada", async () => {
    render(<AreaSelect inArea={false} />);
    fireEvent.click(screen.getByRole("combobox", { name: /Pagamento/ }));
    await screen.findByRole("option", { name: "Pix" });
    expect(document.querySelector(".contain-layout")).toBeNull();
    expect(document.querySelector(".pointer-events-auto")).toBeNull();
  });
});

// Numa área, o que flutua fica no nível dela, por baixo do cabeçalho fixo da
// página: a borda de cima passa a ser o fim do cabeçalho (scroll-padding-top
// do <html>). Auditoria de acessibilidade de 2026-12-09 (WCAG 2.4.11).
describe("A folga até a borda numa área (useAreaCollisionPadding)", () => {
  const inset = overlayCollisionPadding;

  it("sem container, é a folga de sempre e não pede ref", () => {
    const { result } = renderHook(() => useAreaCollisionPadding(undefined));
    expect(result.current.collisionPadding).toBe(inset);
    expect(result.current.positionerRef).toBeUndefined();
  });

  it("com container, desconta o cabeçalho que cobre a área e acompanha a rolagem", () => {
    const area = document.createElement("div");
    const node = document.createElement("div");
    // aberto: a Base UI marca o Positioner
    node.setAttribute("data-open", "");
    area.append(node);
    document.body.append(area);
    let areaTop = 40;
    vi.spyOn(area, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, areaTop, 390, 600),
    );
    // o jsdom não calcula CSS: o cabeçalho tem 120 px e só a tela corta o conteúdo
    const style = vi.spyOn(window, "getComputedStyle").mockImplementation(
      (el) =>
        ({
          overflowY: el === area ? "hidden" : "visible",
          scrollPaddingTop: el === document.documentElement ? "120px" : "auto",
        }) as unknown as CSSStyleDeclaration,
    );
    try {
      const { result } = renderHook(() => useAreaCollisionPadding({ current: area }));
      let cleanup: (() => void) | undefined;
      act(() => {
        const out = result.current.positionerRef?.(node);
        cleanup = typeof out === "function" ? out : undefined;
      });
      // o cabeçalho cobre 80 px do topo da área
      expect(result.current.collisionPadding).toEqual({
        top: 80 + inset,
        right: inset,
        bottom: inset,
        left: inset,
      });

      areaTop = 200;
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
      expect(result.current.collisionPadding).toEqual({
        top: inset,
        right: inset,
        bottom: inset,
        left: inset,
      });

      // fechado, para de ouvir a rolagem
      cleanup?.();
      areaTop = 0;
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
      expect(result.current.collisionPadding).toMatchObject({ top: inset });
    } finally {
      // o getComputedStyle falso não pode vazar para os testes seguintes
      style.mockRestore();
      area.remove();
    }
  });

  it("desconta embaixo o que a página deixa fixo no pé (scroll-padding-bottom); fechado, mede só ao montar", async () => {
    const area = document.createElement("div");
    const node = document.createElement("div");
    area.append(node);
    document.body.append(area);
    // a área passa do pé da janela (768 px); o botão flutuante ocupa os 96 px de baixo
    vi.spyOn(area, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, 40, 390, 1000));
    let footer = "96px";
    const style = vi.spyOn(window, "getComputedStyle").mockImplementation(
      (el) =>
        ({
          overflowY: el === area ? "hidden" : "visible",
          scrollPaddingBottom: el === document.documentElement ? footer : "auto",
        }) as unknown as CSSStyleDeclaration,
    );
    try {
      const { result } = renderHook(() => useAreaCollisionPadding({ current: area }));
      let stop: (() => void) | undefined;
      act(() => {
        const out = result.current.positionerRef?.(node);
        stop = typeof out === "function" ? out : undefined;
      });
      // uma medida ao montar, para a primeira posição já sair sem o botão
      expect(result.current.collisionPadding).toEqual({
        top: inset,
        right: inset,
        bottom: 96 + inset,
        left: inset,
      });
      // fechado (o Select fica montado assim), não acompanha a rolagem
      footer = "0px";
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
      expect(result.current.collisionPadding).toMatchObject({ bottom: 96 + inset });
      // aberto, sim
      node.setAttribute("data-open", "");
      await waitFor(() => expect(result.current.collisionPadding).toMatchObject({ bottom: inset }));
      stop?.();
    } finally {
      style.mockRestore();
      area.remove();
    }
  });

  // O gancho só vale se o componente passa o ref ao Positioner: aberto numa
  // área, ele ouve a rolagem; fechado (desmontado), para de ouvir.
  const opened: [string, () => Promise<unknown>][] = [
    [
      "Select",
      async () => {
        render(<AreaSelect inArea />);
        fireEvent.click(screen.getByRole("combobox", { name: /Pagamento/ }));
        return screen.findByRole("option", { name: "Pix" });
      },
    ],
    [
      "Autocomplete",
      async () => {
        render(<AreaAutocomplete inArea />);
        await typeInto(screen.getByRole("combobox", { name: "Raça" }), "pe");
        return screen.findByRole("option", { name: "Persa" });
      },
    ],
    [
      "ColorField",
      async () => {
        render(<AreaColorField inArea />);
        fireEvent.click(screen.getByRole("button", { name: "Escolher no seletor: Cor primária" }));
        return screen.findByRole("dialog", { name: "Seletor de cor: Cor primária" });
      },
    ],
    [
      "Tooltip",
      async () => {
        // começa fechada, como no teste da dica acima (o ref da área)
        const { rerender } = render(<AreaTooltip open={false} inArea />);
        rerender(<AreaTooltip open inArea />);
        return screen.findByText("Copiar o link");
      },
    ],
  ];

  // A moldura vai de -300 a 200 px na janela (768 px), e o cabeçalho cobre até
  // 120 px. O controle, logo abaixo do cabeçalho (130 a 170), fica a 30 px do
  // fim da moldura: não sobra espaço nem em cima nem embaixo.
  const frame = { top: -300, bottom: 200 };
  const cramped = new DOMRect(0, 130, 200, 40);
  const real = window.getComputedStyle.bind(window);
  /**
   * O CSS que o jsdom não calcula: o cabeçalho, o que é fixo no pé (`footer`,
   * como o botão flutuante do celular) e o corte da moldura.
   */
  function fakeStyle(isArea: (el: Element) => boolean, header = "120px", footer = "auto") {
    return vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
      const style = real(el, pseudo);
      const page = el === document.documentElement;
      return new Proxy(style, {
        get(target, key) {
          if (key === "overflowY" && isArea(el)) return "hidden";
          if (key === "scrollPaddingTop" && page) return header;
          if (key === "scrollPaddingBottom" && page) return footer;
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    });
  }

  /** A rolagem da página: o jsdom não rola, e o teste só confere o pedido. */
  function fakeScroll() {
    return vi.spyOn(window, "scrollBy").mockImplementation((() => {}) as typeof window.scrollBy);
  }

  /** Uma medida da janela que o jsdom não muda, escrita à mão e desfeita no fim. */
  function windowValue(name: "scrollY" | "innerHeight") {
    const original = Object.getOwnPropertyDescriptor(window, name);
    return {
      set: (value: number) => Object.defineProperty(window, name, { value, configurable: true }),
      restore() {
        if (original) Object.defineProperty(window, name, original);
        else Reflect.deleteProperty(window, name);
      },
    };
  }

  // Com o controle espremido (130 a 170), o meio do pedaço livre da janela
  // (120 a 768) fica 294 px abaixo, e o pé, 598 px
  const toCenter = { top: -294, behavior: "instant" };
  const toEnd = { top: -598, behavior: "instant" };

  it("o painel, ao abrir espremido, rola o controle até o meio da janela; com espaço, não rola", async () => {
    const area = document.createElement("div");
    const node = document.createElement("div");
    const popup = document.createElement("div");
    const control = document.createElement("button");
    // com a armadilha de foco, a Base UI põe uma guarda de foco antes do painel
    node.append(document.createElement("span"), popup);
    area.append(control, node);
    document.body.append(area);
    let areaBox = new DOMRect(0, frame.top, 390, frame.bottom - frame.top);
    let controlBox = cramped;
    vi.spyOn(area, "getBoundingClientRect").mockImplementation(() => areaBox);
    vi.spyOn(control, "getBoundingClientRect").mockImplementation(() => controlBox);
    // o painel tem 250 px: cabe com o controle no meio da janela
    Object.defineProperty(popup, "scrollHeight", { value: 250 });
    const scroll = fakeScroll();
    const style = fakeStyle((el) => el === area);
    try {
      const { result } = renderHook(() =>
        useAreaCollisionPadding({ current: area }, { current: control }),
      );
      let stop: (() => void) | undefined;
      // montado fechado (o Select fica assim depois do primeiro foco): não rola
      act(() => {
        const out = result.current.positionerRef?.(node);
        stop = typeof out === "function" ? out : undefined;
      });
      expect(scroll).not.toHaveBeenCalled();

      // abre: rola, sem animação, até o controle ficar no meio
      node.setAttribute("data-open", "");
      await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1));
      expect(scroll).toHaveBeenCalledWith(toCenter);

      // fecha (o aviso de mudança chega antes de abrir de novo) e abre, agora
      // com a moldura inteira à vista: não rola
      await act(async () => {
        node.removeAttribute("data-open");
      });
      areaBox = new DOMRect(0, frame.top, 390, 1200);
      controlBox = new DOMRect(0, 400, 200, 40);
      await act(async () => {
        node.setAttribute("data-open", "");
      });
      expect(scroll).toHaveBeenCalledTimes(1);
      stop?.();
    } finally {
      scroll.mockRestore();
      style.mockRestore();
      area.remove();
    }
  });

  /**
   * Um painel de 250 px numa moldura que vai de -300 a 200 px, com o
   * controle espremido, ligado ao gancho mas ainda fechado. O controle vem
   * num ref, como o box do ColorField.
   */
  function crampedPanel() {
    const area = document.createElement("div");
    const node = document.createElement("div");
    const popup = document.createElement("div");
    const control = document.createElement("button");
    node.append(popup);
    area.append(control, node);
    document.body.append(area);
    vi.spyOn(area, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, frame.top, 390, frame.bottom - frame.top),
    );
    vi.spyOn(control, "getBoundingClientRect").mockImplementation(() => cramped);
    Object.defineProperty(popup, "scrollHeight", { value: 250 });
    const scroll = fakeScroll();
    const style = fakeStyle((el) => el === area);
    // a área e o controle são refs, os mesmos em todo desenho
    const areaRef = { current: area };
    const controlRef: { current: Element | null } = { current: control };
    const hook = renderHook(() => useAreaCollisionPadding(areaRef, controlRef));
    let stop: (() => void) | undefined;
    act(() => {
      const out = hook.result.current.positionerRef?.(node);
      stop = typeof out === "function" ? out : undefined;
    });
    return {
      node,
      area,
      scroll,
      controlRef,
      /** Desenha de novo e devolve se o ref do Positioner mudou (o React o ligaria de novo). */
      rerender() {
        const before = hook.result.current.positionerRef;
        hook.rerender();
        return hook.result.current.positionerRef !== before;
      },
      close() {
        stop?.();
        hook.unmount();
        scroll.mockRestore();
        style.mockRestore();
        area.remove();
      },
    };
  }

  it("aberto com o botão do mouse apertado, só rola depois de soltar, e só se seguiu aberto", async () => {
    const panel = crampedPanel();
    try {
      // o Select e o Menu abrem no apertar: rolar ali tirava o botão de baixo
      // do ponteiro, e soltar noutro lugar fechava o painel
      fireEvent.pointerDown(document.body);
      await act(async () => {
        panel.node.setAttribute("data-open", "");
      });
      expect(panel.scroll).not.toHaveBeenCalled();
      fireEvent.pointerUp(document.body);
      await waitFor(() => expect(panel.scroll).toHaveBeenCalledTimes(1));
      expect(panel.scroll).toHaveBeenCalledWith(toCenter);

      // fechou ao soltar (a Base UI fecha quando se solta fora): não rola
      await act(async () => {
        panel.node.removeAttribute("data-open");
      });
      fireEvent.pointerDown(document.body);
      await act(async () => {
        panel.node.setAttribute("data-open", "");
      });
      fireEvent.pointerUp(document.body);
      panel.node.removeAttribute("data-open");
      await act(() => new Promise((done) => setTimeout(done, 20)));
      expect(panel.scroll).toHaveBeenCalledTimes(1);
    } finally {
      panel.close();
    }
  });

  it("com o botão apertado, a página não sai do lugar nem quando o foco vai a um item (QA-02)", async () => {
    const panel = crampedPanel();
    // o jsdom não rola nem tem scrollTo: a posição da página é escrita à mão
    const scrollY = windowValue("scrollY");
    const at = scrollY.set;
    const back = vi
      .spyOn(window, "scrollTo")
      .mockImplementation((() => {}) as typeof window.scrollTo);
    try {
      at(1417);
      fireEvent.pointerDown(document.body);
      await act(async () => {
        panel.node.setAttribute("data-open", "");
      });
      // num toque de leitor de tela (ou com eventos de script), a Base UI leva
      // o foco ao primeiro item, e o navegador rola a página até ele
      at(1109);
      fireEvent.scroll(window);
      expect(back).toHaveBeenCalledWith({ left: 0, top: 1417, behavior: "instant" });
      expect(panel.scroll).not.toHaveBeenCalled();

      // ao soltar, a página volta ao lugar de antes e só então abre espaço
      at(1417);
      fireEvent.pointerUp(document.body);
      await waitFor(() => expect(panel.scroll).toHaveBeenCalledTimes(1));
      expect(panel.scroll).toHaveBeenCalledWith(toCenter);

      // depois de soltar, a página volta a ser de quem a rola
      back.mockClear();
      at(900);
      fireEvent.scroll(window);
      expect(back).not.toHaveBeenCalled();
    } finally {
      back.mockRestore();
      scrollY.restore();
      panel.close();
    }
  });

  it("o toque cancelado (o dedo que passa a rolar a página) também libera, e o botão direito não segura", async () => {
    const panel = crampedPanel();
    try {
      fireEvent.pointerDown(document.body);
      await act(async () => {
        panel.node.setAttribute("data-open", "");
      });
      expect(panel.scroll).not.toHaveBeenCalled();
      fireEvent.pointerCancel(document.body);
      await waitFor(() => expect(panel.scroll).toHaveBeenCalledTimes(1));

      // o botão direito apertado, sem o soltar (o menu do sistema): aberto
      // depois pelo teclado, rola na hora
      await act(async () => {
        panel.node.removeAttribute("data-open");
      });
      fireEvent.pointerDown(document.body, { button: 2 });
      await act(async () => {
        panel.node.setAttribute("data-open", "");
      });
      expect(panel.scroll).toHaveBeenCalledTimes(2);
    } finally {
      panel.close();
    }
  });

  it("o soltar que não chega (fora da janela) não prende a marca: a janela sem foco e uma tecla também liberam", async () => {
    const panel = crampedPanel();
    try {
      // apertado aqui e solto noutro programa: a janela perde o foco, e o
      // painel aberto depois pelo teclado rola na hora
      fireEvent.pointerDown(document.body);
      fireEvent.blur(window);
      await act(async () => {
        panel.node.setAttribute("data-open", "");
      });
      expect(panel.scroll).toHaveBeenCalledTimes(1);

      // o mesmo com uma tecla: quem abre pelo teclado não está com o botão apertado
      await act(async () => {
        panel.node.removeAttribute("data-open");
      });
      fireEvent.pointerDown(document.body);
      fireEvent.keyDown(document.body, { key: "ArrowDown" });
      await act(async () => {
        panel.node.setAttribute("data-open", "");
      });
      expect(panel.scroll).toHaveBeenCalledTimes(2);
    } finally {
      panel.close();
    }
  });

  it("desenhar de novo não faz rolar de novo com o painel aberto, e vale o controle que está no ref", async () => {
    const panel = crampedPanel();
    try {
      await act(async () => {
        panel.node.setAttribute("data-open", "");
      });
      expect(panel.scroll).toHaveBeenCalledTimes(1);
      expect(panel.rerender()).toBe(false);
      expect(panel.scroll).toHaveBeenCalledTimes(1);

      // fechado, o ref passa a apontar outro controle (de 150 a 180): ao abrir,
      // a conta é a dele, e o meio fica 279 px abaixo
      await act(async () => {
        panel.node.removeAttribute("data-open");
      });
      const other = document.createElement("button");
      panel.area.append(other);
      vi.spyOn(other, "getBoundingClientRect").mockImplementation(
        () => new DOMRect(0, 150, 200, 30),
      );
      panel.controlRef.current = other;
      await act(async () => {
        panel.node.setAttribute("data-open", "");
      });
      expect(panel.scroll).toHaveBeenCalledTimes(2);
      expect(panel.scroll).toHaveBeenLastCalledWith({ top: -279, behavior: "instant" });
    } finally {
      panel.close();
    }
  });

  it("sem container, numa janela baixa (320 x 256), a lista não rola a página, mas a segura com o botão apertado (A11Y-4, R-001)", async () => {
    const node = document.createElement("div");
    const popup = document.createElement("div");
    node.append(popup);
    document.body.append(node);
    // uma lista de 250 px numa janela de 256 px, sem cabeçalho fixo
    Object.defineProperty(popup, "scrollHeight", { value: 250 });
    const innerHeight = windowValue("innerHeight");
    innerHeight.set(256);
    const scrollY = windowValue("scrollY");
    const back = vi
      .spyOn(window, "scrollTo")
      .mockImplementation((() => {}) as typeof window.scrollTo);
    const scroll = fakeScroll();
    const style = fakeStyle(() => false, "0px");
    try {
      const { result } = renderHook(() => useAreaCollisionPadding(undefined, "list"));
      // o ref existe para segurar a página (QA-02) e medir o cabeçalho (aqui,
      // sem cabeçalho, a folga é a de sempre)
      expect(result.current.positionerRef).toBeDefined();
      let stop: (() => void) | undefined;
      act(() => {
        const out = result.current.positionerRef?.(node);
        stop = typeof out === "function" ? out : undefined;
      });
      expect(result.current.collisionPadding).toEqual({
        top: inset,
        right: inset,
        bottom: inset,
        left: inset,
      });

      // aberto com o botão apertado (o Menu e o Select abrem no apertar): o
      // foco que vai a um item não leva a página junto
      scrollY.set(500);
      fireEvent.pointerDown(document.body);
      await act(async () => {
        node.setAttribute("data-open", "");
      });
      scrollY.set(300);
      fireEvent.scroll(window);
      expect(back).toHaveBeenCalledWith({ left: 0, top: 500, behavior: "instant" });

      // ao soltar, a página não rola para abrir espaço: a lista encolhe até o
      // piso e rola por dentro
      scrollY.set(500);
      fireEvent.pointerUp(document.body);
      await act(() => new Promise((done) => setTimeout(done, 20)));
      expect(scroll).not.toHaveBeenCalled();

      // aberto pelo teclado, também não
      await act(async () => {
        node.removeAttribute("data-open");
      });
      await act(async () => {
        node.setAttribute("data-open", "");
      });
      expect(scroll).not.toHaveBeenCalled();
      stop?.();
    } finally {
      scroll.mockRestore();
      style.mockRestore();
      back.mockRestore();
      scrollY.restore();
      innerHeight.restore();
      node.remove();
    }
  });

  it("sem container, a lista aberta na página não entra embaixo do cabeçalho fixo (R-001)", () => {
    // num notebook (1366 x 768), a lista virada para cima entrava na faixa do
    // cabeçalho (120 px), e ao abrir pelo teclado a Base UI levava a opção
    // destacada à vista: o navegador rolava a página para tirá-la de baixo do
    // scroll-padding-top
    const node = document.createElement("div");
    node.setAttribute("data-open", "");
    document.body.append(node);
    const style = fakeStyle(() => false);
    try {
      const { result } = renderHook(() => useAreaCollisionPadding(undefined, "list"));
      act(() => {
        const out = result.current.positionerRef?.(node);
        if (typeof out === "function") out();
      });
      expect(result.current.collisionPadding).toEqual({
        top: 120 + inset,
        right: inset,
        bottom: inset,
        left: inset,
      });
    } finally {
      style.mockRestore();
      node.remove();
    }
  });

  it("sem container, numa janela baixa (320 x 256), o painel abre espaço, e só depois de soltar (A11Y-4)", async () => {
    const node = document.createElement("div");
    const popup = document.createElement("div");
    const control = document.createElement("button");
    node.append(popup);
    document.body.append(control, node);
    // o controle de 100 a 140 numa janela de 256 px, sem cabeçalho fixo: o
    // painel de 250 px não cabe nem em cima nem embaixo
    vi.spyOn(control, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, 100, 200, 40),
    );
    Object.defineProperty(popup, "scrollHeight", { value: 250 });
    const innerHeight = windowValue("innerHeight");
    innerHeight.set(256);
    const scroll = fakeScroll();
    const style = fakeStyle(() => false, "0px");
    try {
      const controlRef = { current: control };
      const { result } = renderHook(() => useAreaCollisionPadding(undefined, controlRef));
      let stop: (() => void) | undefined;
      act(() => {
        const out = result.current.positionerRef?.(node);
        stop = typeof out === "function" ? out : undefined;
      });

      // aberto com o botão apertado: espera soltar, como numa área (QA-02), e
      // então leva o controle ao topo da janela, onde sobra mais espaço
      fireEvent.pointerDown(document.body);
      await act(async () => {
        node.setAttribute("data-open", "");
      });
      expect(scroll).not.toHaveBeenCalled();
      fireEvent.pointerUp(document.body);
      await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1));
      expect(scroll).toHaveBeenCalledWith({ top: 100, behavior: "instant" });
      stop?.();
    } finally {
      scroll.mockRestore();
      style.mockRestore();
      innerHeight.restore();
      control.remove();
      node.remove();
    }
  });

  /**
   * O piso da lista que o jsdom não conhece (ele não carrega o CSS do
   * Hyperion): a área de toque de 44 px. Com 1rem de respiro, 60 px.
   */
  function targetMin() {
    document.documentElement.style.setProperty("--ds-target-min", "2.75rem");
    return () => document.documentElement.style.removeProperty("--ds-target-min");
  }

  /**
   * Liga o controle à lista como a Base UI faz ao abrir (o `aria-controls` do
   * botão do Select e do Menu e do campo do Autocomplete).
   */
  function wire(control: Element, list: Element) {
    list.id = `lista-${Math.random().toString(36).slice(2)}`;
    control.setAttribute("aria-controls", list.id);
  }

  /**
   * Uma moldura que vai de -300 px até `bottom`, com o controle espremido
   * (130 a 170); `open` abre nela um painel (ou uma lista, com `"list"`) de
   * `height` px e devolve as rolagens que ele pediu. `locked` é o elemento da
   * página com a rolagem travada e a caixa dele, como em `pageOf`.
   */
  function areaUntil(bottom: number, locked?: { el: HTMLElement; box: DOMRect }) {
    const area = document.createElement("div");
    vi.spyOn(area, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, frame.top, 390, bottom - frame.top),
    );
    document.body.append(area);
    const style = fakeStyle((el) => el === area || el === locked?.el);
    const lockedBox =
      locked && vi.spyOn(locked.el, "getBoundingClientRect").mockReturnValue(locked.box);
    const scroll = fakeScroll();
    const untarget = targetMin();
    function open(height: number, kind: "panel" | "list" = "panel") {
      const node = document.createElement("div");
      const panel = document.createElement("div");
      const control = document.createElement("button");
      node.append(panel);
      area.append(control, node);
      vi.spyOn(control, "getBoundingClientRect").mockImplementation(() => cramped);
      Object.defineProperty(panel, "scrollHeight", { value: height });
      if (kind === "list") wire(control, panel);
      node.setAttribute("data-open", "");
      const before = scroll.mock.calls.length;
      const opens = kind === "list" ? "list" : { current: control };
      const { result } = renderHook(() => useAreaCollisionPadding({ current: area }, opens));
      act(() => {
        const out = result.current.positionerRef?.(node);
        if (typeof out === "function") out();
      });
      return scroll.mock.calls.slice(before);
    }
    function close() {
      untarget();
      scroll.mockRestore();
      lockedBox?.mockRestore();
      style.mockRestore();
      area.remove();
    }
    return { open, close };
  }

  it("a lista espremida numa área rola só o que falta para o piso; o painel rola até caber (R-001)", () => {
    // o controle fica a 30 px do fim da moldura (200 px) e a 10 px do
    // cabeçalho: nem o piso (60 px, mais 8 de distância e 16 de folga) cabe
    // de lado nenhum. A lista, curta ou longa, desce o controle só 74 px, até
    // o piso caber em cima; não vai ao meio da janela, como o painel
    const area = areaUntil(200);
    try {
      expect(area.open(430, "list")).toEqual([[{ top: -74, behavior: "instant" }]]);
      expect(area.open(100, "list")).toEqual([[{ top: -74, behavior: "instant" }]]);
      // uma lista mais baixa que o piso (o "nenhum resultado"): só o que ela tem
      expect(area.open(30, "list")).toEqual([[{ top: -44, behavior: "instant" }]]);
      // o mesmo espaço, com um painel (o seletor do ColorField): vai ao meio
      expect(area.open(250)).toEqual([[toCenter]]);
    } finally {
      area.close();
    }
    // com 100 px até o fim da moldura, o piso cabe embaixo: a lista não rola
    // a página, encolhe e rola por dentro
    const roomy = areaUntil(270);
    try {
      expect(roomy.open(430, "list")).toEqual([]);
    } finally {
      roomy.close();
    }
  });

  it("rola para o meio se o painel cabe ali; se não cabe, para onde há mais espaço", () => {
    // o controle fica a 30 px do fim da moldura (200 px). Com ele no meio da
    // janela, sobram uns 280 px em cima; com ele no pé, uns 400 px
    const area = areaUntil(200);
    try {
      expect(area.open(250)).toEqual([[toCenter]]);
      // um painel de 430 px não cabe em lugar nenhum (é o caso da janela baixa,
      // com zoom de 400%): vai para onde sobra mais, e não para o meio
      expect(area.open(430)).toEqual([[toEnd]]);
    } finally {
      area.close();
    }
  });

  /**
   * Uma página numa janela de `height` px. `open` abre, com o controle em
   * `control` (dentro de `around`, se houver), uma lista de `options` opções
   * de 44 px, com 6 px de respiro em cima e embaixo, ou, sem opções, um painel
   * de 250 px (como o seletor do ColorField), e devolve as rolagens que ele
   * pediu. `footer` é o que a página deixa fixo no pé, e `header`, o cabeçalho
   * fixo (os dois pelo `scroll-padding`). `locked` é o elemento com a rolagem
   * travada (`overflow: hidden`, como a Base UI deixa ao abrir) e a caixa
   * dele. `anchor` é a caixa de onde a lista sai, quando ela não é o controle
   * (o Menu que sai do cartão inteiro, com o botão dentro dele).
   */
  function pageOf(
    height: number,
    footer = "auto",
    {
      header = "0px",
      locked,
    }: { header?: string; locked?: { el: HTMLElement; box: DOMRect } } = {},
  ) {
    const innerHeight = windowValue("innerHeight");
    innerHeight.set(height);
    const style = fakeStyle((el) => el === locked?.el, header, footer);
    const lockedBox =
      locked && vi.spyOn(locked.el, "getBoundingClientRect").mockReturnValue(locked.box);
    const scroll = fakeScroll();
    const untarget = targetMin();
    const made: Element[] = [];
    function open(
      control: DOMRect,
      {
        around,
        options = 0,
        anchor,
      }: { around?: HTMLElement; options?: number; anchor?: DOMRect } = {},
    ) {
      const node = document.createElement("div");
      const panel = document.createElement("div");
      const button = document.createElement("button");
      node.append(panel);
      Object.defineProperty(panel, "scrollHeight", { value: options ? options * 44 + 12 : 250 });
      vi.spyOn(button, "getBoundingClientRect").mockReturnValue(control);
      if (options) wire(button, panel);
      let card: HTMLElement | undefined;
      if (anchor) {
        card = document.createElement("div");
        vi.spyOn(card, "getBoundingClientRect").mockReturnValue(anchor);
        document.body.append(card);
        made.push(card);
      }
      if (around) {
        around.append(button);
        document.body.append(around, node);
        made.push(around, node);
      } else {
        document.body.append(button, node);
        made.push(button, node);
      }
      node.setAttribute("data-open", "");
      const before = scroll.mock.calls.length;
      const opens = options ? "list" : { current: button };
      const { result } = renderHook(() => useAreaCollisionPadding(undefined, opens, card));
      act(() => {
        const out = result.current.positionerRef?.(node);
        if (typeof out === "function") out();
      });
      return scroll.mock.calls.slice(before);
    }
    function close() {
      for (const el of made) el.remove();
      untarget();
      scroll.mockRestore();
      lockedBox?.mockRestore();
      style.mockRestore();
      innerHeight.restore();
    }
    return { open, close };
  }

  it.each([
    ["no <html>", () => document.documentElement],
    ["no <body> (o <html> sem overflow próprio)", () => document.body],
  ])(
    "com a rolagem travada %s e a altura da janela (h-full), a lista aberta perto do topo não rola a página (QA-06)",
    (_, lockedEl) => {
      // o layout do create-next-app (<html class="h-full">) num notebook, com a
      // página rolada 1500 px: a caixa travada tem a altura da janela e fica
      // toda acima da tela. O overflow dela vale para a janela, e não para a
      // caixa; antes, ela contava como corte, e o Select aberto no topo rolava
      // a página até 84 px. Na página, sem cabeçalho e logo abaixo de um
      // cabeçalho fixo
      const locked = { el: lockedEl(), box: new DOMRect(0, -1500, 1366, 768) };
      for (const header of [0, 64]) {
        const page = pageOf(768, "auto", { header: `${header}px`, locked });
        try {
          for (const top of [0, 8, 40, 80]) {
            expect(page.open(new DOMRect(0, header + top, 200, 40), { options: 8 })).toEqual([]);
          }
        } finally {
          page.close();
        }
      }
      // numa área com espaço para o piso embaixo (a moldura vai até 270 px): o
      // caminho passa pelo <body> e pelo <html>, e a lista continua sem rolar
      const roomy = areaUntil(270, locked);
      try {
        expect(roomy.open(430, "list")).toEqual([]);
      } finally {
        roomy.close();
      }
    },
  );

  it("com overflow no <html> (o overflow-x: clip do Hyperion), o overflow do <body> é dele, e o corte dele conta (QA-06)", () => {
    // um app em que o <body> rola por dentro (h-full e overflow-y-auto), com
    // a caixa de 0 a 200 px. A moldura vai até 270 px, mas o <body> corta em
    // 200: sobram 30 px embaixo do controle, e nem o piso cabe, como na
    // moldura que acaba em 200 px
    const body = { el: document.body, box: new DOMRect(0, 0, 390, 200) };
    const html = document.documentElement;
    html.style.overflowX = "clip";
    try {
      const cut = areaUntil(270, body);
      try {
        expect(cut.open(430, "list")).toEqual([[{ top: -74, behavior: "instant" }]]);
      } finally {
        cut.close();
      }
    } finally {
      html.style.removeProperty("overflow-x");
    }
    // sem overflow no <html>, o do <body> vale para a janela: a caixa dele
    // não corta nada, e a lista cabe até o fim da moldura
    const page = areaUntil(270, body);
    try {
      expect(page.open(430, "list")).toEqual([]);
    } finally {
      page.close();
    }
  });

  it("uma lista não rola a página para caber inteira: encolhe e rola por dentro, com 8 opções ou com 2 (erros 4 e 5, R-001)", () => {
    // um Select de 8 opções (364 px) no meio de um notebook (1366 x 768): cabem
    // 340 px em cima e embaixo, menos que a lista inteira. Antes da 0.6.0, a
    // página pulava 364 px
    const notebook = pageOf(768);
    try {
      expect(notebook.open(new DOMRect(0, 364, 200, 40), { options: 8 })).toEqual([]);
    } finally {
      notebook.close();
    }
    // espremido numa janela baixa (zoom de 400%), nem a lista de 2 opções
    // (100 px) cabe inteira, e ela também não rola a página: a exceção de
    // "menos de 3 opções" saiu. O painel, no mesmo lugar, ainda rola
    const low = pageOf(256);
    const squeezed = new DOMRect(0, 100, 200, 40);
    try {
      expect(low.open(squeezed, { options: 8 })).toEqual([]);
      expect(low.open(squeezed, { options: 2 })).toEqual([]);
      expect(low.open(squeezed)).toEqual([[{ top: 100, behavior: "instant" }]]);
    } finally {
      low.close();
    }
  });

  it("na janela baixa com o botão flutuante no pé, a lista rola só o que falta para o piso (R-001, zoom de 400%)", () => {
    // 320 x 256 com o botão flutuante do celular (96 px no pé): sobram 60 px
    // em cima e 56 embaixo do campo, e o piso pede 84. A página desce o campo
    // 24 px, e não os 160 a 360 px de abrir espaço para a lista inteira
    const low = pageOf(256, "96px");
    const field = new DOMRect(0, 60, 200, 44);
    try {
      expect(low.open(field, { options: 8 })).toEqual([[{ top: -24, behavior: "instant" }]]);
      expect(low.open(field, { options: 2 })).toEqual([[{ top: -24, behavior: "instant" }]]);
      // numa barra fixa, o campo não anda com a página: não rola
      const bar = document.createElement("div");
      bar.style.position = "fixed";
      expect(low.open(field, { options: 8, around: bar })).toEqual([]);
      // um campo que nem com a página rolada fica à vista junto com o piso
      // (mais alto que o espaço livre): não rola
      expect(low.open(new DOMRect(0, 10, 200, 140), { options: 8 })).toEqual([]);
    } finally {
      low.close();
    }
  });

  it("o Menu que sai do cartão inteiro rola só o que falta, e o botão que o abriu continua à vista (R-001)", () => {
    // o exemplo da documentação em 320 x 256: o menu sai do cartão (de -15 a
    // 101 px, maior que o espaço livre junto com o piso), e o botão que o abre
    // fica dentro dele (40 a 84). O cartão inteiro nunca cabe à vista com o
    // piso; o botão cabe. A página sobe 25 px e o piso cabe embaixo do cartão.
    // Antes, a lista abria no piso e passava 9 px do pé (achado no Chrome)
    const low = pageOf(256, "96px");
    try {
      expect(
        low.open(new DOMRect(0, 40, 44, 44), { options: 8, anchor: new DOMRect(0, -15, 163, 116) }),
      ).toEqual([[{ top: 25, behavior: "instant" }]]);
    } finally {
      low.close();
    }
  });

  it("numa barra fixa ou grudada (fixed, sticky), não rola: o controle não anda com a página (erro 4)", () => {
    // a janela baixa do zoom de 400% (256 px), onde o mesmo controle solto rola
    const low = pageOf(256);
    const squeezed = new DOMRect(0, 100, 200, 40);
    try {
      expect(low.open(squeezed)).toEqual([[{ top: 100, behavior: "instant" }]]);
      for (const position of ["fixed", "sticky"]) {
        const bar = document.createElement("div");
        bar.style.position = position;
        expect(low.open(squeezed, { around: bar })).toEqual([]);
      }
      // a janela, a gaveta e o seletor do ColorField: o sinal data-ds-modal
      const layer = document.createElement("div");
      layer.setAttribute("data-ds-modal", "");
      expect(low.open(squeezed, { around: layer })).toEqual([]);
    } finally {
      low.close();
    }
  });

  it.each([
    ["na página", [[{ top: -24, behavior: "instant" }]]],
    ["num Dialog", []],
    ["num Drawer", []],
  ] as const)(
    "o Select espremido %s não rola a página de trás; na página, só o que falta para o piso (erros 4 e 5, R-001)",
    async (layer, expected) => {
      // a janela baixa (256 px) com o botão flutuante no pé (96 px): o campo,
      // de 60 a 104 px, não tem espaço nem para o piso da lista de 430 px, em
      // cima ou embaixo. Na página, o campo desce 24 px; numa janela ou
      // gaveta, rolar só mexeria na página atrás do fundo escuro
      const innerHeight = windowValue("innerHeight");
      innerHeight.set(256);
      // a página é longa e está rolada até o meio (a trava de rolagem do
      // Select corta o `<html>`, na medida da página inteira)
      const rect = vi
        .spyOn(HTMLElement.prototype, "getBoundingClientRect")
        .mockImplementation(function (this: HTMLElement) {
          if (this === document.documentElement)
            return new DOMRect(0, -1000, window.innerWidth, 3000);
          return this.getAttribute("role") === "combobox"
            ? new DOMRect(0, 60, 200, 44)
            : new DOMRect(0, 0, window.innerWidth, 256);
        });
      const height = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(430);
      const style = fakeStyle(() => false, "0px", "96px");
      const scroll = fakeScroll();
      const untarget = targetMin();
      try {
        render(<PaymentIn layer={layer} />);
        if (layer !== "na página") {
          fireEvent.click(screen.getByRole("button", { name: "Pagar" }));
          await screen.findByRole("dialog", { name: "Pagar o pedido" });
        }
        fireEvent.click(screen.getByRole("combobox", { name: /Pagamento/ }));
        await screen.findByRole("option", { name: "Pix" });
        await act(() => new Promise((done) => setTimeout(done, 20)));
        expect(scroll.mock.calls).toEqual(expected);
      } finally {
        untarget();
        scroll.mockRestore();
        style.mockRestore();
        height.mockRestore();
        rect.mockRestore();
        innerHeight.restore();
      }
    },
  );

  /**
   * Uma moldura espremida contra o cabeçalho, com tudo o que está dentro dela
   * no lugar do controle espremido, e a página (a janela toda; a trava de
   * rolagem da lista do Select corta o `<html>`). Guarda, a cada rolagem da
   * página, o último elemento medido: o makeRoom mede a área e depois o
   * controle.
   */
  function squeezedInArea() {
    let measured: Element | null = null;
    const rect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        measured = this;
        if (this.getAttribute("data-testid") === "tela") {
          return new DOMRect(0, frame.top, 390, frame.bottom - frame.top);
        }
        return this.closest("[data-testid='tela']")
          ? cramped
          : new DOMRect(0, 0, window.innerWidth, window.innerHeight);
      });
    const scrolledFor: (Element | null)[] = [];
    const scroll = vi.spyOn(window, "scrollBy").mockImplementation((() => {
      scrolledFor.push(measured);
    }) as typeof window.scrollBy);
    const height = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(430);
    // a área só existe depois do render: o CSS falso a reconhece pelo testid
    const style = fakeStyle((el) => el.getAttribute("data-testid") === "tela");
    return {
      scroll,
      scrolledFor,
      restore() {
        style.mockRestore();
        height.mockRestore();
        scroll.mockRestore();
        rect.mockRestore();
      },
    };
  }

  // As listas abertas espremidas numa área: o Menu (pelo MenuTrigger ou por
  // um anchor), o Select e o Autocomplete.
  const lists: [string, () => Promise<unknown>][] = [
    [
      "Menu",
      async () => {
        render(
          <Screen>
            {(area) => (
              <Menu>
                <MenuTrigger render={<Button variant="secondary">Opções</Button>} />
                <MenuContent container={area}>
                  <MenuItem>Duplicar</MenuItem>
                </MenuContent>
              </Menu>
            )}
          </Screen>,
        );
        fireEvent.click(screen.getByRole("button", { name: "Opções" }));
        return screen.findByRole("menu");
      },
    ],
    [
      "Menu com anchor",
      async () => {
        render(<HeldIcon />);
        fireEvent.click(screen.getByRole("button", { name: "Ícone" }));
        return screen.findByRole("menu");
      },
    ],
    [
      "Select",
      async () => {
        render(<AreaSelect inArea />);
        fireEvent.click(screen.getByRole("combobox", { name: /Pagamento/ }));
        return screen.findByRole("option", { name: "Pix" });
      },
    ],
    [
      "Autocomplete",
      async () => {
        render(<AreaAutocomplete inArea />);
        await typeInto(screen.getByRole("combobox", { name: "Raça" }), "pe");
        return screen.findByRole("option", { name: "Persa" });
      },
    ],
  ];

  it.each(lists)(
    "a lista do %s espremida numa área rola só o que falta para o piso, uma vez (R-001)",
    async (_, open) => {
      // o controle a 10 px do cabeçalho e a 30 px do fim da moldura: o piso
      // (60 px, mais 8 de distância e 16 de folga) não cabe de lado nenhum.
      // Antes, o item com o foco do Menu ficava atrás da borda (WCAG 2.4.11)
      const area = squeezedInArea();
      const untarget = targetMin();
      try {
        await open();
        await act(() => new Promise((done) => setTimeout(done, 20)));
        expect(area.scroll.mock.calls).toEqual([[{ top: -74, behavior: "instant" }]]);
      } finally {
        untarget();
        area.restore();
      }
    },
  );

  it("o seletor do ColorField espremido numa área rola o próprio controle ao abrir", async () => {
    const area = squeezedInArea();
    try {
      render(<AreaColorField inArea />);
      const trigger = screen.getByRole("button", { name: "Escolher no seletor: Cor primária" });
      // o box com o botão e o campo de digitar
      const box = trigger.parentElement;
      expect(box).toContainElement(screen.getByRole("textbox", { name: "Cor primária" }));
      fireEvent.click(trigger);
      await screen.findByRole("dialog", { name: "Seletor de cor: Cor primária" });
      await waitFor(() => expect(area.scroll).toHaveBeenCalled());
      expect(area.scrolledFor[0]).toBe(box);
    } finally {
      area.restore();
    }
  });

  it.each(opened)("o %s aberto numa área liga a folga ao Positioner", async (_, open) => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    try {
      await open();
      const listens = add.mock.calls.filter(
        ([type, , options]) =>
          type === "scroll" && typeof options === "object" && options.capture === true,
      );
      expect(listens.length).toBeGreaterThan(0);
      cleanup();
      const stopped = remove.mock.calls.filter(([type]) => type === "scroll").map(([, fn]) => fn);
      for (const [, fn] of listens) expect(stopped).toContain(fn);
    } finally {
      add.mockRestore();
      remove.mockRestore();
    }
  });
});

describe("DeviceFrame: barra de status", () => {
  it("marca a tela (data-device-screen) e a barra de status (data-device-status), que vem antes do conteúdo", () => {
    const { container } = render(
      <DeviceFrame>
        <p>Tela do app</p>
      </DeviceFrame>,
    );
    const deviceScreen = container.querySelector("[data-device-screen]");
    const status = container.querySelector("[data-device-status]");
    expect(deviceScreen).toContainElement(screen.getByText("Tela do app"));
    // a barra é a primeira coisa da tela, e o conteúdo começa logo abaixo dela
    expect(deviceScreen?.firstElementChild).toBe(status);
    expect(status).toHaveAttribute("aria-hidden", "true");
    expect(status).not.toContainElement(screen.getByText("Tela do app"));
  });

  it("a altura da barra vem do token (h-device-status)", () => {
    const { container } = render(<DeviceFrame />);
    expect(container.querySelector("[data-device-status]")).toHaveClass("h-device-status");
  });

  it("sem statusBar, as figuras seguem o texto da tela; light e dark usam as cores do aparelho", () => {
    const tone = (statusBar?: "light" | "dark") => {
      const { container, unmount } = render(<DeviceFrame statusBar={statusBar} />);
      const status = container.querySelector("[data-device-status]");
      const classes = status?.className.split(" ") ?? [];
      // a propriedade não vira atributo no HTML
      expect(container.firstElementChild).not.toHaveAttribute("statusbar");
      unmount();
      return classes;
    };
    expect(tone()).toContain("text-fg-strong");
    const light = tone("light");
    expect(light).toContain("text-device-status-light");
    expect(light).not.toContain("text-fg-strong");
    const dark = tone("dark");
    expect(dark).toContain("text-device-status-dark");
    expect(dark).not.toContain("text-fg-strong");
  });

  it("screenClassName pinta a tela (barra incluída) e vence o fundo padrão", () => {
    const { container } = render(<DeviceFrame screenClassName="bg-device" />);
    const deviceScreen = container.querySelector("[data-device-screen]");
    expect(deviceScreen).toHaveClass("bg-device");
    expect(deviceScreen).not.toHaveClass("bg-surface");
    // a propriedade não vira atributo no HTML
    expect(container.firstElementChild).not.toHaveAttribute("screenclassname");
  });
});
