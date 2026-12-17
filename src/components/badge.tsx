import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

/**
 * Etiqueta curta: categoria, status ou tecnologia. Não é clicável.
 *
 *   <Badge>Figma</Badge>
 *   <Badge color="blue">Macho</Badge>     cor de destaque, no tom médio
 *   <Badge color="success">                 cor de estado, no fundo suave,
 *     <Icon name="success" size="sm" />     sempre com o ícone
 *     Aprovado
 *   </Badge>
 *
 * Com espaço, fica numa linha só. Quando o texto não cabe no lugar (a letra do
 * navegador em 200%, uma tela estreita), ele desce para a linha de baixo, em
 * vez de passar da borda (WCAG 1.4.10), como o Button:
 * - max-w-full: a etiqueta nunca fica mais larga que o lugar dela;
 * - shrink-0: numa fileira, ela não é espremida pelos vizinhos (como antes,
 *   quando a linha única não deixava encolher); só quebra quando nem a
 *   fileira inteira cabe o texto;
 * - flex-wrap: o ícone e o texto descem um para baixo do outro antes de a
 *   palavra quebrar no meio ("Aprova/da" virava "Aprovada" inteira);
 * - wrap-anywhere: uma palavra maior que o lugar quebra no meio (com o
 *   wrap-break-word, o texto de dentro de um flex ainda pediria a largura da
 *   palavra inteira e passaria da borda).
 * O contador (count) continua numa linha: é um número curto.
 */
