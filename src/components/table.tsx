"use client";

// "use client": a caixa mede se a tabela passa da largura (useScrollable),
// e isso só existe no navegador. As peças de dentro continuam recebendo
// conteúdo de servidor normalmente, como children.
import type { VariantProps } from "class-variance-authority";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { type ComponentProps, type ReactNode, useId } from "react";
import { cn } from "../lib/cn.ts";
import { useScrollable } from "../lib/use-scrollable.ts";
import { Icon } from "./icon.tsx";
import { tableVariants } from "./table-styles.ts";

export type TableProps = Omit<ComponentProps<"table">, "className"> &
  VariantProps<typeof tableVariants> & {
    /** Nome da tabela, mostrado em cima dela e anunciado por leitores de tela. */
    caption: ReactNode;
    /** Esconde a legenda só da tela (leitores de tela continuam lendo). */
    hideCaption?: boolean | undefined;
    /** Classes da caixa que rola de lado (borda, cantos, margens). */
    className?: string | undefined;
    /** Classes da própria <table>, por exemplo uma largura mínima (min-w-2xl). */
    tableClassName?: string | undefined;
  };

// região com nome e foco, para rolar com o teclado (ver comentário dentro de
// Table). Sem nada para rolar, a caixa não ganha nenhum dos três.
const scrollRegion = (captionId: string, scrollable: boolean) =>
  scrollable ? ({ role: "region", "aria-labelledby": captionId, tabIndex: 0 } as const) : {};

/**
 * TABELA — dados em linhas e colunas, para comparar e procurar.
 *
 * É uma <table> de verdade, montada em peças, como o HTML:
 *
 *   <Table caption="Pedidos de adoção">
 *     <TableHeader>
 *       <TableRow>
 *         <TableHead>Pet</TableHead>
 *         <TableHead numeric>Idade</TableHead>
 *       </TableRow>
 *     </TableHeader>
 *     <TableBody>
 *       <TableRow>
 *         <TableCell>Thor</TableCell>
 *         <TableCell numeric>3</TableCell>
 *       </TableRow>
 *     </TableBody>
 *   </Table>
 *
 * Por que assim: leitores de tela só conseguem ler "linha 2, coluna Idade"
 * quando a tabela usa as tags certas (<caption>, <th scope>). Montar com
 * <div> parece igual na tela e some para quem não enxerga (WCAG 1.3.1).
 *
 * A legenda (caption) é obrigatória: é o nome da tabela. Quando o título da
 * página já diz o que é, esconda só da tela com `hideCaption`.
 *
 * Em tela estreita a tabela rola de lado DENTRO da caixa, sem empurrar a
 * página. Só quando a tabela passa da largura, a caixa recebe foco (Tab)
 * para quem usa teclado conseguir rolar com as setas (WCAG 2.1.1), e leva o
 * nome da legenda. Quando a tabela cabe, a caixa é só uma borda: sem parada
 * de Tab à toa e sem uma região repetindo o nome da tabela.
 *
 * Densidade e zebra valem para a tabela inteira: as peças lêem os espaços de
 * duas variáveis (--table-x e --table-y) que a tabela define. Assim não é
 * preciso repetir a densidade em cada célula.
 */
export function Table({
  caption,
  hideCaption = false,
  density,
  striped,
  className,
  tableClassName,
  children,
  ...props
}: TableProps) {
  const captionId = useId();
  // Mede se a tabela passa da largura da caixa. Antes do JavaScript a resposta
  // é "sim", para a tabela já sair do servidor pronta para o teclado.
  const [boxRef, scrollable] = useScrollable<HTMLDivElement>("x");
  return (
    // Quando a tabela é mais larga que a caixa, a caixa vira uma região com o
    // nome da legenda e recebe foco: quem usa teclado chega nela com Tab e
    // rola com as setas (WCAG 2.1.1). O papel "region" fica explícito no
    // elemento que tem o foco, como pedem os auditores de acessibilidade. O
    // linter não sabe que a caixa rola, por isso papel, nome e foco entram por um objeto.
    <div
      ref={boxRef}
      {...scrollRegion(captionId, scrollable)}
      className={cn(
        // a caixa da tabela tem o papel de cartão: canto, borda e fundo dele
        "max-w-full overflow-x-auto rounded-card border border-card-border bg-card",
        // a caixa corta o que passa da borda: o contorno de foco é desenhado por dentro
        "focus-ring-inset",
        className,
      )}
    >
      <table className={cn(tableVariants({ density, striped }), tableClassName)} {...props}>
        <caption
          id={captionId}
          className={cn(
            hideCaption
              ? "sr-only"
              : "border-soft border-b px-(--table-x) py-3 text-left font-semibold text-fg-strong",
          )}
        >
          {caption}
        </caption>
        {children}
      </table>
    </div>
  );
}

