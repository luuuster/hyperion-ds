"use client";

import type { VariantProps } from "class-variance-authority";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { cn } from "../lib/cn.ts";
import { buttonVariants } from "./button-styles.ts";
import { Icon } from "./icon.tsx";
import { PauseButton } from "./pause-button.tsx";
import { useReelDrag } from "./reel-drag.ts";
import { useReelEngine } from "./reel-engine.ts";
import { reelItemVariants } from "./reel-styles.ts";

/**
 * FAIXA DE TELAS (Reel) — uma fileira de cartões grandes que passa devagar,
 * sozinha, e que a pessoa pode arrastar. Serve para mostrar o trabalho de um
 * projeto: capturas de tela, telas no celular, pequenas cenas animadas.
 * Para uma lista de palavras passando, use o Marquee.
 *
 * Como funciona:
 * - anda sozinha (quando o movimento é permitido) e dá a volta sem emenda;
 * - para quando o mouse está em cima, para a pessoa olhar com calma;
 * - arrasta com mouse, dedo ou caneta, e com dois dedos no trackpad; ao soltar,
 *   desliza mais um pouco e freia (só com movimento permitido);
 * - os botões "anterior" e "próxima" levam um cartão por vez, para quem não
 *   arrasta (WCAG 2.5.7) ou usa o teclado;
 * - o botão de pausar para a faixa e as cenas em laço dentro dos cartões
 *   (WCAG 2.2.2). Ele só aparece quando a faixa anda sozinha;
 * - fora da tela, nada é calculado: a faixa para, e cada cartão que não aparece
 *   (cortado na lateral, numa cópia ou com a faixa fora da tela) congela as
 *   cenas em laço que tem dentro (data-paused no cartão).
 *
 * O motor da faixa (e por que ela anda com uma animação do navegador) mora em
 * reel-engine.ts, e o arrastar em reel-drag.ts; aqui fica só o desenho.
 *
 * Movimento reduzido (no sistema, ou data-motion="off" no <html>): a faixa não
 * anda sozinha nem desliza ao soltar; arrastar e os botões continuam valendo.
 * Sem JavaScript: vira uma fileira com rolagem lateral comum.
 *
 * Leitores de tela leem a lista uma vez só. As cópias que fazem o laço ficam
 * escondidas deles e fora do alcance do teclado (inert).
 */

export type ReelItemProps = ComponentProps<"li"> &
  VariantProps<typeof reelItemVariants> & {
    /**
     * Descrição para leitores de tela, quando o cartão é um desenho (uma cena
     * montada com componentes, por exemplo). Com ela, o conteúdo visual fica
     * escondido dos leitores e só a descrição é lida. Para uma imagem, prefira
     * o `alt` da própria imagem.
     */
    label?: string | undefined;
  };

export function ReelItem({ className, size, label, children, ...props }: ReelItemProps) {
  return (
    <li className={cn(reelItemVariants({ size }), className)} {...props}>
      {label ? (
        <>
          <div aria-hidden="true" className="size-full">
            {children}
          </div>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        children
      )}
    </li>
  );
}

export type ReelProps = Omit<ComponentProps<"section">, "children"> & {
  /** Os cartões (ReelItem), na ordem em que passam. */
  children: ReactNode;
  /** Nome da lista para leitores de tela (ex.: "Telas do AdotaPet"). */
  label: string;
  /** Nome do botão que volta um cartão. */
  previousLabel: string;
  /** Nome do botão que avança um cartão. */
  nextLabel: string;
  /** Texto do botão de pausar (ex.: "Pausar"). */
  pauseLabel: string;
  /** Texto do mesmo botão com a faixa parada (ex.: "Continuar"). */
  playLabel: string;
  /** Selo que acompanha o cursor sobre a faixa (ex.: "Arraste"). Sem ele, só o cursor de mão. */
  dragHint?: string | undefined;
  /**
   * Ícone do selo, antes do texto. Padrão: a mão do sistema (Icon "hand").
   * Um projeto pode trocar pelo ícone dele (um cachorro num site de pets).
   * Use um ícone de 20 px (Icon size="sm"), no traço do sistema.
   */
  dragIcon?: ReactNode | undefined;
  /** Velocidade, em pixels por segundo (padrão 36: devagar, dá para ler). */
  speed?: number | undefined;
  /**
   * Recuo do primeiro cartão, em CSS (ex.: "var(--ds-gutter)"). Use para o
   * primeiro cartão começar alinhado ao texto da página; os anteriores aparecem
   * cortados à esquerda, mostrando que a faixa continua. Com a faixa parada
   * (todos os cartões cabem), é também a margem do fim. Padrão: "0px".
   */
  inset?: string | undefined;
  /** Classes da linha de botões (para alinhar com o resto da página). */
  controlsClassName?: string | undefined;
};

// Setas da faixa: contorno e ícone na cor de destaque; com o mouse ou o foco,
// a seta enche com a cor de destaque e o ícone fica na cor do texto sobre ela
// (o mesmo par do botão principal). O fundo suave de antes ficava
// esbranquiçado nos palcos escuros (pedido do Franklin, 2026-11-27).
const arrowClass =
  "border-brand-strong text-fg-brand-strong hover:border-brand-strong hover:bg-brand-strong hover:text-fg-on-brand-strong focus-visible:bg-brand-strong focus-visible:text-fg-on-brand-strong";

