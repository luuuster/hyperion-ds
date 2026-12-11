import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import { buttonVariants } from "./button-styles.ts";
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldTextProps,
  fieldScrollMargin,
  useFieldIds,
} from "./field-parts.tsx";
import { Icon, type IconName } from "./icon.tsx";

/**
 * CAMPOS DE FORMULÁRIO
 *
 * - `Input` e `Textarea`: só a caixa de digitar, para casos especiais.
 * - A lista de opções (`Select`) fica em select.tsx.
 * - `TextField`: o campo completo, e o que deve ser usado quase sempre. Junta o
 *   rótulo visível, a caixa, o texto de ajuda e a mensagem de erro, e faz as
 *   ligações de acessibilidade sozinho:
 *     · o rótulo é um <label> ligado ao campo (clicar nele foca o campo);
 *     · ajuda e erro são ligados por aria-describedby (leitores de tela leem
 *       depois do rótulo);
 *     · com erro, o campo recebe aria-invalid, a borda muda E aparece o texto
 *       do erro, porque cor sozinha não pode ser o único sinal (WCAG 1.4.1).
 *       O texto do erro usa a cor de texto principal (contraste 7:1), com uma
 *       barra na cor de erro ao lado.
 *
 * A borda usa o token border-strong, uma cor opaca com contraste de pelo menos 3:1
 * com o fundo, exigido para o contorno de controles (WCAG 1.4.11).
 * Altura mínima de 48 px: área de toque confortável.
 */
const control = [
  "w-full rounded-field border border-field-border bg-field px-4 text-body-md text-fg-strong",
  "placeholder:text-fg-soft",
  "transition-colors duration-fast hover:border-field-border-hover",
  "aria-invalid:border-field-border-invalid aria-invalid:border-thick",
  // Desativado: fundo apagado e borda fraca. O texto continua legível (7:1),
  // porque quem enxerga pouco também precisa ler o que está no campo.
  "disabled:pointer-events-none disabled:border-mid disabled:bg-soft disabled:text-fg-mid",
  // o rótulo e a frase de erro aparecem juntos quando a página rola até o campo
  fieldScrollMargin,
];

/**
 * O visual da caixa de campo, para usar em algo que parece um campo sem ser um
 * <input> (por exemplo, o botão que abre uma busca). Assim ele muda junto com
 * o sistema, em vez de copiar as classes. Traz também a folga de rolagem do
 * campo (fieldScrollMargin), que não muda o desenho.
 *
 * `invalid` desenha a borda de erro, a mesma que o aria-invalid dá a um campo
 * de verdade. Serve para um desenho parado de campo com erro, como os exemplos
 * da documentação: num <span>, o aria-invalid não vale.
 */
export const fieldControlVariants = cva(control, {
  variants: {
    invalid: { true: "border-thick border-field-border-invalid" },
  },
});

export type InputProps = ComponentProps<"input"> & {
  /**
   * Ícone no começo da caixa, como a lupa de um campo de busca. É enfeite: o
   * rótulo do campo continua dizendo o que digitar.
   */
  icon?: IconName | undefined;
  /**
   * Ação de apagar o texto: um botão com "×" no fim da caixa, que aparece só
   * quando há texto. Pede `value` controlado (é o `value` que diz se há texto)
   * e `clearLabel`. Quem usa zera o valor aqui; o foco volta sozinho ao campo.
   */
  onClear?: (() => void) | undefined;
  /**
   * Nome do botão de apagar, lido pelo leitor de tela (o botão só tem o
   * ícone). Diga o que será apagado: "Apagar a busca", e não só "Apagar".
   * Anda em par com onClear.
   */
  clearLabel?: string | undefined;
};

export function Input({
  className,
  type = "text",
  icon,
  onClear,
  clearLabel,
  ...props
}: InputProps) {
  const clearable = Boolean(onClear && clearLabel);
  // O botão só aparece com texto e com o campo editável: sem texto, não há o
  // que apagar, e num campo desativado ou só de leitura a ação não vale.
  const hasText = props.value !== undefined && props.value !== null && String(props.value) !== "";
  const showClear = clearable && hasText && !props.disabled && !props.readOnly;
  const input = (
    <input
      type={type}
      className={cn(
        fieldControlVariants(),
        "min-h-(--ds-field-height)",
        icon && "pl-12",
        // espaço à direita para o texto não passar por baixo do botão de apagar
        clearable && "pr-12",
        // com o botão do Hyperion, o "×" do navegador no tipo "search" sai: seriam
        // dois botões iguais, e o dele não segue os tokens
        clearable &&
          type === "search" &&
          "appearance-none [&::-webkit-search-cancel-button]:appearance-none",
        className,
      )}
      {...props}
    />
  );
  if (!icon && !clearable) return input;
  return (
    <div className="relative">
      {icon ? (
        <Icon
          name={icon}
          size="sm"
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-fg-mid"
        />
      ) : null}
      {input}
      {showClear ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={(event) => {
            onClear?.();
            // o botão some depois de apagar: o foco volta ao campo, para quem
            // usa teclado não cair no começo da página (WCAG 2.4.3)
            event.currentTarget.parentElement?.querySelector("input")?.focus();
          }}
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            // 44 px de toque, centrado na altura da caixa de 48 px
            "absolute top-1/2 right-0.5 -translate-y-1/2 rounded-pill [&_svg]:size-5",
          )}
        >
          <Icon name="close" />
        </button>
      ) : null}
    </div>
  );
}

