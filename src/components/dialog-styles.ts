/**
 * Estilos e funções do dialog que também servem a uma página de servidor.
 * Moram fora do arquivo do componente, que é "use client": tudo o que sai
 * de um arquivo de navegador vira, no servidor, uma referência e não a
 * função, e chamar um deles numa página de servidor derrubava a montagem
 * (auditoria de 2026-12-01).
 */
import { cva } from "class-variance-authority";

/**
 * A largura da janela, pelos tokens de componente (relatório de 2026-11-30,
 * itens 88 e 92): sm para uma pergunta curta, md (o padrão) para um aviso com
 * ação, lg para um formulário ou uma lista. No celular, ela ocupa a tela menos
 * a margem.
 *
 * A margem é o overlay-inset (1rem de cada lado), menor que a faixa da gaveta
 * (drawer-gap, 3rem) de propósito: a janela fica no meio, com a página à
 * vista em volta dela, e a margem só a afasta da borda da tela. A gaveta
 * encosta num lado, e a faixa é o pedaço da página que sobra para tocar fora
 * e fechar, que pede espaço de dedo (auditoria de 2026-12-09, C15).
 */
export const dialogVariants = cva("", {
  variants: {
    size: {
      sm: "max-w-(--ds-dialog-width-sm)",
      md: "max-w-(--ds-dialog-width-md)",
      lg: "max-w-(--ds-dialog-width-lg)",
    },
    /**
     * Onde a janela fica (o DialogContent escolhe pelo `container`): no meio
     * da tela, medida pela tela (vw, dvh), ou no meio de uma área, medida por
     * ela (100%), sem passar da altura da janela do navegador (com zoom alto,
     * a área pode ser maior que ela; a margem de rolagem deixa a janela
     * inteira à vista quando ela é trazida para a tela ainda crescendo). Numa
     * área, a folga de dentro fica sempre a menor: o sm:
     * olha a janela do navegador, e não a área. Sem o valor, só a largura,
     * como antes, para uma janela feita direto com a Base UI.
     */
    contained: {
      false:
        "fixed top-1/2 left-1/2 max-h-[calc(100dvh-var(--ds-overlay-inset)*2)] w-[calc(100vw-var(--ds-overlay-inset)*2)] -translate-x-1/2 -translate-y-1/2 p-6 sm:p-8",
      true: "absolute top-1/2 left-1/2 max-h-[min(calc(100%-var(--ds-overlay-inset)*2),calc(100dvh-var(--ds-overlay-inset)*2))] w-[calc(100%-var(--ds-overlay-inset)*2)] -translate-x-1/2 -translate-y-1/2 scroll-m-(--ds-overlay-inset) p-6",
    },
  },
  defaultVariants: { size: "md" },
});

/**
 * O fundo escuro atrás da janela e da gaveta (o mesmo do OverlayBackdrop).
 * Cobre a tela inteira ou, com `contained`, só a área do `container`, como a
 * tela de um celular desenhada na página. Exportado para uma camada feita
 * direto com a Base UI usar o mesmo fundo, sem copiar as classes.
 */
export const overlayBackdropVariants = cva(
  "inset-0 z-overlay bg-scrim transition-opacity duration-base data-ending-style:opacity-0 data-starting-style:opacity-0",
  {
    variants: {
      contained: {
        false: "fixed",
        true: "absolute",
      },
    },
    defaultVariants: { contained: false },
  },
);
