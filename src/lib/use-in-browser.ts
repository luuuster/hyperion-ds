// Sem "use client", como o form-reset.ts: só arquivos de cliente (Calendar,
// Carousel e ColorField) importam daqui, e o noSubscription é uma função
// comum, que num arquivo com a diretiva viraria referência numa página de
// servidor (client-exports.test.ts).
import { useSyncExternalStore } from "react";

/**
 * Inscrição vazia para o `useSyncExternalStore`, quando o valor não muda
 * depois de lido (se o navegador tem a API, se já estamos no navegador).
 */
export const noSubscription = () => () => {};

/**
 * JÁ ESTAMOS NO NAVEGADOR? — false no servidor e na primeira passada da
 * hidratação (a página que chegou pronta), true depois. Serve para desenhar
 * só no navegador o que depende dele, sem a diferença entre servidor e
 * navegador que quebra a hidratação.
 */
export const useInBrowser = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
