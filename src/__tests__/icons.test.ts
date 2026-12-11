import { describe, expect, it } from "vitest";
import { checkIconSvg } from "../icons/validate";

const ok = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></svg>`;

describe("ícone próprio pelas regras do Lucide", () => {
  it("aceita um desenho na grade de 24, só traço de 2 px e pontas redondas", () => {
    const check = checkIconSvg(ok);
    expect(check.problems).toEqual([]);
    expect(check.node).toEqual([
      ["circle", { cx: "12", cy: "12", r: "9" }],
      ["path", { d: "M8 12h8" }],
    ]);
  });

  it("recusa grade errada, traço grosso, preenchimento e desenho na borda", () => {
    const bad = `<svg viewBox="0 0 32 32" stroke-width="3" stroke-linecap="square"><rect x="0" y="0" width="24" height="24" fill="black"/></svg>`;
    const check = checkIconSvg(bad);
    expect(check.ok).toBe(false);
    expect(check.problems.join(" ")).toMatch(/24 × 24/);
    expect(check.problems.join(" ")).toMatch(/2 px/);
    expect(check.problems.join(" ")).toMatch(/redondas/);
    expect(check.problems.join(" ")).toMatch(/preenchimento/);
    expect(check.problems.join(" ")).toMatch(/margem/);
  });

  // Casos que passavam errado antes da vistoria de 2026-11-27: a medida que
  // faltava fazia as outras serem lidas na posição errada
  const svg = (body: string) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

  it("lê cada medida pelo nome: sem x e y, o retângulo começa no canto (0, 0)", () => {
    expect(checkIconSvg(svg('<rect width="20" height="20"/>')).problems.join(" ")).toMatch(
      /margem/,
    );
  });

  // relatório de 2026-11-30, item 74: o <g> era pulado inteiro e etiqueta com
  // maiúscula nem era lida
  it("confere o que o grupo declara: preenchimento, traço e transform", () => {
    const problems = checkIconSvg(
      svg('<g fill="black" stroke-width="3" transform="scale(2)"><path d="M8 12h8"/></g>'),
    ).problems.join(" ");
    expect(problems).toMatch(/<g> tem preenchimento/);
    expect(problems).toMatch(/<g> muda a espessura/);
    expect(problems).toMatch(/<g> usa transform/);
  });

  it("recusa etiqueta com maiúscula que não é desenho, como clipPath", () => {
    const check = checkIconSvg(
      svg(
        '<clipPath id="c"><rect x="2" y="2" width="20" height="20"/></clipPath><path d="M8 12h8"/>',
      ),
    );
    expect(check.problems.join(" ")).toMatch(/<clipPath> não é permitido/);
  });

  it("um grupo limpo continua valendo", () => {
    expect(checkIconSvg(svg('<g><path d="M8 12h8"/></g>')).problems).toEqual([]);
  });

  it("círculo sem centro fica no canto (0, 0), como no SVG", () => {
    expect(checkIconSvg(svg('<circle r="3"/>')).problems.join(" ")).toMatch(/margem/);
    expect(checkIconSvg(svg('<circle cy="12" r="3"/>')).problems.join(" ")).toMatch(/margem/);
  });

  it("recusa medida com unidade", () => {
    expect(
      checkIconSvg(svg('<rect x="1px" y="4" width="16" height="16"/>')).problems.join(" "),
    ).toMatch(/número simples/);
  });

  it("aceita atributos com aspas simples e lê os valores", () => {
    const check = checkIconSvg(svg("<circle cx='12' cy='12' r='9'/>"));
    expect(check.problems).toEqual([]);
    expect(check.node).toEqual([["circle", { cx: "12", cy: "12", r: "9" }]]);
  });

  it("confere a margem das linhas", () => {
    expect(checkIconSvg(svg('<line x1="1" y1="12" x2="12" y2="12"/>')).problems.join(" ")).toMatch(
      /margem/,
    );
    const line = checkIconSvg(svg('<line x1="4" y1="12" x2="20" y2="12"/>'));
    expect(line.problems).toEqual([]);
    // as coordenadas chegam ao ícone (antes, os nomes com número se perdiam)
    expect(line.node).toEqual([["line", { x1: "4", y1: "12", x2: "20", y2: "12" }]]);
  });

  it("recusa o que não é SVG e o SVG sem desenho", () => {
    expect(checkIconSvg("<div></div>").problems).toEqual(["não é um SVG"]);
    expect(checkIconSvg(svg("")).problems.join(" ")).toMatch(/nenhum desenho/);
  });

  it("recusa peça que não é forma, transform e traço mudado numa peça", () => {
    const text = checkIconSvg(svg('<text x="4" y="12">A</text>'));
    expect(text.problems.join(" ")).toMatch(/<text> não é permitido/);
    const moved = checkIconSvg(svg('<path d="M8 12h8" transform="rotate(45)"/>'));
    expect(moved.problems.join(" ")).toMatch(/transform/);
    const thick = checkIconSvg(svg('<path d="M8 12h8" stroke-width="3"/>'));
    expect(thick.problems.join(" ")).toMatch(/espessura/);
  });

  it("confere a margem de 1 px nos círculos", () => {
    expect(checkIconSvg(svg('<circle cx="12" cy="12" r="10"/>')).ok).toBe(true);
    expect(checkIconSvg(svg('<circle cx="12" cy="12" r="11"/>')).problems.join(" ")).toMatch(
      /<circle> passa da margem/,
    );
  });

  it("guarda o desenho sem os atributos de traço e de cor (o Icon põe os dele)", () => {
    const check = checkIconSvg(svg('<path d="M8 12h8" stroke="red" fill="none" class="x"/>'));
    expect(check.node).toEqual([["path", { d: "M8 12h8" }]]);
  });
});