const badgeStyles = cva(
  "inline-flex max-w-full shrink-0 flex-wrap items-center rounded-badge wrap-anywhere",
  {
    variants: {
      variant: {
        neutral: "border-mid border text-fg-mid",
        /** Contorno com texto principal: para usar sobre fundos tingidos. */
        outline: "border-mid border text-fg-strong",
        accent: "bg-brand-soft border border-transparent text-fg-strong",
        /**
         * Realce: a cor de realce da marca (a terciária, numa marca criada no
         * gerador). Para marcar um item sem competir com o botão principal.
         */
        highlight: "bg-brand-tertiary border border-transparent text-fg-strong",
        solid: "bg-fg-strong text-bg-page",
        /**
         * Contador: um número curto dentro de um botão, como as novidades da
         * conta ("Menu 2"). Cores invertidas (7:1), número em negrito com
         * largura fixa, e pelo menos tão largo quanto alto, para o "1" não
         * virar um traço. O número sozinho não diz nada a um leitor de tela:
         * esconda a etiqueta (aria-hidden) e escreva ao lado um texto sr-only,
         * como ", 2 novidades".
         */
        count:
          "min-w-6 justify-center bg-fg-strong px-1.5 text-label-sm font-bold whitespace-nowrap text-bg-page tabular-nums",
      },
      /**
       * Cor de destaque (tom médio, com texto fg-strong por cima, 7:1): para várias
       * categorias que precisam se diferenciar, como "Macho" e "Fêmea". Vale nas
       * etiquetas de texto; troca o fundo, o contorno e a cor do texto. Há uma
       * para cada paleta de cor da biblioteca, com o nome da paleta, e o cinza.
       * E as quatro cores de estado (success, warning, danger e info), para dizer
       * a situação de algo; as de destaque nunca dizem certo, atenção ou erro.
       */
      color: {
        sky: "bg-accent-sky-mid border-transparent text-fg-strong",
        peach: "bg-accent-peach-mid border-transparent text-fg-strong",
        aqua: "bg-accent-aqua-mid border-transparent text-fg-strong",
        fuchsia: "bg-accent-fuchsia-mid border-transparent text-fg-strong",
        yellow: "bg-accent-yellow-mid border-transparent text-fg-strong",
        indigo: "bg-accent-indigo-mid border-transparent text-fg-strong",
        green: "bg-accent-green-mid border-transparent text-fg-strong",
        rose: "bg-accent-rose-mid border-transparent text-fg-strong",
        lime: "bg-accent-lime-mid border-transparent text-fg-strong",
        lilac: "bg-accent-lilac-mid border-transparent text-fg-strong",
        blue: "bg-accent-blue-mid border-transparent text-fg-strong",
        coral: "bg-accent-coral-mid border-transparent text-fg-strong",
        teal: "bg-accent-teal-mid border-transparent text-fg-strong",
        magenta: "bg-accent-magenta-mid border-transparent text-fg-strong",
        amber: "bg-accent-amber-mid border-transparent text-fg-strong",
        violet: "bg-accent-violet-mid border-transparent text-fg-strong",
        red: "bg-accent-red-mid border-transparent text-fg-strong",
        pink: "bg-accent-pink-mid border-transparent text-fg-strong",
        gold: "bg-accent-gold-mid border-transparent text-fg-strong",
        gray: "bg-accent-gray-mid border-transparent text-fg-strong",
        /*
         * Cores de estado (decisões do Franklin, 2026-12-16): o resultado de
         * um pedido ou pagamento ("Aprovado", "Esgotado", "Recusado"); as
         * etapas do caminho ("Em análise") ficam com a variant accent. Fundo
         * suave da cor do estado com o texto principal por cima (pelo menos
         * 7:1), e o ícone de dentro na cor do estado (3:1), como no Alert.
         * A cor nunca é o único sinal: o texto diz o estado e o ícone reforça.
         */
        success: "bg-success-soft border-transparent text-fg-strong [&_svg]:text-fg-success",
        warning: "bg-warning-soft border-transparent text-fg-strong [&_svg]:text-fg-warning",
        danger: "bg-danger-soft border-transparent text-fg-strong [&_svg]:text-fg-danger",
        info: "bg-info-soft border-transparent text-fg-strong [&_svg]:text-fg-info",
        // nome de antes da 0.8.0, que vale até a 1.0: hoje é o peach
        orange: "bg-accent-peach-mid border-transparent text-fg-strong",
      },
      /**
       * Tamanho das etiquetas de texto (o contador tem o próprio). sm é o de
       * sempre, ao lado de um título ou num cartão; md é maior e em negrito,
       * para quando a etiqueta é a informação principal, como a situação de um
       * item por cima de uma foto ("Na rua", "Sai às 17h").
       */
      size: {
        sm: "",
        md: "",
      },
    },
    // O tamanho das etiquetas de texto fica num bloco só, fora do contador:
    // o contador tem o próprio tamanho, e as duas listas nunca se misturam.
    compoundVariants: [
      {
        variant: ["neutral", "outline", "accent", "highlight", "solid"],
        size: "sm",
        className: "gap-1.5 px-3 py-1 text-xs font-medium",
      },
      {
        variant: ["neutral", "outline", "accent", "highlight", "solid"],
        size: "md",
        className: "gap-2 px-3 py-1.5 text-label-sm font-bold",
      },
    ],
    defaultVariants: { variant: "neutral", size: "sm" },
  },
);

type BadgeVariantProps = VariantProps<typeof badgeStyles>;

/**
 * Classes do selo. `variant={null}` e `size={null}` valem como o padrão
 * (neutral e sm): no cva, null desliga a variante, e o bloco de tamanho acima
 * não casaria com nada, deixando o selo sem espaço nem tamanho de letra.
 */
export function badgeVariants(props?: Parameters<typeof badgeStyles>[0]) {
  // o cn resolve a troca de cor: o fundo e o texto da cor de destaque vencem os da variante
  return cn(
    badgeStyles({
      ...props,
      variant: props?.variant ?? undefined,
      size: props?.size ?? undefined,
    }),
  );
}

// `color` é a cor de destaque, não o atributo antigo do HTML
export type BadgeProps = Omit<ComponentProps<"span">, "color"> & BadgeVariantProps;

export function Badge({ className, variant, color, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, color, size }), className)} {...props} />;
}
