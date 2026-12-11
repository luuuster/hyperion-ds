import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import { Icon } from "./icon.tsx";

/**
 * PASSOS (stepper) — mostra em que etapa de um processo a pessoa está: o que
 * já foi feito, onde ela está agora e o que vem depois.
 *
 * É uma lista ordenada (<ol>) com nome (label). O passo atual leva
 * aria-current="step", e leitores de tela anunciam "passo atual". O passo
 * concluído mostra um ícone de "feito", além da cor, e diz "concluído" em
 * texto escondido (completeLabel), porque cor sozinha não informa (WCAG 1.4.1).
 *
 * Não é navegação: os passos não são clicáveis. Para voltar a uma etapa, o
 * formulário tem um botão "Voltar".
 *
 *   <Stepper
 *     label="Etapas do pedido"
 *     completeLabel="concluído"
 *     current={1}
 *     steps={[{ label: "Dados" }, { label: "Sua casa" }, { label: "Confirmação" }]}
 *   />
 */

export type StepperStep = {
  /** Nome curto do passo: uma ou duas palavras. */
  label: string;
  /** Uma frase de apoio. No celular, na horizontal, fica só para leitores de tela. */
  description?: string | undefined;
};

export type StepStatus = "complete" | "current" | "upcoming";

export const stepperVariants = cva("flex", {
  variants: {
    orientation: {
      /** Em linha: poucos passos (até 5) no topo de um formulário. */
      horizontal: "flex-row items-start",
      /** Em coluna: muitos passos, ou passos com descrição longa. */
      vertical: "flex-col",
    },
  },
  defaultVariants: { orientation: "horizontal" },
});

// O círculo de cada passo: o estado aparece na forma (número ou ícone), no
// preenchimento e no peso do texto, nunca só na cor
const markerVariants = cva(
  "relative flex size-8 shrink-0 items-center justify-center rounded-pill text-label-sm font-semibold tabular-nums",
  {
    variants: {
      status: {
        complete: "bg-control-selected text-control-selected-fg forced-colors:border",
        current: "border-thick border-control-selected bg-surface text-fg-strong",
        upcoming: "border-mid border bg-surface text-fg-mid",
      },
    },
  },
);

// A linha que liga um passo ao seguinte: cheia até onde a pessoa chegou
const lineVariants = cva("shrink-0 rounded-pill", {
  variants: {
    filled: { true: "bg-control-selected", false: "bg-border-mid" },
    orientation: {
      horizontal: "mx-2 h-0.5 min-w-2 flex-1",
      vertical: "my-1 min-h-4 w-0.5 flex-1",
    },
  },
});

export type StepperProps = Omit<ComponentProps<"ol">, "children"> &
  VariantProps<typeof stepperVariants> & {
    /** Nome da lista para leitores de tela, como "Etapas do pedido" (obrigatório). */
    label: string;
    /** Os passos, na ordem. */
    steps: StepperStep[];
    /** Posição do passo atual, a contar do zero. Igual ao total: tudo concluído. */
    current: number;
    /** Palavra lida depois de um passo concluído, no idioma da página ("concluído"). */
    completeLabel: string;
  };

export function Stepper({
  label,
  steps,
  current,
  completeLabel,
  orientation = "horizontal",
  className,
  ...props
}: StepperProps) {
  const vertical = orientation === "vertical";
  const statusOf = (i: number): StepStatus => {
    if (i < current) return "complete";
    return i === current ? "current" : "upcoming";
  };

  return (
    <ol aria-label={label} className={cn(stepperVariants({ orientation }), className)} {...props}>
      {steps.map((step, i) => {
        const status = statusOf(i);
        const last = i === steps.length - 1;
        const line = last ? null : (
          <span
            aria-hidden="true"
            className={lineVariants({
              filled: i < current,
              orientation: vertical ? "vertical" : "horizontal",
            })}
          />
        );
        const text = (
          <span className={cn("block min-w-0", vertical ? "pt-1 pb-6" : "pt-3 pr-2")}>
            <span
              className={cn(
                "block text-caption wrap-break-word hyphens-auto sm:text-body-md sm:leading-caption",
                status === "current" && "font-semibold text-fg-strong",
                status === "complete" && "text-fg-strong",
                status === "upcoming" && "text-fg-mid",
              )}
            >
              {step.label}
              {status === "complete" ? <span className="sr-only">, {completeLabel}</span> : null}
            </span>
            {step.description ? (
              <span
                className={cn(
                  "mt-1 block text-caption text-fg-mid",
                  // na linha, no celular, não há espaço: a frase fica só para leitores de tela
                  !vertical && "max-sm:sr-only",
                )}
              >
                {step.description}
              </span>
            ) : null}
          </span>
        );
        const marker = (
          <span aria-hidden="true" className={markerVariants({ status })}>
            {status === "complete" ? <Icon name="check" size="sm" /> : i + 1}
          </span>
        );

        return (
          <li
            // a lista não muda de ordem: a posição é a identidade do passo
            // biome-ignore lint/suspicious/noArrayIndexKey: passos fixos, na ordem
            key={i}
            aria-current={status === "current" ? "step" : undefined}
            className={cn(vertical ? "flex gap-3" : "flex min-w-0 flex-1 flex-col last:flex-none")}
          >
            {vertical ? (
              <>
                <span className="flex flex-col items-center">
                  {marker}
                  {line}
                </span>
                {text}
              </>
            ) : (
              <>
                <span className="flex items-center">
                  {marker}
                  {line}
                </span>
                {text}
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
