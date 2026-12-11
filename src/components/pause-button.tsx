"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";
import { useMotionAllowed } from "../motion/preference.ts";
import { Button } from "./button.tsx";
import { Icon } from "./icon.tsx";

/**
 * BOTÃO DE PAUSAR (PauseButton): pausa e continua o que se move sozinho, como
 * uma cena em laço, fotos que se trocam ou uma vitrine que passa. Pela WCAG
 * (2.2.2), movimento automático com mais de 5 segundos precisa de pausa.
 *
 * Só ícone (pausar ou continuar), com o nome trocando junto: o leitor de tela
 * ouve "Pausar a animação" e, depois do clique, "Continuar a animação". Por
 * isso não leva aria-pressed (nome que muda e aria-pressed juntos confundem).
 * Com `showLabel`, o nome aparece ao lado do ícone (botão pequeno com texto),
 * como na barra de controles do Reel.
 *
 * Não aparece para quem pediu menos movimento (no sistema ou no site), porque
 * aí nada se move; nem antes do JavaScript, que é quem faz o botão funcionar.
 *
 * Dois jeitos de usar:
 * - quem desenha o movimento guarda o estado: `paused` e `onPausedChange`;
 * - o movimento está num bloco que não sabe do botão (uma página de servidor,
 *   cenas `motion-loop-*`): `controls` com o id do bloco, que ganha
 *   `data-paused` enquanto estiver pausado e congela as cenas de dentro.
 *   Se ele começa pausado (defaultPaused), o bloco já nasce com
 *   data-paused="start" no HTML, para não andar até o JavaScript chegar:
 *     <div id="cena" data-paused="start">…</div>
 *     <PauseButton controls="cena" defaultPaused … />
 *   O "start" diz que a cena ainda não andou: ela aparece completa, e não
 *   congelada no primeiro quadro, que nas cenas em laço é vazio
 *   (conferência de 2026-12-02: o gráfico que nascia pausado aparecia sem as
 *   barras). Ao continuar, ela começa do início; uma pausa depois disso
 *   congela onde estiver (data-paused="").
 */
export type PauseButtonProps = Omit<
  ComponentProps<typeof Button>,
  "size" | "variant" | "children" | "onClick" | "aria-label"
> & {
  /** Aparência pelo fundo: secondary sobre a página, ghost numa cena clara, inverse sobre uma foto. */
  variant?: "secondary" | "ghost" | "inverse" | undefined;
  /** Nome do botão enquanto o movimento anda ("Pausar a animação"). */
  pauseLabel: string;
  /** Nome do botão enquanto está pausado ("Continuar a animação"). */
  playLabel: string;
  /** Pausado agora, quando quem usa guarda o estado. */
  paused?: boolean | undefined;
  /**
   * Começa pausado, quando o botão guarda o estado sozinho. Com `controls`,
   * escreva também `data-paused="start"` no bloco, no HTML da página: o botão
   * só consegue marcar o bloco depois que o JavaScript chega, e até lá o
   * bloco andaria (<div id="cena" data-paused="start">). O "start" faz a cena
   * que ainda não andou aparecer completa.
   */
  defaultPaused?: boolean | undefined;
  /** Avisa a cada troca, com o estado novo. */
  onPausedChange?: ((paused: boolean) => void) | undefined;
  /** id do bloco que se move: ganha data-paused enquanto estiver pausado. */
  controls?: string | undefined;
  /**
   * Mostra o nome ao lado do ícone (botão pequeno com texto), para o botão
   * que fica numa barra de controles junto de outros, como no Reel. Sem ele,
   * só o ícone, e o nome vai para o leitor de tela.
   */
  showLabel?: boolean | undefined;
};

export function PauseButton({
  pauseLabel,
  playLabel,
  paused: pausedProp,
  defaultPaused = false,
  onPausedChange,
  controls,
  variant = "secondary",
  showLabel = false,
  ...props
}: PauseButtonProps) {
  const [pausedState, setPausedState] = useState(defaultPaused);
  const paused = pausedProp ?? pausedState;
  const allowed = useMotionAllowed();

  // O bloco de controls acompanha o estado o tempo todo: ao montar (com
  // defaultPaused ou paused), ao clicar e quando quem usa troca paused por
  // fora. Ele é um pedaço da página fora do React, por isso o efeito.
  // A cena já andou alguma vez? Enquanto não, a pausa é "start" (aparece
  // completa); depois, "" (congela onde estiver). Um ref, e não um estado:
  // só o efeito lê, e nada na tela muda com ele.
  const played = useRef(false);
  useEffect(() => {
    if (!controls) return;
    const block = document.getElementById(controls);
    if (!paused) played.current = true;
    if (paused) block?.setAttribute("data-paused", played.current ? "" : "start");
    else block?.removeAttribute("data-paused");
    // o botão saiu da tela: o bloco volta a andar, sem ficar preso pausado
    return () => block?.removeAttribute("data-paused");
  }, [controls, paused]);

  if (!allowed) return null;

  const toggle = () => {
    const next = !paused;
    setPausedState(next);
    onPausedChange?.(next);
  };

  const label = paused ? playLabel : pauseLabel;
  return (
    <Button
      {...props}
      variant={variant}
      size={showLabel ? "sm" : "icon"}
      onClick={toggle}
      // com o nome à vista, ele mesmo é o nome do botão (WCAG 2.5.3)
      aria-label={showLabel ? undefined : label}
      aria-controls={controls}
    >
      <Icon name={paused ? "play" : "pause"} size="sm" />
      {showLabel ? label : null}
    </Button>
  );
}
