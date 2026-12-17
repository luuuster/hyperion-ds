"use client";

import { Avatar as Base } from "@base-ui/react/avatar";
import type { VariantProps } from "class-variance-authority";
import {
  Children,
  type ComponentProps,
  createContext,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
} from "react";
import { cn } from "../lib/cn.ts";
import { useLoadedElement } from "../lib/loaded-element.ts";
import { avatarVariants, initialsOf } from "./avatar-styles.ts";

/**
 * AVATAR — a foto redonda de uma pessoa (ou de um pet). Sem foto, ou quando a
 * foto não carrega, mostra as iniciais do nome no lugar.
 *
 * Feito sobre o Avatar da Base UI, que acompanha o carregamento da imagem:
 * enquanto ela não chega (ou se der erro), as iniciais ficam à vista, sem o
 * ícone de imagem quebrada do navegador.
 *
 * Acessibilidade:
 * - a foto tem `alt` obrigatório;
 * - as iniciais são lidas pelo nome inteiro (ninguém entende "MS" de ouvido);
 * - com `alt=""` o avatar vira enfeite e some dos leitores de tela: use quando
 *   o nome já está escrito ao lado, para não ser lido duas vezes.
 * O avatar não é clicável. Para abrir um perfil, ponha ele dentro de um botão
 * ou link de pelo menos 44 px (o tamanho sm tem 32 px).
 *
 *   <Avatar name="Marina Souza" src="/marina.jpg" alt="Marina Souza" />
 *   <Avatar name="Marina Souza" />                       só as iniciais: MS
 *   <Avatar name="Marina Souza" color="indigo" />        iniciais na cor de destaque
 *   <Avatar name="Thor" image={<Image src="/thor.jpg" width={96} height={96} alt="" />} />
 */

type AvatarSize = NonNullable<VariantProps<typeof avatarVariants>["size"]>;

// O grupo passa o tamanho e a borda para os avatares de dentro
const GroupContext = createContext<{
  size?: AvatarSize | undefined;
  bordered?: boolean | "subtle" | undefined;
}>({});

/** De onde vem a foto. Com foto, o alt é obrigatório. */
type AvatarSource =
  | {
      /** Endereço da foto. */
      src: string;
      /** O que a foto mostra. Vazio ("") quando o nome já está escrito ao lado. */
      alt: string;
      image?: never | undefined;
    }
  | {
      src?: never | undefined;
      alt?: never | undefined;
      /**
       * Outro componente de imagem no lugar do <img>, como o next/image:
       * <Image src="…" width={96} height={96} alt="…" />. O alt vai nele.
       */
      image: ReactElement<{ alt: string }>;
    }
  | {
      src?: never | undefined;
      /** Nome lido pelas iniciais. Padrão: o name. Vazio ("") esconde dos leitores de tela. */
      alt?: string | undefined;
      image?: never | undefined;
    };

// `color` é a cor de destaque, não o atributo antigo do HTML
export type AvatarProps = Omit<
  ComponentProps<typeof Base.Root>,
  "children" | "className" | "color"
> &
  VariantProps<typeof avatarVariants> &
  AvatarSource & {
    /** Nome da pessoa ou do pet: as iniciais saem dele. */
    name: string;
    /** Classes do círculo. */
    className?: string | undefined;
  };

