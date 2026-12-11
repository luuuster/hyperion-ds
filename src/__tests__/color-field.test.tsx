import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ColorField, type ColorFieldTexts } from "../components/color-field";

/** Um campo controlado, como o gerador de marca usa. */
function Controlled({ start, onChange }: { start: string; onChange?: (v: string) => void }) {
  const [value, setValue] = useState(start);
  return (
    <ColorField
      locale="pt-BR"
      label="Cor primária"
      description="Os 10%: botão principal, links e foco."
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

/**
 * O campo de texto (o único da tela). Com o seletor aberto, o resto da página
 * fica escondido do leitor de tela, rótulo incluído (o foco fica preso no
 * seletor, como numa janela): por isso a busca inclui o que está escondido e
 * não usa o nome.
 */
const field = () => screen.getByRole("textbox", { hidden: true });

const open = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Escolher no seletor: Cor primária" }));
  return screen.findByRole("dialog", { name: "Seletor de cor: Cor primária" });
};

describe("ColorField", () => {
  it("é um campo de texto com rótulo, ajuda e o botão do seletor nomeado", () => {
    render(<Controlled start="#99006E" />);
    const input = screen.getByRole("textbox", { name: "Cor primária" });
    expect(input).toHaveValue("#99006E");
    expect(input).toHaveAccessibleDescription("Os 10%: botão principal, links e foco.");
    const trigger = screen.getByRole("button", { name: "Escolher no seletor: Cor primária" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("o que a pessoa digita chega como foi digitado", () => {
    const seen = vi.fn();
    render(<Controlled start="" onChange={seen} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Cor primária" }), {
      target: { value: "rgb(47, 158, 110)" },
    });
    expect(seen).toHaveBeenLastCalledWith("rgb(47, 158, 110)");
  });

  it("abre com o foco no quadrado, e as setas mudam saturação e brilho", async () => {
    const seen = vi.fn();
    render(<Controlled start="#FF0000" onChange={seen} />);
    const picker = await open();
    // a instrução do quadrado é lida uma vez, com o nome da janela
    expect(picker).toHaveAccessibleDescription(
      "Setas para os lados mudam a saturação; para cima e para baixo, o brilho. Depois de mudar, o botão Voltar para, no fim do seletor, devolve a cor de antes.",
    );
    const saturation = screen.getByRole("slider", { name: "Saturação" });
    await waitFor(() => expect(saturation).toHaveFocus());
    expect(saturation).toHaveAttribute("aria-valuetext", "100%; Brilho 100%");

    // para baixo: menos brilho, e o foco vai para a barra do brilho
    fireEvent.keyDown(saturation, { key: "ArrowDown" });
    expect(seen).toHaveBeenLastCalledWith("#FC0000");
    const brightness = screen.getByRole("slider", { name: "Brilho" });
    expect(brightness).toHaveFocus();

    // para a esquerda: menos saturação; com Shift, de 10 em 10
    fireEvent.keyDown(brightness, { key: "ArrowLeft", shiftKey: true });
    expect(saturation).toHaveFocus();
    expect(saturation).toHaveAttribute("aria-valuetext", "90%; Brilho 99%");
    expect(field()).toHaveValue("#FC1919");
  });

  it("depois de mudar, dá para voltar à cor de quando o seletor abriu", async () => {
    render(<Controlled start="#FF0000" />);
    await open();
    // sem mudança, não há para onde voltar
    expect(screen.queryByRole("button", { name: /Voltar para/ })).toBeNull();
    const saturation = screen.getByRole("slider", { name: "Saturação" });
    fireEvent.keyDown(saturation, { key: "ArrowDown", shiftKey: true });
    expect(field()).toHaveValue("#E60000");
    fireEvent.click(screen.getByRole("button", { name: "Voltar para #FF0000" }));
    expect(field()).toHaveValue("#FF0000");
    expect(screen.queryByRole("button", { name: /Voltar para/ })).toBeNull();
    expect(saturation).toHaveFocus();
  });

  it("o Voltar para devolve o texto de antes, do jeito que estava escrito", async () => {
    render(<Controlled start="rgb(255, 0, 0)" />);
    await open();
    // antes da mudança, a linha mostra a cor de quando abriu (sem botão)
    expect(screen.getByText("Cor ao abrir:")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("slider", { name: "Saturação" }), { key: "ArrowLeft" });
    expect(field()).toHaveValue("#FF0303");
    fireEvent.click(screen.getByRole("button", { name: "Voltar para #FF0000" }));
    expect(field()).toHaveValue("rgb(255, 0, 0)");
  });

  it("a matiz é uma barra nomeada, em graus e em palavras", async () => {
    render(<Controlled start="#00FF00" />);
    await open();
    const hue = screen.getByRole("slider", { name: "Matiz" });
    expect(hue).toHaveAttribute("aria-valuetext", "120 graus, verde");
  });

  it("um cinza não perde a matiz no caminho", async () => {
    render(<Controlled start="#3366CC" />);
    await open();
    const saturation = screen.getByRole("slider", { name: "Saturação" });
    // Home leva a saturação a zero: a cor vira cinza
    fireEvent.keyDown(saturation, { key: "Home" });
    expect(field()).toHaveValue("#CCCCCC");
    expect(screen.getByRole("slider", { name: "Matiz" })).toHaveAttribute(
      "aria-valuetext",
      "220 graus, azul-celeste",
    );
  });

  it("Esc fecha e devolve o foco ao botão", async () => {
    render(<Controlled start="#99006E" />);
    const dialog = await open();
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Escolher no seletor: Cor primária" }),
      ).toHaveFocus(),
    );
  });

  it("o botão de fechar fecha e devolve o foco ao quadradinho", async () => {
    render(<Controlled start="#99006E" />);
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Fechar o seletor" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Escolher no seletor: Cor primária" }),
      ).toHaveFocus(),
    );
  });

  it("fala inglês com locale=en (o padrão)", async () => {
    render(<ColorField label="Brand color" defaultValue="#99006E" />);
    fireEvent.click(screen.getByRole("button", { name: "Pick in the color picker: Brand color" }));
    await screen.findByRole("dialog", { name: "Color picker: Brand color" });
    expect(screen.getByRole("slider", { name: "Saturation" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Hue" })).toBeInTheDocument();
  });

  it("o conta-gotas põe a cor da tela no campo, e o seletor não fecha no meio", async () => {
    // um conta-gotas de mentira, que só responde quando o teste manda
    let finish: (picked: { sRGBHex: string }) => void = () => {};
    class FakeEyeDropper {
      open() {
        return new Promise<{ sRGBHex: string }>((resolve) => {
          finish = resolve;
        });
      }
    }
    Object.defineProperty(window, "EyeDropper", { value: FakeEyeDropper, configurable: true });
    try {
      render(<Controlled start="#99006E" />);
      await open();
      fireEvent.click(screen.getByRole("button", { name: "Pegar uma cor da tela" }));
      // o clique que escolhe a cor cai fora do seletor
      fireEvent.pointerDown(document.body);
      fireEvent.mouseDown(document.body);
      fireEvent.click(document.body);
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      await act(async () => finish({ sRGBHex: "#123456" }));
      expect(field()).toHaveValue("#123456");
    } finally {
      Reflect.deleteProperty(window, "EyeDropper");
    }
  });

  it("o conta-gotas só aparece onde o navegador deixa", async () => {
    render(<Controlled start="#99006E" />);
    await open();
    expect(screen.queryByRole("button", { name: "Pegar uma cor da tela" })).toBeNull();
  });

  it("com erro, o campo fica inválido e lê o erro", () => {
    render(
      <ColorField
        locale="pt-BR"
        label="Cor primária"
        defaultValue="verde"
        error="Não entendi essa cor."
      />,
    );
    const input = screen.getByRole("textbox", { name: "Cor primária" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Não entendi essa cor.");
  });

  it("só de leitura, o seletor não abre para trocar a cor", () => {
    render(<ColorField locale="pt-BR" label="Cor primária" defaultValue="#99006E" readOnly />);
    expect(
      screen.getByRole("button", { name: "Escolher no seletor: Cor primária" }),
    ).toBeDisabled();
  });

  it("desativado, o botão do seletor também fica desativado", () => {
    render(<ColorField locale="pt-BR" label="Cor primária" defaultValue="#99006E" disabled />);
    expect(
      screen.getByRole("button", { name: "Escolher no seletor: Cor primária" }),
    ).toBeDisabled();
  });

  it("vazio, depois de mexer no seletor, o Voltar para devolve o campo vazio", async () => {
    const seen = vi.fn();
    render(<Controlled start="" onChange={seen} />);
    await open();
    expect(screen.getByText("sem cor")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("slider", { name: "Saturação" }), { key: "ArrowUp" });
    expect(field()).toHaveValue("#828282");
    fireEvent.click(screen.getByRole("button", { name: "Voltar para sem cor" }));
    expect(field()).toHaveValue("");
    expect(seen).toHaveBeenLastCalledWith("");
  });
});

// Auditoria de 2026-12-09: os textos do seletor eram fixos em português e
// inglês, sem como trocar.
describe("ColorField: textos de quem usa", () => {
  const spanishHues: ColorFieldTexts["hueNames"] = [
    "rojo",
    "naranja",
    "amarillo",
    "lima",
    "verde",
    "verde agua",
    "cian",
    "celeste",
    "azul",
    "violeta",
    "magenta",
    "rosa",
  ];

  it("texts troca os nomes lidos pelo leitor de tela, e o resto continua o do idioma", async () => {
    render(
      <ColorField
        label="Color de la marca"
        defaultValue="#00FF00"
        texts={{
          open: "Elegir en el selector:",
          picker: "Selector de color:",
          hue: "Tono",
          // a ordem é de quem usa: o nome antes do número
          hueValue: (grados, nombre) => `${nombre}, ${grados} grados`,
          hueNames: spanishHues,
          close: "Cerrar el selector",
        }}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Elegir en el selector: Color de la marca" }),
    );
    await screen.findByRole("dialog", { name: "Selector de color: Color de la marca" });
    expect(screen.getByRole("slider", { name: "Tono" })).toHaveAttribute(
      "aria-valuetext",
      "verde, 120 grados",
    );
    expect(screen.getByRole("button", { name: "Cerrar el selector" })).toBeInTheDocument();
    // o que não veio continua em inglês (locale padrão)
    expect(screen.getByRole("slider", { name: "Saturation" })).toBeInTheDocument();
  });

  it("texts troca os textos que aparecem: a cor ao abrir, a escolhida e o botão de volta", async () => {
    render(
      <ColorField
        locale="pt-BR"
        label="Cor primária"
        defaultValue="#FF0000"
        texts={{ opened: "Começou em:", revert: "Desfazer para", chosen: "Agora" }}
      />,
    );
    await open();
    expect(screen.getByText("Começou em:")).toBeInTheDocument();
    expect(screen.getByText("Agora")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("slider", { name: "Saturação" }), { key: "ArrowLeft" });
    expect(screen.getByRole("button", { name: "Desfazer para #FF0000" })).toBeInTheDocument();
  });

  // R-013: a frase com número é uma função, para cada idioma ter o seu plural
  it("a frase da matiz sai no plural certo: 0 graus, 1 grau, e 1 degree em inglês", async () => {
    const { unmount } = render(
      <ColorField locale="pt-BR" label="Cor primária" defaultValue="#FF0000" />,
    );
    await open();
    const hue = screen.getByRole("slider", { name: "Matiz" });
    expect(hue).toHaveAttribute("aria-valuetext", "0 graus, vermelho");
    fireEvent.keyDown(hue, { key: "ArrowRight" });
    expect(hue).toHaveAttribute("aria-valuetext", "1 grau, vermelho");
    unmount();

    render(<ColorField label="Brand color" defaultValue="#FF0000" />);
    fireEvent.click(screen.getByRole("button", { name: "Pick in the color picker: Brand color" }));
    const hueEn = await screen.findByRole("slider", { name: "Hue" });
    fireEvent.keyDown(hueEn, { key: "ArrowRight" });
    expect(hueEn).toHaveAttribute("aria-valuetext", "1 degree, red");
  });

  // R-013: com menos nomes, uma faixa de cores ficaria sem nome; com mais, os
  // nomes sairiam trocados. Quem confere é o tsc (pnpm typecheck): cada um dos
  // três @ts-expect-error abaixo falha a conferência se o erro esperado sumir
  it("hueNames tem exatamente 12 nomes: o TypeScript recusa 11 e 13", () => {
    // @ts-expect-error 11 nomes: falta um
    const short: ColorFieldTexts["hueNames"] = [
      "rojo",
      "naranja",
      "amarillo",
      "lima",
      "verde",
      "verde agua",
      "cian",
      "celeste",
      "azul",
      "violeta",
      "magenta",
    ];
    // @ts-expect-error 13 nomes: sobra um
    const long: ColorFieldTexts["hueNames"] = [
      "rojo",
      "naranja",
      "amarillo",
      "lima",
      "verde",
      "verde agua",
      "cian",
      "celeste",
      "azul",
      "violeta",
      "magenta",
      "rosa",
      "carmesí",
    ];
    // @ts-expect-error uma lista qualquer também não passa: o tamanho dela não é conhecido
    const loose: ColorFieldTexts["hueNames"] = spanishHues.slice(0, 11);
    expect([short.length, long.length, loose.length]).toEqual([11, 13, 11]);
  });
});
