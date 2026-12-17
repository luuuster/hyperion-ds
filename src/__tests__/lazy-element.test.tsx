import { act, render, screen } from "@testing-library/react";
import { type ComponentProps, type ReactElement, type ReactNode, Suspense } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { afterEach, describe, expect, it } from "vitest";
import { Avatar } from "../components/avatar.tsx";
import { Button } from "../components/button.tsx";
import { Tooltip } from "../components/tooltip.tsx";

/*
 * PEÇAS "LAZY" VINDAS DO SERVIDOR. Numa página do servidor do Next 16, um
 * elemento que é componente do navegador (o Button, o next/image) pode chegar
 * a um componente do Hyperion como uma peça "lazy" do React: um objeto que
 * ainda vai virar o elemento e que não tem props.
 * - A Dica lia `children.props`, e o prerender parava com "Cannot read
 *   properties of undefined (reading 'aria-label')". O app contornou duas
 *   vezes (2026-12-02 e 2026-12-13).
 * - O Avatar lia o `alt` da foto e, com a peça lazy, ficava com o nome: uma
 *   foto de enfeite (`alt=""`) passava a ser lida pelo leitor de tela, e o
 *   HTML mudava conforme a ordem de carregamento (desde 2026-11-28).
 * Os dois agora esperam o elemento carregar (`useLoadedElement`, do jeito do
 * Slot do Radix) e só então leem as props.
 */

type Chunk = Promise<ReactNode> & { status: string; value?: ReactNode; reason?: unknown };

/**
 * Uma imitação da peça lazy que o React monta ao ler a página do servidor: o
 * `_payload` é uma promessa que anota o próprio estado (`status` e `value`),
 * como as do React, e o `_init` lê o valor pronto ou suspende. A mesma forma
 * do teste do Slot do Radix. O valor só fica pronto depois de um tique, como
 * um pedaço do site ainda carregando.
 */
function flightLazy<P = Record<string, unknown>>(load: () => ReactNode): ReactElement<P> {
  const chunk: Chunk = Object.assign(Promise.resolve().then(load), { status: "pending" });
  chunk.then(
    (value) => {
      chunk.status = "fulfilled";
      chunk.value = value;
    },
    (reason) => {
      chunk.status = "rejected";
      chunk.reason = reason;
    },
  );
  const lazy = {
    $$typeof: Symbol.for("react.lazy"),
    _payload: chunk,
    _init: (c: Chunk) => {
      if (c.status === "fulfilled") return c.value;
      if (c.status === "rejected") throw c.reason;
      throw c;
    },
  };
  // `as` de propósito: pelo tipo, a peça lazy não é um elemento, mas é o que o
  // Next entrega ao componente no lugar dele. É justamente o caso que o teste
  // cobre.
  return lazy as unknown as ReactElement<P>;
}

/**
 * O HTML do prerender (o que o `next build` faz com a página): espera tudo
 * carregar, como o build. Na versão do Node, porque o jsdom não tem o
 * ReadableStream da versão web.
 */
async function serverHtml(ui: ReactElement) {
  const { prelude } = await prerenderToNodeStream(ui);
  let html = "";
  for await (const piece of prelude) html += piece;
  return html;
}

/** Desenha no navegador e espera o pedaço lazy carregar. */
async function renderLoaded(ui: ReactElement) {
  await act(async () => {
    render(<Suspense fallback={null}>{ui}</Suspense>);
  });
}

