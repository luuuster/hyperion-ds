# Hyperion

Componentes prontos para projetos React com Tailwind CSS. Eles nasceram para o
portfolio de Franklin Alves e servem para qualquer projeto.

[![Versão no npm](https://img.shields.io/npm/v/hyperion-ds?label=npm&color=552fca)](https://www.npmjs.com/package/hyperion-ds)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-552fca)](./LICENSE)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2-AA-552fca)](./A11Y.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/luuuster/hyperion-ds/main/media/marcas-dark-pt.png">
  <img alt="O mesmo cartão de cadastro quatro vezes, com campo de e-mail, interruptor, botões, aviso de sucesso e barra de progresso. A marca muda em cada cópia, com Portfolio em violeta, Viagens em magenta, Pet em coral e Finanças em verde." src="https://raw.githubusercontent.com/luuuster/hyperion-ds/main/media/marcas-light-pt.png">
</picture>

O mesmo cartão nas quatro marcas que vêm prontas. Os componentes usam o papel
da cor, como "a cor do botão principal", e nunca a cor em si. Por isso a mesma
base troca de marca sem que nenhum componente precise ser refeito.

**[Veja a documentação](https://franklindesigner.com/pt/design-system)**, com
cada componente funcionando e o código ao lado.

_English version: [README.en.md](./README.en.md)._

## O que vem dentro

- **60 componentes**, de botão e campo de formulário a janela, menu, abas e
  calendário.
- **4 marcas prontas**, Portfolio, Viagens, Pet e Finanças, cada uma com modo
  claro e escuro.
- **A sua marca**, montada a partir de até três cores na página
  [Crie sua marca](https://franklindesigner.com/pt/design-system/tokens/create-brand).
- **Acessibilidade conferida**, com tudo no nível AA da WCAG 2.2, a norma
  internacional de acessibilidade na web. No texto, a meta é o AAA, o nível
  mais alto da norma, e o contraste de cada cor é medido a cada mudança.
- **Movimento opcional**, com entradas ao rolar a página e rolagem suave, que
  param para quem pediu menos movimento no sistema.
- **Variáveis do Figma**, com as cores e medidas do sistema para importar,
  na pasta `figma/`. O passo a passo está no [figma/LEIAME.md](./figma/LEIAME.md),
  e a importação ainda não foi testada num arquivo do Figma de verdade.

## Comece em três passos

Funciona em qualquer projeto com React 19 e Tailwind CSS 4 (a partir da
4.1), como um app novo do Next.js criado com o Tailwind. Um app novo do Vite
vem sem o Tailwind, então instale antes, como mostra o assunto "No Vite", no
Guia completo.

**1. Instale o Hyperion.** No terminal, dentro da pasta do projeto, rode o
comando abaixo. Ele instala também o `lucide-react`, de onde vêm os ícones.

```
npm install hyperion-ds lucide-react
```

**2. Ligue os estilos.** Num projeto novo, troque todo o conteúdo do arquivo
de CSS principal (no Next.js, o `app/globals.css`) por estas três linhas,
nesta ordem. Num projeto que já tem estilos, ponha só as duas linhas do
Hyperion, logo depois do `@import "tailwindcss";`. A terceira linha é a marca
Portfolio, que vale quando você não escolhe outra.

```css
@import "tailwindcss";
@import "hyperion-ds/styles.css";
@import "hyperion-ds/themes/portfolio.css";
```

**3. Use os componentes.** Importe pelo nome e ponha na página. Num projeto
novo do Next, troque o `app/page.tsx` inteiro por isto:

```tsx
import { Button } from "hyperion-ds";

export default function Home() {
  return <Button>Começar</Button>;
}
```

Rode `npm run dev` e abra o endereço que aparece no terminal (no Next,
http://localhost:3000). O botão aparece com a cor da marca. Se ele aparecer
sem cor, confira o passo 2. A linha do Tailwind precisa vir antes das outras
duas.

As fontes, o modo escuro e o passo a passo do Vite ficam no guia completo,
logo abaixo, e na página
[Instalação](https://franklindesigner.com/pt/design-system/start/installation)
da documentação.

## Acessibilidade

Os componentes já cuidam do teclado, do foco visível, do contraste e do que o
leitor de tela anuncia. O leitor de tela é o programa que lê a tela em voz
alta para quem não enxerga. O que continua com quem monta a tela está no
[A11Y.md](./A11Y.md), com uma lista para conferir antes de entregar.

**Os nomes que o leitor de tela lê.** Um controle sem texto na tela, como o
botão de fechar uma janela, precisa de um nome. O Hyperion não escolhe esse
texto por você, porque ele precisa estar no idioma do site. Estes são os
nomes obrigatórios que mais aparecem:

| Componente            | O que passar                        | Exemplo                                              |
| --------------------- | ----------------------------------- | ---------------------------------------------------- |
| `ToastProvider`       | `closeLabel` e `regionLabel`        | `closeLabel="Fechar aviso" regionLabel="Avisos"`     |
| `DialogContent`       | `title` e `closeLabel`              | `title="Excluir a conta?" closeLabel="Fechar"`       |
| `InfoTip`             | `label`                             | `label="Por que pedimos o CPF?"`                     |
| `TabsList`            | `aria-label` (ou `aria-labelledby`) | `aria-label="Seções do perfil"`                      |
| `Autocomplete`        | `emptyText`                         | `emptyText="Nada encontrado."`                       |
| `Stepper`             | `label` e `completeLabel`           | `label="Etapas do pedido" completeLabel="concluído"` |
| `Button` só com ícone | `aria-label`                        | `aria-label="Copiar o link"`                         |

Outros componentes também pedem nomes, como o `DrawerContent`, o `Calendar`,
o `Header` e o `PasswordField`, e a página de cada um, na documentação,
mostra quais. O TypeScript (o JavaScript com tipos, que confere o código
enquanto você escreve) avisa quando falta um nome, menos no botão só com
ícone. Ali, quem confere é você.

**O botão que abre um menu ou uma janela.** O `MenuTrigger`, o
`DialogTrigger` e o `DrawerTrigger` já são botões, mas sem o desenho do
Hyperion. Passe o `Button` pelo `render`, e o texto fica dentro:

```tsx
<MenuTrigger render={<Button variant="secondary" />}>Opções</MenuTrigger>
<DialogTrigger render={<Button />}>Excluir conta</DialogTrigger>
```

Sem o `render`, o botão funciona, mas aparece cru, sem cor, sem borda e sem
os 44 px de toque.

<details>
<summary><strong>Mais três cuidados, com o botão só com ícone, o "Pular para o conteúdo" e o modo de um trecho</strong></summary>

**O botão só com ícone.** O `Tooltip` em volta do botão não dá nome a ele (no
celular, a dica nem aparece). O botão continua precisando do `aria-label`:

```tsx
import { Button, Icon, Tooltip } from "hyperion-ds";

export function CopiarLink() {
  return (
    <Tooltip content="Copiar o link">
      <Button iconOnly variant="ghost" aria-label="Copiar o link">
        <Icon name="copy" />
      </Button>
    </Tooltip>
  );
}
```

**O link "Pular para o conteúdo".** Quem navega pelo teclado passa pelo menu
inteiro a cada página. O `SkipLink`, posto logo no começo do `body`, é o
primeiro item do Tab e leva direto ao conteúdo principal. Ele só aparece
quando recebe o foco. No `app/layout.tsx`, importe o `SkipLink`, ponha ele
como a primeira coisa dentro do `<body>` e dê ao conteúdo principal o `id`
para onde o link aponta:

<!-- biome-ignore format: pedaço do return do layout, sem ponto e vírgula -->

```tsx
import { SkipLink } from "hyperion-ds";

<body>
  <SkipLink href="#conteudo">Pular para o conteúdo</SkipLink>
  {/* o cabeçalho e o menu que você já tem */}
  <main id="conteudo">{children}</main>
</body>
```

Se o `<main>` fica na página (`app/page.tsx`), como num projeto novo do
Next, o `id="conteudo"` vai nele, e o layout não ganha outro `<main>`.

**O tema e o modo andam juntos.** O contraste de cada marca foi medido para o
par `data-theme` e `data-mode`. Um trecho com modo próprio leva os dois
atributos. Só com o `data-mode`, as cores da marca continuam as do modo de
fora, e o texto pode ficar sem o contraste certo.

</details>

## Guia completo

Para ir além dos três passos, clique num assunto para abrir.

<details>
<summary><strong>O que o seu projeto precisa ter</strong></summary>

Node.js 20 ou mais novo, React 19 e Tailwind CSS 4 (a partir da 4.1). Funciona com Next.js,
Vite ou qualquer projeto React com Tailwind. O pacote vem pronto, com o
JavaScript e os tipos do TypeScript, e um projeto novo não precisa mudar nada
no compilador. Quem vem da 0.4 pode tirar o `transpilePackages` do Next e o
`allowImportingTsExtensions` do `tsconfig.json`, que não são mais
necessários desde a 0.5.0.

O pacote vem apenas em ESM, o formato de módulo do JavaScript que usa `import` e
`export`. Não há uma cópia no formato antigo, o do `require`. Seu app não
precisa de `"type": "module"` no `package.json`, porque quem lê o pacote é o
Next ou o Vite, e os dois entendem ESM.

No `tsconfig.json`, o `moduleResolution` (a regra que o TypeScript usa para
achar um pacote) precisa ser `"bundler"` ou `"nodenext"`. Os projetos novos
de Next e de Vite já vêm com `"bundler"`. Num projeto mais antigo:

- com `"node"` (ou `"node10"`), o TypeScript 5 não acha os tipos e mostra
  `Cannot find module 'hyperion-ds' or its corresponding type declarations`
  (erro TS2307), e o TypeScript 7 nem aceita mais essa opção (erro TS5108);
- com `"node16"`, num app sem `"type": "module"`, ele mostra o erro TS1479,
  que diz que o arquivo é CommonJS (o formato do `require`) e não pode
  importar um módulo ECMAScript.

Nos dois casos, troque por `"bundler"` (num projeto com Next ou Vite) ou por
`"nodenext"`.

</details>

<details>
<summary><strong>Escolher a marca e o modo escuro</strong></summary>

Importe só as marcas que for usar, uma linha para cada, depois das duas
primeiras linhas do passo 2. As marcas prontas são `themes/portfolio.css`,
`viagens.css`, `pet.css` e `financas.css`. O antigo `themes/projects.css`, com as três últimas
juntas, ainda funciona, mas sai na 1.0. Com a sua marca, troque as linhas de
tema pelo CSS que o gerador "Crie sua marca" monta (por exemplo,
`@import "./minha-marca.css";`).

O tema e o modo ficam na tag `html`, no `app/layout.tsx`. Sem nada, o modo é
o claro e o tema é o `portfolio`. As outras marcas prontas são `viagens`,
`pet` e `financas`. Com a sua marca, use o id que o gerador mostra. Um trecho
pode ter outra marca ou outro modo, e um trecho com modo próprio leva também
o `data-theme`:

<!-- biome-ignore format: pedaço do return do layout, sem ponto e vírgula -->

```tsx
import { TextWrap } from "hyperion-ds";

// no app/layout.tsx que já existe, acrescente data-theme e data-mode na
// tag html e o TextWrap no body, e troque o lang="en" que o Next cria
// pelo idioma do site; o resto continua como o Next criou
<html
  lang="pt-BR"
  data-theme="portfolio"
  data-mode="light"
  className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
>
  <body className="min-h-full flex flex-col">
    <TextWrap />
    {children}
  </body>
</html>
```

O `<TextWrap />` é opcional. Ele evita que um parágrafo termine com uma ou
duas palavras soltas.

**Modo escuro que a pessoa escolhe.** Para o botão de modo (`ModeToggle`)
lembrar a escolha e a página não piscar no claro antes de virar escura, ponha
o `modeScript` no `<head>` e o `suppressHydrationWarning` na tag `html`. O
script troca o `data-mode` antes do React:

<!-- biome-ignore format: pedaço do return do layout, sem ponto e vírgula -->

```tsx
import { ModeToggle, modeScript } from "hyperion-ds";

<html lang="pt-BR" data-theme="portfolio" data-mode="light" suppressHydrationWarning>
  <head>
    <script dangerouslySetInnerHTML={{ __html: modeScript }} />
  </head>
  <body>
    <ModeToggle label="Modo escuro" />
    {children}
  </body>
</html>
```

A escolha fica no navegador com a chave `hyperion-mode` (`modeStorageKey`).
Sem escolha guardada, vale o modo do sistema. `preferredMode()` diz qual modo
vale agora.

</details>

<details>
<summary><strong>Ligar as fontes</strong></summary>

O Hyperion não carrega fontes sozinho. Aponte os tokens de fonte (as
variáveis do CSS que guardam a fonte de cada papel) para as fontes que o app
já carrega (no Next, com `next/font`). No fim do `app/globals.css`:

```css
:root {
  --ds-font-display: var(--font-geist-sans), sans-serif;
  --ds-font-body: var(--font-geist-sans), sans-serif;
  --ds-font-mono: var(--font-geist-mono), monospace;
}
```

Se a sua marca saiu do "Crie sua marca" com fontes escolhidas, deixe aqui só
a linha `--ds-font-mono`. As outras duas passariam por cima das fontes da
marca.

O tema `pet` tem fontes próprias, a Poppins nos títulos e a Figtree no texto.
Vai usar esse tema? Carregue as duas também. No Next, o `next/font` cria as
variáveis `--font-pet-display` e `--font-pet-body`, que o tema procura. A
Poppins pede a lista de pesos, porque não é uma fonte variável (aquela que
traz todos os pesos num arquivo só). Sem elas, o tema cai na fonte do
sistema.

```tsx
// app/layout.tsx
import { Figtree, Poppins } from "next/font/google";

const petDisplay = Poppins({
  variable: "--font-pet-display",
  weight: ["600", "700"],
  subsets: ["latin"],
});
const petBody = Figtree({ variable: "--font-pet-body", subsets: ["latin"] });
// na tag html, junto das variáveis que já estão no className:
// className={`${petDisplay.variable} ${petBody.variable}`}
```

Num trecho com `data-theme="pet"`, as fontes do pet passam por cima das do
`:root` acima. Com o `data-theme="pet"` na tag `html`, acontece o contrário.
O seu `:root` e o tema pet têm a mesma força no CSS, e vale o que vem por
último, que é o seu `:root`. Nesse caso, deixe no `:root` só a linha
`--ds-font-mono`. Se o site troca de tema, escreva as outras duas linhas em
`:root:not([data-theme="pet"])`.

</details>

<details>
<summary><strong>Movimento</strong></summary>

O módulo de movimento (`hyperion-ds/motion`) faz as entradas ao rolar, a
rolagem suave e os efeitos de cursor, e traz a conta do impulso de um
arrasto (`createVelocityTracker` e `projectMomentum`). Ele usa o GSAP e o
Lenis, que você
instala à parte:

```
npm install gsap @gsap/react lenis
```

Ponha o `<Motion />` uma vez, no fim de cada página, e use as classes
`motion-*` nos blocos (`motion-reveal`, `motion-stagger`, `motion-text`…).
Tudo respeita o "reduzir movimento" do sistema, e sem JavaScript tudo aparece
pronto:

```tsx
import { Motion } from "hyperion-ds/motion";

<section className="motion-reveal">…</section>
<Motion />
```

</details>

<details>
<summary><strong>Textos em português</strong></summary>

Alguns componentes escrevem textos sozinhos (números, tamanhos de arquivo,
meses, nomes para o leitor de tela) e saem em inglês quando você não diz o
idioma. Para o português do Brasil, passe o `locale`:

- `locale="pt-BR"`, um texto, no `ColorField`, no `Progress` e no
  `FileUpload`. No `NumberField` ele é obrigatório. O `ColorField` traz só
  português e inglês, e qualquer outro valor sai em inglês. Para outro idioma, passe os textos dele em `texts` (o
  tipo é `ColorFieldTexts`).
- `locale={ptBR}`, um objeto que vem de `hyperion-ds/locale`, no `Calendar`.
  No Next, esse `Calendar` fica num arquivo com `"use client"` na primeira
  linha, a marca de um arquivo que também roda no navegador. O `ptBR` leva funções, e uma página de servidor não passa funções
  para um componente do navegador (o build para com "Functions cannot be
  passed directly to Client Components").

Um arquivo pronto, `app/formulario.tsx`. Na página, importe com
`import { Formulario } from "./formulario";` e use `<Formulario />`:

```tsx
"use client";

import { Calendar, ColorField, NumberField } from "hyperion-ds";
import { ptBR } from "hyperion-ds/locale";
import { useState } from "react";

export function Formulario() {
  const [dia, setDia] = useState<Date>();
  return (
    <form className="space-y-6">
      <ColorField label="Cor da marca" locale="pt-BR" />
      <NumberField
        label="Pessoas"
        min={1}
        max={10}
        defaultValue={2}
        locale="pt-BR"
        decrementLabel="Menos uma pessoa"
        incrementLabel="Mais uma pessoa"
        roleDescription="campo de número"
      />
      <Calendar
        label="Dia da visita"
        navLabel="Trocar o mês da visita"
        locale={ptBR}
        selected={dia}
        onSelect={setDia}
      />
    </form>
  );
}
```

O `useState` deixa o dia escolhido à mão para o resto da tela. Num formulário
que só envia a data, o `Calendar` guarda o dia sozinho, como os outros
campos. Troque o `selected` e o `onSelect` por um `name`, e a data vai no
envio no formato 2026-12-24.

O padrão é inglês de propósito, e fixo. Assim o servidor e o navegador
escrevem o mesmo texto, seja qual for o idioma do navegador.

O `Calendar` desenha o mês só no navegador, porque o mês depende da data de
hoje. O HTML que vem do servidor traz o nome do calendário e um espaço do
tamanho do mês, então não precisa de `<Suspense>` em volta dele, nem com o
Cache Components do Next 16. O Cache Components é uma opção do Next 16
(`cacheComponents: true` no `next.config.ts`) que monta a página antes, no
build, e pede um `<Suspense>` em volta do que muda a cada visita, como a data
de hoje. Isso vale para o `Calendar`, não para o seu código. Se ele também lê
a data de hoje (como em `disabled={{ before: new Date() }}`), leia a data num
`useEffect`, que só roda no navegador, ou deixe o `<Suspense>` em volta. No
`Formulario` acima, o `useEffect` pede duas linhas logo depois do `useState`
do dia, e o `disabled` no `Calendar`:

```tsx
// no import do react, traga também o useEffect:
// import { useEffect, useState } from "react";
const [hoje, setHoje] = useState<Date>();
useEffect(() => setHoje(new Date()), []);

// no Calendar, junto das outras propriedades:
disabled={hoje ? { before: hoje } : undefined}
```

Enquanto o `hoje` está vazio, nenhum dia fica desativado. O `useEffect`
preenche a data logo depois que a página aparece no navegador.

</details>

<details>
<summary><strong>Baixar um componente só quando ele aparece</strong></summary>

Isso se chama lazy loading (carregar sob demanda). O navegador só baixa o
código de uma parte da página na hora em que ela vai aparecer, como um menu
que surge depois de um clique. No Next, isso é feito com o `next/dynamic`.

Importe do arquivo do componente, como `hyperion-ds/components/menu`. O
caminho usa o nome do arquivo em `src/components`, e um arquivo pode trazer
vários componentes. `TextField`, `Checkbox` e `Switch` vêm de
`hyperion-ds/components/field`, e `Heading` e `Text`, de
`hyperion-ds/components/typography`.

Esses arquivos entregam cada componente pelo nome (`Menu`, `MenuTrigger`,
`MenuContent`, `MenuItem`) e não têm `export default`. O `export default` é a
exportação principal de um arquivo, a que se importa sem chaves, e é ela que
o `next/dynamic` procura. Por isso o
`dynamic(() => import("hyperion-ds/components/menu"))` direto não funciona.
Use três arquivos seus, todos com `"use client"` no topo. O `"use client"`
diz ao Next que o arquivo também roda no navegador, onde existem o clique e o
estado. No primeiro, monte o menu:

```tsx
// app/menu-dinamico.tsx
"use client";

import { Button } from "hyperion-ds/components/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "hyperion-ds/components/menu";

export function MenuDinamico() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="secondary" />}>Opções</MenuTrigger>
      <MenuContent>
        <MenuItem>Editar</MenuItem>
        <MenuItem>Duplicar</MenuItem>
      </MenuContent>
    </Menu>
  );
}
```

No segundo, carregue o primeiro pelo nome do componente. O guia de lazy
loading do Next avisa que, numa página do servidor, o `dynamic()` não separa
o código sozinho. Por isso ele fica num arquivo com `"use client"`:

```tsx
// app/menu-sob-demanda.tsx
"use client";

import dynamic from "next/dynamic";

export const MenuSobDemanda = dynamic(() => import("./menu-dinamico").then((m) => m.MenuDinamico));
```

No terceiro, o botão que pede o menu. O `useState` guarda se ele já foi
pedido, e o `MenuSobDemanda` só entra na tela depois do clique:

```tsx
// app/mais-acoes.tsx
"use client";

import { Button } from "hyperion-ds/components/button";
import { useState } from "react";
import { MenuSobDemanda } from "./menu-sob-demanda";

export function MaisAcoes() {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="flex gap-2">
      <Button variant="ghost" onClick={() => setAberto(true)}>
        Mais ações
      </Button>
      {aberto && <MenuSobDemanda />}
    </div>
  );
}
```

Na página, importe o terceiro arquivo e use o `MaisAcoes` onde ele aparece. A
página continua sem `"use client"`:

```tsx
// app/page.tsx
import { MaisAcoes } from "./mais-acoes";

export default function Page() {
  return (
    <main>
      <MaisAcoes />
    </main>
  );
}
```

O código do menu vem num arquivo à parte, e o navegador só baixa esse arquivo
depois do clique em "Mais ações". Um `MenuSobDemanda` que aparece assim que a
página abre, sem o `aberto &&` na frente, é baixado junto com a página.

</details>

<details>
<summary><strong>No Vite</strong></summary>

1. Crie o projeto e instale o Tailwind com o plugin para o Vite:

   ```
   npm create vite@latest hyperion-app -- --template react-ts
   cd hyperion-app
   npm install tailwindcss @tailwindcss/vite
   ```

2. Ligue o plugin no `vite.config.ts`:

   ```ts
   import tailwindcss from "@tailwindcss/vite";
   import react from "@vitejs/plugin-react";
   import { defineConfig } from "vite";

   export default defineConfig({
     plugins: [react(), tailwindcss()],
   });
   ```

3. Siga os três passos do começo com três trocas. O CSS vai no
   `src/index.css`, o `data-theme` e o `data-mode` vão na tag `html` do
   `index.html` (veja "Escolher a marca e o modo escuro"), e os componentes vão no `App.tsx`. Na mesma tag `html`,
   troque o `lang="en"` que o Vite cria pelo idioma do site
   (`lang="pt-BR"`). É ele que diz ao leitor de tela em que língua ler.

   Vai usar o modo escuro que a pessoa escolhe (`ModeToggle`)? No Vite, o
   `<head>` fica no `index.html`, que é HTML puro. Cole este `<script>` nele,
   antes de qualquer outro script. É o mesmo texto do `modeScript`:

   ```html
   <script>(function(){var d=document.documentElement,m,o;try{m=localStorage.getItem("hyperion-mode");if(m!=="light"&&m!=="dark"){o=localStorage.getItem("mode");if(o==="light"||o==="dark")m=o}}catch(e){}if(m!=="light"&&m!=="dark"){m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.setAttribute("data-mode",m)})()</script>
   ```

   O `suppressHydrationWarning` do exemplo do Next não é preciso aqui, porque
   o Vite não escreve a página no servidor.

4. Fontes. No Vite não há `next/font`. Carregue a fonte por um `<link>` do
   Google Fonts no `index.html` (ou pelo Fontsource, no `main.tsx`) e ponha
   o nome dela nos tokens, no fim do `src/index.css`:

   ```css
   :root {
     --ds-font-display: "Inter", sans-serif;
     --ds-font-body: "Inter", sans-serif;
     --ds-font-mono: "JetBrains Mono", monospace;
   }
   ```

   Com o tema `pet`, carregue também a Poppins (pesos 600 e 700) e a Figtree
   pelo Google Fonts. O tema já procura as duas por esses nomes. O cuidado
   com o `data-theme="pet"` na tag `html` é o mesmo de "Ligar as fontes".

</details>

<details>
<summary><strong>Instalar por um arquivo</strong></summary>

O mesmo pacote também vem num arquivo, o `hyperion-ds-0.11.1.tgz`, que é o
pacote inteiro compactado num arquivo só
(<https://franklindesigner.com/downloads/hyperion-ds-0.11.1.tgz>). Ponha o
arquivo na pasta do projeto e rode:

```
npm install ./hyperion-ds-0.11.1.tgz lucide-react
```

O `./` no começo diz ao npm que o pacote é um arquivo desta pasta. Deixe o
arquivo onde está, porque o `package.json` passa a apontar para ele e o
próximo `npm install` precisa dele.

</details>

<details>
<summary><strong>Para quem mantém o Hyperion</strong></summary>

Rode na pasta do Hyperion, que é a raiz do repositório no GitHub. Ali,
`pnpm check` roda tudo de uma vez. Quem só instala o pacote não precisa
destes comandos.

```
pnpm test               testes dos componentes e dos tokens
pnpm test:contrast      contraste de todos os temas (piso AA, meta AAA)
pnpm typecheck          confere os tipos
pnpm tokens:build       gera o CSS e o JSON a partir de src/tokens
pnpm tokens:check       falha se um arquivo gerado foi editado à mão
pnpm icons:build        confere e gera os ícones próprios
pnpm create-component   monta o começo de um componente novo
```

Onde fica cada coisa:

```
src/tokens/                 a fonte única: paletas, marcas, papéis, fundamentos,
                            tokens de componente, contraste e o gerador de marca
src/styles/tokens.css       fontes de partida, camadas, larguras e medidas de
                            layout (escritos à mão; a escala de espaço e as
                            sombras ficam em src/tokens/foundations.ts)
src/tokens/themes/          uma marca por arquivo (tema novo entra aqui)
src/styles/                 o resto do CSS, gerado (primitives, semantic, components,
                            foundations, themes) e index.css, que liga os
                            tokens às classes do Tailwind
src/components/             os componentes
src/icons/svg/              os ícones próprios, desenhados pelas regras do Lucide
src/motion/                 o módulo de movimento
src/__tests__/              os testes automáticos
tokens.json                 todos os tokens no formato aberto do W3C (DTCG), com apelidos
figma/                      as cores e medidas como variáveis do Figma, para
                            importar sem plugin (o passo a passo: figma/LEIAME.md)
A11Y.md                     as regras de acessibilidade para quem monta telas
media/                      as imagens deste leia-me
```

</details>

## Novidades

O que mudou em cada versão está no [CHANGELOG.md](./CHANGELOG.md) e na
página [Novidades](https://franklindesigner.com/pt/design-system/changelog)
da documentação.

## Encontrou um problema?

Abra um pedido na aba
[Issues](https://github.com/luuuster/hyperion-ds/issues) do GitHub. Conte o
que aconteceu, em qual componente e a versão do pacote (ela está no seu
`package.json`). Sem conta no GitHub, use a
[página de contato](https://franklindesigner.com/pt#contato) do site.

## Licença

MIT, de Franklin Alves (arquivo [LICENSE](./LICENSE)). Você pode usar, mudar
e incluir em projetos seus, pessoais ou de clientes, mantendo o aviso de
autoria.

<details>
<summary><strong>Licenças das bibliotecas que vêm junto</strong></summary>

O Hyperion usa outras bibliotecas, que o seu projeto instala junto. Cada uma
tem a sua licença, que vai dentro do próprio pacote dela:

| Biblioteca                                        | Para quê                     | Licença                                                                                                                                                  |
| ------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Lucide](https://lucide.dev) (`lucide-react`)     | os ícones                    | ISC, © Lucide Icons e colaboradores; parte dos desenhos deriva do Feather (MIT, © Cole Bemis)                                                            |
| [Base UI](https://base-ui.com) (`@base-ui/react`) | os componentes interativos   | MIT                                                                                                                                                      |
| [react-day-picker](https://daypicker.dev)         | o `Calendar`                 | MIT                                                                                                                                                      |
| [GSAP](https://gsap.com) (`gsap` e `@gsap/react`) | o módulo de movimento        | licença própria e gratuita, que **não é MIT** ([gsap.com/standard-license](https://gsap.com/standard-license)). Leia os termos antes de usar num produto |
| [Lenis](https://lenis.darkroom.engineering)       | a rolagem suave              | MIT                                                                                                                                                      |
| `class-variance-authority`                        | as variantes dos componentes | Apache 2.0                                                                                                                                               |
| `clsx` e `tailwind-merge`                         | a junção das classes         | MIT                                                                                                                                                      |

O `lucide-react` é uma dependência par (peer dependency). O seu projeto
instala ele ao lado do Hyperion, e assim existe uma cópia só, a mesma que o
Hyperion usa e a que você importa.

</details>
