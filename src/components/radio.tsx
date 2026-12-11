"use client";

import { Radio as Base } from "@base-ui/react/radio";
import { RadioGroup as BaseGroup } from "@base-ui/react/radio-group";
import { type FocusEventHandler, type ReactNode, type Ref, useId, useState } from "react";
import { cn } from "../lib/cn.ts";
import { useFieldValue, useFormReset } from "../lib/form-reset.ts";
import { useMergedRefs } from "../lib/refs.ts";
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldTextProps,
  fieldScrollMargin,
  useFieldIds,
} from "./field-parts.tsx";

/**
 * GRUPO DE OPÇÕES (radio) — a pessoa escolhe UMA entre poucas opções, todas à
 * vista. Com muitas opções (6 ou mais), use o Select.
 *
 * Feito sobre a Base UI, que segue o padrão do WAI-ARIA: Tab entra no grupo,
 * as setas trocam a opção e Espaço marca. O grupo tem um rótulo obrigatório,
 * que é o nome dele para leitores de tela.
 *
 * A opção escolhida é marcada pela bolinha preenchida, não só pela cor.
 *
 * Levar o foco ao grupo (num erro ao enviar, por exemplo): passe um ref e
 * chame ref.current.focus(). O foco vai para a opção marcada ou, sem nenhuma
 * marcada, para a primeira que pode ser escolhida, como faz o Tab. É o jeito
 * da Base UI (o inputRef dela): o ref aponta para o campo escondido do
 * grupo, que repassa o foco para a opção.
 *
 *   <RadioGroup
 *     label="Como prefere o contato?"
 *     defaultValue="email"
 *     options={[
 *       { value: "email", label: "E-mail" },
 *       { value: "telefone", label: "Telefone" },
 *     ]}
 *   />
 */
export type RadioOption = {
  value: string;
  label: string;
  /** Uma linha de ajuda abaixo do texto da opção. */
  description?: string | undefined;
  disabled?: boolean | undefined;
  /**
   * Desenho pequeno entre a bolinha e o texto: a amostra de uma forma ou de
   * uma cor. É enfeite (fica escondido do leitor de tela): o texto da opção
   * continua dizendo tudo.
   */
  preview?: ReactNode | undefined;
};

export type RadioGroupProps = FieldTextProps & {
  /** As opções, na ordem em que aparecem. */
  options: readonly RadioOption[];
  /**
   * Opção escolhida, quando quem usa controla o estado. null: controlado e
   * ainda sem nada marcado (undefined deixaria o componente guardar sozinho).
   */
  value?: string | null | undefined;
  /** Opção escolhida ao abrir. */
  defaultValue?: string | undefined;
  /** Chamado quando a pessoa marca uma opção. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Chamado quando o foco sai do grupo (para conferir ao sair). */
  onBlur?: FocusEventHandler<HTMLDivElement> | undefined;
  /**
   * Nome do campo ao enviar um formulário. Sem ele e com required, o grupo cria
   * um nome (com useId), e esse nome vai no envio junto com a opção: passe um
   * name se o valor vai para o servidor.
   */
  name?: string | undefined;
  /**
   * id do formulário dono do campo, quando ele fica fora do <form> (o
   * atributo form): o valor vai no envio e volta ao de partida quando ele é limpo.
   */
  form?: string | undefined;
  /** Desativa o grupo inteiro (para uma opção só, use disabled na opção). */
  disabled?: boolean | undefined;
  /**
   * Grupo obrigatório: o formulário não é enviado sem uma opção marcada. Na
   * tentativa de enviar sem opção, a mensagem do navegador aparece embaixo do
   * grupo e é anunciada (o error de quem usa vem antes); some quando uma
   * opção é marcada ou o formulário é limpo.
   */
  required?: boolean | undefined;
  /** Classes para o bloco inteiro. */
  className?: string | undefined;
  /** Base dos ids do rótulo, da ajuda e das opções. Sem ele, um id único é criado. */
  id?: string | undefined;
  /**
   * Para levar o foco ao grupo: ref.current.focus() foca a opção marcada ou a
   * primeira que pode ser escolhida. Não marca nenhuma opção.
   */
  ref?: Ref<HTMLInputElement> | undefined;
};

