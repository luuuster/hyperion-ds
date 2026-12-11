import { defineTheme } from "../theme.ts";

/**
 * AdotaPet: fundo branco, botão coral, faixas em azul bem claro e texto
 * azul-marinho; no escuro, tudo vira azul-marinho (Caminho B, escolhido pelo
 * Franklin em 2026-11-28, no lugar do bege e dos tons bebê), com lilás claro
 * como terceira cor. Etiquetas,
 * passos e ícones de cor usam as cores de destaque do Hyperion (accent-*).
 */
export default defineTheme({
  id: "pet",
  name: { pt: "Pet", en: "Pet" },
  note: "PET (AdotaPet): fundo branco, botão coral, faixas em azul bem claro, escuro azul-marinho, cantos bem redondos.",
  palettes: {
    // cinza puxado para o azul-marinho: texto no claro, fundos no escuro
    "pet-ink": { kind: "neutral", hue: 255, chroma: 0.035 },
  },
  slots: {
    neutral: "pet-ink",
    accent: "coral",
    accent2: "sky",
    success: "green",
    warning: "amber",
    danger: "red",
  },
  overrides: {
    light: {
      "bg-page": "neutral.0",
      // azul bem claro: fundo das seções alternadas (antes era bege)
      "bg-soft": "sky.50",
      "bg-surface-soft": "sky.50",
      // Cor de marca: coral com texto branco. 4,83:1: passa no AA e na regra
      // do projeto para botões (4,5:1), não no AAA (7:1). Exceção aprovada
      // pelo Franklin (ver .claude/rules/acessibilidade.md). Não trocar sem ele.
      "bg-brand": "accent.600",
      "bg-brand-hover": "accent.700",
      "fg-on-brand": "neutral.0",
      "border-focus": "accent.600",
      // azul claro nas formas (brand-secondary) e nas faixas com texto por cima
      // (bg-band: Dúvidas, destaque da Ajuda); a terceira cor é o lilás claro,
      // nos selos, cartões e resumos com texto (bg-brand-tertiary; o bg-glow, a mesma cor,
      // fica para os enfeites). Pedido do Franklin, 2026-11-28: o coral claro
      // ficou feio ao lado do azul
      "brand-secondary": "sky.200",
      "bg-band": "sky.200",
      // o fundo do BackLink tone="brand": coral bem claro, com o texto fg
      "bg-brand-mid": "accent.600/15",
      // o azul das formas é claro demais para marcar um controle: o forte
      "brand-secondary-strong": "sky.700",
      "bg-brand-tertiary": "lilac.200",
      "bg-glow": "lilac.200",
      "bg-brand-soft": "lilac.100",
    },
    dark: {
      // azul-marinho: as faixas ficam um tom mais azul que a página
      "bg-soft": "sky.950",
      "bg-brand": "accent.600",
      "bg-brand-hover": "accent.700",
      "fg-on-brand": "neutral.0",
      // O escolhido dos controles (chip ligado, caixa marcada, página atual)
      // vai para o coral claro (accent), como o item atual do menu no escuro
      // (exceção aprovada em 2026-11-28): o coral do botão fica a 4,1:1 sobre
      // o azul-marinho e, com o mouse em cima (o 700), a 2,7:1, abaixo dos 3:1
      // de uma forma (WCAG 1.4.11). Com o claro: 8,3:1 e 11,3:1 (auditoria de
      // 2026-12-01).
      "bg-selected": "=fg-brand-strong",
      "bg-selected-hover": "=fg-brand-strong-hover",
      "fg-on-selected": "=fg-on-brand-strong",
      // azul escuro da faixa de Dúvidas (bg-band): com o 800, o texto secundário
      // caía para 6,5:1 (abaixo do AAA); com o 900 fica acima de 7:1. As formas
      // (brand-secondary) usam o mesmo azul
      "brand-secondary": "sky.900",
      "bg-band": "sky.900",
      "bg-brand-mid": "accent.600/15",
      "brand-secondary-strong": "sky.400",
      // lilás escuro: o 900 (e não o 800) leva o texto secundário sobre o
      // realce a 7:1
      "bg-brand-tertiary": "lilac.900",
      "bg-glow": "lilac.900",
      // o 950 (e não o 900) leva a legenda por cima a 7:1
      "bg-brand-soft": "lilac.950",
      // A trilha vazia do Slider, um tom mais clara: com o 500 ficava a 2,94:1
      // sobre a faixa azul e o realce lilás, abaixo dos 3:1 de uma forma (WCAG
      // 1.4.11). Com o 400: 6,82:1 nos dois e 9,9:1 na página (auditoria de
      // 2026-12-09)
      "bg-track": "neutral.400",
    },
  },
  extra: {
    both: {
      "--ds-radius-sm": "0.5rem",
      "--ds-radius-md": "0.75rem",
      "--ds-radius-lg": "1.25rem",
      "--ds-radius-xl": "1.75rem",
      "--ds-button-radius": "var(--ds-radius-pill)",
      // as fontes do guia de estilo do AdotaPet, no próprio tema (como faz o
      // gerador de marcas): Poppins nos títulos e Figtree no texto. Quem usa
      // carrega as duas e passa as variáveis --font-pet-display e
      // --font-pet-body (no Next, pelo next/font); sem elas, o nome da fonte
      // e depois a do sistema
      "--ds-font-display":
        'var(--font-pet-display, "Poppins"), ui-sans-serif, system-ui, sans-serif',
      "--ds-font-body": 'var(--font-pet-body, "Figtree"), ui-sans-serif, system-ui, sans-serif',
      // brilho coral sob o botão principal
      "--ds-shadow-brand":
        "0 10px 28px color-mix(in oklch, var(--ds-color-bg-brand) 38%, transparent)",
    },
  },
});
