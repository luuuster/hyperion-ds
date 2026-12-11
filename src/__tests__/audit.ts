import { runAudit } from "@accesslint/core";

/**
 * A AUDITORIA AUTOMÁTICA DE ACESSIBILIDADE DOS TESTES (AccessLint, WCAG 2.2
 * A e AA), sobre o que está na tela simulada. Devolve a lista de violações
 * como texto ("regra: seletor"), para o teste mostrar qual falhou.
 *
 * O AccessLint ainda não reconhece o atributo inert. Duas acusações de
 * "escondido mas focável" (aria-hidden-focus) são desconsideradas, com base na
 * regra ACT 6cfa84 da W3C, que só reprova o que está na ordem do Tab:
 *   - o que está dentro de uma área inerte (o resto da página com algo modal
 *     aberto: ver lib/inert-outside.ts);
 *   - as duas sentinelas de foco da Base UI, que devolvem o foco para dentro.
 *
 * O AccessLint 0.21 também cobra que um combobox aberto tenha a lista DENTRO
 * dele (aria-required-children). Isso era o modelo da ARIA 1.1. Na ARIA 1.2,
 * o combobox não tem filhos obrigatórios: ele aponta para a lista com
 * aria-controls, e a lista precisa ter papel listbox, tree, grid ou dialog
 * (https://www.w3.org/TR/wai-aria-1.2/#combobox). É o caso do botão do Select
 * da Base UI. O axe-core 4.14.1, rodado no mesmo HTML em 09/12/2026, aprova a
 * mesma tela. A acusação só é desconsiderada quando o aria-controls aponta
 * para uma lista que existe na página com um desses papéis.
 */
const POPUP_ROLES = new Set(["listbox", "tree", "grid", "dialog"]);

const inertOrGuard = (el: Element) =>
  !!el.closest("[inert]") || el.hasAttribute("data-base-ui-focus-guard");

const comboboxWithPopup = (el: Element) => {
  if (el.getAttribute("role") !== "combobox") return false;
  const popup = document.getElementById(el.getAttribute("aria-controls") ?? "");
  return !!popup && POPUP_ROLES.has(popup.getAttribute("role") ?? "");
};

const ignorable = (ruleId: string, selector: string) => {
  const el = document.querySelector(selector);
  if (!el) return false;
  if (ruleId === "aria/aria-hidden-focus") return inertOrGuard(el);
  if (ruleId === "adaptable/aria-required-children") return comboboxWithPopup(el);
  return false;
};

export const audit = () =>
  runAudit(document, { componentMode: true })
    .violations.filter((v) => !ignorable(v.ruleId, v.selector))
    .map((v) => `${v.ruleId}: ${v.selector}`);