describe("Dica (Tooltip) com um filho lazy", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("no servidor, desenha sem erro, com o nome e a descrição certos", async () => {
    document.body.innerHTML = await serverHtml(
      <Tooltip content="Atalho: Esc">
        {flightLazy(() => (
          <Button aria-label="Fechar a tela cheia">x</Button>
        ))}
      </Tooltip>,
    );
    expect(screen.getByRole("button", { name: "Fechar a tela cheia" })).toHaveAccessibleDescription(
      "Atalho: Esc",
    );
  });

  it("no servidor, a dica igual ao nome não se repete como descrição", async () => {
    // prova que a Dica leu as props do botão já carregado, e não seguiu às cegas
    document.body.innerHTML = await serverHtml(
      <Tooltip content="Fechar">
        {flightLazy(() => (
          <Button aria-label="Fechar">x</Button>
        ))}
      </Tooltip>,
    );
    expect(screen.getByRole("button", { name: "Fechar" })).not.toHaveAttribute("aria-describedby");
  });

  it("no navegador, depois de carregar, o botão tem o nome e a descrição da dica", async () => {
    await renderLoaded(
      <Tooltip content="Atalho: Ctrl+C">
        {flightLazy(() => (
          <Button aria-label="Copiar">c</Button>
        ))}
      </Tooltip>,
    );
    expect(screen.getByRole("button", { name: "Copiar" })).toHaveAccessibleDescription(
      "Atalho: Ctrl+C",
    );
  });

  it("desembrulha uma peça lazy que traz outra dentro", async () => {
    // a página do servidor pode entregar um pedaço que aponta para outro pedaço
    // ainda carregando; o Radix desembrulha até chegar ao elemento
    await renderLoaded(
      <Tooltip content="Mais opções">
        {flightLazy(() => flightLazy(() => <Button>Menu</Button>))}
      </Tooltip>,
    );
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAccessibleDescription("Mais opções");
  });
});

/** No lugar do next/image (um componente do navegador, o caso real), que o pacote não tem. */
function Photo({ alt, ...props }: ComponentProps<"img"> & { alt: string }) {
  // biome-ignore lint/performance/noImgElement: imita o next/image no teste; nada é carregado de verdade
  return <img alt={alt} {...props} />;
}

describe("Avatar com a foto lazy", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("no servidor, a foto de enfeite (alt vazio) continua fora do leitor de tela", async () => {
    // o nome já está escrito ao lado: as iniciais não podem ser lidas
    document.body.innerHTML = await serverHtml(
      <Avatar name="Ana Souza" image={flightLazy(() => <Photo src="/ana.jpg" alt="" />)} />,
    );
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("no servidor, as iniciais são lidas pelo alt da foto, e não pelo nome", async () => {
    document.body.innerHTML = await serverHtml(
      <Avatar
        name="Thor"
        image={flightLazy(() => <Photo src="/thor.jpg" alt="Thor, caramelo" />)}
      />,
    );
    // só as iniciais: enquanto a foto carrega, a Base UI esconde o <img> do
    // leitor de tela, e as iniciais só ganham esse nome se o alt foi lido
    expect(screen.getByRole("img", { name: "Thor, caramelo" })).toHaveTextContent("T");
    expect(screen.queryByRole("img", { name: "Thor" })).toBeNull();
  });

  it("no navegador, depois de carregar, a foto de enfeite continua fora do leitor de tela", async () => {
    await renderLoaded(
      <Avatar name="Ana Souza" image={flightLazy(() => <Photo src="/ana.jpg" alt="" />)} />,
    );
    expect(screen.queryByRole("img")).toBeNull();
  });
});

// O caminho de sempre (Vite, navegação dentro do site): a foto chega pronta,
// sem peça lazy. A correção mudou como toda foto é lida, então ele tem teste.
describe("Avatar com a foto pronta", () => {
  it("a foto de enfeite (alt vazio) fica fora do leitor de tela", () => {
    render(<Avatar name="Ana Souza" image={<Photo src="/ana.jpg" alt="" />} />);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("as iniciais são lidas pelo alt da foto, e não pelo nome", () => {
    render(<Avatar name="Thor" image={<Photo src="/thor.jpg" alt="Thor, caramelo" />} />);
    expect(screen.getByRole("img", { name: "Thor, caramelo" })).toHaveTextContent("T");
    expect(screen.queryByRole("img", { name: "Thor" })).toBeNull();
  });
});
