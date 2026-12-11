import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { assignRef } from "../lib/refs.ts";
import { Icon } from "./icon.tsx";

// O mesmo sinal de "modo de desenvolvimento" do React e da Base UI: o bundler
// de quem usa (Next, Vite) troca process.env.NODE_ENV por "production" no
// build, e o aviso abaixo some do site publicado. Declarado aqui porque o
// pacote é compilado sem os tipos do Node (tsconfig.build.json).
declare const process: { env: { NODE_ENV?: string } };
let warnedOpenWithoutChange = false;

// O último `open` que quem controla mandou, guardado por <details>. Fica fora
// do React (sem hooks) para o Disclosure continuar podendo ser desenhado
// direto numa página de servidor; o ref de cada desenho atualiza o valor.
const wantedOpen = new WeakMap<HTMLDetailsElement, boolean>();

/**
 * ABRE E FECHA (Disclosure) — um título que mostra ou esconde o conteúdo
 * embaixo dele: perguntas frequentes, a versão em texto de um diagrama, um
 * menu que no celular fica fechado.
 *
 * Feito com <details> e <summary> do próprio HTML: funciona sem JavaScript,
 * com teclado (Enter e Espaço abrem e fecham) e o leitor de tela anuncia
 * "recolhido" ou "expandido" sozinho. A seta gira quando abre (só rotação).
 *
 * Vários juntos viram um acordeão. Com o mesmo `name` em todos, só um fica
 * aberto por vez (o navegador fecha o outro).
 *
 * Abre sozinho (`defaultOpen`) ou controlado por quem usa (`open` com
 * `onOpenChange`), como os outros componentes que abrem. Controlado, quem
 * manda é o `open`: o clique no título (e o Enter e o Espaço, que o navegador
 * transforma em clique) só pede a troca pelo `onOpenChange`, e a tela muda
 * quando o `open` muda. A ideia é a do React com o `value` dos campos e a do
 * Disclosure do React Aria; o <details> continua, e sem JavaScript o título
 * abre e fecha como sempre.
 *
 *   <Disclosure summary="Quanto custa adotar?">A adoção é gratuita.</Disclosure>
 */
export const disclosureVariants = cva("group", {
  variants: {
    variant: {
      /** Caixa com borda, com os tokens do cartão: listas de perguntas, menus que abrem no celular. */
      card: "rounded-card border border-card-border bg-card",
      /** Sem caixa: dentro de um texto, como "Ver a versão em texto". */
      plain: "",
    },
  },
  defaultVariants: { variant: "card" },
});

/**
 * Quem cuida de abrir e fechar. Com `open`, quem usa manda (controlado) e o
 * `onOpenChange` passa a ser obrigatório: sem ele, o estado de quem usa
 * ficaria parado enquanto a pessoa abre e fecha o <details>, e os dois
 * contariam histórias diferentes. Sem `open`, o próprio <details> cuida, e
 * `defaultOpen` diz como ele começa (os dois juntos não fazem sentido).
 */
type DisclosureOpenProps =
  | {
      /** Aberto agora (controlado): pede o onOpenChange junto. */
      open: boolean;
      /** Chamado com o estado novo quando a pessoa abre ou fecha. */
      onOpenChange: (open: boolean) => void;
      defaultOpen?: never | undefined;
    }
  | {
      open?: undefined;
      /** Chamado com o estado novo quando a pessoa abre ou fecha. */
      onOpenChange?: ((open: boolean) => void) | undefined;
      /** Começa aberto (quando o componente cuida de abrir e fechar). */
      defaultOpen?: boolean | undefined;
    };

export type DisclosureProps = Omit<ComponentProps<"details">, "children" | "open"> &
  VariantProps<typeof disclosureVariants> &
  DisclosureOpenProps & {
    /** O título que fica sempre à vista e abre o conteúdo. */
    summary: ReactNode;
    /** O conteúdo que abre embaixo do título. */
    children: ReactNode;
    /** Troca a seta por outro desenho (ela continua girando ao abrir). */
    icon?: ReactNode | undefined;
    /**
     * Onde aparece o retorno ao passar o mouse, na caixa: no título inteiro
     * (padrão) ou só na seta. Com "icon", a seta padrão ganha um círculo de
     * fundo suave; um desenho próprio (icon) mostra o retorno sozinho, com a
     * classe [@media(hover:hover)]:[summary:hover_&] nele, como as perguntas do
     * AdotaPet.
     */
    hover?: "title" | "icon" | undefined;
    /** Classes do título. */
    summaryClassName?: string | undefined;
    /** Classes da área que abre. */
    contentClassName?: string | undefined;
  };

