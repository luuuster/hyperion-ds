import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Ensina o tailwind-merge sobre os nomes próprios do design system, para ele
// saber, por exemplo, que `text-display` é tamanho de fonte (e não cor), que
// `leading-display` conflita com `leading-heading` e que `px-gutter` conflita
// com `px-0`. Sem isso, trocar uma classe pelo `className` falha em silêncio.
// Criou um nome novo em `@theme` (styles/index.css)? Acrescente aqui também:
// o teste __tests__/cn.test.ts lê o CSS e falha se algum nome ficar de fora.
// "on-surface" é um grupo novo, que o tailwind-merge não conhece: vai no tipo
const twMerge = extendTailwindMerge<"on-surface" | "text-gradient">({
  extend: {
    theme: {
      // peso "regular" (400) do Hyperion; sem isto, font-regular apagaria font-display
      "font-weight": ["regular"],
      text: [
        "display",
        "display-2xl",
        "display-xl",
        "display-lg",
        "display-md",
        "heading-xl",
        "heading-lg",
        "heading-md",
        "heading-sm",
        "heading-xs",
        "body-lg",
        "body-md",
        "body-sm",
        "label-lg",
        "label-md",
        "label-sm",
        "caption",
        "eyebrow",
        "code",
      ],
      leading: ["display", "heading", "subheading", "body", "caption", "label"],
      tracking: ["display", "heading", "subheading"],
      radius: [
        "none",
        "pill",
        "button",
        "device",
        "device-screen",
        "field",
        "card",
        "badge",
        "dialog",
        "popover",
        "tooltip",
      ],
      shadow: ["sm", "md", "lg", "brand", "overlay"],
      spacing: [
        "gutter",
        "section",
        "stage",
        "stage-full",
        "reel",
        "reel-sm",
        "reel-md",
        "reel-lg",
        "reel-xl",
        "reel-gap",
        "float",
        "header",
        "below-header",
        "target",
        "device-status",
      ],
      container: ["content", "wide", "media", "narrow", "headline", "chapter", "prose", "title"],
    },
    classGroups: {
      duration: [{ duration: ["instant", "fast", "base", "slow", "slower"] }],
      opacity: [{ opacity: ["disabled", "veil", "track"] }],
      // spotlight desenha com box-shadow (o anel e o véu): disputa com shadow-*
      shadow: ["spotlight"],
      // sem isto, border-l-bar seria lida como cor e border-brand-strong a apagaria
      "border-w": [{ border: ["thick", "bar"] }],
      "border-w-l": [{ "border-l": ["thick", "bar"] }],
      "border-w-r": [{ "border-r": ["thick", "bar"] }],
      "border-w-t": [{ "border-t": ["thick", "bar"] }],
      "border-w-b": [{ "border-b": ["thick", "bar"] }],
      scale: [{ scale: ["press", "pop", "lift", "grab", "hint", "knob", "knob-press"] }],
      z: [{ z: ["behind", "raised", "header", "float", "overlay", "toast", "intro"] }],
      // on-accent, on-brand, on-inverse e on-image ajustam a mesma coisa: só um vale por vez
      "on-surface": ["on-accent", "on-brand", "on-inverse", "on-image"],
      // as classes de desenho (@utility) que o tailwind-merge lia como outra
      // coisa (relatório de 2026-11-30, item 78): bg-dots e bg-gradient são
      // imagem de fundo, e não cor (bg-page não pode apagar os pontinhos);
      // text-gradient pinta o texto com uma imagem, e não é cor de texto;
      // mask-fade e grid-columns disputam com mask-none e grid-cols-*
      "bg-image": [{ bg: ["dots", "gradient"] }],
      "text-gradient": ["text-gradient"],
      "mask-image": [{ mask: ["fade"] }],
      "grid-cols": ["grid-columns"],
    },
  },
});

/** Junta classes do Tailwind resolvendo conflitos (a última vence). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
