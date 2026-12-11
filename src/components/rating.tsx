import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import { Icon } from "./icon.tsx";

/**
 * NOTA EM ESTRELAS (Rating) — mostra uma nota, como as 5 estrelas de um
 * depoimento ou a avaliação de um hotel. Só mostra: não é um campo para dar
 * nota.
 *
 * Acessibilidade: o leitor de tela ouve o `label` ("Nota 5 de 5") uma vez só;
 * as estrelas são desenho. A nota é inteira (de 0 até `max`).
 *
 *   <Rating value={5} label="Nota 5 de 5" />
 */
export const ratingVariants = cva(
  // flex-wrap e max-w-full: com a letra grande, as estrelas que não cabem
  // descem para a linha de baixo, em vez de passar da borda da tela (WCAG 1.4.10)
  "inline-flex max-w-full flex-wrap items-center",
  {
    variants: {
      size: {
        /** Estrelas de 20 px: dentro de cartões e listas. */
        sm: "gap-0.5",
        /** Estrelas de 24 px: o padrão, ao lado de um título. */
        md: "gap-1",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export type RatingProps = Omit<ComponentProps<"span">, "children"> &
  VariantProps<typeof ratingVariants> & {
    /**
     * A nota, de 0 até max. Meia estrela aparece como meia (4,5 desenha quatro
     * estrelas e meia); o resto arredonda para a meia mais perto. O label diz
     * a mesma nota que se vê.
     */
    value: number;
    /** Quantas estrelas no total. Padrão: 5. */
    max?: number | undefined;
    /** O que o leitor de tela ouve, no idioma da página: "Nota 5 de 5". */
    label: string;
  };

export function Rating({ value, max = 5, label, size, className, ...props }: RatingProps) {
  // Nota fora da faixa vira o limite mais perto (nunca estrela negativa ou a
  // mais), arredondada para a meia estrela: antes, 4,5 virava 5 estrelas na
  // tela enquanto o leitor de tela ouvia "4,5" (auditoria de 2026-12-01)
  const shown = Math.round(Math.min(Math.max(value, 0), max) * 2) / 2;
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(ratingVariants({ size }), className)}
      {...props}
    >
      {Array.from({ length: max }, (_, i) => {
        // cheia: miolo dourado vivo e contorno dourado fundo (que dá os 3:1);
        // vazia: só o contorno; meia: a vazia com a cheia cortada no meio por cima
        const full = "fill-rating-star text-rating-star-edge";
        if (i + 1 <= shown)
          // a lista é fixa e não muda de ordem: a posição é a própria estrela
          // biome-ignore lint/suspicious/noArrayIndexKey: estrelas iguais, sem id próprio
          return <Icon key={i} name="star" size={size} className={full} />;
        if (i + 0.5 === shown)
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: estrelas iguais, sem id próprio
            <span key={i} className="relative inline-flex">
              <Icon name="star" size={size} className="text-rating-star-empty" />
              <Icon
                name="star"
                size={size}
                className={cn(full, "absolute inset-0 [clip-path:inset(0_50%_0_0)]")}
              />
            </span>
          );
        // biome-ignore lint/suspicious/noArrayIndexKey: estrelas iguais, sem id próprio
        return <Icon key={i} name="star" size={size} className="text-rating-star-empty" />;
      })}
    </span>
  );
}
