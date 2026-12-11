import { type ReactNode, useId } from "react";
import { cn } from "../lib/cn.ts";

/**
 * PEÇAS COMUNS DOS CAMPOS DE FORMULÁRIO
 *
 * TextField, Select, RadioGroup, Checkbox, Switch, Autocomplete, ColorField,
 * FileUpload, NumberField e CodeField montam o rótulo, a ajuda e o erro com
 * estas mesmas peças (o ToggleChipGroup usa a ajuda e os ids). O Slider usa a
 * ajuda, o erro e os ids daqui; o rótulo dele é o da Base UI (que liga o grupo
 * da barra sozinho) com o desenho do FieldLabel, e é opcional, porque a barra
 * costuma morar dentro de um <fieldset> com <legend> (auditoria de
 * 2026-12-09: este comentário dizia que o Slider já tinha tudo isso, e ele
 * não tinha nada). Assim todos falam a mesma língua:
 *
 *   label        rótulo sempre visível (obrigatório)            todos (no Slider, opcional)
 *   description  ajuda abaixo do campo                            todos
 *   error        o que deu errado e como corrigir                 todos
 *   className    classes para o bloco inteiro                     todos
 *   hint         texto curto ao lado do rótulo, como "opcional"   todos os que têm rótulo visível
 *   controlClassName  classes só para a caixa do campo            os que têm uma caixa
 *
 * As ligações de acessibilidade também são as mesmas: ajuda e erro entram no
 * aria-describedby do controle, e o erro é anunciado quando aparece.
 *
 *   errorLive    false = o erro não se anuncia sozinho (veja FieldError).
 *                Todos os campos repassam ao FieldError; nunca vai ao HTML.
 */

export type FieldTextProps = {
  /** Rótulo sempre visível. Placeholder não substitui rótulo. */
  label: ReactNode;
  /** Texto curto ao lado do rótulo, por exemplo "opcional". */
  hint?: string | undefined;
  /** Ajuda mostrada abaixo do campo. */
  description?: ReactNode | undefined;
  /** Mensagem de erro: diz o que aconteceu e como corrigir. */
  error?: ReactNode | undefined;
  /**
   * O erro se anuncia sozinho quando aparece (padrão: true). Use false no
   * formulário que, ao enviar, mostra vários erros de uma vez e leva o foco ao
   * primeiro: o campo focado já lê o próprio erro, e o resumo no topo fica só
   * para quem vê (role="note"; veja o padrão Formulário da documentação). O
   * erro continua ligado ao campo (aria-describedby).
   */
  errorLive?: boolean | undefined;
};

/**
 * O tamanho de um controle: md, o dos outros campos (48 px, --ds-field-height),
 * ou lg, o grande, no meio da tela (72 px, --ds-field-height-lg).
 */
export type ControlSize = "md" | "lg";

/**
 * A cor de um controle, com o mesmo nome no NumberField, no CodeField e no
 * Slider. default: as cores de sempre de cada peça, conforme o papel dela (no
 * Slider, a parte escolhida na cor do escolhido; no CodeField, a caixinha
 * preenchida no destaque e a da vez no anel de foco; no NumberField, a borda
 * comum do campo). brand-secondary: a cor de apoio da marca na versão de controle
 * (brand-secondary-strong, 3:1), nas mesmas peças.
 */
export type ControlTone = "default" | "accent-2";

/**
 * Folga acima e abaixo do controle quando a página rola até ele. Ao enviar um
 * formulário com um campo inválido fora da tela, o navegador rola só o
 * necessário para o controle aparecer, colado na borda da janela, e a frase de
 * erro ficava de fora (R-028, medido no Chrome 158). Com 4rem (64 px) de
 * folga, cabem acima o rótulo (e a ajuda, no RadioGroup), e abaixo uma linha
 * de ajuda e uma de erro. Um campo mais alto que a janela não cabe com o erro
 * de jeito nenhum. Não muda o desenho: a folga só vale na rolagem.
 *
 * Ficam de fora o Slider, que nunca fica vazio, e o Calendar: o mês é mais
 * alto que uma janela baixa, e a folga não ajudaria. Numa janela de 320 por
 * 400 px, o rótulo, o dia e o erro já aparecem juntos; numa de 320 por 256 px
 * (zoom de 400%), só o dia aparece (Chrome 158, 10/12/2026).
 */
export const fieldScrollMargin = "scroll-my-16";

/**
 * Cria os ids do campo e junta ajuda e erro no aria-describedby. `describedBy`
 * soma o que quem usa já liga ao campo (um aviso fora dele, por exemplo).
 */
