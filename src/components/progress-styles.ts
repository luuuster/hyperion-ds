/**
 * Estilos e funções do progress que também servem a uma página de servidor.
 * Moram fora do arquivo do componente, que é "use client": tudo o que sai
 * de um arquivo de navegador vira, no servidor, uma referência e não a
 * função, e chamar um deles numa página de servidor derrubava a montagem
 * (auditoria de 2026-12-01).
 */
import { cva } from "class-variance-authority";

/** O visual da barra do Progress: o trilho e a parte feita (classes do cva). */
export const progressTrackVariants = cva(
  // O trilho: fundo suave e contorno opaco, para ver até onde a barra vai.
  "border-strong bg-soft relative w-full overflow-hidden rounded-pill border",
  {
    variants: {
      size: {
        /** 8 px: dentro de cartões e listas, ao lado de cada arquivo. */
        sm: "h-2",
        /** 12 px: o padrão, sozinha na tela. */
        md: "h-3",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export const progressBarVariants = cva(
  // forced-mark: no alto contraste do sistema, a barra ganha a cor de seleção
  // (o fundo comum seria apagado e só sobraria o contorno do trilho)
  "absolute inset-y-0 left-0 w-full rounded-pill forced-mark transition-transform duration-base ease-out",
  {
    variants: {
      tone: {
        /** Cor de destaque do tema: o padrão. */
        accent: "bg-brand-strong",
        /** Verde de sucesso: quando terminar bem é o que importa (envio concluído). */
        success: "bg-fg-success",
        /** Cor de erro: a tarefa parou por um problema. Diga qual no valueText. */
        danger: "bg-fg-danger",
      },
    },
    defaultVariants: { tone: "accent" },
  },
);
