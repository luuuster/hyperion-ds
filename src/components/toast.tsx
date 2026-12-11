"use client";

import { Toast as Base } from "@base-ui/react/toast";
import {
  type AriaAttributes,
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { cn } from "../lib/cn.ts";
import { useInheritTheme } from "../lib/inherit-theme.ts";
import { buttonVariants } from "./button-styles.ts";
import { Icon } from "./icon.tsx";

/**
 * AVISO RÁPIDO (toast) — uma confirmação curta que aparece no canto da tela e
 * some sozinha: "Mensagem enviada", "Link copiado".
 *
 * Feito sobre a Base UI: o aviso é anunciado por leitores de tela sem tirar o
 * foco de onde a pessoa está, a contagem para sumir pausa com o mouse em cima
 * ou com o foco dentro, e F6 leva o foco à lista de avisos. O Tab também
 * chega lá: com aviso na tela, a área dos avisos entra no fim da ordem do Tab.
 *
 * Como some sozinho, nunca use para erro que a pessoa precisa resolver nem
 * para informação que ela não pode perder: para isso existe o Alert. O aviso
 * fica pelo menos 5 segundos na tela, e o aviso com botão de ação
 * (`actionProps`) só sai quando a pessoa fecha (WCAG 2.2.1).
 *
 * Sucesso: `toast.add({ type: "success", title: "Conta criada" })` deixa o
 * aviso verde bem clarinho, com o sinal de certo num círculo verde (o tom não
 * depende só da cor). Sem type, o aviso é neutro: use para o que não é uma
 * conquista, como "Você saiu da conta".
 *
 * Uso: envolva o app com <ToastProvider closeLabel="Fechar aviso"
 * regionLabel="Avisos"> uma vez, e
 * dispare avisos de qualquer componente:
 *
 *   const toast = useToast();
 *   toast.add({ title: "Mensagem enviada", description: "Respondo em até dois dias." });
 */
export type ToastProviderProps = {
  /** O app (ou o trecho) que dispara os avisos. */
  children: ReactNode;
  /** Nome do botão de fechar para leitores de tela, no idioma da página. */
  closeLabel: string;
  /**
   * Nome da área dos avisos para leitores de tela, no idioma da página (ex.:
   * "Avisos"). Escreva sem o atalho: o componente acrescenta " (F6)", e o
   * leitor de tela lê "Avisos (F6)" quando o foco chega à área.
   */
  regionLabel: string;
  /**
   * Tempo na tela, em milissegundos (padrão: 8000). Menos de 5000 vira 5000;
   * 0 deixa o aviso na tela até a pessoa fechar.
   */
  timeout?: number | undefined;
  /**
   * Quantos avisos ficam na tela ao mesmo tempo (padrão: 3). Um aviso novo
   * além do limite tira o mais antigo da tela. O tempo dele continua correndo:
   * se ainda não acabou, ele volta quando outro sai.
   */
  limit?: number | undefined;
  /** Classes para a área onde os avisos aparecem. */
  className?: string | undefined;
};

/**
 * Menor tempo de um aviso na tela: 5 segundos, o mesmo piso do React Spectrum
 * e da Carbon para o aviso que some sozinho. Menos que isso, quem lê devagar
 * ou usa ampliação de tela perde a mensagem (WCAG 2.2.1).
 */
const MIN_TIMEOUT = 5000;

// 0 quer dizer "fica até a pessoa fechar" e continua valendo
function atLeastMinimum(timeout: number) {
  return timeout === 0 ? 0 : Math.max(timeout, MIN_TIMEOUT);
}

export function ToastProvider({
  children,
  closeLabel,
  regionLabel,
  timeout = 8000,
  limit = 3,
  className,
}: ToastProviderProps) {
  const anchor = useRef<HTMLSpanElement>(null);
  // o tema da âncora e o ref de quem usa, numa função estável
  const themeRef = useInheritTheme(anchor);
  return (
    <Base.Provider timeout={atLeastMinimum(timeout)} limit={limit}>
      {children}
      {/* Âncora invisível: marca de que tema os avisos devem herdar as cores */}
      <span ref={anchor} hidden />
      <Base.Portal>
        <ToastArea
          areaRef={themeRef}
          closeLabel={closeLabel}
          regionLabel={regionLabel}
          className={className}
        />
      </Base.Portal>
    </Base.Provider>
  );
}

function ToastArea({
  areaRef,
  closeLabel,
  regionLabel,
  className,
}: Pick<ToastProviderProps, "closeLabel" | "regionLabel" | "className"> & {
  areaRef: (node: HTMLDivElement | null) => void;
}) {
  const { toasts } = Base.useToastManager();
  // de onde o foco veio ao entrar na área (pelo Tab ou pelo F6)
  const cameFrom = useRef<HTMLElement | null>(null);
  return (
    <Base.Viewport
      ref={areaRef}
      // o atalho no nome da área, como no Radix: sem isso, quem usa leitor de
      // tela não tinha como saber do F6
      aria-label={`${regionLabel} (F6)`}
      // Com aviso na tela, a área entra na ordem do Tab, no fim da página,
      // onde ela fica. O foco do teclado nela vale o mesmo que o F6: a Base UI
      // mostra o aviso urgente e o Fechar ao leitor de tela, eles voltam ao
      // Tab e o tempo pausa. Antes, sem o F6, o Tab não chegava ao aviso
      // urgente (auditoria de 2026-12-09). O aviso urgente não ganha o Tab
      // direto porque continua escondido do leitor de tela até o foco chegar
      // (axe aria-hidden-focus). Sem aviso, a área fica fora do Tab: o foco
      // não para numa caixa vazia
      tabIndex={toasts.length > 0 ? 0 : -1}
      onFocus={(event) => {
        if (event.target !== event.currentTarget) return;
        const from = event.relatedTarget;
        cameFrom.current =
          from instanceof HTMLElement && !event.currentTarget.contains(from) ? from : null;
      }}
      onKeyDown={(event) => {
        // Shift+Tab na área: a Base UI volta para onde o foco estava antes do
        // F6, e quem chegou pelo Tab ficava preso na área (ela não tinha para
        // onde voltar). Agora o foco volta para de onde veio, nos dois casos
        if (event.key !== "Tab" || !event.shiftKey || event.target !== event.currentTarget) return;
        event.preventBaseUIHandler();
        if (cameFrom.current?.isConnected) {
          event.preventDefault();
          cameFrom.current.focus();
        }
      }}
      className={cn(
        // canto inferior direito; no celular ocupa a largura da tela. A
        // lista vem do mais novo para o mais antigo: de baixo para cima, o
        // aviso novo nasce perto do canto (flex-col-reverse)
        "fixed right-(--ds-overlay-inset) bottom-(--ds-overlay-inset) z-toast flex w-[calc(100vw-var(--ds-overlay-inset)*2)] max-w-(--ds-toast-width) flex-col-reverse gap-3 bg-transparent",
        className,
      )}
    >
      <ToastList closeLabel={closeLabel} />
    </Base.Viewport>
  );
}

// A Base UI esconde do leitor de tela (aria-hidden) o Fechar e o aviso urgente
// em certos momentos. Escondidos, eles também saem da ordem do Tab: nada
// escondido pode receber o foco (WCAG 4.1.2; auditoria de 2026-12-09).
function tabIndexWhenShown({
  "aria-hidden": hidden,
  tabIndex,
}: AriaAttributes & { tabIndex?: number | undefined }) {
  return hidden ? -1 : tabIndex;
}

// O aviso urgente está escondido agora? O mouse em cima mostra o Fechar dele,
// mas o aviso continua escondido até o foco chegar aos avisos: sem isto, o
// Fechar voltava ao Tab dentro de um aviso escondido (revisão de 2026-12-09)
const ToastHidden = createContext(false);

function ToastClose({ closeLabel }: { closeLabel: string }) {
  const toastHidden = useContext(ToastHidden);
  return (
    <Base.Close
      aria-label={closeLabel}
      className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "-mt-2 -mr-2 shrink-0")}
      // A Base UI esconde o Fechar do leitor de tela até o foco ou o mouse
      // chegarem aos avisos, para o aviso ser lido sem o "Fechar aviso" no
      // fim. O F6, o Tab até o aviso ou o mouse em cima o trazem de volta. O
      // clique continua valendo: só o Tab passa reto
      render={(props) => (
        <button type="button" {...props} tabIndex={toastHidden ? -1 : tabIndexWhenShown(props)} />
      )}
    >
      <Icon name="close" />
    </Base.Close>
  );
}