export function RadioGroup({
  label,
  hint,
  options,
  description,
  error,
  errorLive,
  value,
  defaultValue,
  onValueChange,
  onBlur,
  name,
  form,
  disabled,
  required,
  className,
  id: idProp,
  ref,
}: RadioGroupProps) {
  // controlado (value) ou guardando o próprio; volta ao de partida quando o
  // formulário é limpo, como os campos nativos
  const [current, change, resetRef] = useFieldValue<string | null>(
    value,
    defaultValue ?? null,
    (next) => {
      if (next !== null) onValueChange?.(next);
    },
    form,
  );
  // A mensagem do navegador quando o formulário tentou ir sem opção. O balão
  // dele nasce no campo escondido da Base UI, e o foco passa para a bolinha:
  // no Chrome 158, a mensagem não chegava ao leitor de tela (auditoria de
  // acessibilidade de 2026-12-10). Aqui ela vai para o FieldError, ligado ao
  // grupo, como no Calendar e no useFormValidation do React Aria. O balão
  // continua: é ele que leva o foco à primeira opção. Some quando uma opção é
  // marcada e quando o formulário é limpo; o `error` de quem usa vem antes.
  const [missing, setMissing] = useState<string | null>(null);
  if (current !== null && missing !== null) setMissing(null);
  const missingResetRef = useFormReset(() => setMissing(null), form);
  const groupRef = useMergedRefs<HTMLElement>(resetRef, missingResetRef);
  const shownError = error ?? missing ?? undefined;
  const {
    fieldId: id,
    labelId,
    descriptionId,
    errorId,
    describedBy,
    invalid,
  } = useFieldIds(idProp, {
    label,
    description,
    error: shownError,
  });
  // Com required e sem name, o grupo cria um nome. Sem nome, cada opção
  // escondida da Base UI fica num grupo só dela. O Chrome não confere opção
  // obrigatória sem nome, e o formulário ia sem nada marcado; pela regra do
  // HTML, cada opção desmarcada ficaria inválida, e o formulário não iria nem
  // com uma escolhida (revisão de 2026-12-10). React Aria e Mantine também
  // criam um nome com useId; um id novo, e não o id do grupo, para não juntar
  // com outro campo do formulário.
  const autoName = useId();
  const groupName = name ?? (required ? autoName : undefined);

  return (
    <BaseGroup
      aria-labelledby={labelId}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      ref={groupRef}
      value={current}
      onValueChange={(next) => {
        if (typeof next === "string") change(next);
      }}
      onBlur={(event) => {
        // só quando o foco sai do grupo, e não ao passar de uma opção a outra
        if (!event.currentTarget.contains(event.relatedTarget)) onBlur?.(event);
      }}
      // o aviso de inválido não sobe (não faz bubble): o grupo o pega na
      // descida (capture), vindo de qualquer opção
      onInvalidCapture={(event) => {
        if (event.target instanceof HTMLInputElement) {
          setMissing(event.target.validationMessage || null);
        }
      }}
      name={groupName}
      form={form}
      disabled={disabled}
      required={required}
      // o campo escondido da opção marcada (ou da primeira livre): ao receber o
      // foco, a Base UI passa o foco para a opção
      inputRef={ref}
      className={cn("space-y-1", className)}
    >
      <FieldLabel id={labelId} hint={hint}>
        {label}
      </FieldLabel>
      {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
      <div>
        {options.map((option, index) => {
          // id pela posição, não pelo valor: um valor com espaço quebraria o aria-labelledby
          const optionId = `${id}-opcao-${index}`;
          return (
            // O <label> envolve o controle: a linha inteira é clicável (44 px de altura)
            // biome-ignore lint/a11y/noLabelWithoutControl: o controle da Base UI está dentro do label
            <label
              key={option.value}
              className={cn(
                "group/campo flex min-h-target cursor-pointer items-center gap-3 py-1.5 text-body-md text-fg-strong has-data-disabled:cursor-not-allowed has-data-disabled:text-fg-mid",
                // A folga de rolagem (fieldScrollMargin) também no campo
                // escondido da Base UI: é até ele que o navegador rola quando
                // o envio para no grupo vazio, antes de o foco passar para a
                // bolinha (medido no Chrome 158). A classe vai escrita
                // inteira porque o Tailwind só gera classes completas: ao
                // mudar fieldScrollMargin, mude aqui também (o teste
                // field-scroll-margin confere as duas)
                "[&>input]:scroll-my-16",
              )}
            >
              <Base.Root
                value={option.value}
                disabled={option.disabled}
                // nome e ajuda ligados direto aos textos: funciona igual em todo leitor de tela
                aria-labelledby={`${optionId}-rotulo`}
                aria-describedby={option.description ? `${optionId}-ajuda` : undefined}
                className={cn(
                  "border-strong grid size-5 shrink-0 place-items-center rounded-pill border bg-surface",
                  "transition-[border-color,scale] duration-fast ease-out",
                  // pressionada (em qualquer ponto da linha), a bolinha afunda um pouco
                  "group-active/campo:scale-press data-disabled:scale-100",
                  "data-checked:border-control-selected",
                  // grupo com erro: borda de erro em todas as bolinhas
                  // (com erro, a borda continua de erro mesmo com o mouse em cima)
                  invalid
                    ? "border-thick border-field-border-invalid"
                    : "hover:border-field-border-hover",
                  "data-disabled:opacity-disabled",
                  fieldScrollMargin,
                )}
              >
                {/* A bolinha entra e sai crescendo e esmaecendo de leve (só transform e opacidade) */}
                <Base.Indicator className="data-starting-style:scale-pop data-ending-style:scale-pop size-2.5 rounded-pill forced-mark bg-control-selected transition-[scale,opacity] duration-fast ease-out data-ending-style:opacity-0 data-starting-style:opacity-0" />
              </Base.Root>
              {option.preview ? (
                // opção desativada: a amostra apaga junto com a bolinha e o texto
                <span
                  aria-hidden="true"
                  className="group-has-data-disabled/campo:opacity-disabled flex shrink-0 items-center"
                >
                  {option.preview}
                </span>
              ) : null}
              {/* min-w-0: com a letra grande, uma palavra longa quebra aqui
                  dentro, e a bolinha e a amostra ficam na tela (WCAG 1.4.10) */}
              <span className="min-w-0 space-y-0.5 wrap-break-word">
                <span id={`${optionId}-rotulo`} className="block">
                  {option.label}
                </span>
                {option.description ? (
                  <span id={`${optionId}-ajuda`} className="block text-caption text-fg-mid">
                    {option.description}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      {shownError ? (
        <FieldError id={errorId} live={errorLive}>
          {shownError}
        </FieldError>
      ) : null}
    </BaseGroup>
  );
}
