"use client";

import { Select as Base } from "@base-ui/react/select";
import { type FocusEventHandler, type ReactNode, type Ref, type RefObject, useRef } from "react";
import { cn } from "../lib/cn.ts";
import { useFieldValue } from "../lib/form-reset.ts";
import { useInheritTheme } from "../lib/inherit-theme.ts";
import { useMergedRefs } from "../lib/refs.ts";
import { fieldControlVariants } from "./field.tsx";
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldTextProps,
  useFieldIds,
} from "./field-parts.tsx";
import { Icon } from "./icon.tsx";
import {
  inAreaFloating,
  inAreaPortal,
  listItemVariants,
  listMaxHeight,
  overlayOffset,
  popupVariants,
  useAreaCollisionPadding,
} from "./overlay-parts.tsx";

/**
 * LISTA DE OPÇÕES (select) — a pessoa escolhe uma entre várias opções.
 *
 * Feita sobre a Base UI, que segue o padrão de lista do WAI-ARIA: Enter, Espaço
 * ou as setas abrem; setas ↑ ↓ percorrem; digitar uma letra pula para a opção;
 * Enter escolhe; Esc fecha e devolve o foco ao campo. A lista aberta é
 * desenhada com os tokens do sistema (mesma superfície do Menu), e não com a
 * lista do sistema operacional, que muda de cara em cada aparelho.
 *
 * O rótulo é obrigatório e fica sempre visível, como no TextField. A opção
 * escolhida é marcada por um sinal de "certo" e por texto mais forte, não só
 * pela cor. Com `container`, a lista abre dentro de uma área (a tela de um
 * celular desenhada na página) e não passa da borda dela.
 *
 *   <Select
 *     label="Assunto"
 *     placeholder="Escolha um assunto"
 *     options={[
 *       { value: "projeto", label: "Projeto novo" },
 *       { value: "vaga", label: "Vaga de trabalho" },
 *     ]}
 *   />
 */
export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean | undefined;
  /**
   * Desenho pequeno antes do texto, na lista: a amostra de uma cor, de uma
   * fonte, de uma forma. É enfeite (fica escondido do leitor de tela): o
   * texto da opção continua dizendo tudo.
   */
  preview?: ReactNode | undefined;
};

export type SelectProps = FieldTextProps & {
  /** As opções, na ordem em que aparecem. */
  options: readonly SelectOption[];
  /** Texto mostrado enquanto nada foi escolhido. */
  placeholder?: string | undefined;
  /**
   * Valor escolhido, quando quem usa controla o estado. null: controlado e
   * ainda sem nada escolhido (undefined deixaria o componente guardar sozinho).
   */
  value?: string | null | undefined;
  /** Valor inicial, quando o próprio componente guarda o estado. */
  defaultValue?: string | undefined;
  /** Chamado quando a pessoa escolhe uma opção. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Chamado quando o foco sai do campo (para conferir ao sair). */
  onBlur?: FocusEventHandler<HTMLButtonElement> | undefined;
  /** O botão do campo: ref.current.focus() leva o foco a ele (o padrão Formulário). */
  ref?: Ref<HTMLButtonElement> | undefined;
  /** Nome do campo ao enviar um formulário. */
  name?: string | undefined;
  /**
   * id do formulário dono do campo, quando ele fica fora do <form> (o
   * atributo form): o valor vai no envio e volta ao de partida quando ele é limpo.
   */
  form?: string | undefined;
  /** Desativa o campo: não abre e não entra no envio do formulário. */
  disabled?: boolean | undefined;
  /** Campo obrigatório: o formulário não é enviado sem uma opção escolhida. */
  required?: boolean | undefined;
  /** Classes para o bloco inteiro (rótulo + campo). */
  className?: string | undefined;
  /** Classes só para a caixa do campo (por exemplo, uma altura menor). */
  controlClassName?: string | undefined;
  /** id do campo (o rótulo aponta para ele). Sem ele, um id único é criado. */
  id?: string | undefined;
  /**
   * A área onde a lista abre (padrão: a página), como a tela de um celular
   * desenhada na página. A lista fica dentro dela e é empurrada para dentro
   * quando o campo está perto da borda; para isso a área corta o que passa
   * dela (overflow-clip). Ela também é `isolate`: a lista fica no nível dela e
   * não passa por cima de um cabeçalho fixo da página.
   */
  container?: RefObject<HTMLElement | null> | undefined;
};

