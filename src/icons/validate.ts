/**
 * CONFERE UM ÍCONE PRÓPRIO PELAS REGRAS DO LUCIDE
 * Para um ícone desenhado à mão não destoar dos nativos (lucide.dev, "Lucide
 * design language"). O que dá para conferir no arquivo é conferido aqui; o
 * resto (peso visual, equilíbrio, curvas simples) é revisão de quem desenhou,
 * com o checklist da página "Como desenhar um ícone".
 *
 *   1. Grade de 24 × 24 (viewBox="0 0 24 24")
 *   2. Margem de 1 px: nada encosta na borda (confere círculos, retângulos e linhas)
 *   3. Traço de 2 px, centralizado
 *   4 e 5. Junções e pontas redondas
 *   Só traço, sem preenchimento; cor pelo currentColor
 */
export type IconNode = [tag: string, attrs: Record<string, string>][];
export type IconCheck = { ok: boolean; problems: string[]; node: IconNode };

const SHAPES = new Set(["path", "circle", "rect", "line", "polyline", "polygon", "ellipse"]);

// atributos com aspas duplas ou simples (o Figma e outros editores usam as
// duas). O nome pode ter números: x1, y1, x2 e y2 das linhas. Um Map, e não
// um objeto: um atributo chamado "constructor" ou "__proto__" não se mistura
// com o que todo objeto já tem.
const attrsOf = (text: string): Map<string, string> =>
  new Map(
    [...text.matchAll(/([a-zA-Z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(([, k, dq, sq]) => [
      k ?? "",
      dq ?? sq ?? "",
    ]),
  );

export function checkIconSvg(svg: string): IconCheck {
  const problems: string[] = [];
  const root = svg.match(/<svg\b([^>]*)>/);
  if (!root) return { ok: false, problems: ["não é um SVG"], node: [] };
  const rootAttrs = attrsOf(root[1] ?? "");

  const viewBox = rootAttrs.get("viewBox");
  if (viewBox?.trim() !== "0 0 24 24")
    problems.push(`grade precisa ser 24 × 24 (viewBox="0 0 24 24"), veio "${viewBox ?? "nenhum"}"`);
  if ((rootAttrs.get("fill") ?? "none") !== "none")
    problems.push('o SVG não pode ter preenchimento (fill="none")');
  const stroke = rootAttrs.get("stroke-width") ?? "2";
  if (stroke !== "2") problems.push(`traço precisa ter 2 px (stroke-width="2"), veio ${stroke}`);
  if ((rootAttrs.get("stroke-linecap") ?? "round") !== "round")
    problems.push('pontas precisam ser redondas (stroke-linecap="round")');
  if ((rootAttrs.get("stroke-linejoin") ?? "round") !== "round")
    problems.push('junções precisam ser redondas (stroke-linejoin="round")');

  const node: IconNode = [];
  const body = svg.slice((root.index ?? 0) + root[0].length).replace(/<\/svg>[\s\S]*$/, "");
  // a etiqueta pode ter maiúscula (clipPath, linearGradient): sem isso ela nem
  // era lida, e um desenho com recorte ou gradiente passava (relatório de
  // 2026-11-30, item 74)
  for (const [, tag = "", rest = ""] of body.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*?)\/?>/g)) {
    if (tag === "title" || tag === "desc") continue;
    // o grupo não desenha, mas o que ele declara vale para tudo dentro dele
    if (tag === "g") {
      const g = attrsOf(rest);
      const fill = g.get("fill");
      if (fill && fill !== "none")
        problems.push(`<g> tem preenchimento (fill="${fill}"): use só traço`);
      const width = g.get("stroke-width");
      if (width && width !== "2") problems.push("<g> muda a espessura do traço");
      if (g.get("transform"))
        problems.push("<g> usa transform: aplique a transformação no desenho antes de exportar");
      if ((g.get("stroke-linecap") ?? "round") !== "round")
        problems.push('<g> muda as pontas: precisam ser redondas (stroke-linecap="round")');
      if ((g.get("stroke-linejoin") ?? "round") !== "round")
        problems.push('<g> muda as junções: precisam ser redondas (stroke-linejoin="round")');
      continue;
    }
    if (!SHAPES.has(tag)) {
      problems.push(
        `<${tag}> não é permitido: use só path, circle, rect, line, polyline, polygon ou ellipse`,
      );
      continue;
    }
    const a = attrsOf(rest);
    const fill = a.get("fill");
    if (fill && fill !== "none")
      problems.push(`<${tag}> tem preenchimento (fill="${fill}"): use só traço`);
    const width = a.get("stroke-width");
    if (width && width !== "2") problems.push(`<${tag}> muda a espessura do traço`);
    if (a.get("transform"))
      problems.push(`<${tag}> usa transform: aplique a transformação no desenho antes de exportar`);
    // margem de 1 px (o traço tem 1 px para cada lado do caminho). Cada medida
    // é lida pelo nome; sem o atributo, vale 0, como no SVG. Medida com unidade
    // ("1px") não é um número da grade e também é recusada.
    const num = (key: string) => {
      const value = a.get(key);
      return value === undefined ? 0 : Number(value);
    };
    const out = (v: number) => v < 2 - 1e-6 || v > 22 + 1e-6;
    const margin = (values: number[], edges: () => number[]) => {
      if (values.some((v) => Number.isNaN(v)))
        problems.push(`<${tag}> tem medida que não é um número simples (use só números, sem px)`);
      else if (edges().some(out)) problems.push(`<${tag}> passa da margem de 1 px`);
    };
    if (tag === "circle" || tag === "ellipse") {
      const cx = num("cx");
      const cy = num("cy");
      const rx = num(tag === "circle" ? "r" : "rx");
      const ry = num(tag === "circle" ? "r" : "ry");
      margin([cx, cy, rx, ry], () => [cx - rx, cx + rx, cy - ry, cy + ry]);
    } else if (tag === "rect") {
      const [x, y, w, h] = [num("x"), num("y"), num("width"), num("height")];
      margin([x, y, w, h], () => [x, x + w, y, y + h]);
    } else if (tag === "line") {
      const points = [num("x1"), num("y1"), num("x2"), num("y2")];
      margin(points, () => points);
    }
    const clean = Object.fromEntries(
      [...a].filter(
        ([k]) =>
          ![
            "stroke",
            "stroke-width",
            "stroke-linecap",
            "stroke-linejoin",
            "fill",
            "class",
            "style",
          ].includes(k),
      ),
    );
    node.push([tag, clean]);
  }
  if (!node.length) problems.push("o SVG não tem nenhum desenho");
  return { ok: problems.length === 0, problems, node };
}
