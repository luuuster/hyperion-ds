import { type Ref, type RefCallback, useCallback } from "react";

/** Passa o elemento para um ref (função ou objeto) e devolve como desfazer. */
export function assignRef<T>(ref: Ref<T> | undefined, node: T): () => void {
  if (typeof ref === "function") {
    const cleanup = ref(node);
    return typeof cleanup === "function" ? cleanup : () => ref(null);
  }
  if (ref) {
    ref.current = node;
    return () => {
      ref.current = null;
    };
  }
  return () => {};
}

/**
 * JUNTAR REFS: um elemento entregue a até três refs (o do componente e o de
 * quem usa), numa função estável. Funciona com ref de função (com ou sem a
 * limpeza do React 19) e com ref de objeto.
 */
export function useMergedRefs<T>(
  first: Ref<T> | undefined,
  second?: Ref<T> | undefined,
  third?: Ref<T> | undefined,
): RefCallback<T> {
  return useCallback(
    (node: T | null) => {
      if (!node) return;
      const cleanups = [first, second, third].map((ref) => assignRef(ref, node));
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    },
    [first, second, third],
  );
}