export function Reel({
  children,
  label,
  previousLabel,
  nextLabel,
  pauseLabel,
  playLabel,
  dragHint,
  dragIcon = <Icon name="hand" size="sm" />,
  speed = 36,
  inset = "0px",
  className,
  style,
  controlsClassName,
  ...props
}: ReelProps) {
  // Antes do JavaScript: rolagem lateral comum. Depois: a faixa em laço.
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => {
    setEnhanced(true);
  }, []);

  // O motor (posição, andar sozinho, pausa, medidas, setas) e o arrastar
  const engine = useReelEngine({ speed, enhanced });
  useReelDrag(engine, enhanced);
  const { refs, copies, paused, moving, looping, togglePause, step } = engine;
  const { viewport, track, group, hint, insetProbe } = refs;

  // A faixa em laço (com JavaScript e com mais cartões do que cabem na tela)
  const loop = enhanced && looping;

  // Em laço, o respiro no fim da lista emenda uma cópia na outra. Parada, a
  // lista enche a largura entre os dois recuos (os cartões crescem, ver grow
  // em reelItemVariants).
  const list = (copy: boolean, key?: number) => (
    <ul
      key={key}
      ref={copy ? undefined : group}
      aria-hidden={copy ? "true" : undefined}
      inert={copy || undefined}
      className={cn("flex shrink-0 gap-reel-gap", loop ? "pr-reel-gap" : "grow")}
    >
      {children}
    </ul>
  );

  // a variável de CSS da margem entra no tipo do style sem "as": o objeto
  // declara o que tem
  const insetStyle: CSSProperties & { "--reel-inset": string } = {
    ...style,
    "--reel-inset": inset,
  };
  return (
    // A faixa e os botões formam uma região com nome: leitores de tela anunciam
    // "Telas do…", e cada botão fica dentro do projeto a que pertence. Sem
    // JavaScript (os botões ainda não existem), o nome fica só na caixa que
    // recebe o foco, logo abaixo: com os dois, o leitor de tela dizia o mesmo
    // nome duas vezes (auditoria de SEO, 2026-12-06). Uma <section> sem nome
    // não vira região.
    <section
      aria-label={enhanced ? label : undefined}
      className={cn("space-y-4", className)}
      data-paused={paused || undefined}
      style={insetStyle}
      {...props}
    >
      <div
        ref={viewport}
        // Sem JavaScript a faixa rola de lado; precisa receber foco para o teclado
        // rolar. E o que recebe foco precisa dizer o que é: vira um grupo com o
        // nome da faixa (sem isso, o leitor de tela anuncia só "elemento").
        // Com JavaScript, as setas assumem e a faixa volta a ser só uma caixa.
        {...(enhanced ? {} : { tabIndex: 0, role: "group", "aria-label": label })}
        className={cn(
          "relative select-none [&_img]:pointer-events-none",
          loop
            ? "cursor-grab touch-pan-y overflow-hidden data-dragging:cursor-grabbing"
            : "overflow-x-auto px-(--reel-inset)",
        )}
      >
        <span ref={insetProbe} aria-hidden="true" className="absolute h-0 w-(--reel-inset)" />
        <div ref={track} className={cn("flex w-max will-change-transform", !loop && "min-w-full")}>
          {list(false)}
          {loop ? Array.from({ length: copies }, (_, index) => list(true, index)) : null}
        </div>

        {/* Só quando dá para arrastar (faixa em laço) */}
        {dragHint && loop ? (
          // Selo que acompanha o cursor (só mouse; enfeite para leitores de tela)
          <span
            ref={hint}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 hidden items-center gap-2 rounded-pill bg-brand-strong px-5 py-3 text-label-sm text-fg-on-brand-strong opacity-0 shadow-md transition-opacity duration-fast pointer-fine:flex [:hover>&]:opacity-100 [[data-dragging]_&]:opacity-100"
          >
            {dragIcon}
            {dragHint}
          </span>
        ) : null}
      </div>

      {loop ? (
        <div className={cn("flex items-center justify-end gap-2", controlsClassName)}>
          {/* O botão de pausar do Hyperion, com o nome à vista (um só desenho
              de pausa no sistema; auditoria de 2026-12-01, item C10). O
              estado fica no motor da faixa, que congela a fileira e as cenas. */}
          {moving ? (
            <PauseButton
              variant="ghost"
              showLabel
              paused={paused}
              onPausedChange={togglePause}
              pauseLabel={pauseLabel}
              playLabel={playLabel}
            />
          ) : null}
          {/* Anterior e próximo com borda e seta na cor de destaque, para não
              sumirem no fundo (pedido do Franklin, 2026-11-26). O destaque tem
              4,5:1 com o fundo, testado em todos os temas. */}
          <button
            type="button"
            aria-label={previousLabel}
            onClick={() => step(-1)}
            className={cn(buttonVariants({ variant: "secondary", size: "icon" }), arrowClass)}
          >
            <Icon name="chevron-left" size="sm" />
          </button>
          <button
            type="button"
            aria-label={nextLabel}
            onClick={() => step(1)}
            className={cn(buttonVariants({ variant: "secondary", size: "icon" }), arrowClass)}
          >
            <Icon name="chevron-right" size="sm" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