export function Select({
  label,
  hint,
  options,
  placeholder,
  description,
  error,
  errorLive,
  value,
  defaultValue,
  onValueChange,
  onBlur,
  ref,
  name,
  form,
  disabled,
  required,
  className,
  controlClassName,
  id: idProp,
  container,
}: SelectProps) {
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
  // o botão também fica à mão para a lista saber de onde sai (o piso à vista)
  const control = useRef<HTMLButtonElement>(null);
  const triggerRef = useMergedRefs<HTMLButtonElement>(resetRef, ref, control);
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
    error,
  });
  const anchor = useRef<HTMLSpanElement>(null);
  // o tema da âncora e o ref de quem usa, numa função estável
  const themeRef = useInheritTheme(anchor);
  // a folga até a borda, com o cabeçalho fixo descontado. A lista vira,
  // encolhe e rola por dentro; só rola a página quando nem o piso cabe
  const { collisionPadding, positionerRef } = useAreaCollisionPadding(container, "list", control);

  return (
    <Base.Root
      items={options}
      value={current}
      onValueChange={(next) => {
        if (typeof next === "string") change(next);
      }}
      name={name}
      form={form}
      disabled={disabled}
      required={required}
    >
      <div className={cn("space-y-2", className)}>
        {/* Rótulo de verdade, ligado ao campo pelo id: o nome do campo existe desde
            o primeiro carregamento, antes de qualquer JavaScript rodar. */}
        <FieldLabel htmlFor={id} id={labelId} hint={hint}>
          {label}
        </FieldLabel>
        <Base.Trigger
          ref={triggerRef}
          onBlur={onBlur}
          id={id}
          // O nome do campo junta o rótulo e a opção escolhida ("Assunto, Projeto
          // novo"): quem usa comando de voz pode dizer qualquer texto que vê (WCAG 2.5.3).
          aria-labelledby={`${labelId} ${id}-valor`}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          className={cn(
            // a mesma caixa do Input (componente base): borda opaca com 3:1 de
            // contraste (WCAG 1.4.11), cantos, cores e estado de erro
            fieldControlVariants(),
            "flex min-h-(--ds-field-height) cursor-pointer items-center justify-between gap-3 text-left",
            "data-popup-open:border-field-border-hover",
            // desativado: mesmo tratamento do Input, com o texto ainda legível
            "data-disabled:border-mid data-disabled:bg-soft data-disabled:pointer-events-none data-disabled:text-fg-mid",
            controlClassName,
          )}
        >
          <Base.Value
            id={`${id}-valor`}
            placeholder={placeholder}
            // quebra de linha em vez de cortar com reticências: com letras ou
            // espaçamento maiores (WCAG 1.4.12), o texto continua inteiro
            className="min-w-0 py-2 wrap-break-word data-placeholder:text-fg-soft"
          />
          {/* A seta vira para cima quando a lista está aberta */}
          <Base.Icon className="shrink-0 text-fg-mid transition-transform duration-fast ease-out data-popup-open:rotate-180">
            <Icon name="chevron-down" size="sm" />
          </Base.Icon>
        </Base.Trigger>
        {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
        {error ? (
          <FieldError id={errorId} live={errorLive}>
            {error}
          </FieldError>
        ) : null}
      </div>

      {/* Âncora invisível: marca de que tema a lista deve herdar as cores */}
      <span ref={anchor} hidden />
      <Base.Portal container={container} className={container ? inAreaPortal : undefined}>
        {/* A lista abre logo abaixo do campo, com a mesma largura dele */}
        <Base.Positioner
          side="bottom"
          align="start"
          sideOffset={overlayOffset}
          ref={positionerRef}
          collisionPadding={collisionPadding}
          alignItemWithTrigger={false}
          className={cn("z-overlay", container && inAreaFloating)}
        >
          <Base.Popup
            ref={themeRef}
            // a roda do mouse rola a lista, e não a página que está atrás
            data-lenis-prevent
            className={cn(
              popupVariants(),
              // a altura com piso: um item e um respiro, mesmo numa tela baixa
              listMaxHeight,
              "overflow-y-auto",
              // a largura do campo, mas nunca mais larga que o espaço que sobra
              // até a borda, na página ou numa área (uma opção comprida quebra
              // a linha em vez de passar da borda, também numa janela estreita)
              "max-w-(--available-width) min-w-[min(var(--anchor-width),var(--available-width))]",
            )}
          >
            <Base.List aria-labelledby={labelId}>
              {options.map((option) => (
                <Base.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={cn(
                    listItemVariants(),
                    "justify-between gap-3 data-selected:font-semibold",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    {option.preview ? (
                      <span aria-hidden="true" className="flex shrink-0 items-center">
                        {option.preview}
                      </span>
                    ) : null}
                    <Base.ItemText>{option.label}</Base.ItemText>
                  </span>
                  <Base.ItemIndicator className="shrink-0 text-control-selected">
                    <Icon name="check" size="sm" />
                  </Base.ItemIndicator>
                </Base.Item>
              ))}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
