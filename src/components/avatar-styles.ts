/**
 * Estilos e funções do avatar que também servem a uma página de servidor.
 * Moram fora do arquivo do componente, que é "use client": tudo o que sai
 * de um arquivo de navegador vira, no servidor, uma referência e não a
 * função, e chamar um deles numa página de servidor derrubava a montagem
 * (auditoria de 2026-12-01).
 */
import { cva } from "class-variance-authority";

export const avatarVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-pill align-middle select-none",
    // iniciais: texto principal sobre o tom suave de destaque (par testado a 7:1)
    "bg-brand-soft font-semibold text-fg-strong",
    // alto contraste do sistema: o fundo some, a borda mantém o círculo à vista
    "forced-colors:border",
  ],
  {
    variants: {
      size: {
        /** 32 px: listas compactas e comentários. */
        sm: "size-8 text-xs",
        /** 40 px: o padrão, ao lado de um nome. */
        md: "size-10 text-sm",
        /** 48 px: cartões e cabeçalhos de seção. */
        lg: "size-12 text-base",
        /** 56 px: o destaque de uma página de perfil. */
        xl: "size-14 text-lg",
      },
      /**
       * Borda que separa as fotos sobrepostas de um grupo, na cor do fundo em
       * volta: true na da página, "subtle" numa seção de tom acima
       * (Section tone="subtle").
       */
      bordered: {
        true: "border-thick border-bg-page",
        subtle: "border-thick border-bg-soft",
        false: "",
      },
      /**
       * Cor de apoio no tom cheio, com fg-on-accent nas iniciais (7:1):
       * para separar pessoas numa lista. Sem ela, o fundo é o tom suave de destaque.
       */
      color: {
        sky: "bg-accent-sky text-fg-on-accent",
        peach: "bg-accent-peach text-fg-on-accent",
        aqua: "bg-accent-aqua text-fg-on-accent",
        fuchsia: "bg-accent-fuchsia text-fg-on-accent",
        yellow: "bg-accent-yellow text-fg-on-accent",
        indigo: "bg-accent-indigo text-fg-on-accent",
        green: "bg-accent-green text-fg-on-accent",
        rose: "bg-accent-rose text-fg-on-accent",
        lime: "bg-accent-lime text-fg-on-accent",
        lilac: "bg-accent-lilac text-fg-on-accent",
        blue: "bg-accent-blue text-fg-on-accent",
        coral: "bg-accent-coral text-fg-on-accent",
        teal: "bg-accent-teal text-fg-on-accent",
        magenta: "bg-accent-magenta text-fg-on-accent",
        amber: "bg-accent-amber text-fg-on-accent",
        violet: "bg-accent-violet text-fg-on-accent",
        red: "bg-accent-red text-fg-on-accent",
        pink: "bg-accent-pink text-fg-on-accent",
        gold: "bg-accent-gold text-fg-on-accent",
        gray: "bg-accent-gray text-fg-on-accent",
        // nome de antes da 0.8.0, que vale até a 1.0: hoje é o peach
        orange: "bg-accent-peach text-fg-on-accent",
      },
    },
    defaultVariants: { size: "md", bordered: false },
  },
);

/** As iniciais: a primeira letra do primeiro e do último nome ("Marina Souza" vira MS). */
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = words[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1] ?? "") : "";
  return `${first.charAt(0)}${last.charAt(0)}`.toLocaleUpperCase();
}
