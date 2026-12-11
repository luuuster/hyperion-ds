"use client";

import { Progress as Base } from "@base-ui/react/progress";
import type { VariantProps } from "class-variance-authority";
import { type ReactNode, useId } from "react";
import { cn } from "../lib/cn.ts";
import { FieldDescription } from "./field-parts.tsx";
import { progressBarVariants, progressTrackVariants } from "./progress-styles.ts";

export type ProgressProps = VariantProps<typeof progressTrackVariants> &
  VariantProps<typeof progressBarVariants> & {
    /** Nome da barra, sempre visível: o que está carregando. */
    label: ReactNode;
    /** Quanto já foi feito. `null` = modo indeterminado (não se sabe quanto falta). */
    value: number | null;
    /** Valor mínimo. */
    min?: number | undefined;
    /** Valor máximo. */
    max?: number | undefined;
    /**
     * Texto no lugar do número, na tela e no leitor de tela, como "2 de 5
     * arquivos" ou "Preparando". Obrigatório na prática no modo indeterminado.
     */
    valueText?: string | undefined;
    /** Ajuda abaixo da barra, como o que fazer enquanto espera. */
    description?: ReactNode | undefined;
    /**
     * Idioma do número ("pt-BR", "en"). Padrão "en". O padrão é fixo, e não o
     * do navegador, porque a barra é escrita primeiro no servidor: com idiomas
     * diferentes nos dois lados, o número sairia diferente ("60%" e "60 %") e
     * o React acusaria erro ao juntar a página.
     */
    locale?: string | undefined;
    /** Classes para o bloco inteiro (rótulo, valor, barra e ajuda). */
    className?: string | undefined;
    /** id da barra (a ajuda e o rótulo apontam para ele). Sem ele, um id único é criado. */
    id?: string | undefined;
  };

/**
 * BARRA DE PROGRESSO (progress) — mostra quanto de uma tarefa demorada já foi
 * feito: o envio de um arquivo, a importação de uma lista, os passos de um
 * cadastro que o sistema processa.
 *
 * Dois modos:
 * - Com `value` (0 a 100, ou entre `min` e `max`): a barra se enche e o valor
 *   aparece em texto ao lado do rótulo, como "60%". Os números têm todos a
 *   mesma largura (tabular-nums), para o texto não tremer enquanto muda.
 * - Com `value={null}`: modo indeterminado, para quando não dá para saber
 *   quanto falta. Um pedaço da barra passa de um lado para o outro. Nesse modo,
 *   diga em `valueText` o que está acontecendo ("Preparando os arquivos").
 *
 * Acessibilidade (feita pela Base UI, com role="progressbar"):
 * - O rótulo é obrigatório e visível, e dá o nome da barra.
 * - O leitor de tela ouve o valor ("60%") ou o `valueText`, quando houver.
 * - A barra cheia tem 3:1 de contraste com o trilho, e o trilho tem contorno
 *   com 3:1 com o fundo (WCAG 1.4.11): dá para ver onde ela termina.
 * - Só `transform` anima. Para quem pediu menos movimento, a barra muda de
 *   tamanho na hora e o pedaço do modo indeterminado fica parado no meio; o
 *   texto continua dizendo o que acontece. O pedaço que corre é a classe
 *   motion-indeterminate, do módulo de movimento do Hyperion.
 * - No alto contraste do Windows a barra usa a cor de seleção do sistema
 *   (forced-mark): sem isso o navegador apagaria o fundo e ela sumiria.
 * - A barra não anuncia cada mudança sozinha (seria barulho a cada 1%). Avise
 *   o fim com um texto ou um Toast.
 *
 *   <Progress label="Enviando documentos" value={60} locale="pt-BR" />
 *   <Progress label="Enviando documentos" value={null} valueText="Preparando" />
 */
export function Progress({
  label,
  value,
  min = 0,
  max = 100,
  valueText,
  description,
  locale = "en",
  size,
  tone,
  className,
  id,
}: ProgressProps) {
  const indeterminate = value == null || !Number.isFinite(value);
  // Quanto da barra está cheio, de 0 a 100, já dentro dos limites
  const percent = indeterminate
    ? 0
    : Math.min(100, Math.max(0, ((value - min) / (max - min || 1)) * 100));
  const autoId = useId();
  const descriptionId = description ? `${id ?? autoId}-ajuda` : undefined;

  return (
    <Base.Root
      id={id}
      value={indeterminate ? null : value}
      min={min}
      max={max}
      locale={locale}
      // O leitor de tela ouve o mesmo texto que aparece na tela. Sem valor e
      // sem valueText não há texto, e a barra fica sem aria-valuetext (o
      // padrão do Base UI, "indeterminate progress", é só em inglês).
      getAriaValueText={(formatted) => valueText ?? formatted}
      {...(indeterminate && valueText === undefined ? { "aria-valuetext": undefined } : {})}
      aria-describedby={descriptionId}
      className={cn("space-y-2", className)}
    >
      {/* Com a letra grande, o valor desce para o começo da linha de baixo,
          em vez de passar da borda da tela, e um nome longo quebra dentro da
          própria linha (WCAG 1.4.4 e 1.4.10; conferência de 2026-12-11). O
          desenho é o do rótulo dos campos (FieldLabel, que explica a conta) */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Base.Label className="max-w-full grow basis-0 text-label-md wrap-break-word text-fg-strong">
          {label}
        </Base.Label>
        {/* O valor em texto. Escondido do leitor de tela, que já ouve o valor
            pela própria barra (sem repetir). */}
        <Base.Value className="text-right text-caption text-fg-mid tabular-nums">
          {(formatted) => valueText ?? (indeterminate ? null : formatted)}
        </Base.Value>
      </div>
      <Base.Track className={progressTrackVariants({ size })}>
        {indeterminate ? (
          // Um terço da barra, que passa de um lado para o outro
          <span
            aria-hidden="true"
            className={cn(
              progressBarVariants({ tone }),
              "motion-indeterminate w-1/3 transition-none",
            )}
          />
        ) : (
          // A barra inteira, empurrada para a esquerda o quanto falta. Mover
          // (transform) é mais leve que mudar a largura e não trava a tela.
          <span
            aria-hidden="true"
            className={progressBarVariants({ tone })}
            style={{ transform: `translateX(${percent - 100}%)` }}
          />
        )}
      </Base.Track>
      {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
    </Base.Root>
  );
}
