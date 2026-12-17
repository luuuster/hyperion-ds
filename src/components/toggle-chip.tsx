"use client";

// "use client": o chip sempre cria um onClick (para chamar onPressedChange),
// e um componente de servidor do Next não pode passar função para um <button>.
// Marcado como cliente, ele pode ser usado direto numa página de servidor.
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { useFieldValue } from "../lib/form-reset.ts";
import { FieldDescription, FieldError, useFieldIds } from "./field-parts.tsx";
import { Icon } from "./icon.tsx";
import { toggleChipGroupVariants, toggleChipVariants } from "./toggle-chip-styles.ts";

/**
 * FILTRO QUE LIGA E DESLIGA (ToggleChip) — uma pílula que a pessoa liga e
 * desliga, como um filtro ("Cães", "Pequeno porte"). Vários lado a lado, que
 * se somam (mais de um ligado), formam um grupo de filtros.
 *
 * É um <button> com aria-pressed: o leitor de tela diz "botão de alternância,
 * pressionado". Ligado, ele veste a cor do escolhido e um visto aparece
 * antes do texto, então a cor nunca é o único sinal (WCAG 1.4.1). O visto é o que
 * diferencia o chip que soma da escolha única (ToggleChipChoice), que não tem
 * visto: é o chip de filtro do Material (decisão do Franklin, 2026-12-02). No
 * alto contraste do Windows, a cor de seleção do sistema marca o ligado
 * (forced-selected), e o visto segue a cor do texto. 44 px de altura.
 *
 * O grupo precisa de um nome: ponha os chips num ToggleChipGroup (logo
 * abaixo), que dá o nome e junta os chips lado a lado. Para uma escolha só
 * (um ligado por vez), use o ToggleChipChoice.
 *
 *   <ToggleChipGroup label="Porte">
 *     <ToggleChip pressed={pequeno} onPressedChange={setPequeno}>Pequeno</ToggleChip>
 *     <ToggleChip pressed={grande} onPressedChange={setGrande}>Grande</ToggleChip>
 *   </ToggleChipGroup>
 */
export type ToggleChipProps = Omit<ComponentProps<"button">, "type" | "aria-pressed"> & {
  /** Ligado ou desligado. */
  pressed: boolean;
  /** Chamado com o novo estado quando a pessoa clica. */
  onPressedChange?: ((pressed: boolean) => void) | undefined;
};

export function ToggleChip({
  pressed,
  onPressedChange,
  onClick,
  className,
  children,
  ...props
}: ToggleChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onPressedChange?.(!pressed);
      }}
      className={cn(toggleChipVariants(), className)}
      {...props}
    >
      {/* O visto do ligado: escondido do leitor de tela (o aria-pressed já
          diz "pressionado") e crescendo um pouco ao aparecer, como o da caixa
          de seleção. O @starting-style (starting:) só enfeita: sem ele, o
          visto aparece pronto. A margem negativa (-ms-1) puxa o visto para a
          borda, porque o desenho dele já tem ar dos lados: assim os dois
          lados do chip parecem iguais com qualquer padding de quem usa. */}
      {pressed ? (
        <Icon
          name="check"
          size="sm"
          className="starting:scale-pop -ms-1 transition-[opacity,scale] duration-fast ease-out starting:opacity-0"
        />
      ) : null}
      {children}
    </button>
  );
}

/** O nome do grupo: o peso dele e, no negrito empilhado, um pouco mais de ar embaixo. */
const groupLabelVariants = cva("text-label-sm text-fg-strong", {
  variants: {
    weight: {
      /** O padrão do Hyperion. */
      semibold: "font-semibold",
      /** Negrito, para marcas que pedem rótulos mais fortes (AdotaPet). */
      bold: "font-bold",
    },
    layout: { stacked: "", inline: "" },
  },
  // o negrito pesa mais: com o nome em cima, ganha 4 px a mais até os chips
  compoundVariants: [{ weight: "bold", layout: "stacked", className: "pb-1" }],
  defaultVariants: { weight: "semibold", layout: "stacked" },
});

