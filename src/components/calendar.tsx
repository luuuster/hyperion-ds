"use client";

import { type ComponentProps, useCallback, useRef, useState } from "react";
import {
  DateLib,
  DayPicker,
  labelDayButton as libraryDayLabel,
  type Matcher,
} from "react-day-picker";
import type { DayPickerLocale } from "react-day-picker/locale";
import { cn } from "../lib/cn.ts";
import { useFieldValue, useFormReset } from "../lib/form-reset.ts";
import { useMergedRefs } from "../lib/refs.ts";
import { useInBrowser } from "../lib/use-in-browser.ts";
import { buttonVariants } from "./button-styles.ts";
import { FieldDescription, FieldError, type FieldTextProps, useFieldIds } from "./field-parts.tsx";
import { Icon } from "./icon.tsx";

/**
 * CALENDÁRIO — escolher um dia num mês, como a data de uma visita ou de uma
 * viagem.
 *
 * Feito sobre o react-day-picker (a mesma base do calendário do shadcn/ui),
 * que segue o padrão de grade do WAI-ARIA: o mês é uma tabela, as setas andam
 * entre os dias, Page Up e Page Down trocam de mês, Home e End vão ao começo e
 * ao fim da semana. Dia indisponível não pode ser escolhido e é lido como
 * "indisponível". O título do mês é anunciado quando ele muda.
 *
 * Aparência com os tokens: o dia escolhido usa as cores invertidas (texto da
 * página como fundo), que passam de 7:1 em todos os temas; hoje ganha um
 * sublinhado, para não depender só de cor (WCAG 1.4.1). Cada dia tem a largura
 * da coluna, até 44 px, com 2 px de respiro em cima e embaixo. Num espaço
 * estreito o mês encolhe para caber, medindo o próprio espaço e não a tela (em
 * 320 px, dentro de um Card numa página com margem, cerca de 27 px por dia,
 * acima dos 24 px do WCAG 2.5.8).
 *
 * O nome de cada dia, lido pelo leitor de tela, tem o número que aparece no
 * botão: "Tuesday, December 1, 2026", sem o "1st" do inglês (WCAG 2.5.3).
 *
 * O mês é desenhado só no navegador, porque ele depende da data de hoje (o
 * mês atual e o sublinhado de hoje). No HTML que vem do servidor fica o nome
 * do calendário e um espaço do mesmo tamanho do mês. Assim o build do Next.js
 * com Cache Components não falha e não precisa de <Suspense> em volta (teste
 * de instalação de 2026-12-09: "encountered the unstable value new Date()").
 *
 * Os textos vêm de quem usa, como nos outros componentes: o nome do
 * calendário (label), o da barra de trocar de mês (navLabel) e o idioma dos
 * meses e dos dias (locale, qualquer idioma do react-day-picker, repassado
 * por hyperion-ds/locale).
 *
 *   import { ptBR } from "hyperion-ds/locale";
 *
 *   <Calendar
 *     label="Dia da visita"
 *     navLabel="Trocar o mês da visita"
 *     locale={ptBR}
 *     selected={dia}
 *     onSelect={setDia}
 *     disabled={[{ before: amanha }, { dayOfWeek: [0] }]}
 *   />
 *
 * Num formulário comum, o calendário pode guardar o dia sozinho, como os
 * outros campos: sem `selected`, com `name` e, se quiser, `defaultSelected`.
 * O dia vai no envio como 2026-12-24 e volta ao de partida quando o
 * formulário é limpo. Antes, sem `selected`, o toque no dia não marcava nada
 * e o formulário ia com a data vazia (auditoria de 2026-12-09, erro 7).
 *
 *   <Calendar label="Dia da visita" navLabel="Trocar o mês da visita" name="dia" />
 *
 * Com `required`, o formulário não é enviado sem um dia: o erro aparece
 * embaixo do mês e, na tentativa de enviar, o foco vai para um dia.
 */
