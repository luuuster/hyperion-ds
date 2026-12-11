import { type Ref, type RefObject, useCallback } from "react";
import { assignRef } from "./refs.ts";

/**
 * Janelas e menus são desenhados no fim da página (fora do lugar onde foram
 * escritos), para ficarem por cima de tudo. Com isso eles perderiam o tema da
 * área de onde saíram: um menu aberto dentro de `data-theme="pet"` apareceria
 * com as cores do tema da página.
 *
 * Esta função devolve um `ref` para o elemento flutuante: ao aparecer, ele copia
 * o `data-theme` mais próximo da âncora (um elemento invisível deixado no lugar
 * original). Copia também o `data-mode` de um bloco com modo próprio (um
 * trecho sempre claro numa página escura, por exemplo); o modo da página, no
 * <html>, a janela já herda sozinha.
 *
 * Num componente, use o useInheritTheme (logo abaixo): ele devolve sempre a
 * mesma função e junta o `ref` de quem usa.
 */
export function inheritTheme(anchor: RefObject<HTMLElement | null>) {
  return (node: HTMLElement | null) => {
    if (node) copyTheme(node, anchor.current);
  };
}

function copyTheme(node: HTMLElement, origin: HTMLElement | null) {
  const theme = origin?.closest("[data-theme]")?.getAttribute("data-theme");
  if (theme) node.setAttribute("data-theme", theme);
  else node.removeAttribute("data-theme");
  const modeHost = origin?.closest("[data-mode]");
  const mode =
    modeHost && modeHost !== origin?.ownerDocument.documentElement
      ? modeHost.getAttribute("data-mode")
      : null;
  if (mode) node.setAttribute("data-mode", mode);
  else node.removeAttribute("data-mode");
}

/**
 * O `ref` de um elemento flutuante (janela, gaveta, menu, lista, dica): copia
 * o tema da âncora, como o inheritTheme, e entrega o elemento também ao `ref`
 * de quem usa o componente. A função é sempre a mesma enquanto a âncora e o
 * ref de fora não mudam: antes, uma função nova a cada desenho fazia o React
 * soltar e ligar o ref de novo, e o ref de quem usa substituía o do Hyperion,
 * apagando a cor da marca (auditoria de 2026-12-01).
 */
export function useInheritTheme<T extends HTMLElement>(
  anchor: RefObject<HTMLElement | null>,
  outer?: Ref<T> | undefined,
) {
  return useCallback(
    (node: T | null) => {
      if (!node) return;
      copyTheme(node, anchor.current);
      return assignRef(outer, node);
    },
    [anchor, outer],
  );
}
