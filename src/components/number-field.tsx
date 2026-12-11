"use client";

import { NumberField as Base } from "@base-ui/react/number-field";
import { cva } from "class-variance-authority";
import {
  type ComponentProps,
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useRef,
} from "react";
import { cn } from "../lib/cn.ts";
import { useFieldValue } from "../lib/form-reset.ts";
import { useMergedRefs } from "../lib/refs.ts";
import { buttonVariants } from "./button-styles.ts";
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
import { Icon } from "./icon.tsx";

/**
 * CAMPO DE NÚMERO (NumberField): um número que se digita, com os botões de
 * menos e mais dos lados, como a quantidade de pessoas numa reserva ou a
 * altura num cadastro.
 *
 * Feito com o NumberField da Base UI: as setas para cima e para baixo mudam
 * o número, o formato segue o idioma (1,5 em português e 1.5 em inglês) e o
 * teclado do celular abre com números.
 *
 * Um número digitado fora da faixa fica como a pessoa escreveu: nada muda em
 * silêncio ("1,70" de altura não pode virar 120 cm). Quem usa confere a faixa
 * e mostra o erro (`error`), ligado ao campo. A pessoa pode apagar o número:
 * o campo fica vazio, `onValueChange` recebe null e o envio leva o valor
 * vazio, como um campo de texto (decisão do Franklin, 2026-12-09). Com
 * `required`, o navegador segura o envio do campo vazio.
 *
 * Num formulário, o número vai com o `name` num campo escondido da Base UI,
 * já como número (1.5), e não como o texto da tela ("1,5"). O navegador
 * confere sozinho só o `required`: as casas depois da vírgula o campo
 * arredonda (`digits`), e a faixa fica com quem usa. Funciona controlado
 * (`value` com `onValueChange`; null é controlado e vazio) ou sozinho
 * (`defaultValue`).
 */
export type NumberFieldProps = FieldTextProps &
  Omit<
    ComponentProps<typeof Base.Input>,
    | "value"
    | "defaultValue"
    | "onChange"
    | "size"
    | "min"
    | "max"
    | "step"
    | "style"
    | "disabled"
    | "name"
    | "required"
    | "readOnly"
    | "form"
    | "className"
  > & {
    /** O número agora (controlado, junto com onValueChange). null: controlado e vazio. */
    value?: number | null | undefined;
    /** O número de partida, quando o campo cuida do próprio valor. */
    defaultValue?: number | undefined;
    /** Chamado com o número novo, ou com null quando a pessoa apaga o número. */
    onValueChange?: ((value: number | null) => void) | undefined;
    /** Esconde o rótulo da tela (o leitor de tela ainda ouve): só quando um título logo acima já diz o que é. */
    hideLabel?: boolean | undefined;
    /** O menor número aceito. */
    min: number;
    /** O maior número aceito. */
    max: number;
    /** Quanto os botões e as setas somam ou tiram. Não limita o que se digita: as casas vêm de `digits`. */
    step?: number | undefined;
    /** Casas depois da vírgula (o peso aceita meio quilo: 1). */
    digits?: number | undefined;
    /** O idioma do formato do número, como "pt-BR" ou "en". */
    locale: string;
    /** Nome do botão de menos, como "Menos uma pessoa". */
    decrementLabel: string;
    /** Nome do botão de mais, como "Mais uma pessoa". */
    incrementLabel: string;
    /**
     * Como o leitor de tela chama o campo, no idioma da página, como "campo de
     * número". Sem isto, a Base UI diz "Number field", em inglês (WCAG 3.1.2).
     */
    roleDescription: string;
    /** md, do tamanho dos outros campos (48 px); lg, o número grande no meio da tela (72 px). */
    size?: ControlSize | undefined;
    /** A cor da borda: a de campo (default) ou a de apoio da marca (brand-secondary). */
    tone?: ControlTone | undefined;
    /** Desativa o campo e os botões de menos e mais. */
    disabled?: boolean | undefined;
    /** Só leitura: mostra o número, mas nem o teclado nem os botões mudam. */
    readOnly?: boolean | undefined;
    /** Obrigatório no envio do formulário. */
    required?: boolean | undefined;
    /** Nome do número no envio do formulário. */
    name?: string | undefined;
    /** O formulário dono do campo, quando ele está fora do <form>. */
    form?: string | undefined;
    /** Classes para o bloco inteiro (rótulo, caixa, ajuda e erro). */
    className?: string | undefined;
    /** Classes só para a caixa do número. */
    controlClassName?: string | undefined;
  };

