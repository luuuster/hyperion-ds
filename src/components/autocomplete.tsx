"use client";

import { Autocomplete as Base } from "@base-ui/react/autocomplete";
import { type FocusEventHandler, type Ref, type RefObject, useMemo, useRef } from "react";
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
import { Icon, type IconName } from "./icon.tsx";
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
 * CAMPO COM SUGESTÕES (autocomplete) — a pessoa digita e uma lista mostra as
 * opções que combinam com o que ela já escreveu. Serve para listas longas
 * (raças, bairros, cidades), em que rolar um Select seria cansativo.
 *
 * O texto é livre: as sugestões ajudam, mas a pessoa pode escrever algo que não
 * está na lista (uma raça que ninguém cadastrou, por exemplo). Se só valem as
 * opções da lista e elas são poucas, use o Select ou o RadioGroup.
 *
 * Feito sobre o Autocomplete da Base UI, que segue o padrão combobox do
 * WAI-ARIA: seta para baixo abre a lista; setas percorrem as sugestões (o foco
 * continua no campo, e o leitor de tela lê a sugestão em destaque); Enter
 * escolhe e põe o texto no campo; Esc fecha a lista e, apertado de novo, limpa
 * o campo. A busca ignora maiúsculas e acentos: "sao" acha "São Cristóvão".
 *
 * Mesma API dos outros campos do Hyperion (label, hint, description, error,
 * className, controlClassName). O rótulo é obrigatório e fica sempre visível.
 * Todo texto vem por props, porque o Hyperion é bilíngue: inclusive a mensagem
 * de quando nada combina (`emptyText`). Com `container`, a lista abre dentro
 * de uma área (a tela de um celular desenhada na página) e não passa da
 * borda dela.
 *
 *   <Autocomplete
 *     label="Raça"
 *     placeholder="Comece a digitar"
 *     options={["Vira-lata", "Labrador", "Poodle"]}
 *     emptyText="Nenhuma raça com esse nome. Pode escrever do seu jeito."
 *   />
 */
