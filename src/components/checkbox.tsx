"use client";

// "use client": o estado "parcialmente marcada" (indeterminate) é uma
// propriedade do <input> no navegador, e não um atributo do HTML; só um ref
// consegue ligar. O componente continua podendo ser usado numa página de
// servidor.
import { type ComponentProps, type ReactNode, useCallback, useRef } from "react";
import { cn } from "../lib/cn.ts";
import { useMergedRefs } from "../lib/refs.ts";
import {
  FieldDescription,
  FieldError,
  type FieldTextProps,
  fieldScrollMargin,
  useFieldIds,
} from "./field-parts.tsx";
import { Icon } from "./icon.tsx";

export type CheckboxProps = Omit<ComponentProps<"input">, "type" | "aria-describedby"> &
  Omit<FieldTextProps, "hint"> & {
    /**
     * Parcialmente marcada: o "selecionar todos" de uma lista em que só alguns
     * itens estão marcados. A caixa mostra um traço, e o leitor de tela ouve
     * "parcialmente marcada" (aria-checked="mixed", do próprio navegador).
     * Quem manda é esta prop: o clique não tira o traço sozinho. Para sair do
     * parcial, troque o valor no onChange.
     */
    indeterminate?: boolean | undefined;
    /** Classes para o bloco inteiro (caixa, texto, ajuda e erro). */
    className?: string | undefined;
  };

/**
 * Caixa de seleção. É um <input type="checkbox"> de verdade, então teclado
 * (Espaço), formulários e leitores de tela funcionam sem nada extra. A linha
 * inteira é clicável e tem 44 px de altura.
 *
 * Aparência: a caixa do navegador é escondida e redesenhada com os tokens.
 * Vazia, é só contorno (3:1 com o fundo); marcada, se enche com a cor do
 * escolhido e ganha o sinal de "certo"; parcialmente marcada, um traço. O
 * estado aparece pelo sinal, nunca só pela cor. O sinal é um desenho por cima
 * da caixa, que não recebe cliques.
 */
export function Checkbox({
  label,
  description,
  error,
  // errorLive vai para o FieldError, nunca para o <input>
  errorLive,
  indeterminate = false,
  className,
  id,
  ref,
  onChange,
  ...props
}: CheckboxProps) {
  const ids = useFieldIds(id, { description, error });
  // O parcial que está valendo na tela, guardado quando o React liga o ref
  // (depois de cada mudança da prop). O onChange lê daqui, e não da prop da
  // renderização do clique: se quem usa renderiza de novo dentro do próprio
  // onChange (flushSync), o valor novo já está aqui.
  const mixed = useRef(indeterminate);
  // o estado parcial liga no próprio campo, e o ref de quem usa também o recebe
  const setMixed = useCallback(
    (node: HTMLInputElement | null) => {
      mixed.current = indeterminate;
      if (node) node.indeterminate = indeterminate;
    },
    [indeterminate],
  );
  const inputRef = useMergedRefs<HTMLInputElement>(setMixed, ref);
  return (
    <div className={cn("space-y-1", className)}>
      <label
        htmlFor={ids.fieldId}
        className="group/campo flex min-h-target cursor-pointer items-center gap-3 text-body-md text-fg-strong has-disabled:cursor-not-allowed has-disabled:text-fg-mid"
      >
        {/* Desativada, só a caixa esmaece; o texto ao lado continua legível.
            Pressionada (mouse ou toque em qualquer ponto da linha), a caixa afunda um pouco. */}
        <span className="group-active/campo:scale-press has-disabled:opacity-disabled relative grid size-5 shrink-0 place-items-center transition-[scale] duration-fast ease-out has-disabled:scale-100">
          <input
            id={ids.fieldId}
            type="checkbox"
            aria-describedby={ids.describedBy}
            aria-invalid={ids.invalid}
            ref={inputRef}
            className={cn(
              "peer border-strong absolute inset-0 cursor-pointer appearance-none rounded-sm border bg-surface",
              "transition-colors duration-fast hover:border-field-border-hover",
              "aria-invalid:border-thick aria-invalid:border-field-border-invalid",
              "checked:border-control-selected checked:bg-control-selected checked:hover:border-control-selected-hover checked:hover:bg-control-selected-hover",
              "indeterminate:border-control-selected indeterminate:bg-control-selected indeterminate:hover:border-control-selected-hover indeterminate:hover:bg-control-selected-hover",
              // alto contraste do sistema: marcada, a caixa se enche com a cor de seleção
              "checked:forced-selected indeterminate:forced-selected",
              "disabled:cursor-not-allowed",
              // a caixa que falta marcar ("Aceito os termos") aparece com o erro
              fieldScrollMargin,
            )}
            {...props}
            onChange={(event) => {
              onChange?.(event);
              // O navegador tira o parcial a cada clique, e a prop é a mesma:
              // sem uma renderização com valor novo, o ref não roda de novo, e
              // o traço sumia enquanto quem usa ainda dizia "parcial"
              // (auditoria de 2026-12-09). Aqui o campo volta ao que vale. Se
              // quem usa trocar o parcial no onChange, a renderização seguinte
              // aplica o valor novo. É o que o React Aria faz: o parcial é só
              // de quem usa e fica com qualquer interação.
              event.currentTarget.indeterminate = mixed.current;
            }}
          />
          {/* O sinal de "certo": aparece crescendo um pouco quando a caixa é marcada */}
          <Icon
            name="check"
            // traço um pouco mais grosso: o sinal é pequeno e precisa aparecer
            strokeWidth="2.5"
            className="scale-pop pointer-events-none relative size-3.5 forced-on-selected text-control-selected-fg opacity-0 transition-[opacity,scale] duration-fast ease-out peer-checked:scale-100 peer-checked:opacity-100 peer-indeterminate:hidden"
          />
          {/* O traço do "parcialmente marcada", no mesmo lugar do sinal */}
          <Icon
            name="minus"
            strokeWidth="2.5"
            className="scale-pop pointer-events-none absolute size-3.5 forced-on-selected text-control-selected-fg opacity-0 transition-[opacity,scale] duration-fast ease-out peer-indeterminate:scale-100 peer-indeterminate:opacity-100"
          />
        </span>
        {/* min-w-0: com a letra grande, uma palavra longa quebra aqui dentro,
            e não empurra o texto para fora da tela (WCAG 1.4.10) */}
        <span className="min-w-0 wrap-break-word">{label}</span>
      </label>
      {description ? (
        <FieldDescription id={ids.descriptionId} className="pl-8">
          {description}
        </FieldDescription>
      ) : null}
      {error ? (
        <FieldError id={ids.errorId} live={errorLive} className="ml-8">
          {error}
        </FieldError>
      ) : null}
    </div>
  );
}

