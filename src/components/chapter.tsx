import { cva } from "class-variance-authority";
import type { ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { Container, Section } from "./container.tsx";
import { Heading, Text } from "./typography.tsx";

/**
 * CAPÍTULO — a unidade que dá lógica às páginas.
 * Todo capítulo abre do mesmo jeito: um título e uma frase que o liga ao
 * capítulo anterior. É essa repetição que faz a página ser lida como uma
 * história, e não como blocos soltos.
 *
 * Visual: centralizado e com o título na cor do texto, a mesma voz do topo e
 * do contato da página inicial (auditoria de 2026-12-05, item 7: o título em
 * roxo cheio disputava com o botão principal, do mesmo roxo, e a página tinha
 * dois jeitos de título grande). Nos layouts "split" e "media", os dos estudos
 * de caso, o título fica na cor de destaque: ali ele veste a marca do projeto
 * (no AdotaPet, o coral, por titleClassName). Linha larga e quebra
 * natural, para o título não virar um bloco espremido num canto. No layout
 * centralizado, a frase de apoio tem as linhas equilibradas (text-balance);
 * no "split", ela vai até o fim da linha (text-pretty). Nos dois, nunca
 * termina em uma "viúva" (uma última linha com uma ou duas palavras soltas).
 *
 * Sem numeração nem rótulo lateral ("01 Sistema"): o Franklin não gostou —
 * a ordem já é dada pela própria sequência da página.
 *
 * Faixa (band): o capítulo pode ocupar uma faixa de cor de ponta a ponta,
 * para a página alternar fundos (pedido do Franklin, 2026-11-26, na página
 * Sobre mim). "accent" é a cor de destaque com texto fg-on-brand-strong; "inverse" é a
 * cor do texto como fundo (escura no modo claro, clara no escuro). Os pares
 * de texto usados nas duas têm contraste testado (7:1 ou mais).
 *
 * Lado a lado (layout "split", 2026-11-26, nos estudos de caso): título e
 * frase à esquerda, alinhados à esquerda; o texto do capítulo (body) numa
 * coluna larga à direita, com margens retas e linhas cheias; o resto
 * (children: imagens, diagramas) embaixo, na largura toda. Pedido do
 * Franklin: o texto centralizado em colunas estreitas deixava a página com
 * margens tortas e muito espaço vazio.
 *
 * Texto e tela (layout "media", 2026-11-30, no estudo de caso do AdotaPet):
 * título, frase e texto de um lado e, do outro, a tela (media), numa coluna
 * mais larga. mediaSide escolhe o lado da tela no computador, para a página
 * alternar em ziguezague, como nas referências que o Franklin escolheu. No
 * código o texto vem sempre primeiro (é a ordem de leitura e de escuta); só
 * a posição na tela troca. No celular, a tela fica embaixo do texto.
 *
 * Cada layout tem o próprio tipo: band e wide só existem no centralizado,
 * body no "split" e no "media", e media só no "media". Assim o TypeScript
 * recusa a combinação que não funcionaria, em vez de ela sumir sem aviso.
 */
type ChapterBaseProps = {
  /**
   * id da seção, único na página: vira o endereço do capítulo (#id) e a base
   * do id do título (id-titulo).
   */
  id: string;
  /** O título do capítulo (h2 por padrão; veja as). */
  title: string;
  /** A frase que liga este capítulo ao anterior. */
  lead?: string | undefined;
  /** O resto do capítulo, embaixo do título: listas, imagens, palcos. Use um Container para alinhar. */
  children?: ReactNode | undefined;
  /** Classes extras da seção. Em conflito, a sua classe vence. */
  className?: string | undefined;
  /** Nível do título (padrão h2). Use h3 quando o capítulo fica dentro de outro. */
  as?: "h2" | "h3" | undefined;
  /**
   * Classes extras do título, por exemplo a cor da marca em texto
   * ("text-fg-brand", a mesma do Heading com tone="brand"). Outra cor
   * precisa passar no contraste de título grande (3:1) nos dois modos.
   */
  titleClassName?: string | undefined;
};

/** Centralizado, o padrão do site. */
type ChapterCenterProps = ChapterBaseProps & {
  /** "center" (padrão do site), "split" (título à esquerda, texto à direita) ou "media" (texto e tela). */
  layout?: "center" | undefined;
  /** Use quando o conteúdo do capítulo é largo (palcos). */
  wide?: boolean | undefined;
  /** Faixa de cor de ponta a ponta (sem faixa: o fundo da página). */
  band?: "accent" | "inverse" | undefined;
  /** body só existe no layout "split". */
  body?: never | undefined;
};

/** Lado a lado: título e frase à esquerda, o texto do capítulo à direita. */
type ChapterSplitProps = ChapterBaseProps & {
  /** "split": título e frase à esquerda, texto à direita. */
  layout: "split";
  /** Texto do capítulo, na coluna da direita. */
  body?: ReactNode | undefined;
  /** band e wide só existem no layout centralizado. */
  band?: never | undefined;
  wide?: never | undefined;
};

/** Texto e tela: o texto de um lado, a tela (media) do outro. */
type ChapterMediaProps = ChapterBaseProps & {
  /** "media": texto de um lado, a tela do outro. */
  layout: "media";
  /** Texto do capítulo, embaixo do título e da frase. */
  body?: ReactNode | undefined;
  /** A tela do capítulo (uma captura, um palco), na coluna mais larga. */
  media: ReactNode;
  /** Lado da tela no computador: "end" (padrão, à direita) ou "start" (à esquerda). */
  mediaSide?: "start" | "end" | undefined;
  /** band e wide só existem no layout centralizado. */
  band?: never | undefined;
  wide?: never | undefined;
};

export type ChapterProps = ChapterCenterProps | ChapterSplitProps | ChapterMediaProps;

export function Chapter(props: ChapterProps) {
  if (props.layout === "split") return <SplitChapter {...props} />;
  if (props.layout === "media") return <MediaChapter {...props} />;
  return <CenterChapter {...props} />;
}

function MediaChapter({
  id,
  title,
  lead,
  body,
  media,
  mediaSide = "end",
  children,
  className,
  as = "h2",
  titleClassName,
}: ChapterMediaProps) {
  const titleId = `${id}-titulo`;
  const start = mediaSide === "start";
  return (
    <Section id={id} aria-labelledby={titleId} className={cn("border-soft border-t", className)}>
      {/* a tela fica sempre na coluna larga, de um lado ou do outro */}
      <Container
        size="wide"
        className={cn(
          // grid-cols-1 abaixo de lg: sem ela, a coluna única cresce até a
          // palavra mais longa e, com a letra grande, passa da tela
          "grid grid-cols-1 items-center gap-x-16 gap-y-12",
          start
            ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
            : "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
        )}
      >
        <div className={cn("min-w-0 space-y-6", start && "lg:order-2")}>
          <Heading
            as={as}
            id={titleId}
            size="heading-xl"
            tone="accent"
            className={cn(
              "motion-text leading-heading text-pretty wrap-break-word",
              titleClassName,
            )}
          >
            {title}
          </Heading>
          {lead ? (
            <Text size="body-lg" tone="default" className="motion-reveal max-w-none text-pretty">
              {lead}
            </Text>
          ) : null}
          {body ? <div className="motion-reveal space-y-6">{body}</div> : null}
        </div>
        <div className={cn("motion-reveal min-w-0", start && "lg:order-1")}>{media}</div>
      </Container>
      {children}
    </Section>
  );
}

function SplitChapter({
  id,
  title,
  lead,
  body,
  children,
  className,
  as = "h2",
  titleClassName,
}: ChapterSplitProps) {
  const titleId = `${id}-titulo`;
  return (
    <Section id={id} aria-labelledby={titleId} className={cn("border-soft border-t", className)}>
      {/* grid-cols-1 abaixo de lg: sem ela, a coluna única cresce até a
          palavra mais longa e, com a letra grande, passa da tela. Com a
          coluna presa, a palavra que não cabe quebra no título
          (wrap-break-word), aqui e no capítulo com imagem */}
      <Container className="grid grid-cols-1 gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* o título acompanha a rolagem enquanto o texto do lado é lido */}
        <div className="space-y-5 lg:sticky lg:top-below-header lg:self-start">
          <Heading
            as={as}
            id={titleId}
            size="heading-xl"
            tone="accent"
            className={cn(
              "motion-text leading-heading text-pretty wrap-break-word",
              titleClassName,
            )}
          >
            {title}
          </Heading>
          {lead ? (
            <Text size="body-lg" tone="default" className="motion-reveal max-w-none text-pretty">
              {lead}
            </Text>
          ) : null}
        </div>
        {body ? <div className="motion-reveal min-w-0 space-y-6">{body}</div> : null}
      </Container>
      {children}
    </Section>
  );
}

/*
 * A faixa de cor do capítulo centralizado (band), um cva por peça, como no
 * Progress e no Slider: o fundo da seção e a cor do título e da frase andam
 * juntos (antes eram três condições soltas, que podiam se desencontrar;
 * relatório de 2026-11-30, item 236). Detalhe interno: quem usa escolhe pela
 * prop band.
 */
const chapterSectionVariants = cva("border-t", {
  variants: {
    band: {
      /** Sem faixa: o fundo da página, com a linha fina em cima. */
      none: "border-soft",
      /** A cor de destaque da marca, com o texto dela. */
      accent: "border-transparent bg-brand-strong text-fg-on-brand-strong on-accent",
      /** As cores invertidas (fundo escuro no claro, claro no escuro). */
      inverse: "border-transparent bg-fg-strong text-bg-page on-inverse",
    },
  },
  defaultVariants: { band: "none" },
});

const chapterTextVariants = cva("", {
  variants: { band: { none: "", accent: "text-fg-on-brand-strong", inverse: "text-bg-page" } },
  defaultVariants: { band: "none" },
});

function CenterChapter({
  id,
  title,
  lead,
  wide = false,
  band,
  children,
  className,
  as = "h2",
  titleClassName,
}: ChapterCenterProps) {
  const titleId = `${id}-titulo`;
  return (
    <Section
      id={id}
      aria-labelledby={titleId}
      className={cn(chapterSectionVariants({ band: band ?? "none" }), className)}
    >
      <Container
        size={wide ? "wide" : "content"}
        className="flex flex-col items-center gap-7 text-center"
      >
        <Heading
          as={as}
          id={titleId}
          size="display-lg"
          className={cn(
            // Larguras de linha por token: mudou a medida no sistema, o capítulo
            // acompanha. O título usa a medida de capítulo (--ds-measure-chapter,
            // 18ch, duas linhas nas telas largas): com mais que isso um título de
            // capítulo virava uma linha só, comprida demais em telas largas. A
            // frase usa a do texto corrido (--ds-measure-text). Entrelinha de
            // título grande (--ds-leading-display): com a de títulos menores as
            // duas linhas ficavam afastadas demais (pedido do Franklin, 2026-11-27).
            // wrap-anywhere: centralizado, um título com uma palavra maior que
            // a tela ("conversar?" com a letra em 200%) passava dos dois lados;
            // assim a palavra quebra. Com a letra normal nada muda: o título já
            // ocupa a largura que tem
            "motion-text max-w-chapter leading-display text-balance wrap-anywhere",
            chapterTextVariants({ band: band ?? "none" }),
            titleClassName,
          )}
        >
          {title}
        </Heading>
        {lead ? (
          <Text
            size="body-lg"
            tone="default"
            className={cn(
              "motion-reveal max-w-prose text-balance",
              chapterTextVariants({ band: band ?? "none" }),
            )}
          >
            {lead}
          </Text>
        ) : null}
      </Container>
      {children}
    </Section>
  );
}
