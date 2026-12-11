import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

/**
 * INDICADOR DE CARREGAMENTO (spinner) — mostra que algo está acontecendo e
 * ainda não terminou: um envio, uma busca, uma lista que está chegando.
 *
 * Cor: o círculo usa a cor do texto em volta (currentColor). Sozinho, ele vem
 * na cor de destaque (tone="accent"); sobre um fundo colorido, use
 * tone="current", e ele pega a cor do texto dali. O loading do Button já faz
 * isso, com contraste garantido em todo tema.
 *
 * Acessibilidade:
 * - Sozinho, o texto (`label`) é obrigatório. Ele fica escondido na tela e é
 *   lido por leitores de tela; com `showLabel`, aparece ao lado do círculo.
 *   O bloco tem role="status". Atenção: muitos leitores de tela só anunciam uma
 *   região de status que JÁ estava na página. Se o anúncio for importante,
 *   deixe o Spinner montado e troque o `label`, ou use um texto com
 *   role="status" que fique sempre na página.
 * - Dentro de um botão, use o `loading` do Button: ele põe o círculo como
 *   desenho (`decorative`), sem texto nem anúncio, e desativa o botão enquanto
 *   espera. Quem diz o que acontece é o texto do próprio botão ("Enviando").
 * - Para quem pediu menos movimento, o círculo não gira. O texto continua
 *   dizendo o que acontece.
 *
 *   <Spinner label="Carregando projetos" showLabel />
 *   <Button loading>Enviando</Button>
 */
export const spinnerVariants = cva("motion-spin shrink-0", {
  variants: {
    size: {
      /** 16 px: ao lado de texto pequeno. Dentro do Button, o círculo tem 24 px (20 px no xs e no sm). */
      sm: "size-4",
      /** 20 px: o padrão, ao lado de texto. */
      md: "size-5",
      /** 32 px: sozinho, no meio de uma área que está carregando. */
      lg: "size-8",
    },
    tone: {
      /** Cor de destaque do tema: para o Spinner sozinho, sobre o fundo. */
      accent: "text-fg-brand-strong",
      /** A cor do texto em volta: sobre fundos coloridos (o loading do Button usa este). */
      current: "",
    },
  },
  defaultVariants: { size: "md", tone: "accent" },
});

type SpinnerBase = Omit<ComponentProps<"span">, "children"> & VariantProps<typeof spinnerVariants>;

export type SpinnerProps = SpinnerBase &
  (
    | {
        /** O que está acontecendo, como "Carregando projetos". */
        label: string;
        /** Mostra o texto ao lado do círculo. Sem isso, só leitores de tela o leem. */
        showLabel?: boolean | undefined;
        decorative?: false | undefined;
      }
    | {
        /** Só desenho: sem texto e sem anúncio. Para usar dentro de um botão. */
        decorative: true;
        label?: never | undefined;
        showLabel?: never | undefined;
      }
  );

export function Spinner({
  label,
  showLabel = false,
  decorative = false,
  size,
  tone,
  className,
  ...props
}: SpinnerProps) {
  const circle = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden="true"
      className={spinnerVariants({ size, tone })}
    >
      {/* o trilho, bem discreto (token opacity-track), e o arco que gira por cima dele */}
      <circle cx="12" cy="12" r="9" className="opacity-track" />
      <path d="M12 3a9 9 0 0 1 9 9" />
    </svg>
  );

  if (decorative) {
    return (
      <span aria-hidden="true" className={cn("inline-flex", className)} {...props}>
        {circle}
      </span>
    );
  }

  // quem troca o papel (role="note", um exemplo que não deve ser anunciado)
  // fica sem o aria-live; no padrão, status com polite
  const role = props.role ?? "status";
  return (
    <span
      {...props}
      role={role}
      aria-live={role === "status" ? "polite" : undefined}
      className={cn("inline-flex items-center gap-2", className)}
    >
      {circle}
      <span className={showLabel ? undefined : "sr-only"}>{label}</span>
    </span>
  );
}
