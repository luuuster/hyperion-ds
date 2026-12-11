import type { ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import type { ThemeId } from "../tokens/themes/index.ts";

/** O id de uma marca: uma das prontas (o editor sugere) ou uma criada por você. */
export type BrandId = ThemeId | (string & {});

/**
 * FUNDO COM PONTINHOS E BRILHO (Backdrop) — enfeite atrás do topo de uma
 * página ou de um bloco escuro: uma grade de pontinhos parada e um brilho
 * desfocado. É só decoração: fica escondido dos leitores de tela e não
 * recebe clique.
 *
 * Vai dentro de um bloco com `relative isolate overflow-hidden`:
 *
 *   <section className="relative isolate overflow-hidden">
 *     <Backdrop glow="follow" hues={["portfolio", "pet"]} />
 *     …conteúdo…
 *   </section>
 *
 * - `glow="follow"`: o brilho segue o cursor (classe motion-follow). Com
 *   `hues`, ele é uma pilha de camadas, uma por tema, que se dissolvem uma na
 *   outra conforme o cursor anda (motion-hue). No celular e com movimento
 *   reduzido fica parado.
 * - `glow="static"`: brilho parado. `tone="neutral"` usa a cor do texto bem
 *   fraquinha, para fundos escuros onde a cor da marca chamaria atenção demais.
 * - Tamanho e desfoque vêm dos tokens --ds-glow-size e --ds-glow-blur.
 */
export type BackdropProps = {
  /** Grade de pontinhos (bg-dots). Padrão: ligada. */
  dots?: boolean | undefined;
  /** Os pontinhos somem nas bordas (mask-fade). Padrão: ligado. */
  fade?: boolean | undefined;
  /** Brilho: segue o cursor, parado ou nenhum. */
  glow?: "follow" | "static" | "none" | undefined;
  /** "color": a cor de brilho do tema (bg-glow). "neutral": cor do texto a 5%. */
  tone?: "color" | "neutral" | undefined;
  /**
   * Marcas cujas cores o brilho atravessa (só com glow="follow"): as prontas
   * (themeIds) ou o id de uma marca sua. Uma marca repetida conta uma vez.
   */
  hues?: readonly BrandId[] | undefined;
  /** Classes do brilho: posição, tamanho e intensidade. */
  glowClassName?: string | undefined;
  /** Classes da camada inteira (pontinhos e brilho). */
  className?: string | undefined;
};

export function Backdrop({
  dots = true,
  fade = true,
  glow = "follow",
  tone = "color",
  hues,
  glowClassName,
  className,
}: BackdropProps) {
  const layer = cn(
    "absolute inset-0 rounded-pill blur-(--ds-glow-blur)",
    tone === "neutral" ? "bg-fg-strong/5" : "bg-glow",
  );
  let light: ReactNode = null;
  if (glow === "follow") {
    // O brilho só segue o cursor com mouse (hover e ponteiro fino) e com
    // animações permitidas: pelo sistema, sem data-motion="off" no <html>, ou
    // forçadas com data-motion="on" (a variante motion-ok, a mesma condição
    // do módulo de movimento). Fora dela (celular, movimento reduzido), o
    // brilho fica parado e não precisa de will-change nem das camadas de cor
    // extras, que ficam invisíveis: cada uma é uma superfície desfocada enorme
    // que gastava memória de vídeo à toa. Por isso as classes abaixo aparecem
    // só dentro dessa condição.
    light = (
      <div
        className={cn(
          // a força do brilho é um token (glow-opacity), mais fraca no escuro
          "motion-follow absolute -top-1/8 left-1/16 size-(--ds-glow-size) opacity-(--ds-glow-opacity)",
          "[@media(hover:hover)_and_(pointer:fine)]:motion-ok:will-change-transform",
          glowClassName,
        )}
      >
        {(hues && hues.length > 0 ? [...new Set(hues)] : [undefined]).map((theme, index) => (
          <div
            key={theme ?? "glow"}
            data-theme={theme}
            className={cn(
              layer,
              hues && [
                "motion-hue",
                "[@media(hover:hover)_and_(pointer:fine)]:motion-ok:will-change-[opacity]",
              ],
              // camadas extras: começam invisíveis e só existem com o brilho vivo
              index > 0 && [
                "hidden opacity-0",
                "[@media(hover:hover)_and_(pointer:fine)]:motion-ok:block",
              ],
            )}
          />
        ))}
      </div>
    );
  } else if (glow === "static") {
    light = (
      <div
        className={cn(
          "absolute top-1/3 left-1/2 size-(--ds-glow-size-lg) -translate-x-1/2 -translate-y-1/2",
          glowClassName,
        )}
      >
        <div className={layer} />
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 z-behind overflow-hidden", className)}
    >
      {dots ? <div className={cn("absolute inset-0 bg-dots", fade && "mask-fade")} /> : null}
      {light}
    </div>
  );
}