export function Disclosure({
  summary,
  children,
  defaultOpen,
  open,
  onOpenChange,
  onToggle,
  variant,
  icon,
  hover = "title",
  className,
  summaryClassName,
  contentClassName,
  ref,
  ...props
}: DisclosureProps) {
  const card = variant !== "plain";
  // o fundo suave do mouse vai para a seta só na caixa (sem caixa é sublinhado)
  const iconHover = card && hover === "icon";
  // Em JavaScript sem tipos, dá para mandar `open` sem `onOpenChange`: a
  // pessoa clicaria, o <details> abriria e o estado de quem usa ficaria
  // parado. O React avisa o mesmo quando um campo tem `value` sem `onChange`.
  if (
    process.env.NODE_ENV !== "production" &&
    open !== undefined &&
    !onOpenChange &&
    !warnedOpenWithoutChange
  ) {
    warnedOpenWithoutChange = true;
    console.warn(
      "Hyperion Disclosure: `open` sem `onOpenChange`. O título abre e fecha, mas o seu estado não acompanha. Passe `onOpenChange` para controlar, ou use `defaultOpen` para só dizer como ele começa.",
    );
  }
  // Controlado de verdade só com as duas: sem onOpenChange não há a quem pedir
  // a troca (e nada de função no <details>, que segue podendo ser desenhado
  // numa página de servidor). O typeof é para o JavaScript sem tipos: pelo
  // tipo, com `open` a função sempre viria
  const control =
    open !== undefined && typeof onOpenChange === "function" ? { open, onOpenChange } : undefined;
  return (
    <details
      {...props}
      ref={
        control
          ? (node: HTMLDetailsElement | null) => {
              if (!node) return;
              wantedOpen.set(node, control.open);
              return assignRef(ref, node);
            }
          : ref
      }
      open={open ?? defaultOpen}
      // o evento do próprio <details>: avisa quem controla (e quem ouvia o
      // onToggle continua ouvindo). Sem onOpenChange, nada é criado, e o
      // componente segue podendo ser desenhado no servidor
      onToggle={
        onOpenChange || onToggle
          ? (event) => {
              onToggle?.(event);
              const node = event.currentTarget;
              if (!control) {
                onOpenChange?.(node.open);
                return;
              }
              // a tela já mostra o `open` de quem usa (o caso do clique no
              // título e o da volta logo abaixo): nada a fazer, e sem laço
              if (node.open === control.open) return;
              // o <details> mudou sem passar pelo título: o acordeão com o
              // mesmo name fechou este, ou a busca do navegador (Ctrl+F) abriu.
              // Pede a troca; se quem usa não acompanhar, a tela volta ao
              // `open`. A conferência espera o React desenhar o estado novo:
              // o toggle é um evento "discreto", e o React desenha o que ele
              // mudou numa tarefa que entra na fila antes desta
              control.onOpenChange(node.open);
              queueMicrotask(() => {
                const wanted = wantedOpen.get(node);
                if (wanted !== undefined && node.open !== wanted) node.open = wanted;
              });
            }
          : undefined
      }
      className={cn(disclosureVariants({ variant }), className)}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: o <summary> já é o botão do <details>: o navegador põe no Tab e transforma Enter e Espaço em clique */}
      <summary
        // controlado, o navegador não abre nem fecha sozinho: o clique (e o
        // Enter e o Espaço, que viram clique) só pede a troca a quem usa
        onClick={
          control
            ? (event) => {
                event.preventDefault();
                control.onOpenChange(!control.open);
              }
            : undefined
        }
        className={cn(
          // a seta padrão do navegador sai: o Hyperion desenha a dele
          "flex min-h-target cursor-pointer list-none items-center justify-between gap-4 text-label-md text-fg-strong [&::-webkit-details-marker]:hidden",
          // Retorno ao passar o mouse, o mesmo dos outros controles do Hyperion
          // (o fundo bg-surface-soft, como no Button ghost e na Pagination), no
          // título inteiro ou só na seta, com hover="icon". Aberto, o título perde os
          // cantos de baixo, para o fundo encostar reto na linha que separa o
          // conteúdo. Sem caixa, o título ganha sublinhado, como um link dentro
          // do texto. O "apertado" fica na seta (abaixo).
          // os mesmos cantos da caixa, escritos direto: "inherit" não funciona
          // aqui, porque o navegador põe uma camada (slot) entre o <details> e o
          // <summary>, e o fundo do mouse saía com cantos quadrados
          card && "rounded-card px-4 py-3 [details[open]>&]:rounded-b-none",
          card && !iconHover && "hover:bg-surface-soft transition-colors duration-fast",
          !card && "py-2 underline-offset-4 hover:underline",
          summaryClassName,
        )}
      >
        {summary}
        <span
          aria-hidden="true"
          // gira só quando ESTE details abre (e não um de fora, num abre e fecha
          // dentro de outro). Ao apertar o título, a seta encolhe um pouco
          // (scale-press), o mesmo "apertado" do ToggleChip e do Button.
          className={cn(
            // o Tailwind 4 gira e encolhe pelas propriedades rotate e scale (e
            // não transform): são elas que entram na transição (item 225)
            "[summary:active>&]:scale-press shrink-0 transition-[rotate,scale] duration-base ease-out [details[open]>summary>&]:rotate-180",
            // com hover="icon", a seta padrão ganha um círculo de fundo suave
            // (um desenho próprio cuida do próprio retorno)
            // ([@media(hover:hover)]: no celular, o toque não deixa a cor presa)
            iconHover &&
              !icon &&
              "[@media(hover:hover)]:[summary:hover>&]:bg-surface-soft rounded-pill p-2 transition-[rotate,scale,background-color]",
          )}
        >
          {icon ?? <Icon name="chevron-down" size="sm" />}
        </span>
      </summary>
      <div className={cn(card && "border-t border-card-border p-4", contentClassName)}>
        {children}
      </div>
    </details>
  );
}