/** O que o grupo e a escolha única têm em comum: o nome, a ajuda e o arranjo. */
type ChipGroupBaseProps = VariantProps<typeof toggleChipGroupVariants> & {
  /** Peso do nome do grupo. Negrito para marcas que pedem rótulos mais fortes (AdotaPet). */
  weight?: "semibold" | "bold" | undefined;
  /** Nome do grupo, sempre visível: diz o que os chips filtram ou escolhem. */
  label: ReactNode;
  /** Ajuda curta abaixo dos chips, lida junto com o nome do grupo (aria-describedby). */
  description?: ReactNode | undefined;
  /** id do grupo. */
  id?: string | undefined;
  /** Classes para o bloco inteiro (nome, chips e ajuda). */
  className?: string | undefined;
};

/**
 * O nome em cima ou ao lado, os chips, a ajuda e o erro embaixo: igual nos
 * dois grupos (só a escolha única recebe erro).
 */
function ChipGroupFrame({
  labelId,
  descriptionId,
  errorId,
  label,
  description,
  error,
  errorLive,
  layout,
  weight,
  children,
}: {
  labelId: string;
  descriptionId: string | undefined;
  errorId?: string | undefined;
  label: ReactNode;
  description: ReactNode;
  error?: ReactNode | undefined;
  errorLive?: boolean | undefined;
  layout: ChipGroupBaseProps["layout"];
  weight: ChipGroupBaseProps["weight"];
  children: ReactNode;
}) {
  return (
    <>
      <p id={labelId} className={groupLabelVariants({ weight, layout })}>
        {label}
      </p>
      {children}
      {description ? (
        // em linha, a ajuda ocupa uma linha própria embaixo dos chips
        <FieldDescription id={descriptionId} className={cn(layout === "inline" && "basis-full")}>
          {description}
        </FieldDescription>
      ) : null}
      {error ? (
        // em linha, o erro também ocupa uma linha própria embaixo dos chips
        <FieldError
          id={errorId}
          live={errorLive}
          className={cn(layout === "inline" && "basis-full")}
        >
          {error}
        </FieldError>
      ) : null}
    </>
  );
}

export type ToggleChipGroupProps = Omit<ComponentProps<"div">, "role" | "children" | "className"> &
  ChipGroupBaseProps & {
    /** Os ToggleChip do grupo. */
    children: ReactNode;
  };

/**
 * GRUPO DE FILTROS (ToggleChipGroup) — os ToggleChip de um mesmo assunto, que
 * se somam (mais de um pode ficar ligado).
 *
 * É um grupo de verdade para o leitor de tela (role="group" com o nome do
 * rótulo): ao entrar nele, a pessoa ouve o nome e, quando houver, a ajuda.
 *
 * Por que role="group" e não <fieldset>: no layout "inline" o nome fica na
 * mesma linha dos chips, e o <legend> do fieldset não aceita ficar ao lado
 * do conteúdo. Para quem usa leitor de tela, os dois são iguais.
 */
export function ToggleChipGroup({
  label,
  description,
  layout,
  weight,
  id,
  className,
  children,
  ...props
}: ToggleChipGroupProps) {
  const { labelId, descriptionId } = useFieldIds(id, { description });
  return (
    // biome-ignore lint/a11y/useSemanticElements: o <legend> de um fieldset não fica na mesma linha dos chips (layout "inline"); role="group" com aria-labelledby é o mesmo grupo para o leitor de tela
    <div
      role="group"
      id={id}
      aria-labelledby={labelId}
      aria-describedby={descriptionId}
      className={cn(toggleChipGroupVariants({ layout }), className)}
      {...props}
    >
      <ChipGroupFrame
        labelId={labelId}
        descriptionId={descriptionId}
        label={label}
        description={description}
        layout={layout}
        weight={weight}
      >
        <div className="flex flex-wrap gap-2">{children}</div>
      </ChipGroupFrame>
    </div>
  );
}

/** Uma opção da escolha única: o valor, o texto do chip e se ela está fora de uso. */
export type ToggleChipOption<T extends string> = {
  value: T;
  label: ReactNode;
  disabled?: boolean | undefined;
};