export type AutocompleteProps = FieldTextProps & {
  /** As sugestões, na ordem em que aparecem (uma repetida aparece uma vez só). */
  options: readonly string[];
  /** Mensagem mostrada na lista quando nada combina com o que foi digitado. */
  emptyText: string;
  /** Exemplo curto dentro do campo vazio. Não substitui o rótulo. */
  placeholder?: string | undefined;
  /** Texto do campo, quando quem usa controla o estado. */
  value?: string | undefined;
  /** Texto inicial, quando o próprio componente guarda o estado. */
  defaultValue?: string | undefined;
  /** Chamado a cada mudança do texto: ao digitar e ao escolher uma sugestão. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Chamado quando o foco sai do campo (para conferir ao sair). */
  onBlur?: FocusEventHandler<HTMLInputElement> | undefined;
  /** O campo de digitar: ref.current.focus() leva o foco a ele (o padrão Formulário). */
  ref?: Ref<HTMLInputElement> | undefined;
  /** Ícone no começo da caixa, como a lupa de uma busca. É só enfeite. */
  icon?: IconName | undefined;
  /** Quantas sugestões mostrar no máximo. Sem valor, mostra todas as que combinam. */
  limit?: number | undefined;
  /** Nome do campo ao enviar um formulário. */
  name?: string | undefined;
  /**
   * id do formulário dono do campo, quando ele fica fora do <form> (o
   * atributo form): o valor vai no envio e volta ao de partida quando ele é limpo.
   */
  form?: string | undefined;
  /** Desativa o campo: não abre e não entra no envio do formulário. */
  disabled?: boolean | undefined;
  /** Campo obrigatório: o formulário não é enviado vazio. */
  required?: boolean | undefined;
  /** Classes para o bloco inteiro (rótulo, caixa, ajuda e erro). */
  className?: string | undefined;
  /** Classes só para a caixa de digitar. */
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

export function Autocomplete({
  label,
  hint,
  description,
  error,
  errorLive,
  options,
  emptyText,
  placeholder,
  value,
  defaultValue,
  onValueChange,
  onBlur,
  ref,
  icon,
  limit,
  name,
  form,
  disabled,
  required,
  className,
  controlClassName,
  id,
  container,
}: AutocompleteProps) {
  const ids = useFieldIds(id, { label, description, error });
  // controlado (value) ou guardando o próprio texto; volta ao de partida
  // quando o formulário é limpo, como os campos nativos
  const [current, change, resetRef] = useFieldValue(value, defaultValue ?? "", onValueChange, form);
  // o campo também fica à mão para a lista saber de onde sai (o piso à vista)
  const control = useRef<HTMLInputElement>(null);
  const inputRef = useMergedRefs<HTMLInputElement>(resetRef, ref, control);
  // uma sugestão repetida aparece uma vez só (a chave de cada item é o texto)
  const unique = useMemo(() => [...new Set(options)], [options]);
  const anchor = useRef<HTMLSpanElement>(null);
  // o tema da âncora e o ref de quem usa, numa função estável
  const themeRef = useInheritTheme(anchor);
  // a folga até a borda, com o cabeçalho fixo descontado. A lista vira,
  // encolhe e rola por dentro; só rola a página quando nem o piso cabe
  const { collisionPadding, positionerRef } = useAreaCollisionPadding(container, "list", control);

  return (
    <Base.Root
      items={unique}
      value={current}
      onValueChange={change}
      limit={limit}
      name={name}
      form={form}
      disabled={disabled}
      required={required}
    >
      <div className={cn("space-y-2", className)}>
        <FieldLabel id={ids.labelId} htmlFor={ids.fieldId} hint={hint}>
          {label}
        </FieldLabel>
        <div className="relative">
          {icon ? (
            <Icon
              name={icon}
              size="sm"
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-fg-mid"
            />
          ) : null}
          <Base.Input
            ref={inputRef}
            onBlur={onBlur}
            id={ids.fieldId}
            placeholder={placeholder}
            // o nome também pelo id do rótulo: com a lista aberta, a Base UI
            // esconde do leitor de tela o resto da página, rótulo incluído, e o
            // nome que vem do <label for> sumia (auditoria de 2026-12-09, WCAG 4.1.2)
            aria-labelledby={ids.labelId}
            aria-describedby={ids.describedBy}
            aria-invalid={ids.invalid}
            // A mesma caixa do TextField e do Select, pelos tokens do campo
            // (altura e borda com a lista aberta): uma marca que troca esses
            // tokens vê o Autocomplete mudar junto.
            className={cn(
              fieldControlVariants(),
              "min-h-(--ds-field-height) data-popup-open:border-field-border-hover",
              icon && "pl-12",
              controlClassName,
            )}
          />
        </div>
        {description ? (
          <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>
        ) : null}
        {error ? (
          <FieldError id={ids.errorId} live={errorLive}>
            {error}
          </FieldError>
        ) : null}
      </div>

      {/* Âncora invisível: marca de que tema a lista deve herdar as cores */}
      <span ref={anchor} hidden />
      {/* Numa área (container), a lista já não passa da largura que sobra nela
          (max-w abaixo): só muda onde ela é montada */}
      <Base.Portal container={container} className={container ? inAreaPortal : undefined}>
        {/* A lista abre logo abaixo do campo, com a mesma largura dele */}
        <Base.Positioner
          side="bottom"
          align="start"
          sideOffset={overlayOffset}
          ref={positionerRef}
          collisionPadding={collisionPadding}
          className={cn("z-overlay", container && inAreaFloating)}
        >
          <Base.Popup
            ref={themeRef}
            // a roda do mouse rola a lista, e não a página que está atrás
            data-lenis-prevent
            // Mesma superfície da lista do Select (popupVariants)
            className={cn(
              popupVariants(),
              // a altura com piso: um item e um respiro, mesmo numa tela baixa
              listMaxHeight,
              "w-(--anchor-width) max-w-(--available-width) overflow-y-auto",
            )}
          >
            {/* Quando nada combina. Fica sempre montado para o leitor de tela
                anunciar a mensagem assim que ela aparece. */}
            <Base.Empty className="text-body-md text-fg-mid">
              <p className="px-3 py-2.5">{emptyText}</p>
            </Base.Empty>
            {/* A lista só recebe foco por clique (o teclado fica no campo).
                focus:outline-hidden tira o contorno só nessa hora; sem o
                "focus:", o alto contraste do Windows desenhava uma moldura
                fixa em volta da lista (R-026, 09/12/2026). */}
            <Base.List aria-labelledby={ids.labelId} className="focus:outline-hidden">
              {(option: string) => (
                <Base.Item key={option} value={option} className={cn(listItemVariants(), "py-2")}>
                  {/* quebra de linha em vez de cortar com reticências */}
                  <span className="min-w-0 wrap-break-word">{option}</span>
                </Base.Item>
              )}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
