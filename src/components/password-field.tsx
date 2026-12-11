"use client";

// "use client": o campo guarda se a senha está à vista e ouve o envio do
// formulário. Marcado como cliente, ele pode ser usado direto numa página de
// servidor.
import { Toggle } from "@base-ui/react/toggle";
import { type ComponentProps, useCallback, useState } from "react";
import { cn } from "../lib/cn.ts";
import { useMergedRefs } from "../lib/refs.ts";
import { buttonVariants } from "./button-styles.ts";
import { fieldControlVariants } from "./field.tsx";
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldTextProps,
  useFieldIds,
} from "./field-parts.tsx";
import { Icon } from "./icon.tsx";

/**
 * CAMPO DE SENHA (PasswordField) — o campo de senha com o botão do olho, que
 * mostra e esconde o que foi digitado. É o "Password input" do GOV.UK e o
 * PasswordInput do Chakra e do Mantine. Tem o rótulo, a ajuda e o erro de
 * todo campo do Hyperion (field-parts.tsx).
 *
 * De onde vem cada escolha:
 *   - a senha começa escondida. O olho é um botão de alternância (o
 *     "toggle button" da WAI-ARIA) com o nome fixo ("Mostrar a senha"), e o
 *     leitor de tela diz "pressionado" quando a senha está à vista;
 *   - na tela, o olho aberto vira o olho cortado, sem fundo cheio, como no
 *     Material, no Carbon, no Chakra e no Mantine: um círculo na cor da
 *     marca dentro do campo disputaria com o botão principal da tela;
 *   - do GOV.UK, que testou com pessoas: ao enviar o formulário, a senha
 *     volta a ficar escondida, para não ficar à vista na tela seguinte. O
 *     mesmo ao voltar para a página pelo botão voltar do navegador;
 *   - o corretor não sublinha a senha, e o celular não põe a primeira letra em
 *     maiúscula sozinho;
 *   - colar vale, e não há limite de letras: quem usa um gerenciador de
 *     senhas cola senhas longas.
 *
 * O olho do próprio Edge sai: seriam dois botões iguais.
 *
 *   <PasswordField label="Senha" toggleLabel="Mostrar a senha" />
 *   <PasswordField
 *     label="Crie uma senha"
 *     toggleLabel="Mostrar a senha"
 *     autoComplete="new-password"
 *     description="Use 8 letras ou mais."
 *   />
 */
export type PasswordFieldProps = FieldTextProps &
  Omit<
    ComponentProps<"input">,
    | "type"
    | "autoComplete"
    | "spellCheck"
    | "autoCapitalize"
    | "autoCorrect"
    | "aria-describedby"
    | "aria-invalid"
    | "className"
  > & {
    /**
     * Nome do botão do olho, que não muda com o estado: "Mostrar a senha".
     * Com dois campos de senha na tela, diga qual: "Mostrar a senha nova".
     */
    toggleLabel: string;
    /**
     * Ajuda o gerenciador de senhas: current-password para entrar (o padrão)
     * e new-password para criar ou trocar a senha.
     */
    autoComplete?: "current-password" | "new-password" | undefined;
    /** Classes para o bloco inteiro (rótulo, caixa, ajuda e erro). */
    className?: string | undefined;
    /** Classes só para a caixa de digitar. */
    controlClassName?: string | undefined;
  };

export function PasswordField({
  label,
  hint,
  description,
  error,
  // errorLive é da nossa API (vai para o FieldError): não pode chegar ao <input>
  errorLive,
  toggleLabel,
  autoComplete = "current-password",
  id,
  className,
  controlClassName,
  disabled,
  ref,
  ...props
}: PasswordFieldProps) {
  const ids = useFieldIds(id, { label, description, error });
  const [visible, setVisible] = useState(false);

  // Volta a esconder a senha ao enviar o formulário e ao voltar para a
  // página pelo botão voltar do navegador, que pode trazer a página guardada
  // como estava, com a senha à vista (persisted). O pageshow da primeira
  // carga não conta: a pessoa pode já ter apertado o olho. O ref de função
  // liga e desliga os avisos junto com o campo.
  const hideOnLeave = useCallback((input: HTMLInputElement | null) => {
    if (!input) return;
    const stop = new AbortController();
    const hide = () => setVisible(false);
    input.form?.addEventListener("submit", hide, { signal: stop.signal });
    window.addEventListener(
      "pageshow",
      (event) => {
        if (event.persisted) hide();
      },
      { signal: stop.signal },
    );
    return () => stop.abort();
  }, []);
  const inputRef = useMergedRefs(hideOnLeave, ref);

  return (
    <div className={cn("space-y-2", className)}>
      <FieldLabel htmlFor={ids.fieldId} hint={hint}>
        {label}
      </FieldLabel>
      <div className="relative">
        <input
          ref={inputRef}
          id={ids.fieldId}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          disabled={disabled}
          aria-describedby={ids.describedBy}
          aria-invalid={ids.invalid}
          className={cn(
            fieldControlVariants(),
            "min-h-(--ds-field-height)",
            // espaço à direita para o texto não passar por baixo do olho
            "pr-14",
            // o olho do Edge (::-ms-reveal) sai: o nosso já faz isso
            "[&::-ms-reveal]:hidden",
            controlClassName,
          )}
          {...props}
        />
        <Toggle
          pressed={visible}
          onPressedChange={setVisible}
          disabled={disabled}
          aria-label={toggleLabel}
          aria-controls={ids.fieldId}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm", iconOnly: true }),
            // 44 px de toque, centrado na altura da caixa de 48 px
            "absolute top-1/2 right-0.5 -translate-y-1/2 rounded-pill",
          )}
        >
          <Icon name={visible ? "eye-off" : "eye"} />
        </Toggle>
      </div>
      {description ? (
        <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>
      ) : null}
      {error ? (
        <FieldError id={ids.errorId} live={errorLive}>
          {error}
        </FieldError>
      ) : null}
    </div>
  );
}
