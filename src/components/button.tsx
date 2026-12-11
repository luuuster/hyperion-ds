"use client";

// "use client": carregando (`loading`), o botão barra o próprio clique, e um
// componente de servidor do Next não pode passar função para um <button>.
// Marcado como cliente, ele pode ser usado direto numa página de servidor.
// Os estilos (`buttonVariants`) moram em button-styles.ts, sem a diretiva.
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps, MouseEvent } from "react";
import { cn } from "../lib/cn.ts";
import { buttonVariants } from "./button-styles.ts";
import { Spinner } from "./spinner.tsx";

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /**
     * A ação está acontecendo: mostra o círculo que gira e o botão para de
     * responder, para o clique não valer duas vezes. O foco continua nele
     * (aria-disabled, e não disabled). Troque o texto junto ("Enviando").
     * No botão só com ícone, o círculo fica no lugar do ícone.
     */
    loading?: boolean | undefined;
  };

/**
 * Carregando, o clique não chega a quem usa nem envia o formulário. Vale
 * também para o Enter num campo: o navegador "clica" no botão de enviar, e o
 * clique para aqui.
 */
function blockClick(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
  event.stopPropagation();
}

/**
 * Botão — ação principal da interface.
 * Área de toque mínima de 44px (WCAG 2.5.8) em todos os tamanhos: o `xs` tem
 * 36 px de altura à vista e uma área invisível de 44 px em volta.
 * Para um link com aparência de botão use `buttonVariants()` no className do link.
 * Botão só com ícone (`iconOnly`) precisa de `aria-label`.
 * Texto que não cabe desce para a linha de baixo, e o botão cresce para baixo.
 *
 *   <Button>Salvar</Button>
 *   <Button size="xs" variant="secondary">Desfazer</Button>
 *   <Button iconOnly variant="ghost" aria-label="Fechar"><Icon name="x" /></Button>
 *   <Button loading>Enviando</Button>
 *   <Button fullWidth>Entrar</Button>
 */
export function Button({
  className,
  variant,
  size,
  iconOnly,
  fullWidth,
  radius,
  loading = false,
  type = "button",
  onClick,
  "aria-disabled": ariaDisabled,
  children,
  ...props
}: ButtonProps) {
  // size="icon" é o nome antigo do botão só com ícone
  const onlyIcon = iconOnly === true || size === "icon";
  // Carregando, o botão não vira `disabled`: quem apertou Enter nele perderia
  // o foco do teclado. Ele fica com aria-disabled e o clique é barrado aqui
  return (
    <button
      type={type}
      onClick={loading ? blockClick : onClick}
      aria-busy={loading || undefined}
      aria-disabled={loading || ariaDisabled}
      className={cn(buttonVariants({ variant, size, iconOnly, fullWidth, radius }), className)}
      {...props}
    >
      {loading && <Spinner decorative tone="current" />}
      {loading && onlyIcon ? null : children}
    </button>
  );
}
