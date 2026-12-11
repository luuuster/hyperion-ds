/**
 * Estilos e funções do carousel que também servem a uma página de servidor.
 * Moram fora do arquivo do componente, que é "use client": tudo o que sai
 * de um arquivo de navegador vira, no servidor, uma referência e não a
 * função, e chamar um deles numa página de servidor derrubava a montagem
 * (auditoria de 2026-12-01).
 */
import { cva } from "class-variance-authority";

/** O visual da fileira do Carousel (classes do cva). */
export const carouselVariants = cva([
  // a fileira: rola de lado e encaixa um cartão no centro (py: espaço para o
  // cartão atual subir, quando quem usa o destaca)
  "relative flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain py-6",
  // sem barra de rolagem: as setas e as bolinhas dizem onde está
  "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
  // com o mouse, dá para arrastar
  "cursor-grab data-dragging:cursor-grabbing data-dragging:select-none",
]);