export type CalendarProps = Omit<FieldTextProps, "label"> & {
  /** Nome do calendário, visível em cima do mês (ex.: "Dia da visita"). */
  label: string;
  /**
   * Esconde o nome da tela (o leitor de tela ainda ouve): só quando um título
   * logo acima já diz o que é.
   */
  hideLabel?: boolean | undefined;
  /** Nome do dia escolhido no envio do formulário (vai como 2026-12-24). */
  name?: string | undefined;
  /**
   * id do formulário dono do calendário, quando ele fica fora do <form> (o
   * atributo form): o dia vai no envio e volta ao de partida quando ele é limpo.
   */
  form?: string | undefined;
  /**
   * Nome da barra com as setas de trocar de mês, para leitores de tela (ex.:
   * "Trocar o mês da visita"). Com dois calendários na mesma página, use um
   * nome diferente em cada um.
   */
  navLabel: string;
  /**
   * Idioma dos meses, dos dias da semana e dos nomes lidos por leitores de
   * tela: um dos idiomas de hyperion-ds/locale (ptBR, enUS, es…). Padrão: inglês.
   */
  locale?: CalendarLocale | undefined;
  /**
   * Dia escolhido agora (controlado, junto com onSelect). null ou undefined:
   * controlado e sem dia (o undefined que o onSelect manda ao desmarcar pode
   * voltar direto). Sem `selected`, o calendário guarda o dia sozinho.
   */
  selected?: Date | null | undefined;
  /** Dia escolhido ao abrir, quando o calendário guarda o dia sozinho. */
  defaultSelected?: Date | undefined;
  /** Chamado quando a pessoa escolhe (ou desmarca) um dia. */
  onSelect?: ((day: Date | undefined) => void) | undefined;
  /**
   * A escolha é obrigatória. O formulário não é enviado sem um dia: na
   * tentativa de enviar, sem `error`, aparece embaixo do mês a mensagem do
   * navegador (no idioma dele), e o foco vai para um dia quando o calendário
   * é o primeiro campo com problema. Para uma frase sua, passe `error`: ele
   * aparece sempre que você passa, como nos outros campos. Tocar de novo no
   * dia escolhido não desmarca (desmarcar por engano surpreende).
   *
   * A tentativa de enviar é o clique num botão de enviar do formulário ou o
   * Enter num campo de uma linha (`<input>`) dele, e também o
   * `checkValidity()` ou o `reportValidity()` chamado no onSubmit desse envio.
   * Num formulário com `noValidate`, o navegador não confere nada: chame
   * `form.reportValidity()` no onSubmit. Fora disso, `checkValidity()`,
   * `reportValidity()` e `requestSubmit()` mostram o erro sem levar o foco ao
   * calendário: um formulário que confere os campos a cada tecla não tira a
   * pessoa do campo onde ela digita. Num formulário em etapas, deixe no
   * formulário só os campos da etapa da vez, faça do Próximo um botão de
   * enviar (`type="submit"`) e troque de etapa no onSubmit: o clique nele conta
   * como tentativa. Guarde no estado do seu componente (`useState`) o que a
   * pessoa preencheu em cada etapa, porque o campo que sai do formulário some
   * com o valor dele. Devolva esse valor ao campo quando ela voltar à etapa
   * (`defaultValue`, ou `defaultSelected` no Calendar) e junte tudo no envio
   * final. Num atalho seu, como Ctrl+Enter, cancele a tecla
   * (`event.preventDefault()` no keydown) e chame o `click()` do botão de
   * enviar. O `click()` também conta como tentativa.
   * Para conferir sem mostrar o erro, use `form.matches(":valid")` depois que
   * a tela atualizar (num useEffect): dentro do `onSelect`, o campo de
   * conferência ainda tem o valor de antes. Padrão: false.
   */
  required?: boolean | undefined;
  /** Dias que não podem ser escolhidos: datas, intervalos, dias da semana. */
  disabled?: Matcher | Matcher[] | undefined;
  /** Primeiro mês para onde dá para navegar. */
  startMonth?: Date | undefined;
  /** Último mês para onde dá para navegar. */
  endMonth?: Date | undefined;
  /** Mês mostrado ao abrir (padrão: o do dia escolhido, ou o atual). */
  defaultMonth?: Date | undefined;
  /** Classes do bloco inteiro (nome, mês, ajuda e erro). */
  className?: string | undefined;
} & Pick<ComponentProps<"div">, "id">;

/** Um idioma do calendário (os do react-day-picker, em hyperion-ds/locale). */
export type CalendarLocale = Partial<DayPickerLocale>;

function CalendarChevron({ orientation }: { orientation?: "up" | "down" | "left" | "right" }) {
  return <Icon name={orientation === "left" ? "chevron-left" : "chevron-right"} />;
}

/**
 * O nome de cada dia, para leitor de tela e comando de voz. É o nome do idioma
 * escolhido (com "hoje" e "selecionado" traduzidos), com a data longa escrita
 * pelo navegador (Intl). Em inglês a biblioteca escreve "December 1st", e quem
 * usa comando de voz diz o número que vê ("1"): o nome precisa ter esse número
 * (WCAG 2.5.3). O Intl escreve "December 1"; em português, a data não muda.
 */
