import { type RefCallback, useCallback, useEffect, useRef, useState } from "react";

/**
 * LIMPAR JUNTO COM O FORMULÁRIO: um campo que guarda o próprio valor no React
 * (Select, RadioGroup, ToggleChipChoice, Autocomplete, ColorField, CodeField,
 * FileUpload, NumberField, Slider) volta ao valor de partida quando o
 * formulário é limpo: um <button type="reset">,
 * form.reset() ou o React 19 depois de enviar um <form action>. O navegador
 * limpa sozinho só os campos nativos; sem isto, metade do formulário voltava
 * e a outra metade ficava com o valor antigo (auditoria de 2026-12-01).
 *
 * Devolve um ref para pôr no campo (ou no botão que abre a lista). O aviso é
 * ligado no formulário do campo: o do atributo `form` (o campo que mora fora
 * do <form>, ligado a ele pelo id), ou o <form> em volta.
 */
export function useFormReset(
  onReset: () => void,
  /** id do formulário, quando o campo fica fora dele (o atributo `form`). */
  formId?: string | undefined,
): RefCallback<HTMLElement> {
  // a função mais recente, sem religar o aviso a cada desenho
  const latest = useRef(onReset);
  useEffect(() => {
    latest.current = onReset;
  });
  return useCallback(
    (node: HTMLElement | null) => {
      const form = node ? formOf(node, formId) : null;
      if (!form) return;
      const controller = new AbortController();
      form.addEventListener("reset", () => latest.current(), { signal: controller.signal });
      return () => controller.abort();
    },
    [formId],
  );
}

/**
 * O formulário de um campo: o do id pedido; senão o do próprio campo (input,
 * botão e textarea já sabem o deles, também pelo atributo `form`); senão o
 * <form> em volta. Antes só o <form> em volta contava, e um campo ligado de
 * fora não voltava ao valor de partida (revisão de código de 2026-12-01).
 */
function formOf(node: HTMLElement, formId: string | undefined): HTMLFormElement | null {
  if (formId) {
    const byId = node.ownerDocument.getElementById(formId);
    return byId instanceof HTMLFormElement ? byId : null;
  }
  if ("form" in node && node.form instanceof HTMLFormElement) return node.form;
  return node.closest("form");
}

// O process.env.NODE_ENV que os bundlers (Next.js, Vite, webpack) trocam pelo
// modo do build, como na Base UI e no React: no build de produção o aviso some.
// O build do pacote não carrega os tipos do Node; daqui só se lê isto.
declare const process: { env: { NODE_ENV?: string | undefined } };

/** Desenvolvimento: fora do build de produção. Sem bundler, não há process. */
function isDevelopment() {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/**
 * O valor de um campo que pode ser controlado (value) ou guardar o próprio
 * (defaultValue), e que volta ao de partida quando o formulário é limpo.
 * Devolve o valor de agora, a troca e o ref do aviso de limpeza.
 */
export function useFieldValue<T>(
  value: T | undefined,
  defaultValue: T,
  onChange?: ((value: T) => void) | undefined,
  /** id do formulário, quando o campo fica fora dele (o atributo `form`). */
  formId?: string | undefined,
): [T, (next: T) => void, RefCallback<HTMLElement>] {
  const [own, setOwn] = useState(defaultValue);
  const controlled = value !== undefined;
  // Quem usa guarda o valor num estado que começa em undefined: o campo
  // guarda sozinho até a primeira escolha, e depois segue o estado. Quando
  // quem usa limpa esse estado por fora (de volta a undefined), o campo volta
  // ao de partida, e não à primeira escolha que ele guardou antes (auditoria
  // de 2026-12-09: o chip e o número mostravam o valor antigo). O React Aria
  // só avisa no console nessa troca; aqui a tela acompanha quem usa, e o
  // aviso também aparece (logo abaixo). É o ajuste de estado durante o
  // desenho, o jeito que o React indica para seguir uma propriedade que mudou.
  const [wasControlled, setWasControlled] = useState(controlled);
  if (wasControlled !== controlled) {
    setWasControlled(controlled);
    if (!controlled) setOwn(defaultValue);
  }
  // Só em desenvolvimento, uma vez por campo: undefined não é o jeito de
  // limpar, e quem usa talvez esperasse o campo vazio, e não o de partida
  // (pesquisa de 2026-12-09, R-009; a Base UI e o React Aria também avisam).
  const lastControlled = useRef(controlled);
  const warned = useRef(false);
  useEffect(() => {
    if (lastControlled.current && !controlled && !warned.current && isDevelopment()) {
      warned.current = true;
      console.warn(
        '[hyperion-ds] Um campo controlado recebeu undefined e voltou ao valor de partida. Para esvaziar o campo e continuar no controle, passe null (num campo de texto, ""). undefined quer dizer que o campo guarda o próprio valor.',
      );
    }
    lastControlled.current = controlled;
  }, [controlled]);
  const resetRef = useFormReset(() => {
    if (!controlled) setOwn(defaultValue);
  }, formId);
  const change = (next: T) => {
    if (!controlled) setOwn(next);
    onChange?.(next);
  };
  return [controlled ? value : own, change, resetRef];
}