function ToastList({ closeLabel }: { closeLabel: string }) {
  const { toasts } = Base.useToastManager();
  return toasts.map((toast) => (
    <Base.Root
      key={toast.id}
      toast={toast}
      className={cn(
        "flex items-start justify-between gap-3 rounded-popover border border-overlay-border bg-overlay p-4 text-fg-strong shadow-overlay",
        "data-[type=success]:border-toast-success-border data-[type=success]:bg-toast-success-bg",
        "transition-[opacity,translate] duration-base ease-out",
        "data-ending-style:translate-y-2 data-ending-style:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0",
        // além do limite, o aviso sai da tela (a Base UI só o marca e o deixa
        // inerte; antes ele ficava à vista, com o Fechar sem funcionar)
        "data-limited:hidden",
      )}
      // o aviso urgente (priority: "high") é anunciado por uma cópia escondida
      // (role="alert") e fica escondido até o foco chegar aos avisos; o mouse
      // em cima não o traz de volta, só o foco (o F6 ou o Tab na área)
      render={(props) => (
        <ToastHidden.Provider value={Boolean(props["aria-hidden"])}>
          <div {...props} tabIndex={tabIndexWhenShown(props)} />
        </ToastHidden.Provider>
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {toast.type === "success" ? (
          // -mt-1: o centro do círculo fica na altura da primeira linha do título
          <span
            aria-hidden="true"
            className="-mt-1 grid size-8 shrink-0 place-items-center rounded-pill bg-success text-fg-on-success"
          >
            <Icon name="check" size="sm" strokeWidth={2.5} />
          </span>
        ) : null}
        <div className="min-w-0 space-y-1">
          <Base.Title className="text-label-md font-semibold text-fg-strong" />
          <Base.Description className="text-caption text-fg-mid" />
          <ToastAction />
        </div>
      </div>
      <ToastClose closeLabel={closeLabel} />
    </Base.Root>
  ));
}

// O botão de ação (actionProps no add). Sem actionProps, a Base UI não desenha
// nada. Como o Fechar, sai do Tab enquanto o aviso urgente está escondido do
// leitor de tela
function ToastAction() {
  const toastHidden = useContext(ToastHidden);
  return (
    <Base.Action
      className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "mt-2")}
      render={(props) => (
        <button type="button" {...props} tabIndex={toastHidden ? -1 : props.tabIndex} />
      )}
    />
  );
}