/** Propriedades do cabeçalho da tabela: as de um <thead>. */
export type TableHeaderProps = ComponentProps<"thead">;
/** Propriedades do corpo da tabela: as de um <tbody>. */
export type TableBodyProps = ComponentProps<"tbody">;
/** Propriedades do rodapé da tabela: as de um <tfoot>. */
export type TableFooterProps = ComponentProps<"tfoot">;
/** Propriedades de uma linha: as de um <tr>. */
export type TableRowProps = ComponentProps<"tr">;

/** Cabeçalho da tabela (<thead>): a linha com os nomes das colunas. */
export function TableHeader({ className, ...props }: TableHeaderProps) {
  return <thead className={cn("border-mid bg-soft border-b", className)} {...props} />;
}

/** Corpo da tabela (<tbody>): as linhas de dados. */
export function TableBody({ className, ...props }: TableBodyProps) {
  return <tbody className={className} {...props} />;
}

/** Rodapé da tabela (<tfoot>): totais e resumos. */
export function TableFooter({ className, ...props }: TableFooterProps) {
  return (
    <tfoot className={cn("border-mid bg-soft border-t font-semibold", className)} {...props} />
  );
}

/** Uma linha (<tr>). */
export function TableRow({ className, ...props }: TableRowProps) {
  return <tr className={className} {...props} />;
}

export type TableSort = "ascending" | "descending" | "none";

// ícone de cada direção: setas para cima e para baixo; as duas juntas quando
// a coluna pode ser ordenada mas não está
const sortIcons = { ascending: ArrowUp, descending: ArrowDown, none: ArrowUpDown } as const;

export type TableHeadProps = ComponentProps<"th"> & {
  /** Coluna de números: alinha à direita, para unidades e dezenas ficarem uma embaixo da outra. */
  numeric?: boolean | undefined;
  /**
   * Deixa a coluna ordenável. "ascending" e "descending" marcam a coluna que
   * está ordenando a tabela agora; "none", as outras que podem ordenar.
   * Sem `sort`, o cabeçalho é só texto.
   */
  sort?: TableSort | undefined;
  /** Chamado quando a pessoa clica no cabeçalho ordenável. Você troca a ordem. */
  onSort?: (() => void) | undefined;
};

/**
 * Cabeçalho de uma coluna (<th>). Na linha do TableHeader o `scope` já sai
 * "col"; para o cabeçalho de uma linha, use `scope="row"` no lugar de TableCell.
 */
export function TableHead({
  className,
  numeric = false,
  sort,
  onSort,
  scope = "col",
  children,
  ...props
}: TableHeadProps) {
  const sortable = sort !== undefined;
  const isRowHeader = scope === "row";
  return (
    <th
      scope={scope}
      // aria-sort só na coluna que está ordenando: leitores de tela anunciam
      // "ordenada em ordem crescente" ao chegar nela
      aria-sort={sort === "ascending" || sort === "descending" ? sort : undefined}
      className={cn(
        "px-(--table-x) py-(--table-y) align-top",
        isRowHeader
          ? "font-medium text-fg-strong"
          : "text-label-sm font-semibold whitespace-nowrap text-fg-strong",
        numeric && "text-right tabular-nums",
        // a coluna ordenável entrega o espaço ao botão, que ocupa a célula toda
        sortable && "p-0",
        className,
      )}
      {...props}
    >
      {sortable ? (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            "flex min-h-target w-full items-center gap-2 px-(--table-x) py-(--table-y)",
            "text-left font-semibold text-fg-strong",
            "hover:bg-surface-soft active:bg-brand-soft transition-colors duration-fast",
            // o cabeçalho fica dentro de uma caixa que corta a borda: foco por dentro
            "focus-ring-inset",
            numeric && "flex-row-reverse text-right",
          )}
        >
          {children}
          <Icon
            icon={sortIcons[sort]}
            size="sm"
            // a seta da coluna ativa fica na cor de destaque; as outras, discretas.
            // A direção também muda o desenho da seta: não depende só da cor (WCAG 1.4.1)
            className={sort === "none" ? "text-fg-soft" : "text-fg-brand-strong"}
          />
        </button>
      ) : (
        children
      )}
    </th>
  );
}

export type TableCellProps = ComponentProps<"td"> & {
  /** Célula de número: alinhada à direita e com algarismos de mesma largura. */
  numeric?: boolean | undefined;
};

/** Uma célula de dado (<td>). */
export function TableCell({ className, numeric = false, ...props }: TableCellProps) {
  return (
    <td
      className={cn(
        "px-(--table-x) py-(--table-y) align-top",
        numeric && "text-right tabular-nums",
        className,
      )}
      {...props}
    />
  );
}