function labelDayButton(
  ...[date, modifiers, options, dateLib]: Parameters<typeof libraryDayLabel>
) {
  const lib = dateLib ?? new DateLib(options);
  const fromLocale = lib.options.locale?.labels?.labelDayButton;
  const label =
    typeof fromLocale === "string"
      ? fromLocale
      : (fromLocale ?? libraryDayLabel)(date, modifiers, options, lib);
  // o DayPicker completa o idioma com o inglês: um idioma sem `code` já chega
  // aqui como en-US, o mesmo do atributo lang do calendário
  const code = lib.options.locale?.code ?? "en-US";
  return label.replace(lib.format(date, "PPPP"), fullDate(code).format(date));
}

// Um formatador por idioma, feito uma vez: o mês tem até 42 dias, e o nome de
// cada um é escrito de novo a cada desenho
const fullDates = new Map<string, Intl.DateTimeFormat>();
function fullDate(code: string) {
  let format = fullDates.get(code);
  if (!format) {
    format = new Intl.DateTimeFormat(code, { dateStyle: "full" });
    fullDates.set(code, format);
  }
  return format;
}

/** Quantas semanas (linhas) o mês ocupa, sem ler a data de hoje. */
function weeksOf(month: Date, weekStartsOn: number) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const before = (first.getDay() - weekStartsOn + 7) % 7;
  return Math.ceil((before + days) / 7);
}

// O tamanho de cada dia, o mesmo no mês desenhado e no lugar dele no HTML do
// servidor: quadrado, com a largura da coluna até 44 px, e 2 px de respiro em
// cima e embaixo. A altura de cada semana acompanha a largura do próprio
// calendário, sem ponto de quebra da tela. Antes, o respiro ficava na célula
// só a partir de sm, e o espaço do servidor ficava 20 px mais alto que o mês
// numa tela de 480 a 600 px: a página pulava ao desenhar o mês.
const daySize = "mx-auto my-0.5 aspect-square w-full max-w-target";

// as semanas que um mês pode ter
const weekRows = [1, 2, 3, 4, 5, 6];

/**
 * O lugar do mês no HTML do servidor: a linha do título, a dos dias da semana
 * e as semanas, cada uma com um dia do mesmo tamanho dos dias do mês desenhado.
 * Sem o mês conhecido (defaultMonth ou selected), conta 5 semanas, o caso mais
 * comum.
 */
function CalendarPlaceholder({
  month,
  locale,
}: {
  month: Date | undefined;
  locale: CalendarLocale | undefined;
}) {
  const weeks = month ? weeksOf(month, locale?.options?.weekStartsOn ?? 0) : 5;
  return (
    <div aria-hidden="true" data-calendar-placeholder="" className="space-y-2">
      <div className="h-target" />
      {/* 7 colunas, como a tabela do mês: o dia da primeira coluna dá a altura
          de cada semana */}
      <div className="grid grid-cols-7">
        <div className="col-span-7 h-target" />
        {weekRows.slice(0, weeks).map((week) => (
          <div key={week} data-calendar-week="" className={cn("col-start-1", daySize)} />
        ))}
      </div>
    </div>
  );
}

