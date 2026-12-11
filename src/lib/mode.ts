import type { Mode } from "../tokens/semantic.ts";

/**
 * Onde a escolha do modo (claro ou escuro) fica guardada no navegador
 * (localStorage). O ModeToggle grava aqui e o modeScript lê a mesma chave.
 * Com o nome do pacote: "mode", o nome de antes (até a 0.4), é comum demais,
 * e o app de quem usa podia já guardar outra coisa com ele (auditoria de
 * 2026-12-01).
 *
 * Mora fora do mode-toggle.tsx de propósito: tudo o que sai de um arquivo
 * "use client" vira, no servidor, uma referência ao navegador e não o valor.
 * O script do <head> é montado no servidor e precisa do texto.
 */
export const modeStorageKey = "hyperion-mode";

/**
 * O nome de antes da chave. Ainda é lido (só "light" ou "dark"), para quem já
 * escolheu um modo não perder a escolha; o ModeToggle passa para o nome novo.
 */
export const legacyModeStorageKey = "mode";

const isMode = (value: string | null): value is Mode => value === "light" || value === "dark";

/** O modo que a pessoa escolheu no ModeToggle, ou null se ela nunca escolheu. */
export function storedMode(): Mode | null {
  try {
    const current = localStorage.getItem(modeStorageKey);
    if (isMode(current)) return current;
    const legacy = localStorage.getItem(legacyModeStorageKey);
    return isMode(legacy) ? legacy : null;
  } catch {
    // navegador bloqueando o armazenamento (modo privado): vale o do sistema
    return null;
  }
}

/** O modo que vale: o escolhido, ou o do sistema quando a pessoa nunca escolheu. */
export function preferredMode(): Mode {
  return storedMode() ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}

/**
 * O SCRIPT QUE LIGA O MODO ANTES DE A PÁGINA APARECER. Põe no <html> o
 * data-mode guardado pelo ModeToggle ou, se a pessoa nunca escolheu, o do
 * sistema. Sem ele, a página pisca no claro antes de virar escura, e a
 * escolha guardada não volta depois de recarregar. É a mesma regra do
 * preferredMode(), escrita em JavaScript simples (roda antes de tudo).
 *
 * Vai no <head>, antes de tudo, como texto de um <script>. Sem armazenamento
 * (navegador bloqueando), segue com o modo do sistema.
 *
 *   <script dangerouslySetInnerHTML={{ __html: modeScript }} />
 */
export const modeScript = `(function(){var d=document.documentElement,m,o;try{m=localStorage.getItem("${modeStorageKey}");if(m!=="light"&&m!=="dark"){o=localStorage.getItem("${legacyModeStorageKey}");if(o==="light"||o==="dark")m=o}}catch(e){}if(m!=="light"&&m!=="dark"){m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.setAttribute("data-mode",m)})()`;
