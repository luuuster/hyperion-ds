"use client";

import { type ComponentProps, type MouseEvent, useSyncExternalStore } from "react";
import { cn } from "../lib/cn.ts";
import { legacyModeStorageKey, modeStorageKey, preferredMode, storedMode } from "../lib/mode.ts";
import { isMotionAllowed } from "../motion/preference.ts";
import type { Mode } from "../tokens/semantic.ts";
import { buttonVariants } from "./button-styles.ts";
import { Icon } from "./icon.tsx";

export type { Mode };

const iconMotion = "transition-[rotate,scale,opacity] duration-slow ease-out";

// O modo atual mora no atributo data-mode do <html>. Um script pequeno no
// <head> define esse atributo antes de a página aparecer (sem "piscar").
// Quem usa o modo acompanha o atributo (troque quem trocar: o ModeToggle, o
// app ou outro código), a escolha feita em outra aba e, para quem nunca
// escolheu, o modo do sistema (auditoria de 2026-12-01: antes só a troca pelo
// próprio ModeToggle era percebida)
const subscribe = (onChange: () => void) => {
  const root = document.documentElement;
  const observer = new MutationObserver(onChange);
  observer.observe(root, { attributes: true, attributeFilter: ["data-mode"] });
  const stop = new AbortController();
  window.addEventListener(
    "storage",
    (event) => {
      if (event.key === modeStorageKey) root.setAttribute("data-mode", preferredMode());
    },
    { signal: stop.signal },
  );
  matchMedia("(prefers-color-scheme: dark)").addEventListener(
    "change",
    () => {
      if (!storedMode()) root.setAttribute("data-mode", preferredMode());
    },
    { signal: stop.signal },
  );
  return () => {
    observer.disconnect();
    stop.abort();
  };
};
const getMode = (): Mode =>
  document.documentElement.getAttribute("data-mode") === "dark" ? "dark" : "light";
const getServerMode = (): Mode => "light";

function apply(next: Mode) {
  const root = document.documentElement;
  root.setAttribute("data-mode", next);
  try {
    localStorage.setItem(modeStorageKey, next);
    // a escolha passa para o nome novo; o antigo sai, se era o modo
    const legacy = localStorage.getItem(legacyModeStorageKey);
    if (legacy === "light" || legacy === "dark") localStorage.removeItem(legacyModeStorageKey);
  } catch {
    // Navegação privada pode bloquear o armazenamento; o modo troca mesmo assim.
  }
  // A barra do navegador no celular acompanha a cor de fundo do modo escolhido
  const background = getComputedStyle(root).backgroundColor;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", background);
  }
}

/**
 * O modo da página (claro ou escuro), para quem precisa saber o que está
 * valendo sem trocar. Desenha de novo sempre que o modo da página muda.
 */
export function useMode(): Mode {
  return useSyncExternalStore(subscribe, getMode, getServerMode);
}

/**
 * BOTÃO DE MODO CLARO E ESCURO (ModeToggle): troca o data-mode do <html> e
 * guarda a escolha no navegador da pessoa.
 *
 * É um botão de alternância: o nome não muda ("Modo escuro") e o estado vai
 * no aria-pressed. O leitor de tela ouve "Modo escuro, botão de alternância,
 * pressionado" (ou "não pressionado").
 *
 * Movimento: o botão fica parado; o sol e a lua trocam de lugar girando, e o
 * modo novo se abre em círculo a partir do próprio botão (View Transitions,
 * motion-mode-reveal). Com movimento reduzido, a troca é direta.
 */
export type ModeToggleProps = Omit<
  ComponentProps<"button">,
  "children" | "onClick" | "aria-label" | "aria-pressed"
> & {
  /** Nome do botão, que não muda com o estado, como Modo escuro. */
  label: string;
};

export function ModeToggle({ label, className, ...props }: ModeToggleProps) {
  const dark = useMode() === "dark";

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    // o modo de agora, lido da página: vale mesmo se ela mudou por fora há
    // um instante e o botão ainda não foi desenhado de novo
    const next: Mode = getMode() === "dark" ? "light" : "dark";
    const root = document.documentElement;

    // Sem animações (ou com movimento reduzido) a troca é direta.
    if (!isMotionAllowed() || typeof document.startViewTransition !== "function") {
      apply(next);
      return;
    }

    // Centro do botão e raio que alcança o canto mais distante da tela: é daí
    // que o círculo do modo novo cresce (motion-mode-reveal, em index.css).
    const box = event.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    root.style.setProperty("--reveal-x", `${x}px`);
    root.style.setProperty("--reveal-y", `${y}px`);
    root.style.setProperty("--reveal-radius", `${radius}px`);
    root.setAttribute("data-mode-switch", "");
    document
      .startViewTransition(() => apply(next))
      .finished.finally(() => {
        root.removeAttribute("data-mode-switch");
      });
  }

  return (
    <button
      type="button"
      {...props}
      aria-label={label}
      aria-pressed={dark}
      onClick={toggle}
      className={cn(buttonVariants({ variant: "secondary", size: "icon" }), "relative", className)}
    >
      {/* Os dois ícones ficam empilhados; o do modo atual aparece e o outro sai
          girando e encolhendo (só rotação, escala e opacidade). Eles seguem o
          modo da PÁGINA (page-dark:), como o aria-pressed: um trecho com modo
          próprio em volta do botão não troca o sol pela lua. E seguem pelo
          CSS, para já virem certos antes do JavaScript. */}
      <Icon
        name="sun"
        className={cn(iconMotion, "page-dark:scale-0 page-dark:rotate-90 page-dark:opacity-0")}
      />
      <Icon
        name="moon"
        className={cn(
          iconMotion,
          "absolute scale-0 -rotate-90 opacity-0",
          "page-dark:scale-100 page-dark:rotate-0 page-dark:opacity-100",
        )}
      />
    </button>
  );
}