export function useFieldIds(
  id: string | undefined,
  { description, error }: Partial<FieldTextProps>,
  describedBy?: string | undefined,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const labelId = `${fieldId}-rotulo`;
  const descriptionId = description ? `${fieldId}-ajuda` : undefined;
  const errorId = error ? `${fieldId}-erro` : undefined;
  const allDescribedBy =
    [describedBy, descriptionId, errorId].filter(Boolean).join(" ") || undefined;
  return {
    fieldId,
    labelId,
    descriptionId,
    errorId,
    describedBy: allDescribedBy,
    invalid: error ? true : undefined,
  };
}

/**
 * Rótulo do campo. Com `htmlFor` vira um <label> ligado ao controle (clicar
 * nele foca o campo); sem, é o título de um grupo (como no RadioGroup), ligado
 * por aria-labelledby.
 */
export type FieldLabelProps = {
  /** id do rótulo, para o controle apontar para ele (aria-labelledby). */
  id?: string | undefined;
  /** id do controle: com ele, o rótulo vira um <label> ligado ao campo. */
  htmlFor?: string | undefined;
  /** Texto curto ao lado do rótulo, por exemplo "opcional". */
  hint?: string | undefined;
  /** O texto do rótulo. */
  children: ReactNode;
};

export function FieldLabel({ id, htmlFor, hint, children }: FieldLabelProps) {
  const content = (
    <>
      <span className="max-w-full grow basis-0 text-label-md wrap-break-word text-fg-strong">
        {children}
      </span>
      {hint ? <span className="text-caption text-fg-mid">{hint}</span> : null}
    </>
  );
  // Com a letra grande, a dica ("opcional") desce para o começo da linha de
  // baixo, em vez de passar da borda da tela, e um rótulo longo quebra dentro
  // da própria linha (WCAG 1.4.4 e 1.4.10; conferência de 2026-12-11). grow e
  // basis-0 no rótulo: a dica só desce quando, numa linha só, ela não cabe ao
  // lado da palavra mais longa do rótulo. Até ali, o rótulo divide a linha
  // com ela e a dica fica à direita, como antes. max-w-full: sozinho na
  // linha, o rótulo quebra a palavra que não cabe nela. O nome do
  // CheckboxGroup e a linha do Progress copiam este desenho: mudou aqui,
  // muda lá.
  const className = "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1";
  return htmlFor ? (
    <label id={id} htmlFor={htmlFor} className={className}>
      {content}
    </label>
  ) : (
    <p id={id} className={className}>
      {content}
    </p>
  );
}

export type FieldDescriptionProps = {
  /** id da ajuda, para o controle apontar para ela (aria-describedby). */
  id?: string | undefined;
  /** Classes extras. */
  className?: string | undefined;
  /** O texto de ajuda. */
  children: ReactNode;
};

/** Ajuda abaixo do campo, em texto menor e mais suave. */
export function FieldDescription({ id, className, children }: FieldDescriptionProps) {
  return (
    <p id={id} className={cn("text-caption text-fg-mid", className)}>
      {children}
    </p>
  );
}

/**
 * Mensagem de erro. O texto usa a cor principal (contraste 7:1) e a barra ao
 * lado usa a cor de erro: cor sozinha nunca é o único sinal (WCAG 1.4.1).
 * role="alert": é anunciada quando aparece, mesmo com o foco em outro lugar.
 *
 * live={false} tira o role="alert". Serve para quando vários erros aparecem
 * juntos (ao enviar um formulário): cada alerta interromperia o anterior, e o
 * leitor de tela leria um amontoado. Nesse caso o formulário leva o foco ao
 * primeiro campo com erro (que lê o erro pelo aria-describedby) e mostra um
 * resumo só, para quem vê (role="note"): anunciado junto com a troca de foco,
 * ele cortaria a leitura do campo.
 */
export type FieldErrorProps = {
  /** id do erro, para o controle apontar para ele (aria-describedby). */
  id?: string | undefined;
  /** Anuncia o erro quando ele aparece (role="alert"). Padrão: true. */
  live?: boolean | undefined;
  /** Classes extras. */
  className?: string | undefined;
  /** O que deu errado e como corrigir. */
  children: ReactNode;
};

export function FieldError({ id, live = true, className, children }: FieldErrorProps) {
  return (
    <p
      id={id}
      role={live ? "alert" : undefined}
      // aria-live escrito, além do role: com uma janela, uma gaveta ou a lista
      // do Autocomplete aberta, a Base UI esconde o resto da página e só poupa
      // quem tem o atributo e já estava na página quando a camada abriu
      aria-live={live ? "assertive" : undefined}
      className={cn(
        "border-l-thick border-danger pl-2 text-caption font-medium text-fg-strong",
        className,
      )}
    >
      {children}
    </p>
  );
}