/*
 * A caixa do número e o número, um cva por peça (o mesmo padrão do CodeField
 * e do Slider; revisão de 2026-12-02). A caixa usa os tokens do campo (os
 * mesmos do TextField); no lg, a borda grossa, como os outros campos grandes.
 */
const numberBoxVariants = cva(
  [
    // grow: na fileira, a caixa cresce da base (basis-20 no md, zero no lg)
    // até a largura de sempre, a que sobra na fileira (w-fit: a largura
    // natural das peças; no lg, o limite do Group); sozinha na linha do meio
    // (fileira empilhada, ver o Group), ocupa a linha inteira
    "flex grow items-center justify-center rounded-field border border-field-border bg-field text-fg-strong",
    "transition-colors duration-fast hover:border-field-border-hover",
    "focus-ring-within",
  ],
  {
    variants: {
      size: {
        // a folga dos lados fica no campo, e não na caixa: o toque em
        // qualquer ponto da caixa chega ao campo (conferência de 2026-12-02).
        // basis-20: a fileira decide se cabe pelos 5rem da caixa, e não pela
        // largura natural do campo (uns 13rem), que a caixa ocupa depois com o
        // grow. Sem ele, a fileira empilhava com a letra normal, onde antes a
        // caixa só encolhia
        md: "min-h-(--ds-field-height) basis-20",
        // min-w-0: no lg, quem decide quando empilhar é a conta da fileira
        // (--number-row), e não a largura do campo. Numa coluna apertada, a
        // caixa encolhe até a largura dos algarismos, e é a folga dos lados
        // do campo que diminui; antes ela parava na largura do campo inteiro,
        // e a fileira passava da coluna
        lg: "border-thick min-h-(--ds-field-height-lg) min-w-0 basis-0",
      },
      /** default: a borda comum do campo; brand-secondary: a cor de apoio na versão de controle. */
      tone: {
        default: "",
        "accent-2": "border-brand-secondary-strong hover:border-brand-secondary-strong",
      },
      invalid: {
        true: "border-thick border-field-border-invalid hover:border-field-border-invalid",
        false: "",
      },
      /**
       * Desativado: o mesmo dos outros campos (fundo apagado, texto legível).
       * O hover fica na borda de desativado, e o mouse mostra que não dá para
       * usar. Sem pointer-events-none: com ele, o campo de dentro herdava a
       * trava e o cursor de desativado nunca aparecia (conferência de 2026-12-02).
       */
      disabled: {
        true: "border-mid bg-soft hover:border-mid cursor-not-allowed text-fg-mid",
        false: "",
      },
    },
    defaultVariants: { size: "md", tone: "default", invalid: false, disabled: false },
  },
);