export type CheckboxGroupProps = FieldTextProps & {
  /** As caixas do grupo (Checkbox). */
  children: ReactNode;
  /** Desativa todas as caixas do grupo. */
  disabled?: boolean | undefined;
  /** Classes para o bloco inteiro. */
  className?: string | undefined;
  /** Base dos ids do nome, da ajuda e do erro. Sem ele, um id único é criado. */
  id?: string | undefined;
};

/**
 * GRUPO DE CAIXAS (CheckboxGroup) — várias caixas de um mesmo assunto, com o
 * nome do grupo sempre à vista: "Que tipo de pet você aceita?". É um
 * <fieldset> com <legend>, o grupo do próprio HTML: o leitor de tela diz o
 * nome do grupo ao entrar nele, e a ajuda e o erro valem para o grupo todo.
 * `disabled` desativa todas as caixas de uma vez (também do HTML).
 *
 *   <CheckboxGroup label="Porte" description="Pode marcar mais de um.">
 *     <Checkbox name="porte" value="pequeno" label="Pequeno" />
 *     <Checkbox name="porte" value="grande" label="Grande" />
 *   </CheckboxGroup>
 */
export function CheckboxGroup({
  label,
  hint,
  description,
  error,
  errorLive,
  disabled,
  className,
  id,
  children,
}: CheckboxGroupProps) {
  const ids = useFieldIds(id, { description, error });
  return (
    <fieldset
      id={id}
      disabled={disabled}
      aria-describedby={ids.describedBy}
      className={cn("min-w-0 space-y-1", className)}
    >
      {/* o nome do grupo, com o mesmo desenho do rótulo dos campos (FieldLabel,
          também na letra grande, quando a dica desce de linha); escrito aqui
          porque um <legend> não aceita o <p> dele */}
      <legend className="mb-1 flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="max-w-full grow basis-0 text-label-md wrap-break-word text-fg-strong">
          {label}
        </span>
        {hint ? <span className="text-caption text-fg-mid">{hint}</span> : null}
      </legend>
      {description ? (
        <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>
      ) : null}
      <div>{children}</div>
      {error ? (
        <FieldError id={ids.errorId} live={errorLive}>
          {error}
        </FieldError>
      ) : null}
    </fieldset>
  );
}
