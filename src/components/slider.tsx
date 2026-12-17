"use client";

import { Slider as Base } from "@base-ui/react/slider";
import { cva } from "class-variance-authority";
import { type FocusEventHandler, type ReactNode, type Ref, useCallback } from "react";
import { cn } from "../lib/cn.ts";
import { useFieldValue } from "../lib/form-reset.ts";
import { useMergedRefs } from "../lib/refs.ts";
import {
  type ControlTone,
  FieldDescription,
  FieldError,
  type FieldTextProps,
  useFieldIds,
} from "./field-parts.tsx";

/*
 * O desenho de cada tom, um cva por peça da Base UI (a trilha, a parte
 * escolhida e a alça), no mesmo padrão do Progress. A trilha vazia é a mesma
 * nos dois: a cor bg-track, o cinza mais claro com 3:1 sobre o fundo, conferido
 * no teste de contraste (auditoria de 2026-12-01: no tom padrão ela era um
 * cinza translúcido de cerca de 2:1, fora do teste).
 *   default: a cor do escolhido (control-selected, a do botão da marca), como
 *     os outros controles; uma marca de botão claro demais troca o escolhido
 *     pela cor de destaque, e o Slider acompanha.
 *   accent-2: a cor de apoio da marca, na versão de controle (brand-secondary-strong,
 *     3:1), com a trilha mais grossa e a alça de borda larga, como a barra do
 *     Pulo nos 365 dias (decisões do Franklin, 2026-12-01). No tamanho sm, a
 *     trilha e a alça são as mesmas dos dois tons; só a cor muda.
 */
const sliderTrackVariants = cva("relative w-full rounded-pill bg-track forced-colors:outline", {
  variants: {
    tone: { default: "", "accent-2": "" },
    size: { sm: "h-1", md: "" },
  },
  // no tamanho de sempre, a trilha do tom accent-2 é mais grossa
  compoundVariants: [
    { size: "md", tone: "default", className: "h-1.5" },
    { size: "md", tone: "accent-2", className: "h-2" },
  ],
  defaultVariants: { tone: "default", size: "md" },
});

const sliderIndicatorVariants = cva("rounded-pill forced-mark", {
  variants: { tone: { default: "bg-control-selected", "accent-2": "bg-brand-secondary-strong" } },
  defaultVariants: { tone: "default" },
});

const sliderThumbVariants = cva(
  [
    "rounded-pill bg-surface shadow-sm",
    "transition-[scale] duration-fast ease-out",
    "focus-ring-within",
  ],
  {
    variants: {
      tone: {
        default: "border-control-selected",
        "accent-2": "border-brand-secondary-strong",
      },
      /*
       * md: a alça de 28 px, que cresce um pouco ao arrastar.
       * sm: a alça de 16 px, como a de um player de música, que cresce 25%
       *   com o mouse em cima e ao arrastar, para mostrar onde pegar (desativada,
       *   não cresce: não há o que pegar). A área de toque continua com 44 px
       *   de altura nos dois (o Control).
       */
      size: {
        sm: "border-thick group-not-data-disabled/slider:group-hover/slider:scale-hint data-dragging:scale-hint size-4",
        md: "data-dragging:scale-grab size-7",
      },
    },
    // a borda larga do tom accent-2 só cabe na alça grande
    compoundVariants: [
      { size: "md", tone: "default", className: "border-thick" },
      { size: "md", tone: "accent-2", className: "border-bar" },
    ],
    defaultVariants: { tone: "default", size: "md" },
  },
);

/** O recuo de meia alça em cada ponta, para a alça nunca passar da barra. */
const sliderControlVariants = cva(
  [
    "group/slider flex h-target w-full touch-pan-y items-center select-none",
    "data-disabled:opacity-disabled data-disabled:cursor-not-allowed",
  ],
  {
    variants: { size: { sm: "px-2", md: "px-3.5" } },
    defaultVariants: { size: "md" },
  },
);

/** O tamanho do Slider: md (o de sempre) ou sm (a barra fina, de player de música). */
export type SliderSize = "sm" | "md";

/** O tom do Slider: o mesmo vocabulário dos outros controles (ControlTone). */
export type SliderTone = ControlTone;

export type SliderProps<Value extends number | readonly number[]> = Omit<
  FieldTextProps,
  "label"
