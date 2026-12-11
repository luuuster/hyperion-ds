/**
 * TEMPO DOS TOKENS EM SEGUNDOS, lido do CSS que está valendo no elemento
 * (ex.: --ds-duration-slow → 0.5).
 *
 * Por que ler do CSS: o movimento feito em JavaScript (o GSAP do módulo de
 * movimento e a faixa Reel) usa os mesmos tempos das animações em CSS. Uma
 * marca que troca um tempo troca nos dois, e nenhum tempo fica escrito como
 * número solto no código.
 *
 * O valor precisa ser um tempo simples (500ms, 1.1s): uma conta (calc) não é
 * lida. Token sem valor (nome errado ou CSS do Hyperion fora da página) é erro
 * de montagem: avisa com uma mensagem clara em vez de animar com um tempo
 * inventado. Quem usa lê os tempos antes de esconder qualquer coisa, para o
 * erro nunca deixar conteúdo preso escondido.
 */
export function tokenSeconds(
  name: `--ds-${string}`,
  element: Element = document.documentElement,
): number {
  const value = getComputedStyle(element).getPropertyValue(name).trim();
  const amount = Number.parseFloat(value);
  if (Number.isNaN(amount)) {
    throw new Error(`O token de tempo ${name} não tem valor. O CSS do Hyperion está na página?`);
  }
  return value.endsWith("ms") ? amount / 1000 : amount;
}
