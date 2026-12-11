import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { PasswordField } from "../components/password-field";

const props = { label: "Senha", toggleLabel: "Mostrar a senha" };

describe("PasswordField", () => {
  it("começa escondida, com o rótulo ligado ao campo", () => {
    render(<PasswordField {...props} />);
    const input = screen.getByLabelText("Senha");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("autocomplete", "current-password");
  });

  it("o olho é um botão de alternância: mostra e esconde, com o nome fixo", () => {
    render(<PasswordField {...props} />);
    const input = screen.getByLabelText("Senha");
    const eye = screen.getByRole("button", { name: "Mostrar a senha", pressed: false });
    expect(eye).toHaveAttribute("aria-controls", input.id);
    fireEvent.click(eye);
    expect(input).toHaveAttribute("type", "text");
    expect(eye).toHaveAttribute("aria-pressed", "true");
    expect(eye).toHaveAccessibleName("Mostrar a senha");
    fireEvent.click(eye);
    expect(input).toHaveAttribute("type", "password");
  });

  // Na tela, o estado é o desenho do olho (aberto ou cortado), e não um
  // fundo cheio na cor da marca dentro do campo
  it("o olho aberto vira o olho cortado, sem a cor do escolhido", () => {
    render(<PasswordField {...props} />);
    const eye = screen.getByRole("button", { name: "Mostrar a senha" });
    expect(eye.querySelector("svg")).toHaveClass("lucide-eye");
    fireEvent.click(eye);
    expect(eye.querySelector("svg")).toHaveClass("lucide-eye-off");
    expect(eye.className).not.toContain("control-selected");
  });

  it("sem corretor e sem maiúscula automática; colar vale", () => {
    render(<PasswordField {...props} autoComplete="new-password" />);
    const input = screen.getByLabelText("Senha");
    expect(input).toHaveAttribute("spellcheck", "false");
    expect(input).toHaveAttribute("autocapitalize", "none");
    expect(input).toHaveAttribute("autocomplete", "new-password");
    expect(input).not.toHaveAttribute("maxlength");
  });

  it("ao enviar o formulário, a senha volta a ficar escondida", () => {
    render(
      <form onSubmit={(event) => event.preventDefault()}>
        <PasswordField {...props} />
        <button type="submit">Entrar</button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mostrar a senha" }));
    const input = screen.getByLabelText("Senha");
    expect(input).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("ao voltar para a página guardada (pageshow persisted), a senha volta a ficar escondida", () => {
    render(<PasswordField {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Mostrar a senha" }));
    const input = screen.getByLabelText("Senha");
    // o fim da primeira carga também manda pageshow, sem persisted: não esconde
    fireEvent(window, new PageTransitionEvent("pageshow", { persisted: false }));
    expect(input).toHaveAttribute("type", "text");
    fireEvent(window, new PageTransitionEvent("pageshow", { persisted: true }));
    expect(input).toHaveAttribute("type", "password");
  });

  // Bibliotecas de formulário ligam o campo pelo ref: ele precisa chegar ao
  // <input>, junto com o ref interno que esconde a senha
  it("o ref de quem usa chega ao <input>, de objeto ou de função", () => {
    const objectRef = createRef<HTMLInputElement>();
    const { unmount } = render(<PasswordField {...props} ref={objectRef} />);
    expect(objectRef.current).toBe(screen.getByLabelText("Senha"));
    unmount();
    let received: HTMLInputElement | null = null;
    render(
      <PasswordField
        {...props}
        ref={(input) => {
          received = input;
        }}
      />,
    );
    expect(received).toBe(screen.getByLabelText("Senha"));
  });

  it("ajuda e erro entram no aria-describedby, e o erro marca o campo", () => {
    render(
      <PasswordField {...props} description="Use 8 letras ou mais." error="A senha está curta." />,
    );
    const input = screen.getByLabelText("Senha");
    expect(input).toHaveAccessibleDescription("Use 8 letras ou mais. A senha está curta.");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("desativado, o olho também fica desativado", () => {
    render(<PasswordField {...props} disabled />);
    expect(screen.getByLabelText("Senha")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Mostrar a senha" })).toBeDisabled();
  });

  it("o olho do Edge sai, para não haver dois botões iguais", () => {
    render(<PasswordField {...props} />);
    expect(screen.getByLabelText("Senha").className).toContain("[&::-ms-reveal]:hidden");
  });
});
