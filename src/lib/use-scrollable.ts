"use client";

// Hook de navegador (mede a área com ResizeObserver): precisa ser código de
// cliente, porque o índice do Hyperion é importado também por páginas de servidor.
import { type RefCallback, useCallback, useState } from "react";

/**
 * A ÁREA ROLA DE VERDADE? — mede se o conteúdo passa do tamanho da caixa.
 *
 * Uma área que rola precisa poder receber o foco (Tab), senão quem usa só o
 * teclado não consegue rolar com as setas (WCAG 2.1.1). Mas uma área que não
 * rola não deve receber foco nem virar região com nome: seria uma parada de Tab
 * sem função e uma região a mais para o leitor de tela anunciar.
 *
 *   const [ref, scrollable] = useScrollable<HTMLDivElement>("x");
 *   <div ref={ref} {...(scrollable ? { role: "region", "aria-label": nome, tabIndex: 0 } : {})}>
 *
 * Antes de o JavaScript chegar (ou sem ele) não dá para medir. Por isso o
 * valor começa em `true`: a área sai do servidor pronta para o teclado, e a
 * medida tira o foco se tudo couber. Volta a medir quando a caixa ou o
 * conteúdo mudam de tamanho (a tela gira, a fonte carrega, o texto muda).
 *
 * O ref é de função: serve também para uma caixa que só aparece depois, como
 * o corpo de uma gaveta, que nasce quando ela abre. A medição liga quando a
 * caixa entra na página e desliga quando ela sai.
 *
 * Se a caixa deixa de rolar com o foco nela (a pessoa alargou a janela), o
 * foco não pode sumir junto com o tabIndex (WCAG 2.4.3): ela continua
 * focável até o foco sair, e só então perde a parada de Tab.
 *
 * @param axis "x" para rolagem de lado (tabelas, código), "y" para de cima a baixo.
 */
export function useScrollable<T extends HTMLElement>(
  axis: "x" | "y" = "x",
): [RefCallback<T>, boolean] {
  const [scrollable, setScrollable] = useState(true);

  const ref = useCallback(
    (element: T | null) => {
      if (!element) return;
      // Caixa sem tamanho (escondida, dentro de uma aba fechada, ou num
      // ambiente sem layout): não dá para medir, então fica como estava, pronta
      // para o teclado. Quando ela aparecer, o ResizeObserver mede de novo.
      const measurable = () => element.clientWidth > 0 || element.clientHeight > 0;
      // 1 px de folga: o navegador arredonda as medidas e às vezes sobra meio pixel
      const overflows = () =>
        axis === "x"
          ? element.scrollWidth > element.clientWidth + 1
          : element.scrollHeight > element.clientHeight + 1;
      const check = () => {
        if (!measurable()) return;
        const next = overflows();
        // deixou de rolar com o foco na própria caixa: espera o foco sair
        if (!next && element.ownerDocument.activeElement === element) return;
        setScrollable(next);
      };
      // o foco saiu da caixa: agora ela pode deixar de ser parada de Tab
      const onFocusOut = (event: FocusEvent) => {
        if (event.target === element && measurable()) setScrollable(overflows());
      };
      check();
      element.addEventListener("focusout", onFocusOut);
      let observer: ResizeObserver | undefined;
      let added: MutationObserver | undefined;
      if (typeof ResizeObserver !== "undefined") {
        const sizes = new ResizeObserver(check);
        observer = sizes;
        sizes.observe(element);
        // o conteúdo pode crescer sem a caixa mudar de tamanho
        for (const child of Array.from(element.children)) sizes.observe(child);
        // e um filho que entra depois (uma linha nova na tabela) também conta
        if (typeof MutationObserver !== "undefined") {
          added = new MutationObserver((changes) => {
            for (const change of changes) {
              for (const node of Array.from(change.addedNodes)) {
                if (node instanceof Element) sizes.observe(node);
              }
            }
            check();
          });
          added.observe(element, { childList: true });
        }
      }
      return () => {
        element.removeEventListener("focusout", onFocusOut);
        observer?.disconnect();
        added?.disconnect();
      };
    },
    [axis],
  );

  return [ref, scrollable];
}