/** O tom de um aviso: success (verde, com o sinal de certo) ou nenhum (neutro). */
export type ToastType = "success";

/** O que um aviso pode receber: título, descrição, tom, tempo, urgência e o que fazer ao fechar. */
export type ToastOptions = Omit<
  Parameters<ReturnType<typeof Base.useToastManager>["add"]>[0],
  "type"
> & {
  /** success deixa o aviso verde, com o sinal de certo; sem ele, o aviso é neutro. */
  type?: ToastType | undefined;
};

/**
 * O que o useToast devolve: o gerente de avisos da Base UI, com o `add` que
 * só aceita os tons do Hyperion. Escrito por extenso porque o tipo deduzido
 * saía errado no pacote compilado (os tipos genéricos da Base UI perdiam a
 * regra, e quem conferia as bibliotecas via erro; auditoria de 2026-12-01).
 */
export type ToastManager = Omit<ReturnType<typeof Base.useToastManager>, "add"> & {
  /** Mostra um aviso e devolve o id dele (para fechar ou atualizar depois). */
  add: (options: ToastOptions) => string;
};

type TimeOptions = { timeout?: number | undefined; actionProps?: object | undefined };

// O tempo de um aviso, em todo caminho (add, update e promise): com botão de
// ação ele fica até a pessoa fechar, porque ela precisa de tempo para agir
// (React Spectrum e Carbon); sem ação, nunca menos de 5 s
function withMinimumTime<T extends TimeOptions>(
  options: T,
  hasAction = Boolean(options.actionProps),
): T {
  if (hasAction) return { ...options, timeout: 0 };
  if (options.timeout === undefined) return options;
  return { ...options, timeout: atLeastMinimum(options.timeout) };
}

// o sucesso e o erro do promise podem ser um texto, as opções ou uma função que as devolve
function withMinimumStep<A, T extends TimeOptions>(
  step: string | T | ((value: A) => string | T),
): string | T | ((value: A) => string | T) {
  if (typeof step === "string") return step;
  if (typeof step === "function") {
    return (value: A) => {
      const result = step(value);
      return typeof result === "string" ? result : withMinimumTime(result);
    };
  }
  return withMinimumTime(step);
}

/**
 * Dá acesso a `add`, `close`, `update` e `promise` para disparar e controlar
 * avisos. O `type` aceita só os tons que o Hyperion desenha: um "sucess"
 * escrito errado avisa no editor, em vez de virar um aviso neutro sem
 * ninguém perceber (auditoria de 2026-12-01). Um `timeout` menor que 5000 vira
 * 5000, e o aviso com `actionProps` não some sozinho.
 */
export function useToast(): ToastManager {
  const manager = Base.useToastManager();
  // a mesma referência enquanto o gerente não muda: quem põe o toast numa
  // lista de dependências não roda de novo a cada desenho
  return useMemo(
    () => ({
      ...manager,
      add: (options: ToastOptions) => manager.add(withMinimumTime(options)),
      update: (toastId, options) =>
        manager.update(toastId, (previous) => {
          const next = typeof options === "function" ? options(previous) : options;
          return withMinimumTime(next, Boolean(next.actionProps ?? previous.actionProps));
        }),
      promise: (promise, { loading, success, error }) =>
        manager.promise(promise, {
          loading: typeof loading === "string" ? loading : withMinimumTime(loading),
          success: withMinimumStep(success),
          error: withMinimumStep(error),
        }),
    }),
    [manager],
  );
}
