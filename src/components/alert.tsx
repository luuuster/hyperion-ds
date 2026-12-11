import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { Icon } from "./icon.tsx";

/**
 * ALERTA — uma mensagem que fica na página, perto do que ela comenta: uma
 * informação, uma confirmação, um aviso ou um erro.
 *
 * O tom nunca depende só da cor: cada um tem um ícone próprio e o título diz
 * do que se trata. A cor aparece só na barra lateral e no ícone; o texto usa a
 * cor de texto principal, com contraste de 7:1.
 *
 * Leitores de tela: por padrão o alerta é anunciado quando aparece
 * (role="status"); o tom "danger" interrompe a leitura (role="alert"). Para um
 * alerta que já nasce com a página e não precisa de anúncio, passe role="note".
 */
export const alertVariants = cva("border-l-bar bg-soft flex gap-3 rounded-md p-4 text-fg-strong", {
  variants: {
    tone: {
      info: "border-info",
      success: "border-success",
      warning: "border-warning",
      danger: "border-danger",
    },
  },
  defaultVariants: { tone: "info" },
});

const iconTone = {
  info: "text-fg-info",
  success: "text-fg-success",
  warning: "text-fg-warning",
  danger: "text-fg-danger",
} as const;

export type AlertProps = Omit<ComponentProps<"div">, "title"> &
  VariantProps<typeof alertVariants> & {
    /** Uma frase curta que resume a mensagem. */
    title: ReactNode;
    /** O detalhe: o que aconteceu e o que a pessoa pode fazer. */
    children?: ReactNode | undefined;
  };

// o aria-live de cada papel: o alerta interrompe a leitura, o status espera a
// vez; um aviso que já nasce com a página (note) não é anunciado
const liveness: Partial<Record<string, "assertive" | "polite">> = {
  alert: "assertive",
  status: "polite",
};

export function Alert({ tone, title, children, className, role, ...props }: AlertProps) {
  const kind = tone ?? "info";
  const finalRole = role ?? (kind === "danger" ? "alert" : "status");
  return (
    <div
      role={finalRole}
      // aria-live escrito, além do role: com uma camada aberta, a Base UI só
      // deixa de esconder as áreas que têm o atributo (ver lib/inert-outside.ts)
      aria-live={liveness[finalRole]}
      className={cn(alertVariants({ tone }), className)}
      {...props}
    >
      {/* Um ícone por tom (info, success, warning, danger): o tom nunca depende só da cor */}
      <Icon name={kind} className={cn("mt-0.5", iconTone[kind])} />
      <div className="min-w-0 space-y-1">
        <p className="text-label-md font-semibold text-fg-strong">{title}</p>
        {children ? <div className="text-body-md text-fg-mid">{children}</div> : null}
      </div>
    </div>
  );
}
