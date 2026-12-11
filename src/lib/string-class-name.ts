/**
 * Troca o className de uma peça da Base UI por um texto simples.
 *
 * Na Base UI, o className também aceita uma função (recebe o estado e devolve
 * as classes). O Hyperion junta as classes dele com as de quem usa pelo cn(),
 * que só entende texto: uma função passada ali sumia sem aviso (relatório de
 * 2026-11-30, item 71). Com este tipo, o TypeScript avisa na hora.
 */
export type WithStringClassName<Props> = Omit<Props, "className"> & {
  /** Classes extras, em texto. Em conflito, a sua classe vence. */
  className?: string | undefined;
};
