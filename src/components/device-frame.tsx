import { cva, type VariantProps } from "class-variance-authority";
import { BatteryFull, Signal, Wifi } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

/**
 * Moldura para apresentar telas: celular, ou uma superfície larga ("browser")
 * para telas de desktop, sem botões de janela desenhados.
 * É só a moldura: quem usa decide se o conteúdo é decorativo (aria-hidden)
 * ou uma imagem real com texto alternativo.
 *
 * Celular (pedidos do Franklin, 2026-11-26 e 2026-11-27: "como se fosse um
 * iPhone", "o mockup dentro de um celular mesmo"): corpo quase preto nos dois
 * modos (--ds-color-device), borda fina (--ds-device-bezel), cantos bem
 * redondos (--ds-device-radius e --ds-device-screen-radius), botões na lateral
 * e uma barra de status no alto da tela, com a ilha no meio e sinal, wi-fi e
 * bateria à direita. O conteúdo começa DEPOIS da barra: a ilha não cobre mais
 * o topo da tela. Só a forma geral de um celular moderno, sem marca nem
 * desenho de nenhum fabricante.
 *
 * Contorno: um anel de 1 px por fora do corpo (--ds-color-device-edge, branco
 * translúcido). Em fundo claro ele some; em fundo escuro desenha a silhueta
 * do aparelho, que sem ele se perdia num palco quase preto.
 *
 * A barra de status segue as cores de onde a moldura está (text-fg-strong sobre
 * bg-surface). Quem mostra uma captura do modo claro numa página escura põe
 * data-theme e data-mode="light" na moldura, para a barra combinar com a tela.
 * Uma tela com o alto em cor própria (um papel de parede, um topo escuro)
 * pinta a tela inteira, barra incluída, com `screenClassName`, e escolhe o
 * tom das figuras com `statusBar`, como o statusBarStyle do iPhone: "light"
 * (brancas) ou "dark" (quase pretas), iguais em toda marca e modo. A altura
 * da barra é o token --ds-device-status-height.
 *
 * Ícones da barra: os glifos do Lucide direto, em 12 e 16 px, e não o <Icon>
 * do Hyperion (20, 24 e 32 px). Eles fazem parte do desenho do aparelho, em
 * miniatura, e não são ícones de interface: com 20 px não caberiam na barra.
 *
 * A barra acompanha a largura da tela (container query): abaixo de 13,5rem de
 * tela (aparelho com menos de uns 15rem) só a bateria fica, porque sinal e
 * wi-fi cairiam embaixo da ilha.
 */
export const deviceFrameVariants = cva("shrink-0", {
  variants: {
    device: {
      // bg-transparent: com data-theme na moldura (para a barra seguir o tema
      // da captura), o tema pintaria um retângulo de fundo atrás do aparelho
      phone: "relative w-80 max-w-full bg-transparent",
      browser: "border-mid w-full overflow-hidden rounded-xl border bg-surface shadow-lg",
    },
  },
  defaultVariants: { device: "phone" },
});

/**
 * A barra de status do celular e o tom das figuras dela (sinal, wi-fi e
 * bateria), pelos tokens: "auto" segue o texto da tela; "light" e "dark" são
 * do aparelho, iguais em toda marca e modo.
 */
const statusBarVariants = cva(
  "relative flex h-device-status shrink-0 items-center justify-end gap-1 px-3.5 @min-[13.5rem]:px-5",
  {
    variants: {
      statusBar: {
        auto: "text-fg-strong",
        light: "text-device-status-light",
        dark: "text-device-status-dark",
      },
    },
    defaultVariants: { statusBar: "auto" },
  },
);

export type DeviceFrameProps = ComponentProps<"div"> &
  VariantProps<typeof deviceFrameVariants> & {
    /**
     * O tom das figuras da barra de status do celular, como o statusBarStyle
     * do iPhone: "auto" segue o texto da tela; "light" (brancas) para uma
     * tela com o alto escuro, como um papel de parede; "dark" (quase pretas)
     * para um alto claro. Não muda nada na moldura "browser".
     */
    statusBar?: "auto" | "light" | "dark" | undefined;
    /**
     * Classes da tela do celular, que fica atrás da barra de status e do
     * conteúdo: para pintar o fundo dela, e com ele a barra, como num app de
     * alto escuro. Em conflito, a sua classe vence. Não muda nada no "browser".
     */
    screenClassName?: string | undefined;
  };

// botões da lateral (enfeite): ficam para fora do corpo, colados na borda, com
// o mesmo contorno do corpo para não sumirem em fundo escuro
const sideButton = "pointer-events-none absolute w-1 bg-device ring-1 ring-device-edge";

export function DeviceFrame({
  device = "phone",
  statusBar = "auto",
  screenClassName,
  className,
  children,
  ...props
}: DeviceFrameProps) {
  // só "browser" desenha o navegador; null ou nada é o celular (o padrão)
  if (device === "browser") {
    return (
      <div className={cn(deviceFrameVariants({ device }), className)} {...props}>
        {children}
      </div>
    );
  }
  // Os botões da lateral são parte do desenho do celular: a altura e a
  // posição em porcentagem acompanham o tamanho da moldura, como as medidas
  // de um SVG. Não viram token porque nenhum outro componente as usa e
  // quem usa não tem motivo para trocá-las.
  return (
    <div className={cn(deviceFrameVariants({ device: "phone" }), className)} {...props}>
      <span
        aria-hidden="true"
        className={cn(sideButton, "top-[18%] -left-1 h-[6%] rounded-l-sm")}
      />
      <span
        aria-hidden="true"
        className={cn(sideButton, "top-[27%] -left-1 h-[10%] rounded-l-sm")}
      />
      <span
        aria-hidden="true"
        className={cn(sideButton, "top-[24%] -right-1 h-[14%] rounded-r-sm")}
      />
      {/* o corpo: borda escura em volta da tela. É "relative" para ficar por
          cima dos botões da lateral e esconder a parte do contorno deles que
          encostaria na borda. */}
      <div className="relative h-full overflow-hidden rounded-device border-(length:--ds-device-bezel) border-device bg-device shadow-lg ring-1 ring-device-edge">
        {/* a tela, com os cantos acompanhando o corpo. @container: a barra de
            status olha a largura da tela para decidir o que cabe nela. */}
        {/* data-device-screen e data-device-status: ganchos para quem mostra
            uma tela com fundo próprio (um papel de parede, um topo em cor)
            pintar a área da barra de status com o mesmo fundo */}
        <div
          data-device-screen=""
          className={cn(
            "@container flex h-full flex-col overflow-hidden rounded-device-screen bg-surface",
            screenClassName,
          )}
        >
          {/* barra de status (enfeite): ilha no meio; sinal, wi-fi e bateria à direita */}
          <div
            aria-hidden="true"
            data-device-status=""
            className={statusBarVariants({ statusBar })}
          >
            {/* a ilha, no meio da barra, com a cor do corpo do aparelho */}
            <span className="absolute top-1/2 left-1/2 h-5 w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-device" />
            <Signal className="hidden size-3 @min-[13.5rem]:block" strokeWidth={2.5} />
            <Wifi className="hidden size-3 @min-[13.5rem]:block" strokeWidth={2.5} />
            <BatteryFull className="size-4" strokeWidth={2} />
          </div>
          <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
        </div>
      </div>
    </div>
  );
}
