"use client";

// "use client": o Toggle da Base UI guarda o estado (ligado ou desligado) e
// responde ao clique. Marcado como cliente, ele pode ser usado direto numa
// página de servidor.
import { Toggle } from "@base-ui/react/toggle";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import { buttonVariants } from "./button-styles.ts";

/**
 * BOTÃO DE ALTERNÂNCIA (ToggleButton) — um botão que fica ligado ou
 * desligado, como favoritar, curtir, salvar ou o negrito de um editor. É o
 * ToggleButton do MUI e do Spectrum, e o Toggle do shadcn e da Base UI (feito
 * sobre ele).
 *
 * O nome não muda com o estado ("Favoritar"): o estado vai no aria-pressed, e
 * o leitor de tela diz "Favoritar, botão de alternância, pressionado". Quando
 * o texto precisa mudar ("Seguir" e "Seguindo"), use um Button comum, que
 * troca o texto, e não este.
 *
 * Ligado, ele se enche com a cor do escolhido (control-selected), a mesma do
 * filtro ligado (ToggleChip), da caixa marcada e da página atual. A cor
 * cheia contrasta pelo menos 3:1 com o fundo do desligado, então o estado não
 * depende do tom da cor (WCAG 1.4.1). Com `fillIcon`, o ícone também fica
 * cheio, como o coração de quem já favoritou. No alto contraste do Windows,
 * o ligado usa a cor de seleção do sistema.
 *
 * Formas, tamanhos, o botão só com ícone e a largura toda são os do Button. Só com ícone,
 * precisa de `aria-label`.
 *
 *   <ToggleButton iconOnly aria-label="Favoritar" fillIcon>
 *     <Icon name="heart" />
 *   </ToggleButton>
 *   <ToggleButton pressed={negrito} onPressedChange={setNegrito}>Negrito</ToggleButton>
 */
const toggleButtonVariants = cva(
  [
    // ligado: a cor do escolhido, com e sem o mouse em cima. aria-pressed vem
    // depois de hover no CSS do Tailwind, então vence o hover do desligado
    "aria-pressed:bg-control-selected aria-pressed:text-control-selected-fg",
    "aria-pressed:hover:bg-control-selected-hover",
    "aria-pressed:forced-selected",
  ],
  {
    variants: {
      /**
       * A forma, a mesma do Button. secondary: com borda, sozinho na página.
       * ghost: sem borda, numa barra com outros botões, onde a borda pesaria.
       */
      variant: {
        secondary:
          "aria-pressed:border-control-selected aria-pressed:hover:border-control-selected-hover",
        ghost: "",
      },
      /** Ligado, o ícone fica cheio (coração, estrela, marcador). */
      fillIcon: { true: "aria-pressed:[&_svg]:fill-current", false: "" },
    },
    defaultVariants: { variant: "secondary", fillIcon: false },
  },
);

export type ToggleButtonProps = Omit<
  ComponentProps<typeof Toggle>,
  "className" | "render" | "value" | "nativeButton"
> &
  VariantProps<typeof toggleButtonVariants> & {
    /**
     * A altura, a mesma do Button: xs (36 px à vista e 44 de toque), sm
     * (44), md (48) ou lg (56).
     */
    size?: "xs" | "sm" | "md" | "lg" | undefined;
    /** Só com ícone: quadrado. Pede `aria-label`. */
    iconOnly?: boolean | undefined;
    /**
     * Ocupa a largura toda do lugar onde está, como o Button: o "Me avise
     * quando voltar" embaixo de um produto esgotado, num celular. Não combina
     * com `iconOnly`.
     */
    fullWidth?: boolean | undefined;
    /** Classes extras. Em conflito, a sua classe vence. */
    className?: string | undefined;
  };

/**
 * Botão de alternância. Guarda o estado sozinho (`defaultPressed`) ou recebe
 * de quem usa (`pressed` com `onPressedChange`).
 */
export function ToggleButton({
  variant = "secondary",
  size = "md",
  iconOnly = false,
  fullWidth = false,
  fillIcon,
  className,
  ...props
}: ToggleButtonProps) {
  return (
    <Toggle
      className={cn(
        buttonVariants({ variant, size, iconOnly, fullWidth }),
        toggleButtonVariants({ variant, fillIcon }),
        className,
      )}
      {...props}
    />
  );
}
