// Sem "use client", como o use-in-browser.ts: só componentes de navegador (a
// Dica e o Avatar) importam daqui.
import { type ReactElement, use } from "react";

/**
 * A peça "lazy" do React: o que chega no lugar de um elemento quando uma
 * página do servidor passa a um componente do navegador outro componente do
 * navegador ainda carregando (o Button, o next/image). Ela não tem props; o
 * elemento vem pela promessa do `_payload`.
 */
type Lazy<T> = { $$typeof: symbol; _payload: PromiseLike<T | Lazy<T>> };

const reactLazy = Symbol.for("react.lazy");

/** Reconhece a peça lazy pela marca do React e pela promessa, como o Slot do Radix. */
function isLazy<T>(node: unknown): node is Lazy<T> {
  if (typeof node !== "object" || node === null) return false;
  if (!("$$typeof" in node) || node.$$typeof !== reactLazy || !("_payload" in node)) return false;
  const payload = node._payload;
  return typeof payload === "object" && payload !== null && "then" in payload;
}

/**
 * O ELEMENTO JÁ CARREGADO, para quem precisa ler as props de um elemento que
 * recebe (o nome do botão da Dica, o alt da foto do Avatar). O `use()` espera
 * o pedaço do site chegar (a página fica em espera, como em qualquer
 * Suspense) e, ao contrário dos outros hooks, pode rodar num laço. Laço
 * porque um pedaço pode apontar para outro ainda carregando (o Radix faz
 * igual, no `useUnwrappedLazy`).
 */
export function useLoadedElement<T extends ReactElement | undefined>(element: T): T {
  let node: T | Lazy<T> = element;
  while (isLazy<T>(node)) node = use(node._payload);
  return node;
}
