/**
 * Estilos e funções do reel que também servem a uma página de servidor.
 * Moram fora do arquivo do componente, que é "use client": tudo o que sai
 * de um arquivo de navegador vira, no servidor, uma referência e não a
 * função, e chamar um deles numa página de servidor derrubava a montagem
 * (auditoria de 2026-12-01).
 */
import { cva } from "class-variance-authority";

// grow: quando todos os cartões cabem (faixa parada), eles crescem por igual
// até encher a largura, sem vazio no fim da fileira (pedido do Franklin,
// 2026-11-28). Com a faixa em laço não sobra espaço, e o tamanho fica o do size.
export const reelItemVariants = cva(
  "bg-brand-soft relative h-reel shrink-0 grow overflow-hidden rounded-xl",
  {
    variants: {
      /** Largura do cartão. Misture tamanhos: a faixa fica com ritmo. */
      size: {
        sm: "w-reel-sm",
        md: "w-reel-md",
        lg: "w-reel-lg",
        xl: "w-reel-xl",
      },
    },
    defaultVariants: { size: "md" },
  },
);