export type TextareaProps = ComponentProps<"textarea">;

export function Textarea({ className, rows = 4, ...props }: TextareaProps) {
  // Sem altura fixa: a pessoa pode aumentar a caixa, e o texto nunca é cortado.
  return (
    <textarea
      rows={rows}
      className={cn(fieldControlVariants(), "min-h-28 resize-y py-3", className)}
      {...props}
    />
  );
}

export type TextFieldProps = FieldTextProps & {
  /** Classes para o bloco inteiro (rótulo, caixa, ajuda e erro). */
  className?: string | undefined;
  /** Classes só para a caixa de digitar. */
  controlClassName?: string | undefined;
} & (
    | ({ multiline?: false } & Omit<InputProps, "aria-describedby" | "aria-invalid" | "className">)
    | ({ multiline: true } & Omit<TextareaProps, "aria-describedby" | "aria-invalid" | "className">)
  );

export function TextField({
  label,
  hint,
  description,
  error,
  // errorLive é da nossa API (vai para o FieldError): não pode chegar ao <input>
  errorLive,
  id,
  className,
  controlClassName,
  ...props
}: TextFieldProps) {
  const ids = useFieldIds(id, { label, description, error });

  const shared = {
    id: ids.fieldId,
    "aria-describedby": ids.describedBy,
    "aria-invalid": ids.invalid,
    className: controlClassName,
  } as const;

  return (
    <div className={cn("space-y-2", className)}>
      <FieldLabel htmlFor={ids.fieldId} hint={hint}>
        {label}
      </FieldLabel>
      {props.multiline ? (
        <Textarea {...omitMultiline(props)} {...shared} />
      ) : (
        <Input {...omitMultiline(props)} {...shared} />
      )}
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

// `multiline` é só da nossa API: não pode chegar ao elemento HTML
function omitMultiline<T extends { multiline?: boolean }>({ multiline: _, ...rest }: T) {
  return rest;
}

export type SwitchProps = Omit<ComponentProps<"input">, "type" | "role" | "aria-describedby"> &
  Omit<FieldTextProps, "hint"> & {
    /** Classes para o bloco inteiro (texto, interruptor, ajuda e erro). */
    className?: string | undefined;
  };

/**
 * Interruptor: liga ou desliga algo na hora (diferente da caixa de seleção,
 * que costuma valer só ao enviar um formulário). É um checkbox com
 * role="switch": leitores de tela anunciam "ligado" ou "desligado".
 *
 * Aparência: desligado é um trilho vazado, só com contorno, e a bolinha
 * pequena à esquerda; ligado, o trilho se enche com a cor de destaque e a
 * bolinha cresce e vai para a direita. O estado aparece por três sinais
 * (posição, tamanho e preenchimento), nunca só pela cor.
 */
export function Switch({
  label,
  description,
  error,
  // errorLive vai para o FieldError, nunca para o <input>
  errorLive,
  className,
  id,
  ...props
}: SwitchProps) {
  const ids = useFieldIds(id, { label, description, error });
  return (
    <div className={cn("space-y-1", className)}>
      <label
        htmlFor={ids.fieldId}
        className={cn(
          "flex min-h-target cursor-pointer items-center justify-between gap-4 text-body-md text-fg-strong",
          // desativado, só o controle esmaece; o texto continua legível
          "has-disabled:cursor-not-allowed has-disabled:text-fg-mid",
        )}
      >
        {/* min-w-0: com a letra grande, uma palavra longa quebra aqui dentro,
            e não empurra o interruptor para fora da tela (WCAG 1.4.10) */}
        <span className="min-w-0 wrap-break-word">{label}</span>
        <input
          id={ids.fieldId}
          type="checkbox"
          aria-describedby={ids.describedBy}
          aria-invalid={ids.invalid}
          // biome-ignore lint/a11y/useAriaPropsForRole: num checkbox de verdade o navegador já informa ligado/desligado
          role="switch"
          className={cn(
            // o trilho: contorno opaco (3:1 com o fundo) quando desligado
            "border-strong relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-pill border bg-surface",
            "transition-colors duration-base hover:border-field-border-hover",
            "checked:border-control-selected checked:bg-control-selected checked:hover:border-control-selected-hover checked:hover:bg-control-selected-hover",
            "disabled:opacity-disabled disabled:cursor-not-allowed",
            // a bolinha (a borda transparente só aparece no modo de alto contraste do sistema)
            "before:absolute before:top-0.75 before:left-0.75 before:size-5 before:rounded-pill",
            "before:border before:border-transparent before:bg-fg-soft",
            "before:scale-knob before:transition-[translate,scale,background-color] before:duration-base before:ease-out",
            "active:before:scale-knob-press hover:before:bg-fg-strong",
            "checked:before:translate-x-5 checked:before:scale-100 checked:before:bg-control-selected-fg",
            "checked:active:before:scale-knob-press checked:hover:before:bg-control-selected-fg",
            "aria-invalid:border-thick aria-invalid:border-field-border-invalid",
            fieldScrollMargin,
          )}
          {...props}
        />
      </label>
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

// A Checkbox mora em checkbox.tsx (o estado parcial pede um ref, de navegador);
// continua saindo daqui também, para hyperion-ds/components/field seguir valendo
export {
  Checkbox,
  CheckboxGroup,
  type CheckboxGroupProps,
  type CheckboxProps,
} from "./checkbox.tsx";