export function Calendar(props: CalendarProps) {
  const {
    label,
    navLabel,
    locale,
    selected,
    defaultSelected,
    onSelect,
    required = false,
    disabled,
    startMonth,
    endMonth,
    defaultMonth,
    hint,
    description,
    error,
    errorLive,
    hideLabel = false,
    name,
    form,
    className,
    id,
  } = props;
  const inBrowser = useInBrowser();
  // O dia de agora: o de quem usa (controlado) ou o guardado aqui. O
  // react-day-picker 10 só guarda o dia sozinho quando não recebe onSelect, e
  // o Calendar sempre passa o dele (a trava do `required`); por isso o dia
  // guardado fica com o mesmo gancho dos outros campos, que também volta ao de
  // partida quando o formulário é limpo. null é "sem dia".
  // Quem escreve `selected` fica no controle, mesmo com undefined: o onSelect
  // devolve undefined ao desmarcar, e o par mais comum (useState<Date>() com
  // onSelect={setDia}) passa esse undefined de volta. Pela regra dos outros
  // campos, undefined faria o calendário voltar a guardar o dia, com o aviso
  // de desenvolvimento a cada dia desmarcado (revisão de 2026-12-09).
  const [current, change, resetRef] = useFieldValue<Date | null>(
    "selected" in props ? (selected ?? null) : undefined,
    defaultSelected ?? null,
    (day) => onSelect?.(day ?? undefined),
    form,
  );
  const day = current ?? undefined;
  // A mensagem do navegador quando o formulário tentou ir sem o dia
  // obrigatório. Some quando um dia é escolhido (por toque ou por quem
  // controla) e quando o formulário é limpo. O `error` de quem usa vem antes.
  const [missing, setMissing] = useState<string | null>(null);
  if (day && missing !== null) setMissing(null);
  const missingResetRef = useFormReset(() => setMissing(null), form);
  // O gesto de enviar que está acontecendo agora (clique no botão de enviar ou
  // Enter num campo), para o foco ir ao dia só nele (auditoria de
  // acessibilidade de 2026-12-10, G2)
  const submitGesture = useRef<Event | null>(null);
  const watchRef = useCallback(
    (check: HTMLTextAreaElement | null) => (check ? watchSubmit(check, submitGesture) : undefined),
    [],
  );
  const checkRef = useMergedRefs<HTMLTextAreaElement>(missingResetRef, watchRef);
  const shownError = error ?? missing ?? undefined;
  const ids = useFieldIds(id, { description, error: shownError });
  // só as opções que vieram: o react-day-picker não aceita uma chave com
  // undefined escrito (para quem liga exactOptionalPropertyTypes)
  const month = defaultMonth ?? day;
  const optional = {
    ...(disabled === undefined ? {} : { disabled }),
    ...(startMonth === undefined ? {} : { startMonth }),
    ...(endMonth === undefined ? {} : { endMonth }),
    ...(month === undefined ? {} : { defaultMonth: month }),
    ...(locale === undefined ? {} : { locale }),
  };
  return (
    // O nome fica num grupo de verdade (fieldset + legend). Antes ia num
    // aria-labelledby da div do react-day-picker, que não tem papel: leitores
    // de tela ignoram nome em elemento genérico, e o calendário ficava sem nome.
    // Largura: até 7 dias de 44 px com respiro (max-w-84). Em telas estreitas o
    // mês encolhe para caber, sem rolagem lateral (WCAG 1.4.10).
    <fieldset
      ref={resetRef}
      id={id}
      aria-describedby={ids.describedBy}
      className={cn("w-full max-w-84 min-w-0 space-y-2", className)}
    >
      {/* o nome com o mesmo desenho do rótulo dos campos (FieldLabel) */}
      <legend
        className={cn("flex w-full items-baseline justify-between gap-4", hideLabel && "sr-only")}
      >
        <span className="text-label-md text-fg-strong">{label}</span>
        {hint ? <span className="text-caption text-fg-mid">{hint}</span> : null}
      </legend>
      {/* o dia escolhido vai no envio do formulário, como data (ano-mês-dia) */}
      {name ? (
        <input type="hidden" name={name} form={form} value={day ? isoDate(day) : ""} />
      ) : null}
      {/* A conferência do `required`: um campo escondido, sem nome (o dia já
          vai no campo acima). O navegador não confere um campo hidden, e o
          `required` deixava o formulário ir sem dia (pesquisa de 2026-12-09,
          R-008, a ideia do useDateField do React Aria). É um <textarea>, e não
          um <input type="text">: num formulário sem botão de enviar, o Enter
          envia só quando ele tem no máximo um campo de digitar de uma linha,
          e um <input> escondido seria o segundo (HTML, "implicit submission";
          revisão de 2026-12-10, G2). Fica fora do Tab e do leitor de tela:
          quem escolhe é o mês. */}
      {required ? (
        <textarea
          ref={checkRef}
          form={form}
          value={day ? isoDate(day) : ""}
          required
          // só o calendário muda o valor (e o React pede onChange num campo
          // com value que não é readOnly; readOnly o tiraria da conferência)
          onChange={ignoreTyping}
          onInvalid={(event) => {
            // sem o balão do navegador: o erro aparece embaixo do mês
            event.preventDefault();
            const check = event.currentTarget;
            setMissing(check.validationMessage || null);
            // Só a tentativa de enviar leva o foco ao dia. Um checkValidity()
            // a cada tecla, num outro campo, mostra o erro e deixa a pessoa
            // digitando onde estava
            if (isSubmitGesture(submitGesture.current)) focusDay(check);
          }}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
        />
      ) : null}
      {/* o react-day-picker lê a data de hoje: no servidor, só o lugar do mês */}
      {inBrowser ? (
        <DayPicker
          mode="single"
          selected={day}
          // obrigatório: o toque no dia escolhido (que chegaria como "nenhum
          // dia") é ignorado, e o dia continua escolhido
          onSelect={(next) => {
            if (next || !required) change(next ?? null);
          }}
          {...optional}
          // as setas do mês são os ícones do próprio Hyperion
          components={{ Chevron: CalendarChevron }}
          // A barra das setas é uma região de navegação. O nome padrão da
          // biblioteca ("Barra de navegação") não diz nada; navLabel diz para que
          // serve, e com dois calendários na mesma página as duas regiões não
          // repetem o nome (WCAG 1.3.1)
          labels={{ labelNav: () => navLabel, labelDayButton }}
          classNames={{
            root: "text-fg-strong",
            months: "relative",
            month: "space-y-2",
            month_caption: "flex h-target items-center justify-center px-12",
            caption_label: "font-display text-label-md font-semibold capitalize",
            nav: "absolute inset-x-0 top-0 flex items-center justify-between",
            button_previous: cn(buttonVariants({ variant: "ghost", size: "icon" })),
            button_next: cn(buttonVariants({ variant: "ghost", size: "icon" })),
            month_grid: "w-full table-fixed border-collapse",
            weekday: "h-target text-label-sm text-fg-mid",
            // A célula não tem respiro dos lados: o dia fica com toda a largura
            // dela até 44 px. Numa tela de 320 px, dentro de um Card, o dia
            // passa dos 24 px do WCAG 2.5.8 (auditoria de 2026-12-09, achado 7).
            // O respiro de cima e de baixo está no próprio dia (daySize)
            day: "p-0 text-center",
            // Dia disponível: contorno, além da cor (a diferença é de forma, não
            // só de tom, WCAG 1.4.1). Indisponível: sem contorno e com o texto
            // fraco (fg-soft, que ainda passa de 7:1).
            day_button: cn(
              daySize,
              "border-strong flex items-center justify-center rounded-pill border text-label-md text-fg-strong tabular-nums",
              "hover:bg-surface-soft transition-colors duration-fast",
              // indisponível: sem contorno e com o texto mais fraco, mas ainda
              // legível, como os campos desativados (sem esmaecer duas vezes)
              "disabled:cursor-not-allowed disabled:border-transparent disabled:font-regular disabled:text-fg-soft disabled:hover:bg-transparent",
            ),
            // dia escolhido: cores invertidas, 7:1 em todos os temas
            selected:
              "[&>button]:border-fg-strong [&>button]:bg-fg-strong [&>button]:font-bold [&>button]:text-bg-page [&>button]:hover:bg-fg-strong [&>button]:forced-selected",
            // hoje: sublinhado (não depende só de cor)
            today: "[&>button]:underline [&>button]:decoration-2 [&>button]:underline-offset-4",
            outside: "[&>button]:text-fg-soft",
            hidden: "invisible",
          }}
        />
      ) : (
        <CalendarPlaceholder month={month} locale={locale} />
      )}
      {description ? (
        <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>
      ) : null}
      {shownError ? (
        <FieldError id={ids.errorId} live={errorLive}>
          {shownError}
        </FieldError>
      ) : null}
    </fieldset>
  );
}