> & {
  /**
   * Nome visível da barra, em cima dela (ex.: "Tempo por treino"), com o
   * mesmo desenho do rótulo dos outros campos. Dá nome ao grupo da barra; cada
   * alça continua com o nome de thumbLabels. Com duas alças, a barra vira um
   * <fieldset> e o nome, o <legend> dele. Sem ele, quem usa põe o nome em
   * volta (um <fieldset> com <legend>, por exemplo).
   */
  label?: ReactNode | undefined;
  /** Chamado quando o foco sai da barra (e não ao passar de uma alça para a outra). */
  onBlur?: FocusEventHandler<HTMLElement> | undefined;
  /** A cor e o desenho da barra: default (a marca) ou accent-2 (a segunda cor da marca). */
  tone?: SliderTone | undefined;
  /**
   * O tamanho: md, o padrão, para um campo de formulário; sm, a barra fina
   * com a alça pequena, para um controle que fica junto de outros (o volume
   * e o tempo de um player). Os dois têm 44 px de toque.
   */
  size?: SliderSize | undefined;
  /**
   * O valor agora: um número (uma alça) ou uma lista de dois (o intervalo).
   * Controlado, com onValueChange. null ou a lista vazia: quem usa limpou, e
   * a barra mostra o de partida (o defaultValue; sem ele, o mínimo, ou as
   * duas pontas).
   */
  value?: Value | null | undefined;
  /** O valor de partida, quando o Slider cuida do próprio valor. */
  defaultValue?: Value | undefined;
  /** Chamado com o valor novo enquanto a pessoa arrasta ou usa o teclado. */
  onValueChange?: ((value: Value) => void) | undefined;
  /**
   * Chamado uma vez, quando a pessoa solta a alça ou termina de usar o
   * teclado. Para o que é caro refazer a cada passo, como filtrar uma lista.
   */
  onValueCommitted?: ((value: Value) => void) | undefined;
  /** O menor valor da barra. */
  min?: number | undefined;
  /** O maior valor da barra. */
  max: number;
  /** O tamanho de cada passo. */
  step?: number | undefined;
  /**
   * Nome de cada alça, para o leitor de tela: um texto com uma alça ("Tempo
   * por treino"), uma lista com duas ("Idade mínima", "Idade máxima").
   */
  thumbLabels: Value extends number ? string : readonly [string, string];
  /** O valor de uma alça em texto, como 3 → "3 anos". O leitor de tela ouve isso. */
  valueText: (value: number) => string;
  /** Desativa a barra: a alça não se move, e a barra fica apagada. */
  disabled?: boolean | undefined;
  /** Nome do valor no envio do formulário. */
  name?: string | undefined;
  /**
   * id do formulário dono da barra, quando ela fica fora do <form> (o
   * atributo form): o valor vai no envio e volta ao de partida quando ele é limpo.
   */
  form?: string | undefined;
  /** id do bloco da barra. Também é a base dos ids da ajuda e do erro. */
  id?: string | undefined;
  /**
   * O bloco da barra (nome, barra, ajuda e erro), para quem precisa medir ou
   * ligar algo a ele: um <div>, ou o <fieldset> com duas alças e label.
   */
  ref?: Ref<HTMLElement> | undefined;
  /** Classes para o bloco inteiro (nome, barra, ajuda e erro). */
  className?: string | undefined;
};

/**
 * CONTROLE DESLIZANTE (Slider): uma barra com uma alça, para escolher um
 * número numa faixa contínua (o tempo de um treino, a altura), ou com duas,
 * para escolher um intervalo (idade de 2 a 8 anos).
 *
 * Feito com o Slider da Base UI, que já resolve o teclado (setas, Home, End,
 * Page Up e Page Down), o toque na trilha e o que o leitor de tela ouve: cada
 * alça é um controle com nome ("Idade mínima") e valor em texto ("3 anos").
 * A alça tem 28 px desenhados dentro de uma área de toque de 44 px, e a barra
 * recua meia alça em cada ponta, para a alça nunca passar dela. O tamanho sm
 * (size="sm") afina a trilha para 4 px e a alça para 16 px, com os mesmos
 * 44 px de toque, como o volume de um player de música.
 *
 * A trilha deixa a página rolar na vertical (touch-pan-y): no celular, quem
 * passa o dedo para cima e para baixo por cima dela continua rolando a página.
 *
 * Como os outros campos, pode ter nome visível (label, com hint), ajuda
 * (description) e erro (error), com as peças de field-parts: a ajuda e o erro
 * são lidos junto com cada alça, e o erro marca as alças como inválidas. O
 * onBlur avisa quando o foco sai da barra, para conferir ao sair (auditoria de
 * 2026-12-09: antes o Slider não tinha nada disso, e a página das peças de
 * campo dizia que tinha).
 *
 *   <Slider
 *     label="Tempo por treino"
 *     thumbLabels="Tempo por treino"
 *     max={90}
 *     valueText={(n) => `${n} minutos`}
 *     description="De 10 a 90 minutos."
 *     error={erro}
 *   />
 */