const numberInputVariants = cva(
  // O campo cobre a caixa inteira: self-stretch na altura, w-full e a folga
  // dos lados na largura. Antes ele tinha só a altura da letra (26 px dentro
  // da caixa de 48) e, no lg, só a largura do número, e um toque na caixa que
  // a pessoa vê muitas vezes não chegava a ele (conferência de 2026-12-02).
  // O text-center mantém o número no meio. outline-none, e não
  // outline-hidden: o foco aparece na caixa (focus-ring-within), também no
  // alto contraste. Com outline-hidden, esse modo desenhava um contorno fixo
  // no campo, e o campo parado parecia ter o foco (R-026, 09/12/2026).
  [
    "w-full self-stretch bg-transparent text-center tabular-nums outline-none disabled:cursor-not-allowed",
    // a altura do campo é a da caixa: a folga de rolagem vale para a caixa toda
    fieldScrollMargin,
  ],
  {
    variants: {
      size: {
        md: "px-3 text-body-md",
        // a largura mínima é a do maior número possível, com a folga dos
        // lados (--number-width, no Group)
        lg: "min-w-(--number-width) px-4 font-display text-heading-xl leading-none font-extrabold",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export function NumberField({
  value,
  defaultValue,
  onValueChange,
  label,
  hint,
  hideLabel = false,
  min,
  max,
  step = 1,
  digits = 0,
  locale,
  decrementLabel,
  incrementLabel,
  roleDescription,
  description,
  error,
  errorLive,
  size = "md",
  tone = "default",
  disabled,
  readOnly,
  required,
  name,
  form,
  className,
  controlClassName,
  id,
  "aria-describedby": describedByProp,
  ref,
  ...props
}: NumberFieldProps) {
  const ids = useFieldIds(id, { description, error }, describedByProp);
  const large = size === "lg";
  // Com a letra grande no celular, ou numa coluna estreita, a fileira (menos,
  // caixa e mais) não cabe: cada peça vira uma linha inteira, o menos em cima,
  // a caixa no meio e o mais embaixo, na mesma ordem do código (conferência de
  // 2026-12-11, WCAG 1.4.10). A troca vem da base de cada botão: com espaço, a
  // conta dá negativo e vale o tamanho de toque; sem espaço, dá um número
  // enorme (o 999), e o botão vai para uma linha só dele, onde fica na
  // largura da linha (o max-w-full do Button). Sem @container de propósito:
  // ele zera a largura do campo numa fileira que se ajusta ao conteúdo, como
  // um campo ao lado de um botão. Os botões ficam fora do Tab (a Base UI),
  // então o Tab não muda. No lg, os botões usam a letra do número: a conta
  // mede os algarismos em ch, e o ch vale a letra de quem usa a variável
  // (aqui, o botão). Os ícones são medidos em rem e não mudam.
  const stepper = cn(
    buttonVariants({ variant: "secondary", size: "icon" }),
    "min-w-target basis-[calc((var(--number-row)_-_100%)_*_999)]",
    large && "font-display text-heading-xl font-extrabold tabular-nums",
  );
  // o maior número possível ("200,5": 5 caracteres)
  const chars = String(Math.trunc(max)).length + (digits > 0 ? digits + 1 : 0);
  // A largura que a fileira pede, contada com os mesmos tokens das peças: os
  // dois botões, os dois espaços (gap-2 ou gap-4) e a caixa (basis-20 no md;
  // no lg, os algarismos e a borda grossa). A conta é a medida exata: com
  // menos que isso, as peças já não cabem lado a lado, e os botões vão para a
  // linha deles. No lg, o campo tem a largura dos algarismos mais a folga
  // dos lados (--number-width). As variáveis de CSS entram no tipo do style
  // sem "as": o objeto declara o que tem.
  const rowWidth: CSSProperties & {
    "--number-digits": string;
    "--number-width": string;
    "--number-row": string;
  } = {
    "--number-digits": `${chars}ch`,
    "--number-width": "calc(var(--number-digits) + 2rem)",
    "--number-row": large
      ? "calc(var(--ds-target-min) * 2 + var(--ds-space) * 8 + var(--number-digits) + var(--ds-border-width-thick) * 2)"
      : "calc(var(--ds-target-min) * 2 + var(--ds-space) * 24)",
  };
  // O campo guarda o número (ou segue o de quem usa) e volta ao de partida
  // quando o formulário é limpo, sem ser montado de novo: o foco fica onde
  // estava (antes, a limpeza trocava o campo e o foco caía no corpo da página;
  // revisão de 2026-12-02)
  const [current, change, resetRef] = useFieldValue<number | null>(
    value,
    defaultValue ?? null,
    onValueChange,
    form,
  );
  // O campo escondido da Base UI, o que vai no envio, recebe o passo, o
  // mínimo e o máximo dos botões, e o navegador barrava um número que o
  // próprio campo aceita: 1,5 com uma casa (o passo era 1), ou um número fora
  // da faixa, com o aviso dele longe do campo e sem o erro do Hyperion
  // (auditoria de 2026-12-09, erro 6). A Base UI não separa o passo dos
  // botões do passo do navegador, então o campo escondido perde essas três
  // conferências e só carrega o número, como o <input type="hidden"> do React
  // Aria. As casas o próprio campo arredonda (digits), a faixa fica com quem
  // usa, e o required continua no campo da tela, que o navegador aponta.
  // Sem lista de dependências: o React só regrava esses atributos quando
  // min, max ou step mudam, e aí isto roda de novo logo depois.
  const formInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = formInput.current;
    if (!input) return;
    input.step = "any";
    input.removeAttribute("min");
    input.removeAttribute("max");
  });
  // A Base UI foca o campo quando o mouse aperta o botão de menos ou de mais,
  // e o navegador rolava a página para dar ao campo a folga de rolagem
  // (fieldScrollMargin): perto da borda da janela, o botão saía de baixo do
  // ponteiro, e o clique seguinte no mesmo ponto não chegava a ele (auditoria
  // de acessibilidade de 2026-12-10, B2). Este foco vem antes do da Base UI e
  // não rola a página; o da Base UI, logo depois, só põe o cursor no fim do
  // número. As condições são as da Base UI 1.9: o botão principal, sem toque
  // nem caneta (no toque, ela não foca para não abrir o teclado da tela). Com
  // o campo desativado, só de leitura ou no limite, a Base UI nem chama esta
  // função. O campo vem pelo ref, junto com o de quem usa.
  const visibleInput = useRef<HTMLInputElement>(null);
  const inputRef = useMergedRefs(visibleInput, ref);
  const focusWithoutScroll = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    if (event.pointerType === "touch" || event.pointerType === "pen") return;
    visibleInput.current?.focus({ preventScroll: true });
  };

  return (
    <Base.Root
      ref={resetRef}
      inputRef={formInput}
      value={current}
      // apagar o número deixa o campo vazio (null), e não volta ao de antes
      onValueChange={(next) => change(next)}
      min={min}
      max={max}
      step={step}
      locale={locale}
      format={{ maximumFractionDigits: digits }}
      // o que a pessoa digitou fica como está; quem usa confere a faixa
      allowOutOfRange
      // O id vai na raiz: a Base UI o põe no campo e liga os botões de menos e
      // mais a ele (aria-controls). name, required, readOnly e form também são
      // da raiz: é dela o campo escondido que vai no envio (com o número, e
      // não o texto da tela) e é dela que os botões leem o "só leitura"
      // (auditoria de 2026-12-01)
      id={ids.fieldId}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      name={name}
      form={form}
      className={cn("space-y-2", large && "text-center", className)}
    >
      <div className={cn(hideLabel && "sr-only", large && "flex justify-center")}>
        <FieldLabel htmlFor={ids.fieldId} hint={hint}>
          {label}
        </FieldLabel>
      </div>
      {/* w-fit: a fileira tem a largura das peças, e é contra ela que os
          botões medem o espaço (o 100% da conta acima). max-w-full: sem
          espaço, ela fica com a largura que tem e as peças descem
          (flex-wrap); sem ele, a caixa do lg (13rem, o dobro com a letra em
          200%) alargava a fileira além da tela. No lg, a fileira para na
          largura de sempre (os botões, os espaços e os 13rem da caixa), e a
          caixa cresce até ali */}
      <Base.Group
        style={rowWidth}
        className={cn(
          "flex w-fit max-w-full flex-wrap items-center gap-2",
          large &&
            "mx-auto max-w-[min(100%,calc(var(--ds-target-min)*2+var(--ds-space)*8+var(--ds-field-width-lg)))] justify-center gap-4",
        )}
      >
        <Base.Decrement
          aria-label={decrementLabel}
          className={stepper}
          onPointerDown={focusWithoutScroll}
        >
          <Icon name="minus" />
        </Base.Decrement>
        <div
          className={cn(
            numberBoxVariants({
              size,
              tone,
              invalid: Boolean(error),
              disabled: Boolean(disabled),
            }),
            controlClassName,
          )}
        >
          <Base.Input
            {...props}
            ref={inputRef}
            aria-roledescription={roleDescription}
            aria-invalid={ids.invalid}
            aria-describedby={ids.describedBy}
            className={numberInputVariants({ size })}
          />
        </div>
        <Base.Increment
          aria-label={incrementLabel}
          className={stepper}
          onPointerDown={focusWithoutScroll}
        >
          <Icon name="plus" />
        </Base.Increment>
      </Base.Group>
      {description ? (
        <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>
      ) : null}
      {error ? (
        <FieldError id={ids.errorId} live={errorLive} className={cn(large && "mx-auto w-fit")}>
          {error}
        </FieldError>
      ) : null}
    </Base.Root>
  );
}