function ignoreTyping() {}

/**
 * Acompanha os gestos que enviam o formulário do campo de conferência: o
 * clique num botão de enviar dele (também o ligado pelo atributo `form`) e o
 * Enter num campo (`<input>`) dele, que o navegador trata como envio. O gesto
 * fica guardado até o fim da tarefa (setTimeout 0): os avisos de campo
 * inválido do envio chegam antes disso, e também os de um reportValidity()
 * chamado no onSubmit. O próprio aviso não diz quem o pediu: checkValidity()
 * e reportValidity() mandam o mesmo evento, e a pseudoclasse :user-invalid
 * fica falsa dentro de reportValidity() e continua verdadeira depois do
 * primeiro envio (Chrome 158, 2026-12-10). Devolve como desligar.
 */
function watchSubmit(check: HTMLTextAreaElement, gesture: { current: Event | null }) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onGesture = (event: Event) => {
    if (!startsSubmit(event, check.form)) return;
    gesture.current = event;
    clearTimeout(timer);
    timer = setTimeout(() => {
      gesture.current = null;
    }, 0);
  };
  // Na captura, no documento: o gesto fica marcado antes de o código do app
  // rodar no clique ou na tecla. Do Enter conta só o keypress, que vem logo
  // antes do envio do navegador. Com o keydown, um requestSubmit() do app no
  // keydown levava o foco ao dia, e o keypress do mesmo Enter caía no dia e o
  // escolhia sozinho (auditoria de acessibilidade de 2026-12-10, A1). Um
  // keydown cancelado não tem keypress, como o Enter que escolhe uma opção
  // da lista do Autocomplete
  for (const type of ["click", "keypress"]) {
    check.ownerDocument.addEventListener(type, onGesture, {
      capture: true,
      signal: controller.signal,
    });
  }
  return () => {
    controller.abort();
    clearTimeout(timer);
    gesture.current = null;
  };
}

