"use client";

import { cva } from "class-variance-authority";
import type { ClipboardEvent, ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import { useFieldValue } from "../lib/form-reset.ts";
import { useMergedRefs } from "../lib/refs.ts";
import {
  type ControlSize,
  type ControlTone,
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldTextProps,
  fieldScrollMargin,
  useFieldIds,
} from "./field-parts.tsx";

/**
 * CAMPO DE CÓDIGO EM CAIXINHAS (CodeField): um código curto, só de números,
 * desenhado como uma caixinha por número, como o código do SMS (6) ou o
 * código de segurança do cartão (3).
 *
 * Por baixo é UM campo só, de verdade, deitado atrás das caixinhas e
 * transparente: o celular abre o teclado de números e sugere o código do SMS
 * (autoComplete one-time-code), colar funciona ("482 913" vira 482913) e o
 * leitor de tela lê um campo com rótulo, e não seis campos soltos. As
 * caixinhas só mostram o que foi digitado e onde entra o próximo número.
 *
 * O cursor fica no fim (o texto é invisível, e um cursor no meio confundiria):
 * o apagar tira o último número, como nos apps. Uma seleção continua valendo
 * (selecionar tudo e apagar limpa o código), e colar um código inteiro troca o
 * que havia, mesmo com o campo cheio (auditoria de 2026-12-01: antes, o código
 * novo ia para o fim e era cortado, e o antigo ficava). O foco aparece na
 * caixinha da vez, com o contorno de foco.
 */
export type CodeFieldProps = FieldTextProps &
  Omit<
    ComponentProps<"input">,
    "value" | "defaultValue" | "onChange" | "size" | "type" | "inputMode" | "maxLength"
  > & {
    /** O código digitado até agora, só números (controlado, junto com onValueChange). */
    value?: string | undefined;
    /** O código de partida, quando o campo cuida do próprio valor. */
    defaultValue?: string | undefined;
    /** Chamado com o código novo, já sem o que não é número e cortado no tamanho. */
    onValueChange?: ((value: string) => void) | undefined;
    /** Quantos números o código tem (uma caixinha para cada). */
    length: number;
    /** Conferindo o código: as caixinhas pulsam e o foco vai para o grupo. */
    busy?: boolean | undefined;
    /**
     * O que o leitor de tela ouve enquanto confere, como "Conferindo o código".
     * O pulsar das caixinhas só se vê; com isto, quem não vê também sabe.
     */
    busyLabel?: string | undefined;
    /** md (48 px, como os outros campos) ou lg (72 px, com o rótulo e a ajuda no meio). */
    size?: ControlSize | undefined;
    /** A cor da caixinha da vez e da preenchida no lg: o destaque (default) ou a cor de apoio (brand-secondary). */
    tone?: ControlTone | undefined;
    /** Classe do número dentro da caixinha, para uma entrada animada da marca. */
    digitClassName?: string | undefined;
  };

/*
 * A caixinha de cada número, num cva só (o mesmo padrão do Progress e do
 * Slider): a caixa de campo, com os tokens do campo (os mesmos do TextField),
 * e os estados. No lg, a caixinha preenchida ganha a cor do tom (sem crescer:
 * as caixinhas ficam do mesmo tamanho); no md, ela cresce de leve. A borda é
 * a dos outros campos do mesmo tamanho: fina no md, grossa no lg.
 */
const codeDigitVariants = cva(
  [
    "flex items-center justify-center rounded-field border-field-border bg-field font-display text-fg-strong tabular-nums",
    "transition-[border-color,background-color,scale] duration-fast ease-out",
  ],
  {
    variants: {
      size: {
        md: "min-h-(--ds-field-height) border text-heading-md",
        lg: "border-thick min-h-(--ds-field-height-lg) text-heading-lg",
      },
      tone: { default: "", "accent-2": "" },
      filled: { true: "", false: "" },
      /** A caixinha onde o próximo número entra. */
      turn: { true: "group-has-[input:focus-visible]/code:focus-ring-on", false: "" },
      /** Com erro, a borda engrossa e fica vermelha, como nos outros campos. */
      invalid: {
        true: "border-thick border-field-border-invalid group-hover/code:border-field-border-invalid",
        false: "",
      },
      busy: { true: "motion-pulse", false: "" },
      /** Desativado: o mesmo dos outros campos (fundo apagado, texto legível). */
      // o hover só no ativo: desativado, a caixinha não reage ao mouse
      disabled: {
        true: "border-mid bg-soft text-fg-mid",
        false: "group-hover/code:border-field-border-hover",
      },
    },
    compoundVariants: [
      // crescer é a resposta a quem digita: conferindo ou desativado, ninguém
      // digita, e a caixinha fica do tamanho das outras (antes crescia também
      // ali, e o espaço entre elas caía de 8 para 5 px; conferência de
      // 2026-12-02, D052)
      {
        size: "md",
        filled: true,
        invalid: false,
        busy: false,
        disabled: false,
        class: "scale-lift",
      },
      // desativado, a cor do tom também sai: fica o fundo apagado dos campos
      // (antes isso dependia da ordem das classes no CSS gerado)
      {
        size: "lg",
        filled: true,
        invalid: false,
        disabled: false,
        tone: "default",
        class: "bg-brand-soft border-brand-strong",
      },
      {
        size: "lg",
        filled: true,
        invalid: false,
        disabled: false,
        tone: "accent-2",
        class: "bg-soft border-brand-secondary-strong",
      },
      { turn: true, tone: "default", class: "group-focus-within/code:border-focus" },
      {
        turn: true,
        tone: "accent-2",
        class: "group-focus-within/code:border-brand-secondary-strong",
      },
    ],
  },
);

/** Só os números, até o tamanho do código. */
const digitsOf = (text: string, length: number) => text.replace(/\D/g, "").slice(0, length);

/** Põe o cursor no fim, quando não há nada selecionado. */
function caretToEnd(input: HTMLInputElement) {
  if (input.selectionStart !== input.selectionEnd) return;
  input.setSelectionRange(input.value.length, input.value.length);
}

export function CodeField({
  value,
  defaultValue = "",
  onValueChange,
  length,
  label,
  hint,
  description,
  error,
  errorLive,
  busy = false,
  busyLabel,
  size = "md",
  tone = "default",
  digitClassName,
  autoComplete = "one-time-code",
  id,
  className,
  disabled,
  readOnly,
  onFocus,
  onClick,
  onSelect,
  onPaste,
  "aria-describedby": describedByProp,
  "aria-invalid": invalidProp,
  ref,
  ...props
}: CodeFieldProps) {
  const ids = useFieldIds(id, { description, error }, describedByProp);
  // sozinho (sem value), o campo guarda o próprio código e volta ao de partida
  // quando o formulário é limpo (antes ficava com o código antigo)
  const [code, change, resetRef] = useFieldValue(
    value,
    digitsOf(defaultValue, length),
    onValueChange,
  );
  const inputRef = useMergedRefs<HTMLInputElement>(resetRef, ref);
  const large = size === "lg";
  const digits = Array.from({ length }, (_, index) => code[index] ?? "");
  const turn = Math.min(code.length, length - 1);
  // inválido com a mensagem (error) ou sem ela, quando quem usa mostra o erro
  // em outro lugar e marca o campo com aria-invalid
  const invalid = Boolean(error) || invalidProp === true || invalidProp === "true";

  return (
    <div className={cn(large ? "space-y-4 text-center" : "space-y-2", className)}>
      <div className={cn(large && "flex justify-center")}>
        <FieldLabel htmlFor={ids.fieldId} hint={hint}>
          {label}
        </FieldLabel>
      </div>
      <div className="group/code relative">
        <input
          {...props}
          ref={inputRef}
          id={ids.fieldId}
          type="text"
          inputMode="numeric"
          autoComplete={autoComplete}
          value={code}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={ids.describedBy}
          aria-busy={busy || undefined}
          // sem maxLength: colar "482 913" (o SMS costuma separar) perderia um
          // número antes de o espaço sair; aqui limpa primeiro e corta depois
          // Desativado, nada muda. A pessoa já não chega a ele (o navegador não
          // dá o foco a um campo desativado), mas um valor posto por script
          // passava (pesquisa de 2026-12-09, R-010)
          onChange={(event) => {
            if (!disabled) change(digitsOf(event.currentTarget.value, length));
          }}
          // Colar um código inteiro troca o que havia, mesmo com o campo cheio.
          // Só leitura ou desativado, nada muda: o navegador já não cola nesses
          // campos, mas esta troca é nossa e passava por cima deles (auditoria
          // de 2026-12-09; a mesma trava do OTPField da Base UI)
          onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
            onPaste?.(event);
            const pasted = digitsOf(event.clipboardData.getData("text"), length);
            if (event.defaultPrevented || disabled || readOnly || pasted.length < length) return;
            event.preventDefault();
            change(pasted);
          }}
          onFocus={(event) => {
            caretToEnd(event.currentTarget);
            onFocus?.(event);
          }}
          onClick={(event) => {
            caretToEnd(event.currentTarget);
            onClick?.(event);
          }}
          // nas setas e no Home o cursor volta ao fim; uma seleção fica
          onSelect={(event) => {
            caretToEnd(event.currentTarget);
            onSelect?.(event);
          }}
          // O texto do campo é invisível: quem mostra os números são as
          // caixinhas. No alto contraste do Windows o sistema troca a cor
          // transparente pela cor do texto, e os números do campo apareciam
          // amontoados por cima da primeira caixinha. Com erro, conferindo ou
          // desativado nenhuma caixinha cresce (D052), e sem o scale elas ficam
          // embaixo do campo, que tem position absolute (auditoria de
          // 2026-12-09). forced-color-adjust-none mantém o texto, o fundo e a
          // seleção transparentes; o anel de foco do alto contraste continua,
          // porque a regra de :focus-visible da base usa !important.
          className={cn(
            "absolute inset-0 w-full cursor-text bg-transparent text-transparent caret-transparent outline-hidden forced-color-adjust-none selection:bg-transparent disabled:cursor-not-allowed",
            // cobre as caixinhas: a folga de rolagem vale para elas
            fieldScrollMargin,
          )}
        />
        {/* as caixinhas são só o desenho: não recebem o toque, que passa para
            o campo de verdade (sem isso, uma caixinha que cresce ficaria na
            frente dele e o clique tiraria o foco) */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none grid",
            large ? "gap-3" : "gap-2",
            // conferindo, nenhuma caixinha é a da vez: o contorno de foco vai
            // para o grupo inteiro, para o foco nunca sumir (WCAG 2.4.7)
            busy && "rounded-field group-has-[input:focus-visible]/code:focus-ring-on",
          )}
          style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}
        >
          {digits.map((digit, index) => {
            const isTurn = index === turn && !busy && !disabled;
            return (
              <span
                // as caixinhas são fixas e nunca mudam de ordem
                // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa do código
                key={index}
                className={codeDigitVariants({
                  size,
                  tone,
                  filled: Boolean(digit),
                  turn: isTurn,
                  invalid,
                  busy,
                  disabled: Boolean(disabled),
                })}
              >
                {digit ? (
                  // a chave muda com o número: a entrada animada toca de novo a cada um
                  <span key={digit} className={cn("inline-block", digitClassName)}>
                    {digit}
                  </span>
                ) : null}
                {/* no lg, o tracinho de onde o próximo número entra (só com o foco no campo) */}
                {large && isTurn && !digit ? (
                  <span
                    className={cn(
                      "h-10 w-0.5 rounded-pill opacity-0 group-focus-within/code:opacity-100",
                      tone === "default" ? "bg-border-focus" : "bg-brand-secondary-strong",
                    )}
                  />
                ) : null}
              </span>
            );
          })}
        </div>
      </div>
      {/* a conferência em texto, para o leitor de tela: a área existe sempre,
          e o texto entra quando começa (assim ele é anunciado) */}
      <span role="status" aria-live="polite" className="sr-only">
        {busy && busyLabel ? busyLabel : null}
      </span>
      {description ? (
        <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>
      ) : null}
      {/* anunciado ao aparecer: o foco já está no campo e não leria o erro de novo */}
      {error ? (
        <FieldError id={ids.errorId} live={errorLive}>
          {error}
        </FieldError>
      ) : null}
    </div>
  );
}
