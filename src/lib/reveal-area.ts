/**
 * TRAZER PARA A VISTA O QUE ABRIU DENTRO DE UMA ÁREA (o `container` da
 * janela e da gaveta).
 *
 * Com zoom alto ou numa janela baixa, a área (a tela de um celular desenhada
 * na página) pode estar só em parte à vista. A janela abre no meio dela e a
 * gaveta, no pé, e a página fica travada enquanto a camada está aberta: sem
 * isto, um botão podia ficar fora da tela, sem como rolar até ele
 * (auditoria de acessibilidade de 2026-12-02, WCAG 1.4.10).
 *
 * Se o elemento já está inteiro à vista, nada se move. Se não, ele vem para a
 * vista: inteiro, quando cabe; maior que a janela do navegador, pelo `block`
 * escolhido. A janela passa ela mesma (nunca é mais alta que a tela); a
 * gaveta passa a área, pelo pé (no começo da animação a gaveta ainda está
 * fora do lugar). As camadas também nunca passam da altura da janela do
 * navegador (as classes `contained`).
 */
export function revealInView(element: HTMLElement | null, block: "center" | "end") {
  const view = element?.ownerDocument.defaultView;
  if (!element || !view) return;
  const box = element.getBoundingClientRect();
  const inView =
    box.top >= 0 && box.left >= 0 && box.bottom <= view.innerHeight && box.right <= view.innerWidth;
  if (inView) return;
  const tall = box.height > view.innerHeight;
  // o scrollIntoView também rola as caixas de dentro (uma tela que rola por dentro)
  // instant: o <html> do Hyperion rola suave, e a medida de baixo precisa da posição final
  element.scrollIntoView({
    block: tall ? block : "nearest",
    inline: "nearest",
    behavior: "instant",
  });
  // Ajuste final pela janela do navegador: a folga de rolagem da página
  // (scroll-padding, feita para as âncoras e para um botão flutuante) também
  // vale no scrollIntoView, e numa janela baixa ela deixava a gaveta 48 px
  // acima do topo (medido no Chrome em 320 x 256)
  const after = element.getBoundingClientRect();
  let shift = 0;
  if (tall)
    shift =
      block === "end"
        ? after.bottom - view.innerHeight
        : (after.top + after.bottom - view.innerHeight) / 2;
  else if (after.top < 0) shift = after.top;
  else if (after.bottom > view.innerHeight) shift = after.bottom - view.innerHeight;
  if (shift !== 0) view.scrollBy({ top: shift, behavior: "instant" });
}

/**
 * O mesmo, dois quadros depois de a camada aparecer: a Base UI põe o foco
 * dentro dela um quadro depois de abrir, e esse foco também rola a página
 * (medido no Chrome: com a gaveta ainda fora do lugar, no começo da
 * animação, o foco no X levava a área para cima da tela). Devolve como
 * cancelar, para o ref desfazer se a camada fechar antes.
 */
export function revealInViewAfterFocus(
  element: () => HTMLElement | null,
  block: "center" | "end",
): () => void {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => revealInView(element(), block));
  });
  return () => cancelAnimationFrame(frame);
}
