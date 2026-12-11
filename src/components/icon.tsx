import { cva, type VariantProps } from "class-variance-authority";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Bone,
  Building,
  Calendar,
  Cat,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  Clock,
  Copy,
  Dog,
  Download,
  Ellipsis,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Funnel,
  Globe,
  Hand,
  Heart,
  House,
  Image,
  Info,
  Link,
  Lock,
  type LucideIcon,
  Mail,
  MapPin,
  Mars,
  Menu,
  Minus,
  Moon,
  Palette,
  Pause,
  PawPrint,
  Pencil,
  Pipette,
  Play,
  Plus,
  RefreshCw,
  Ruler,
  Search,
  Smartphone,
  Star,
  Sun,
  Trash,
  TriangleExclamationPoint,
  Upload,
  User,
  Venus,
  X,
} from "lucide-react";
import type { ComponentProps } from "react";
import { customIcons } from "../icons/custom.ts";
import { cn } from "../lib/cn.ts";

/**
 * ÍCONE — os ícones do Hyperion vêm do Lucide (lucide.dev, licença ISC), uma
 * biblioteca aberta com mais de 1.600 ícones no mesmo traço: grade de 24, só
 * contorno, pontas e cantos arredondados. Decisão do Franklin (2026-11-26).
 *
 * Duas formas de usar:
 *   <Icon name="search" />            um dos ícones com nome no Hyperion (abaixo)
 *   <Icon icon={Rocket} />            qualquer outro ícone do Lucide:
 *                                     import { Rocket } from "lucide-react"
 * Nos dois casos o ícone ganha os tamanhos, o traço e a acessibilidade do
 * Hyperion. Só entram no site os ícones usados de verdade (o resto não pesa).
 *
 * O traço padrão tem 1,75 px na tela, em qualquer tamanho (nonScalingStroke):
 * assim o ícone de 20 px e o de 32 px parecem da mesma família. Um sinal
 * pequeno que precisa aparecer mais (o "certo" da caixa de seleção) pode
 * pedir outro com `strokeWidth`.
 * O ícone herda a cor do texto ao redor (currentColor).
 *
 * Acessibilidade: por padrão o ícone é enfeite e fica escondido de leitores de
 * tela (o texto ao lado já diz o que é). Quando ele aparece sozinho e carrega
 * significado, passe `label`: aí ele vira uma imagem com nome.
 * Em botão só com ícone, o nome vai no aria-label do botão, não no ícone.
 *
 * Ícone novo com nome: acrescente uma linha em `lucideIcons` com o ícone do
 * Lucide e ele já aparece na página de ícones da documentação. Se o Lucide não
 * tiver o que precisa, desenhe pelas regras do Lucide (página "Como desenhar um
 * ícone"), salve o SVG em src/icons/svg/<nome>.svg e rode
 * `pnpm --filter hyperion-ds icons:build`: ele entra aqui sozinho.
 */
const lucideIcons = {
  check: Check,
  close: X,
  plus: Plus,
  minus: Minus,
  "chevron-down": ChevronDown,
  "chevron-right": ChevronRight,
  search: Search,
  link: Link,
  external: ExternalLink,
  info: Info,
  success: CircleCheck,
  warning: TriangleExclamationPoint,
  danger: CircleX,
  pause: Pause,
  play: Play,
  /** Mão aberta: "arraste" (selo da faixa de telas, Reel). */
  hand: Hand,
  /* Navegação */
  "chevron-left": ChevronLeft,
  "chevron-up": ChevronUp,
  "arrow-left": ArrowLeft,
  "arrow-right": ArrowRight,
  "arrow-up": ArrowUp,
  "arrow-down": ArrowDown,
  menu: Menu,
  more: Ellipsis,
  home: House,
  /* Ações */
  edit: Pencil,
  trash: Trash,
  copy: Copy,
  download: Download,
  upload: Upload,
  refresh: RefreshCw,
  filter: Funnel,
  /** Conta-gotas: pegar uma cor da tela (ColorField). */
  pipette: Pipette,
  /* Pessoas, contato e lugar */
  user: User,
  mail: Mail,
  smartphone: Smartphone,
  "map-pin": MapPin,
  globe: Globe,
  /* Tempo e avisos */
  calendar: Calendar,
  clock: Clock,
  bell: Bell,
  /* Estado e preferência */
  eye: Eye,
  "eye-off": EyeOff,
  lock: Lock,
  heart: Heart,
  star: Star,
  image: Image,
  sun: Sun,
  moon: Moon,
  /** Ponto de chegada: o fim de um caminho ou de um processo. */
  flag: Flag,
  /* Pets (AdotaPet) */
  paw: PawPrint,
  bone: Bone,
  dog: Dog,
  cat: Cat,
  ruler: Ruler,
  palette: Palette,
  building: Building,
  /** Prancheta com sinal de certo: pedido, ficha ou tarefa concluída. */
  "clipboard-check": ClipboardCheck,
  /** Sinais de macho e fêmea (sexo de um animal). Sempre com o texto ao lado. */
  male: Mars,
  female: Venus,
} satisfies Record<string, LucideIcon>;

/** Os do Lucide e os próprios (desenhados pelas mesmas regras), num lugar só. */
export const icons = { ...lucideIcons, ...customIcons } satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

/** O texto é o nome de um ícone do Hyperion? */
export const isIconName = (name: string): name is IconName => Object.hasOwn(icons, name);

/**
 * Os nomes de todos os ícones, na ordem em que foram declarados. O filtro não
 * tira nenhum: Object.keys devolve só "texto", e ele diz ao TypeScript que cada
 * um é um IconName (sem forçar o tipo com "as").
 */
export const iconNames = Object.keys(icons).filter(isIconName);

export const iconVariants = cva("shrink-0", {
  variants: {
    size: {
      /** 20 px: ao lado de texto pequeno (selos, etiquetas, legendas). */
      sm: "size-5",
      /** 24 px: o padrão, ao lado de texto e dentro de botões. */
      md: "size-6",
      /** 32 px: sozinho ou em destaque, fora de um botão. */
      lg: "size-8",
    },
  },
  defaultVariants: { size: "md" },
});

export type IconProps = Omit<ComponentProps<"svg">, "children"> &
  VariantProps<typeof iconVariants> & {
    /** Nome do ícone para leitores de tela. Só quando ele carrega significado sozinho. */
    label?: string | undefined;
  } & (
    | {
        /** Um dos ícones com nome no Hyperion. */
        name: IconName;
        icon?: never | undefined;
      }
    | {
        name?: never | undefined;
        /**
         * Qualquer ícone do Lucide (import { Rocket } from "lucide-react") ou um
         * desenho seu feito com createLucideIcon, que segue as mesmas regras.
         */
        icon: LucideIcon;
      }
  );

export function Icon(allProps: IconProps) {
  const { name, icon, size, label, className, ...props } = allProps;
  // O desenho pedido: o ícone passado direto (icon) ou o do nome (name)
  const Drawing = allProps.icon === undefined ? icons[allProps.name] : allProps.icon;
  return (
    <Drawing
      strokeWidth={1.75}
      nonScalingStroke
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : "true"}
      // tamanho pedido de propósito: o botão respeita (não troca pelo dele)
      data-icon-size={size ?? undefined}
      className={cn(iconVariants({ size }), className)}
      {...props}
    />
  );
}
