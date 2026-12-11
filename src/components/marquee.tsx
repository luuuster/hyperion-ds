"use client";

import { type ComponentProps, type ReactNode, useEffect, useRef } from "react";
import { cn } from "../lib/cn.ts";
import { buttonVariants } from "./button-styles.ts";
import { Icon } from "./icon.tsx";

/**
 * FAIXA ROLANTE — uma linha que passa sem parar, da direita para a esquerda.
 * Serve para listar especialidades, tecnologias, clientes reais ou, num
 * projeto, itens com foto (como os pets de um site de adoção).
 *
 * Cada item é um texto ou um objeto { label, media, content }:
 * - `media`: imagem ou ícone que aparece antes do texto;
 * - `content`: substitui o texto visível por um desenho próprio (por exemplo o
 *   logotipo de um parceiro). O `label` continua sendo lido por leitores de
 *   tela; media e content são enfeite para eles.
 *
 * `repeat` repete a lista dentro da faixa. Use quando há poucos itens: sem
 * isso, em telas muito largas a lista acaba antes da borda e sobra um buraco.
 *
 * Acessibilidade (WCAG 2.2.2 — conteúdo que se move sozinho):
 * - quem pediu movimento reduzido (no sistema, ou em data-motion="off" no site)
 *   vê a lista parada, centralizada e completa;
 * - a faixa pausa quando o mouse está sobre ela;
 * - toda faixa tem um botão de pausar, que funciona com teclado e toque:
 *   `pauseLabel` é obrigatório, porque a faixa anda por mais de 5 segundos;
 * - leitores de tela leem a lista uma única vez (as cópias que fazem o laço
 *   contínuo ficam escondidas deles).
 *
 * O movimento é CSS puro (só `transform`), definido em styles/index.css na
 * classe `motion-marquee`. O único JavaScript é um vigia de visibilidade: fora
 * da tela a faixa ganha data-paused e para, porque o navegador continua tocando
 * animações CSS que ninguém vê (gasta processador e bateria à toa). Sem
 * JavaScript, a faixa anda como sempre.
 */
export type MarqueeItem = string | { label: string; media?: ReactNode; content?: ReactNode };

export type MarqueeProps = Omit<ComponentProps<"div">, "children"> & {
  /** Os itens, na ordem em que passam. Só conteúdo real (num projeto conceitual, o de demonstração). */
  items: MarqueeItem[];
  /** Nome da lista para leitores de tela (ex.: "Especialidades"). */
  label: string;
  /** Quantas vezes a lista se repete dentro da faixa (padrão: 1). */
  repeat?: number | undefined;
  /**
   * Nome do botão de pausar, no idioma da página (ex.: "Pausar a faixa").
   * Obrigatório: a faixa anda sozinha, e movimento automático com mais de 5 s
   * precisa de um jeito de parar pelo teclado e pelo toque (WCAG 2.2.2).
   */
  pauseLabel: string;
};

/**
 * O que aparece num item: um desenho no lugar do texto (content, com o texto
 * só para leitores de tela), um desenho ao lado do texto (media) ou só o
 * texto. Entre um item e o seguinte fica só espaço (--marquee-gap): a
 * bolinha que separava saiu porque o piso de layout proíbe pontinho juntando
 * informações (pedido do Franklin, 2026-11-28).
 */
function ItemContent({ item }: { item: MarqueeItem }) {
  const text = typeof item === "string" ? item : item.label;
  const content = typeof item === "string" ? null : item.content;
  const media = typeof item === "string" ? null : item.media;
  if (content) {
    return (
      <>
        <span aria-hidden="true">{content}</span>
        <span className="sr-only">{text}</span>
      </>
    );
  }
  if (media) {
    return (
      <span className="flex items-center gap-3">
        <span aria-hidden="true" className="flex shrink-0">
          {media}
        </span>
        {text}
      </span>
    );
  }
  return text;
}

export function Marquee({
  items,
  label,
  repeat = 1,
  pauseLabel,
  className,
  ...props
}: MarqueeProps) {
  const list = Array.from({ length: Math.max(1, repeat) }, () => items).flat();
  const track = useRef<HTMLDivElement>(null);

  // Fora da tela, a faixa para (regra :root:root .motion-marquee[data-paused]
  // em styles/index.css); de volta à tela, continua de onde estava
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-paused", !entry?.isIntersecting);
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      el.removeAttribute("data-paused");
    };
  }, []);

  const group = (copy: boolean) => (
    <ul
      aria-hidden={copy ? "true" : undefined}
      aria-label={copy ? undefined : label}
      className={cn("motion-marquee-group", copy && "motion-marquee-copy")}
    >
      {list.map((item, i) => {
        const text = typeof item === "string" ? item : item.label;
        // As repetições (a partir da segunda volta) só aparecem com a faixa em
        // movimento, e leitores de tela não as leem
        const repeated = i >= items.length;
        return (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a lista repetida tem textos iguais; a posição é a identidade
            key={`${text}-${i}`}
            aria-hidden={repeated && !copy ? "true" : undefined}
            className={cn(
              "motion-marquee-item whitespace-nowrap",
              repeated && "motion-marquee-repeat",
            )}
          >
            <ItemContent item={item} />
          </li>
        );
      })}
    </ul>
  );

  return (
    // className e as outras props vão para a caixa de fora, como nos outros
    // componentes; o texto (tamanho e cor) é herdado dela pela faixa
    // Em movimento, a caixa vira uma fileira: a área que anda e, ao lado
    // dela, o botão de pausar. Parada, a lista ocupa a largura toda.
    <div
      className={cn(
        "motion-marquee-root text-body-md text-fg-mid motion-ok:flex motion-ok:items-center motion-ok:gap-4",
        className,
      )}
      {...props}
    >
      <div className="motion-marquee-viewport">
        <div ref={track} className="motion-marquee">
          {group(false)}
          {group(true)}
        </div>
      </div>
      {/* Botão redondo na ponta direita da faixa, fora da área que anda: as
          palavras esmaecem antes de chegar nele, e nenhuma fica escondida
          embaixo dele (auditoria de 2026-12-05, item 8: em 1440 px ele cobria
          a última palavra). Só o ícone aparece; o nome ("Pausar a faixa")
          é lido por leitores de tela. É uma caixa de seleção com cara de botão,
          anunciada como interruptor ("Pausar a faixa, ligado" = parada). Ligada,
          a faixa para (regra em styles/index.css), sem JavaScript. O nome não
          muda com o estado: só o estado muda, como num interruptor. */}
      {/* o mesmo desenho do PauseButton (o botão secundário só com ícone), e
          o contorno de foco pelos tokens. Sem fundo próprio: as palavras não
          passam mais por baixo dele. */}
      <label
        className={cn(
          buttonVariants({ variant: "secondary", size: "icon" }),
          // só aparece com a faixa em movimento (parada, não há o que pausar)
          "motion-marquee-toggle me-gutter hidden has-focus-visible:focus-ring-on motion-ok:inline-flex",
        )}
      >
        <input
          type="checkbox"
          // biome-ignore lint/a11y/useAriaPropsForRole: num checkbox de verdade o navegador já informa ligado/desligado
          role="switch"
          // o nome no próprio interruptor: num texto escondido ao lado, ele era
          // lido duas vezes no modo de leitura
          aria-label={pauseLabel}
          className="motion-marquee-pause peer sr-only"
        />
        <Icon name="pause" size="sm" className="peer-checked:hidden" />
        <Icon name="play" size="sm" className="hidden peer-checked:block" />
      </label>
    </div>
  );
}