/** Um clique num botão de enviar do formulário, ou Enter num campo dele. */
function startsSubmit(event: Event, form: HTMLFormElement | null) {
  // o elemento tocado, também dentro de um shadow root aberto
  const target = event.composedPath()[0];
  if (!form || !(target instanceof Element)) return false;
  if (event.type === "click") {
    const control = target.closest("button, input");
    return (
      (control instanceof HTMLButtonElement || control instanceof HTMLInputElement) &&
      control.form === form &&
      (control.type === "submit" || control.type === "image")
    );
  }
  return (
    event instanceof KeyboardEvent &&
    event.key === "Enter" &&
    !event.isComposing &&
    target instanceof HTMLInputElement &&
    target.form === form
  );
}

/**
 * O gesto ainda é um envio. Um Enter que o app cancelou no keypress não
 * envia (o Enter cancelado no keydown, como o do Autocomplete ao escolher a
 * opção marcada da lista, nem chega aqui: não tem keypress). O clique no
 * botão de enviar conta mesmo cancelado: o app pode cancelar o envio do
 * navegador para conferir os campos por conta própria.
 */
function isSubmitGesture(event: Event | null) {
  return event !== null && (event.type === "click" || !event.defaultPrevented);
}

/**
 * Leva o foco a um dia do calendário quando o campo de validação é o primeiro
 * inválido do formulário: o dia escolhido, senão hoje, senão o primeiro dia
 * livre do mês. É o dia que o react-day-picker deixa no Tab (tabindex 0).
 * Com outro campo inválido antes, o foco fica com ele, como no navegador.
 */
function focusDay(check: HTMLTextAreaElement) {
  const form = check.form;
  if (
    form &&
    Array.from(form.elements).find((element) => isInvalidField(element, form)) !== check
  ) {
    return;
  }
  const day = check.closest("fieldset")?.querySelector<HTMLElement>('table button[tabindex="0"]');
  if (!day) return;
  day.focus();
  if (!form) return;
  // Um campo inválido depois do calendário que não cancela o próprio aviso
  // (um TextField com required) ganha o foco: depois de todos os avisos, o
  // navegador foca o primeiro campo cujo aviso não foi cancelado, e o do
  // calendário foi (HTML, "interactively validate the constraints"; Chrome,
  // 2026-12-10). Só esse foco, num campo inválido do mesmo formulário,
  // devolve o foco ao dia. Conta só o primeiro foco: o campo escondido do
  // Select da Base UI recebe o foco do navegador e o passa ao botão dele, que
  // não é um campo inválido. Depois de checkValidity(), que não tem esse
  // passo, o foco que o app põe de propósito (num resumo dos erros, por
  // exemplo) fica onde está.
  // getRootNode: dentro de um shadow root, o document veria só o hospedeiro
  const root = check.getRootNode();
  let browserStep = false;
  const onFocusIn = (event: Event) => {
    root.removeEventListener("focusin", onFocusIn, true);
    browserStep = isInvalidField(event.target, form);
  };
  root.addEventListener("focusin", onFocusIn, true);
  setTimeout(() => {
    root.removeEventListener("focusin", onFocusIn, true);
    if (browserStep && day.isConnected) day.focus();
  }, 0);
}

/** Um campo do formulário que o navegador confere e que está inválido agora. */
function isInvalidField(element: unknown, form: HTMLFormElement) {
  return (
    (element instanceof HTMLInputElement ||
      element instanceof HTMLSelectElement ||
      element instanceof HTMLTextAreaElement ||
      element instanceof HTMLButtonElement) &&
    element.form === form &&
    element.willValidate &&
    !element.validity.valid
  );
}

/** A data do dia no calendário de quem escolheu (e não em UTC): 2026-12-24. */
function isoDate(day: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

export type { Matcher as CalendarMatcher };
