import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Rating } from "../components/rating";

describe("Rating", () => {
  it("é uma imagem com o nome da nota, e as estrelas são desenho", () => {
    render(<Rating value={5} label="Nota 5 de 5" className="extra" />);
    const rating = screen.getByRole("img", { name: "Nota 5 de 5" });
    expect(rating).toHaveClass("extra");
    // as estrelas (svg) não aparecem para o leitor de tela: só o nome
    for (const star of rating.querySelectorAll("svg"))
      expect(star).toHaveAttribute("aria-hidden", "true");
  });

  it("pinta as estrelas da nota e deixa o resto vazio", () => {
    render(<Rating value={3} label="Nota 3 de 5" />);
    const stars = screen.getByRole("img").querySelectorAll("svg");
    expect(stars).toHaveLength(5);
    const filled = [...stars].filter((star) => star.classList.contains("fill-rating-star"));
    expect(filled).toHaveLength(3);
    // a cheia tem miolo e contorno dourados; a vazia, só o contorno
    expect(stars[0]).toHaveClass("fill-rating-star", "text-rating-star-edge");
    expect(stars[3]).toHaveClass("text-rating-star-empty");
    expect(stars[3]).not.toHaveClass("fill-rating-star");
  });

  it("nota fora da faixa vira o limite mais perto", () => {
    render(<Rating value={9} max={5} label="Nota 5 de 5" />);
    const filled = [...screen.getByRole("img").querySelectorAll("svg")].filter((star) =>
      star.classList.contains("fill-rating-star"),
    );
    expect(filled).toHaveLength(5);
  });
});
