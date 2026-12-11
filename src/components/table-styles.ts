/**
 * Estilos e funções do table que também servem a uma página de servidor.
 * Moram fora do arquivo do componente, que é "use client": tudo o que sai
 * de um arquivo de navegador vira, no servidor, uma referência e não a
 * função, e chamar um deles numa página de servidor derrubava a montagem
 * (auditoria de 2026-12-01).
 */
import { cva } from "class-variance-authority";

/** O visual da tabela: densidade e linhas alternadas (classes do cva). */
export const tableVariants = cva(
  [
    "w-full border-collapse text-left text-body-md text-fg-strong",
    // um fio fino entre as linhas de dados, para o olho não pular de linha
    "[&_tbody]:divide-soft [&_tbody]:divide-y",
  ],
  {
    variants: {
      /** Espaço dentro das células. sm cabe mais linhas na tela. */
      density: {
        md: "[--table-x:--spacing(4)] [--table-y:--spacing(3)]",
        sm: "[--table-x:--spacing(3)] [--table-y:--spacing(2)] text-body-sm",
      },
      /** Linhas alternadas com fundo suave: ajuda o olho a seguir a linha em tabelas largas. */
      striped: {
        true: "[&_tbody_tr:nth-child(even)]:bg-soft",
        false: "",
      },
    },
    defaultVariants: { density: "md", striped: false },
  },
);