export type ToggleChipChoiceProps<T extends string> = ChipGroupBaseProps & {
  /** As opções, na ordem em que aparecem. */
  options: readonly ToggleChipOption<T>[];
  /** A opção escolhida agora (controlado, junto com onValueChange). null: controlado e sem escolha. */
  value?: T | null | undefined;
  /** A opção de partida, quando o grupo cuida da própria escolha. */
  defaultValue?: T | undefined;
  /** Chamado com a opção nova quando a pessoa escolhe. */
  onValueChange?: ((value: T) => void) | undefined;
  /** Nome da escolha no envio do formulário. */
  name?: string | undefined;
  /**
   * id do formulário dono do grupo, quando ele fica fora do <form> (o atributo
   * form): a escolha vai no envio e volta à de partida quando ele é limpo.
   */
  form?: string | undefined;
  /** Desativa o grupo inteiro. */
  disabled?: boolean | undefined;
  /**
   * O que falta, quando a pessoa tenta seguir sem escolher ("Escolha um
   * tamanho"). Aparece embaixo dos chips, é lido junto com o nome do grupo
   * (aria-describedby) e marca o grupo como inválido (aria-invalid), como no
   * RadioGroup. Os chips ficam com a borda de sempre: com a borda de erro em
   * todos, eles pareciam fora de uso (Franklin, Dia 11, 2026-12-17).
   */
  error?: ReactNode | undefined;
  /** false: o erro não se anuncia sozinho ao aparecer (veja o FieldError). Padrão: true. */
  errorLive?: boolean | undefined;
};

/**
 * ESCOLHA ÚNICA (ToggleChipChoice) — chips em que só um fica escolhido por
 * vez, como a espécie num filtro (Todos, Cães, Gatos) ou o modo de um exemplo
 * (Claro, Escuro).
 *
 * É um grupo de rádio (o padrão do WAI-ARIA e o ToggleGroup de escolha única
 * do Radix; decisão do Franklin, 2026-12-01): o grupo tem uma parada só no
 * Tab, as setas passam de uma opção para a outra e já escolhem, e o leitor de
 * tela ouve "rádio, marcado, 2 de 3". Tocar de novo na escolhida não
 * desmarca: para voltar a "Todos", toque em "Todos". Feito com o RadioGroup
 * da Base UI.
 *
 * Com `error`, o grupo diz o que falta com a mensagem embaixo, ligada ao
 * grupo, como no RadioGroup; os chips ficam com a borda de sempre.
 *
 *   <ToggleChipChoice
 *     label="Espécie"
 *     options={[{ value: "all", label: "Todos" }, { value: "dog", label: "Cães" }]}
 *     value={species}
 *     onValueChange={setSpecies}
 *   />
 */
export function ToggleChipChoice<T extends string>({
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  form,
  disabled,
  error,
  errorLive,
  label,
  description,
  layout,
  weight,
  id,
  className,
}: ToggleChipChoiceProps<T>) {
  const { labelId, descriptionId, errorId, describedBy, invalid } = useFieldIds(id, {
    description,
    error,
  });
  // o grupo guarda a escolha (ou segue a de quem usa) e volta à de partida
  // quando o formulário é limpo, como o RadioGroup (antes, o chip escolhido
  // continuava marcado na tela depois da limpeza; revisão de 2026-12-02)
  const [current, change, resetRef] = useFieldValue<T | null>(
    value,
    defaultValue ?? null,
    (next) => {
      if (next !== null) onValueChange?.(next);
    },
    form,
  );
  // a Base UI devolve o valor como desconhecido; só passa adiante uma das opções
  const pick = (next: unknown) => {
    const found = options.find((option) => option.value === next);
    if (found) change(found.value);
  };
  return (
    <div className={cn(toggleChipGroupVariants({ layout }), className)}>
      <ChipGroupFrame
        labelId={labelId}
        descriptionId={descriptionId}
        errorId={errorId}
        label={label}
        description={description}
        error={error}
        errorLive={errorLive}
        layout={layout}
        weight={weight}
      >
        <RadioGroup
          ref={resetRef}
          value={current}
          id={id}
          name={name}
          form={form}
          disabled={disabled}
          onValueChange={pick}
          aria-labelledby={labelId}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          className="flex flex-wrap gap-2"
        >
          {options.map((option) => (
            <Radio.Root
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className={toggleChipVariants()}
            >
              {option.label}
            </Radio.Root>
          ))}
        </RadioGroup>
      </ChipGroupFrame>
    </div>
  );
}