export function Slider<Value extends number | readonly number[]>({
  value,
  defaultValue,
  onValueChange,
  onValueCommitted,
  min = 0,
  max,
  step = 1,
  thumbLabels,
  valueText,
  tone = "default",
  size = "md",
  disabled,
  name,
  form,
  id,
  ref,
  className,
  label,
  hint,
  description,
  error,
  errorLive,
  onBlur,
}: SliderProps<Value>) {
  const ids = useFieldIds(id, { description, error });
  const invalid = ids.invalid === true;
  // O aria-invalid precisa ir no <input type="range"> de cada alça, que é o
  // controle que o leitor de tela anuncia. A Base UI só o põe ali dentro do
  // Field.Root dela (que o Hyperion não usa), e o aria-invalid dado à alça
  // fica na <div> de fora. O inputRef é o caminho que a própria Base UI abre
  // para chegar ao input; o ref muda quando o erro muda, e o React chama de
  // novo com o input.
  const markInvalid = useCallback(
    (input: HTMLInputElement | null) => {
      if (!input) return;
      if (invalid) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    },
    [invalid],
  );
  const names: readonly string[] = typeof thumbLabels === "string" ? [thumbLabels] : thumbLabels;
  // a Base UI devolve "número ou lista" para os dois casos; aqui o formato que
  // chega é sempre o mesmo que saiu (uma alça, um número; duas, uma lista)
  const single = names.length === 1;
  const same = (next: number | readonly number[]): next is Value => Array.isArray(next) !== single;
  // O Slider guarda o valor (ou segue o de quem usa) e volta ao de partida
  // quando o formulário é limpo, sem ser montado de novo: o foco fica na alça
  // (revisão de 2026-12-02). Sem valor de partida, começa no mínimo (uma
  // alça) ou nas duas pontas (intervalo).
  const start: number | readonly number[] = defaultValue ?? (single ? min : [min, max]);
  // Limpar por fora com null ou com a lista vazia ([]) mostra o começo. Antes
  // a lista vazia ia direto para a Base UI, e as alças ficavam num ponto
  // qualquer (auditoria de 2026-12-09). Um número com duas alças, ou uma lista
  // com uma, também cai no começo: a barra nunca desenha um valor pela metade.
  const whole = (next: number | readonly number[]) =>
    typeof next === "number" ? single : next.length === names.length;
  const cleared = value === null || (value !== undefined && !whole(value));
  const [current, change, resetRef] = useFieldValue<number | readonly number[]>(
    cleared ? start : (value ?? undefined),
    start,
    (next) => {
      if (same(next)) onValueChange?.(next);
    },
    form,
  );
  const rootRef = useMergedRefs<HTMLElement>(resetRef, ref);
  // O nome visível. Com uma alça, o Slider.Label da Base UI: o toque nele leva
  // o foco à alça. Com duas, a receita da Base UI para o intervalo: a barra é
  // um <fieldset> e o nome, o <legend>, um grupo nativo que não depende de
  // ARIA (pesquisa de 2026-12-09, R-011). Nos dois, cada alça fica só com o
  // nome dela (thumbLabels), sem repetir o do grupo.
  const grouped = Boolean(label) && !single;
  const title = label ? (
    <>
      <span className="text-label-md text-fg-strong">{label}</span>
      {hint ? <span className="text-caption text-fg-mid">{hint}</span> : null}
    </>
  ) : null;
  return (
    <Base.Root
      {...(grouped ? { render: <fieldset /> } : {})}
      value={current}
      ref={rootRef}
      id={id}
      name={name}
      form={form}
      disabled={disabled}
      onValueChange={(next) => change(next)}
      onValueCommitted={(next) => {
        if (same(next)) onValueCommitted?.(next);
      }}
      min={min}
      max={max}
      step={step}
      minStepsBetweenValues={0}
      // o onBlur do React sobe de cada alça; com duas, passar de uma para a
      // outra não é sair da barra (o mesmo cuidado do RadioGroup)
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onBlur?.(event);
      }}
      // min-w-0: o <fieldset> encolhe com a página, como uma <div>
      className={cn("w-full min-w-0 space-y-2", className)}
    >
      {/* o desenho é o do FieldLabel, o mesmo dos outros campos */}
      {grouped ? (
        <legend className="flex w-full items-baseline justify-between gap-4">{title}</legend>
      ) : null}
      {title && !grouped ? (
        <Base.Label className="flex items-baseline justify-between gap-4">{title}</Base.Label>
      ) : null}
      {/*
       * O recuo de meia alça e o apagado de desativado ficam só na barra: o
       * rótulo, a ajuda e o erro continuam alinhados e legíveis. A Base UI mede
       * a barra descontando o recuo do Control, então o toque cai no mesmo
       * ponto de antes, quando o recuo estava no Root.
       */}
      <Base.Control className={sliderControlVariants({ size })}>
        {/* no alto contraste do Windows o fundo some: o contorno marca a trilha */}
        <Base.Track className={sliderTrackVariants({ tone, size })}>
          <Base.Indicator className={sliderIndicatorVariants({ tone })} />
          {names.map((name, index) => (
            <Base.Thumb
              // a posição é a alça: a lista tem uma ou duas, fixas, e dois
              // nomes iguais não podem virar chaves repetidas
              // biome-ignore lint/suspicious/noArrayIndexKey: as alças são fixas e nunca mudam de ordem
              key={index}
              index={index}
              getAriaLabel={() => name}
              getAriaValueText={(_text, current) => valueText(current)}
              // a Base UI 1.9 põe o aria-describedby da alça no <input
              // type="range"> de dentro (o controle anunciado), e não na <div>
              aria-describedby={ids.describedBy}
              inputRef={markInvalid}
              className={sliderThumbVariants({ tone, size })}
            />
          ))}
        </Base.Track>
      </Base.Control>
      {description ? (
        <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>
      ) : null}
      {error ? (
        <FieldError id={ids.errorId} live={errorLive}>
          {error}
        </FieldError>
      ) : null}
    </Base.Root>
  );
}
