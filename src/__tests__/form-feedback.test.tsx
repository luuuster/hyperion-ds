import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Autocomplete } from "../components/autocomplete";
import { FieldError } from "../components/field-parts";
import { FileUpload } from "../components/file-upload";
import { formatFileSize } from "../components/file-upload-styles";
import { Progress } from "../components/progress";

/**
 * Testes do campo com sugestões (Autocomplete), do envio de arquivo
 * (FileUpload) e da barra de progresso (Progress): rótulos, ligações de
 * acessibilidade, validação e os textos que vêm por props.
 */

const breeds = ["Vira-lata", "Labrador", "Poodle", "Siamês", "Persa"];

// Digitar de verdade: a Base UI só abre a lista quando o evento diz que foi
// digitação (inputType), e não preenchimento automático do navegador.
async function type(field: HTMLElement, value: string) {
  await act(async () => {
    fireEvent.input(field, { target: { value }, inputType: "insertText" });
  });
}

describe("Autocomplete", () => {
  it("é um combobox com o rótulo ligado ao campo", () => {
    render(<Autocomplete label="Raça" options={breeds} emptyText="Nada encontrado." />);
    const field = screen.getByRole("combobox", { name: "Raça" });
    expect(field.tagName).toBe("INPUT");
  });

  it("liga a ajuda e o erro ao campo, e marca o campo como inválido", () => {
    render(
      <Autocomplete
        label="Raça"
        hint="opcional"
        description="Comece a digitar."
        error="Escreva a raça do pet."
        options={breeds}
        emptyText="Nada encontrado."
      />,
    );
    // o rótulo inclui o "opcional" ao lado dele
    const field = screen.getByRole("combobox", { name: /Raça/ });
    expect(field).toHaveAccessibleDescription("Comece a digitar. Escreva a raça do pet.");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("opcional")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Escreva a raça do pet.");
  });

  it("mostra só as sugestões que combinam com o que foi digitado", async () => {
    render(<Autocomplete label="Raça" options={breeds} emptyText="Nada encontrado." />);
    const field = screen.getByRole("combobox", { name: "Raça" });
    await type(field, "pe");
    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(["Persa"]);
    // a lista tem o nome do campo: sem ele, o leitor de tela dizia só "lista"
    expect(screen.getByRole("listbox", { name: "Raça" })).toBeInTheDocument();
    // e o campo não perde o nome com a lista aberta: a Base UI esconde o resto
    // da página do leitor de tela, rótulo incluído, e o <label for> não vale
    // mais; o aria-labelledby vale (auditoria de 2026-12-09, WCAG 4.1.2)
    const label = document.getElementById(field.getAttribute("aria-labelledby") ?? "");
    expect(label?.tagName).toBe("LABEL");
    expect(label).toHaveTextContent("Raça");
    expect(field).toHaveAccessibleName("Raça");
  });

  it("mostra a mensagem vinda por props quando nada combina", async () => {
    render(<Autocomplete label="Raça" options={breeds} emptyText="Nenhuma raça com esse nome." />);
    const field = screen.getByRole("combobox", { name: "Raça" });
    await type(field, "zzz");
    expect(await screen.findByText("Nenhuma raça com esse nome.")).toBeInTheDocument();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("setas e Enter escolhem a sugestão e põem o texto no campo; Esc fecha", async () => {
    render(<Autocomplete label="Raça" options={breeds} emptyText="Nada encontrado." />);
    const field = screen.getByRole("combobox", { name: "Raça" });
    await type(field, "lab");
    await screen.findByRole("option", { name: "Labrador" });
    await act(async () => {
      fireEvent.keyDown(field, { key: "ArrowDown" });
    });
    expect(screen.getByRole("option", { name: "Labrador" })).toHaveAttribute("data-highlighted");
    await act(async () => {
      fireEvent.keyDown(field, { key: "Enter" });
    });
    expect(field).toHaveValue("Labrador");

    await type(field, "pe");
    await screen.findByRole("option", { name: "Persa" });
    expect(field).toHaveAttribute("aria-expanded", "true");
    await act(async () => {
      fireEvent.keyDown(field, { key: "Escape" });
    });
    expect(field).toHaveAttribute("aria-expanded", "false");
  });

  it("avisa a cada mudança do texto", async () => {
    const onValueChange = vi.fn();
    render(
      <Autocomplete
        label="Raça"
        options={breeds}
        emptyText="Nada encontrado."
        onValueChange={onValueChange}
      />,
    );
    await type(screen.getByRole("combobox"), "Lab");
    expect(onValueChange).toHaveBeenLastCalledWith("Lab");
  });

  it("desativado, não deixa digitar", () => {
    render(<Autocomplete label="Raça" options={breeds} emptyText="Nada encontrado." disabled />);
    expect(screen.getByRole("combobox", { name: "Raça" })).toBeDisabled();
  });
});

const pdf = (name: string, size = 1024) =>
  new File(["x".repeat(size)], name, { type: "application/pdf" });

const uploadTexts = {
  buttonText: "Escolher arquivos",
  dropText: "ou arraste os arquivos para cá",
  removeLabel: "Remover {name}",
  listText: "Arquivos na lista: {count}.",
  removedText: "{name} saiu da lista.",
  typeErrorText: "{name} não é PDF. Escolha outro arquivo.",
  sizeErrorText: "{name} passa de 2 KB. Escolha um arquivo menor.",
};

describe("FileUpload", () => {
  it("é um campo de arquivo de verdade, com o rótulo e a ajuda ligados", () => {
    render(<FileUpload label="Documentos" description="Só PDF." accept=".pdf" {...uploadTexts} />);
    const input = screen.getByLabelText("Documentos");
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("accept", ".pdf");
    expect(input).toHaveAccessibleDescription("Só PDF.");
  });

  it("lista os arquivos escolhidos com nome e tamanho, e cada um tem botão de remover", () => {
    const onFilesChange = vi.fn();
    render(
      <FileUpload
        label="Documentos"
        multiple
        locale="pt-BR"
        onFilesChange={onFilesChange}
        {...uploadTexts}
      />,
    );
    const input = screen.getByLabelText("Documentos");
    fireEvent.change(input, { target: { files: [pdf("rg.pdf"), pdf("comprovante.pdf")] } });
    expect(screen.getByText("rg.pdf")).toBeInTheDocument();
    expect(screen.getByText("comprovante.pdf")).toBeInTheDocument();
    expect(screen.getAllByText("1 kB").length).toBeGreaterThan(0);
    expect(onFilesChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ name: "rg.pdf" }),
      expect.objectContaining({ name: "comprovante.pdf" }),
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Remover rg.pdf" }));
    expect(screen.queryByText("rg.pdf")).not.toBeInTheDocument();
    expect(screen.getByText("comprovante.pdf")).toBeInTheDocument();
  });

  it("recusa tipo e tamanho errados com mensagem em texto ligada ao campo", () => {
    render(
      <FileUpload label="Documentos" accept=".pdf" maxSize={2048} multiple {...uploadTexts} />,
    );
    const input = screen.getByLabelText("Documentos");
    const photo = new File(["x"], "foto.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [photo, pdf("grande.pdf", 4096), pdf("ok.pdf")] } });

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("foto.png não é PDF. Escolha outro arquivo.");
    expect(alert).toHaveTextContent("grande.pdf passa de 2 KB. Escolha um arquivo menor.");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain(alert.id);
    // o arquivo certo entra mesmo assim
    expect(screen.getByText("ok.pdf")).toBeInTheDocument();
    expect(screen.queryByText("foto.png")).not.toBeInTheDocument();
  });

  it("sem multiple, o arquivo novo substitui o anterior", () => {
    render(<FileUpload label="Foto" {...uploadTexts} />);
    const input = screen.getByLabelText("Foto");
    fireEvent.change(input, { target: { files: [pdf("um.pdf")] } });
    fireEvent.change(input, { target: { files: [pdf("dois.pdf")] } });
    expect(screen.queryByText("um.pdf")).not.toBeInTheDocument();
    expect(screen.getByText("dois.pdf")).toBeInTheDocument();
  });

  it("aceita arquivos soltos na área", () => {
    render(<FileUpload label="Documentos" multiple {...uploadTexts} />);
    const area = screen.getByLabelText("Documentos").parentElement as HTMLElement;
    fireEvent.drop(area, { dataTransfer: { files: [pdf("solto.pdf")] } });
    expect(screen.getByText("solto.pdf")).toBeInTheDocument();
  });

  it("mostra o erro de quem usa, como os outros campos", () => {
    render(
      <FileUpload label="Documentos" error="Envie pelo menos um documento." {...uploadTexts} />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Envie pelo menos um documento.");
  });

  it("o nome do campo inclui o texto do botão desenhado (rótulo no nome, WCAG 2.5.3)", () => {
    render(<FileUpload label="Documentos" {...uploadTexts} />);
    expect(screen.getByLabelText("Documentos")).toHaveAccessibleName(
      "Documentos Escolher arquivos",
    );
  });

  it("avisa o leitor de tela quando um arquivo entra ou sai da lista", () => {
    render(<FileUpload label="Documentos" multiple {...uploadTexts} />);
    const input = screen.getByLabelText("Documentos");
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("");
    // o atributo escrito: com uma janela aberta, a Base UI só poupa quem o tem
    expect(status).toHaveAttribute("aria-live", "polite");
    fireEvent.change(input, { target: { files: [pdf("rg.pdf"), pdf("comprovante.pdf")] } });
    expect(status).toHaveTextContent("Arquivos na lista: 2.");
    fireEvent.click(screen.getByRole("button", { name: "Remover rg.pdf" }));
    expect(status).toHaveTextContent("rg.pdf saiu da lista. Arquivos na lista: 1.");
  });

  it("sem multiple, confere só o primeiro arquivo solto", () => {
    render(<FileUpload label="Foto" accept=".pdf" {...uploadTexts} />);
    const area = screen.getByLabelText("Foto").parentElement as HTMLElement;
    const exe = new File(["x"], "ruim.exe", { type: "application/octet-stream" });
    fireEvent.drop(area, { dataTransfer: { files: [pdf("bom.pdf"), exe] } });
    expect(screen.getByText("bom.pdf")).toBeInTheDocument();
    // o segundo seria deixado de lado de qualquer jeito: nenhum erro sobre ele
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("mostra as duas mensagens quando dois arquivos têm o mesmo nome", () => {
    render(<FileUpload label="Documentos" maxSize={2048} multiple {...uploadTexts} />);
    const input = screen.getByLabelText("Documentos");
    fireEvent.change(input, {
      target: { files: [pdf("scan.pdf", 4096), pdf("scan.pdf", 8192)] },
    });
    expect(screen.getAllByText("scan.pdf passa de 2 KB. Escolha um arquivo menor.")).toHaveLength(
      2,
    );
  });

  it("com errorLive={false}, o erro continua ligado ao campo, mas não se anuncia sozinho", () => {
    render(
      <FileUpload
        label="Documentos"
        error="Envie pelo menos um documento."
        errorLive={false}
        {...uploadTexts}
      />,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Documentos")).toHaveAccessibleDescription(
      "Envie pelo menos um documento.",
    );
  });

  it("mostra o tamanho do jeito que as pessoas falam", () => {
    expect(formatFileSize(1.5 * 1024 * 1024, "pt-BR")).toBe("1,5 MB");
    expect(formatFileSize(1.5 * 1024 * 1024, "en")).toBe("1.5 MB");
  });
});

describe("Progress", () => {
  it("é uma barra de progresso com nome e valor", () => {
    render(<Progress label="Enviando documentos" value={60} locale="pt-BR" />);
    const bar = screen.getByRole("progressbar", { name: "Enviando documentos" });
    expect(bar).toHaveAttribute("aria-valuenow", "60");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    // o valor aparece em texto, com números de largura igual
    const value = screen.getByText(/60\s?%/);
    expect(value.className).toContain("tabular-nums");
  });

  it("usa o valueText na tela e no leitor de tela", () => {
    render(<Progress label="Envio" value={2} max={5} valueText="2 de 5 arquivos" />);
    const bar = screen.getByRole("progressbar", { name: "Envio" });
    expect(bar).toHaveAttribute("aria-valuetext", "2 de 5 arquivos");
    expect(screen.getByText("2 de 5 arquivos")).toBeInTheDocument();
  });

  it("no modo indeterminado não tem valor, e diz o que acontece", () => {
    render(<Progress label="Envio" value={null} valueText="Preparando" />);
    const bar = screen.getByRole("progressbar", { name: "Envio" });
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar).toHaveAttribute("aria-valuetext", "Preparando");
  });

  it("sem valor e sem valueText, não anuncia texto nenhum (nem o padrão em inglês)", () => {
    render(<Progress label="Envio" value={null} />);
    const bar = screen.getByRole("progressbar", { name: "Envio" });
    expect(bar).not.toHaveAttribute("aria-valuetext");
  });

  it("liga a ajuda à barra", () => {
    render(<Progress label="Envio" value={30} description="Pode continuar preenchendo." />);
    expect(screen.getByRole("progressbar")).toHaveAccessibleDescription(
      "Pode continuar preenchendo.",
    );
  });

  it("sem locale, escreve o número sempre do mesmo jeito (servidor e navegador iguais)", () => {
    render(<Progress label="Envio" value={60} />);
    expect(screen.getByText("60%")).toBeInTheDocument();
  });

  it("no alto contraste a barra usa a cor do sistema, e o pedaço sem valor é do módulo de movimento", () => {
    const { container, rerender } = render(<Progress label="Envio" value={40} />);
    expect(container.querySelector("[style*='translateX']")?.className).toContain("forced-mark");
    rerender(<Progress label="Envio" value={null} valueText="Preparando" />);
    const piece = container.querySelector(".motion-indeterminate");
    expect(piece?.className).toContain("forced-mark");
    // a animação mora no CSS do Hyperion, e não num <style> do componente
    expect(container.querySelector("style")).toBeNull();
  });

  it("enche a barra com transform, nunca mudando a largura", () => {
    const { container } = render(<Progress label="Envio" value={25} />);
    const fill = container.querySelector<HTMLElement>("[style*='translateX']");
    expect(fill?.style.transform).toBe("translateX(-75%)");
    expect(fill?.style.width).toBe("");
  });
});

describe("FieldError", () => {
  it("se anuncia sozinho por padrão (role=alert)", () => {
    render(<FieldError>Preencha o nome.</FieldError>);
    expect(screen.getByRole("alert")).toHaveTextContent("Preencha o nome.");
  });

  it("com live={false}, não é um alerta", () => {
    render(<FieldError live={false}>Preencha o nome.</FieldError>);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Preencha o nome.")).toBeInTheDocument();
  });

  it("Autocomplete e FileUpload repassam errorLive={false}: sem alerta, erro ligado ao campo", () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(
      <>
        <Autocomplete
          label="Raça"
          options={breeds}
          emptyText="Nenhuma raça encontrada."
          error="Escolha uma raça."
          errorLive={false}
        />
        <FileUpload
          label="Documentos"
          error="Envie pelo menos um documento."
          errorLive={false}
          {...uploadTexts}
        />
      </>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Raça" })).toHaveAccessibleDescription(
      "Escolha uma raça.",
    );
    expect(screen.getByLabelText("Documentos")).toHaveAccessibleDescription(
      "Envie pelo menos um documento.",
    );
    expect(container.innerHTML.toLowerCase()).not.toContain("errorlive");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