export function Avatar({
  name,
  src,
  alt,
  image,
  size,
  bordered,
  color,
  className,
  ...props
}: AvatarProps) {
  const group = useContext(GroupContext);
  // o alt pode vir no próprio componente de imagem (next/image). Vinda de uma
  // página do servidor, a imagem pode chegar como peça lazy, sem props: antes
  // valia o nome, e o avatar de uma foto de enfeite (alt="") passava a ser
  // lido pelo nome no leitor de tela, conforme a ordem de carregamento. Agora
  // o Avatar espera o elemento da imagem chegar (o componente, não o arquivo
  // da foto) e lê o alt dele (2026-12-13)
  const photoElement = useLoadedElement(image);
  const text = photoElement ? photoElement.props.alt : alt;
  // nome das iniciais: o alt, ou o nome; vazio esconde dos leitores de tela
  const spoken = text ?? name;
  const photo = cn(
    "absolute inset-0 size-full object-cover",
    // enquanto carrega ou se falhar, a foto some e as iniciais aparecem.
    // visibility (e não display) deixa o carregamento preguiçoso funcionar
    "data-error:invisible data-loading:invisible",
  );

  return (
    <Base.Root
      className={cn(
        avatarVariants({ size: size ?? group.size, bordered: bordered ?? group.bordered, color }),
        className,
      )}
      {...props}
    >
      {/* As iniciais vêm antes da foto: a foto, por cima, cobre quando carrega */}
      <Base.Fallback
        role={spoken ? "img" : undefined}
        aria-label={spoken || undefined}
        aria-hidden={spoken ? undefined : true}
        className="absolute inset-0 flex items-center justify-center"
      >
        <span aria-hidden="true">{initialsOf(name)}</span>
      </Base.Fallback>
      {/* keepMounted: a imagem já vem no HTML do servidor e carrega no lugar */}
      {photoElement ? <Base.Image keepMounted render={photoElement} className={photo} /> : null}
      {!photoElement && src ? (
        <Base.Image keepMounted src={src} alt={alt} className={photo} />
      ) : null}
    </Base.Root>
  );
}

export type AvatarGroupProps = ComponentProps<"div"> & {
  /** Nome do grupo para leitores de tela, como "Pets disponíveis". */
  label?: string | undefined;
  /** Tamanho de todos os avatares do grupo. */
  size?: AvatarSize | undefined;
  /**
   * A borda que separa um círculo do outro, na cor do fundo em volta: true na
   * da página (o padrão), "subtle" numa seção de tom acima (Section
   * tone="subtle"). Vale para todos os avatares e para o "+3".
   */
  bordered?: true | "subtle" | undefined;
  /** Quantos avatares mostrar. Os outros viram um círculo "+3". */
  max?: number | undefined;
  /**
   * Texto lido no círculo "+3", no idioma da página. O {n} vira o número:
   * "mais {n} pets". É texto (e não função) para funcionar também em
   * componentes de servidor do Next.
   */
  moreLabel?: string | undefined;
  /** Os Avatar do grupo. */
  children?: ReactNode | undefined;
};

// Quanto um avatar entra por baixo do anterior, em cada tamanho
const overlap: Record<AvatarSize, string> = {
  sm: "-space-x-2",
  md: "-space-x-2.5",
  lg: "-space-x-3",
  xl: "-space-x-3",
};

/**
 * GRUPO DE AVATARES — fotos sobrepostas, como "40 pets disponíveis". Todos
 * ganham a borda na cor do fundo, para um círculo se separar do outro.
 * Com `label` vira um grupo com nome; sem ele é só um enfeite visual, e quem
 * usa diz a quantidade em texto ao lado.
 */
export function AvatarGroup({
  label,
  size = "md",
  bordered = true,
  max,
  moreLabel,
  className,
  children,
  ...props
}: AvatarGroupProps) {
  const items = Children.toArray(children).filter(isValidElement);
  const shown = max !== undefined && items.length > max ? items.slice(0, max) : items;
  const hidden = items.length - shown.length;

  return (
    <GroupContext value={{ size, bordered }}>
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: o nome só entra junto com role="group", quando há label */}
      <div
        role={label ? "group" : undefined}
        aria-label={label}
        // flex-wrap: com a letra grande, os avatares que não cabem descem
        // para a linha de baixo, em vez de passar da borda da tela (WCAG
        // 1.4.10). O -space-x do Tailwind 4 é margem no fim de cada um, então
        // a linha de baixo começa alinhada à esquerda
        className={cn("flex flex-wrap items-center gap-y-2", overlap[size], className)}
        {...props}
      >
        {shown}
        {hidden > 0 ? (
          <span className={avatarVariants({ size, bordered })}>
            <span aria-hidden="true" className="tabular-nums">
              +{hidden}
            </span>
            <span className="sr-only">
              {moreLabel ? moreLabel.replace("{n}", String(hidden)) : `+${hidden}`}
            </span>
          </span>
        ) : null}
      </div>
    </GroupContext>
  );
}
