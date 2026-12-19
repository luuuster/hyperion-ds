# Novidades do Hyperion

O que entrou em cada versão, da mais nova para a mais antiga. A mesma lista
aparece na documentação, na página "Novidades".

Como os números contam: correção sobe o terceiro número; componente, token ou
tema novo sobe o segundo; mudança que exige ajuste de quem usa sobe o primeiro.
Enquanto o primeiro número for zero, nomes e propriedades ainda podem mudar.

## 0.11.1

Uma correção no `Reel`, achada na faixa de celulares dos 365 dias de
interface. Quem usa a 0.11 não precisa ajustar nada.

- **Correção:** no `Reel`, o selo "Arraste" que acompanha o mouse muda de
  lado perto da borda de baixo ou da direita da faixa. Antes ele ficava
  sempre abaixo e à direita do cursor, e a faixa cortava o selo embaixo
  dos cartões.

## 0.11.0

A loja de corrida do Dia 11 dos 365 dias de interface precisou de peças
que o Hyperion ainda não tinha, e elas entraram nesta versão. Quem usa a
0.10 não precisa ajustar nada.

- **Novo:** a `Badge` ganhou as cores de estado, `color="success"`,
  `"warning"`, `"danger"` e `"info"`, para o resultado de um pedido ou de
  um pagamento ("Aprovado", "Recusado"). O fundo é o tom suave da cor do
  estado, o texto é o principal e o ícone de dentro fica na cor do estado,
  como no `Alert`. As etapas do caminho ("Em análise") seguem com
  `variant="accent"`, e as cores de destaque continuam só para categorias.
- **Novo:** o `ToggleChipChoice` ganhou `error` e `errorLive`, como o
  `RadioGroup`. Quando a pessoa tenta seguir sem escolher, a mensagem
  aparece embaixo dos chips e é lida junto com o nome do grupo. Os chips
  ficam com a borda de sempre, para não parecerem fora de uso.
- **Novo:** o `ToggleButton` ganhou `fullWidth`, como o `Button`, para
  ocupar a largura toda do lugar onde está.
- **Novo:** `createVelocityTracker` e `projectMomentum`, em
  `hyperion-ds/motion`, fazem a conta do impulso de um arrasto. O primeiro
  diz a velocidade do dedo no fim do arrasto, contando só os últimos
  50 ms, e dá zero se o dedo parou antes de soltar. O segundo diz quanto
  essa velocidade ainda levaria a peça, freando como a rolagem do iPhone.
  Eles não animam nada: o seu código escolhe aonde a peça vai e como ela
  anda.
- **Mudança:** o `Reel` e o `Carousel` medem a velocidade de soltar com
  o `createVelocityTracker`. Arrastando o `Carousel` com o mouse, um
  peteleco passa para o cartão vizinho daquele onde o gesto começou, na
  direção do gesto, mesmo que o mouse tenha andado pouco. O peteleco
  nunca leva além desse vizinho, e arrastar devagar continua parando no
  cartão mais perto. No `Reel`, a velocidade agora é a média dos últimos
  50 ms, e não só o último movimento, então o deslize depois de um
  peteleco pode mudar um pouco de tamanho. A faixa só desliza se a mão
  ainda estava andando ao soltar: parada por mais de 120 ms, ela fica
  onde está (antes eram 80 ms).
- **Correção:** a `Badge` agora desce para a linha de baixo quando o texto
  não cabe. Antes, com a letra do navegador em 200%, ela passava da borda.
  Com espaço, ela continua numa linha só, e o contador (`count`) não muda.
- **Correção:** os chips do `ToggleChipChoice` ganharam o mesmo espaço
  entre as partes do texto que o `ToggleChip` já tinha. Um chip com
  palavra e número ("Favoritos 3") não cola mais os dois. Se você pôs uma
  margem entre os dois, pode tirar: com ela, o espaço fica dobrado.
- **Correção:** o arrasto do `Reel` agora termina também quando o
  navegador desiste do gesto (`pointercancel`), quando a captura do
  ponteiro se perde e no Ctrl+clique do Mac. Antes, depois do
  Ctrl+clique, a faixa seguia o mouse com o botão solto, e o
  `pointercancel` jogava a faixa como num peteleco. O `Carousel` também
  termina o arrasto quando a captura se perde.
- **Tokens novos:** `button-quiet-fg`, a cor do botão `ghost` parado
  (padrão `fg-mid`). Dentro da classe `on-image`, ele fica na cor do texto
  forte: em cima de uma foto onde o véu é mais leve, o cinza do meio ficava
  abaixo de 3:1. Fora da `on-image`, nada muda.

## 0.10.0

Três peças que os 365 dias de interface desenhavam por fora agora fazem
parte do Hyperion, e duas correções deixam o `Tooltip` e o `Avatar` certos
em sites feitos em Next. Quem usa a 0.9 não precisa ajustar nada.

- **Novo:** `Kbd`, a tecla desenhada, para mostrar um atalho de teclado,
  como o Ctrl + K de uma busca. Ela vira a etiqueta `<kbd>` do HTML e tem
  duas formas. A `outline`, com borda, fica no meio de um texto, e a
  `soft`, só com a borda apagada na cor do texto em volta, fica dentro de
  um botão. Com `label`, o leitor de tela ouve o nome da tecla ("seta para
  cima") no lugar do símbolo.
- **Novo:** `BottomNavigation`, a barra de baixo de um app no celular, com
  três a cinco destinos. Cada destino mostra o ícone e o nome, sempre à
  vista, e o aberto ganha uma pílula na cor do escolhido atrás do ícone e
  o `aria-current="page"`. Com `href`, cada destino é um link (e `linkAs`
  aceita o do Next); sem ele, é um botão.
- **Novo:** o `Slider` ganhou o tamanho `size="sm"`, a barra fina de um
  player de música. A trilha tem 4 px, e a alça tem 16 px e cresce com o
  mouse em cima e ao arrastar. A área de toque continua com 44 px. Sem o
  `size`, a barra fica como sempre foi.
- **Correção:** o `Tooltip` não quebra mais um site feito em Next. Numa
  página que roda no servidor, o botão dentro da dica às vezes chegava
  ainda carregando, sem as propriedades dele, e a montagem do site (o
  `next build`) ou a abertura da página parava com o erro
  `Cannot read properties of undefined (reading 'aria-label')`. Acontecia
  ou não conforme a ordem em que as partes do site carregavam. Agora a dica
  espera o botão chegar e só então lê o nome dele. O código de quem usa
  continua igual.
- **Correção:** o `Avatar` agora lê o texto alternativo (o `alt`) da foto
  também em sites feitos em Next. Quando a foto vem de outro componente,
  como o `next/image` na propriedade `image`, ela às vezes chegava ainda
  carregando numa página que roda no servidor, sem as propriedades dela, e
  o avatar usava o `name` no lugar do `alt`. Um avatar com a foto marcada
  como enfeite (`alt=""`) passava então a ser lido pelo nome no leitor de
  tela, conforme a ordem em que as partes do site carregavam. Agora o
  avatar espera o componente da foto chegar e só então lê o `alt`. Enquanto
  o arquivo da foto baixa, as iniciais continuam no lugar, como sempre. O
  código de quem usa continua igual.

## 0.9.1

Esta versão traz só o leia-me novo, o texto que abre o pacote no npm e no
GitHub. Os componentes, os tokens e as marcas são os mesmos da 0.9.0, e
quem já usa não precisa mudar nada.

- **Documentação:** o leia-me ficou mais curto e mais visual. Ele abre com
  o mesmo cartão nas quatro marcas prontas e ensina a começar em três
  passos. No GitHub, a imagem segue o modo claro ou escuro de quem lê.
  Fontes, modo escuro, Vite e os outros assuntos ficam no Guia completo,
  em partes que abrem com um clique.
- **Pacote:** as imagens do leia-me moram na pasta `media/` do GitHub e
  ficam fora do pacote que o npm instala.

## 0.9.0

É a primeira versão no npm, e agora você instala o Hyperion com
`npm install hyperion-ds lucide-react` (o arquivo `.tgz` continua na
página Instalação, como segunda opção). O código também fica aberto no
GitHub, em github.com/luuuster/hyperion-ds. A versão traz tudo o que veio
na 0.8.0, quatro componentes novos e correções para a letra grande. Os
componentes novos são peças que os projetos montavam por fora do Hyperion.
Para quem vem da 0.8, nada do que já existia muda. Para quem vem da 0.6, o
guia Da 0.6 para a 0.9, na página Trocar de versão, mostra o que ajustar.

- **Novo:** `ToggleButton`, o botão de alternância. É um botão que fica
  ligado ou desligado, como favoritar uma foto ou o negrito de um editor. O
  nome não muda, e o estado vai no `aria-pressed`. Ligado, ele ganha a cor
  do escolhido, a mesma do filtro ligado. Tem as formas `secondary` e
  `ghost`, os tamanhos e o `iconOnly` do `Button`, e `fillIcon`, que
  deixa o ícone cheio quando ele está ligado.
- **Novo:** `PasswordField`, o campo de senha com o botão do olho, que
  mostra e esconde o que foi digitado. A senha volta a ficar escondida
  quando o formulário é enviado, o corretor e a maiúscula automática do
  celular ficam desligados, e colar funciona. Tem o rótulo, a ajuda e o erro
  de todo campo do Hyperion.
- **Novo:** `AppBar`, a barra do alto de uma tela de aplicativo, com o
  voltar, o título da tela e até duas ações. O título fica no centro
  (`titleAlign="center"`) ou logo depois do voltar (`"start"`), e um
  título longo desce para a linha de baixo.
- **Novo:** `Header`, o cabeçalho do site, com a logo, os links das
  páginas, a página atual marcada e as ações. Quando falta espaço no próprio
  cabeçalho, links e ações vão para um menu em tela cheia, a gaveta
  (`Drawer`). `collapseBelow` escolhe a largura da troca (`md` ou
  `lg`), e `linkAs` aceita o link do app, como o do Next.
- **Correção:** com a letra do navegador em 200%, num celular de 320 ou
  390 px, vários componentes passavam da borda da tela, e o pedaço de fora
  ficava escondido (WCAG 1.4.4 e 1.4.10). Agora, quando falta largura, o que
  não cabe desce para a linha de baixo. A dica dos campos e do
  `CheckboxGroup` (o "opcional") e o valor do `Progress` vão para o começo
  da linha de baixo. O texto das opções do `RadioGroup`, do `Switch` e do
  `Checkbox` quebra ao lado do controle, que fica na tela. Os avatares do
  `AvatarGroup`, as estrelas do `Rating`, os botões do `Carousel` e o
  texto do `BackLink` também descem de linha. Com a letra normal, a única
  mudança é numa dica longa, numa coluna estreita. Em vez de ficar espremida
  ao lado do rótulo, ela desce para baixo dele.
- **Correção:** quando a fileira não cabe, o `NumberField` empilha as
  peças. O botão de menos fica em cima, a caixa do número no meio e o de
  mais embaixo, cada um na largura toda. Isso acontece com a letra grande
  no celular ou numa coluna muito estreita (menos de 184 px no `md`). Até
  esse ponto, a caixa só encolhe, como já fazia. Na 0.8, a fileira passava
  da borda e o botão de mais ficava fora da tela. O Tab não muda, porque só
  o campo recebe o foco, e as setas do teclado continuam mudando o número.
- **Correção:** no `Chapter` centralizado, uma palavra do título que não
  cabe na tela (como "conversar?", com a letra em 200%) quebra no meio, em
  vez de passar dos dois lados. Nos layouts `split` e `media`, abaixo de
  `lg`, a coluna única não fica mais larga que a tela, e a palavra do título
  que não cabe nela também quebra.
- **Documentação:** uma página para cada componente novo. O ToggleButton
  fica em Ações, o PasswordField em Formulário, e o AppBar e o Header em
  Navegação. E, com a letra do navegador em 200% num celular, as páginas da
  documentação cabem na tela. Um nome de código longo quebra em pedaços
  inteiros, e o leitor de tela continua lendo o nome todo.
- **Testes:** `letra-grande.test.tsx` confere a receita de cada um dos
  componentes corrigidos, para ela não sumir numa mudança.

## 0.8.0

Não saiu como arquivo para baixar, e o que ela traz chega junto com a
0.9.0. Traz os nomes novos das cores. As classes e as variáveis
antigas continuam dando a mesma cor até a 1.0. Cinco pontos pedem ajuste,
marcados abaixo. O guia "Da 0.6 para a 0.9", na página Trocar de versão, junta tudo o que
muda para quem já usa.

- **Mudança:** o nome de cada cor agora começa pela parte que ela pinta. `bg-`
  é o fundo, `fg-` é o que vai por cima (texto e ícone), `fg-on-` é o texto
  sobre um fundo de cor e `border-` é a borda. A força tem três palavras,
  `soft`, `mid` e `strong`. O texto passa de `fg`, `fg-muted` e `fg-subtle`
  para `fg-strong`, `fg-mid` e `fg-soft`. Os fundos passam de `bg`,
  `bg-subtle`, `surface` e `surface-raised` para `bg-page`, `bg-soft`,
  `bg-surface` e `bg-surface-soft`. As bordas passam de `border`,
  `border-strong` e `border-control` para `border-soft`, `border-mid` e
  `border-strong`. Nenhuma cor mudou de valor.
- **Mudança:** as cores da marca levam a palavra `brand`. `bg-brand` é a cor
  do botão principal (antes `brand`), `fg-on-brand` é o texto sobre ela
  (antes `brand-fg`) e `fg-brand-strong` é o tom dos links e do texto na cor
  da marca (antes `accent`). A segunda cor é `brand-secondary` (antes
  `accent-2`) e a terceira, o realce de selos e resumos, é
  `bg-brand-tertiary` (antes `highlight`). A faixa com texto por cima passa
  de `band` para `bg-band`.
- **Mudança:** o brilho, o esqueleto, a trilha e o contorno de foco ganharam a
  parte no nome, porque cada um pinta uma parte só. `glow` virou `bg-glow`,
  `skeleton` virou `bg-skeleton`, `track` virou `bg-track` e `ring` virou
  `border-focus`, a palavra que Polaris, Fluent e Primer usam para
  o foco. As classes `bg-glow`, `bg-skeleton` e `bg-track` ficam iguais, e a
  do contorno de foco passa de `outline-ring` para `outline-focus`.
- **Mudança:** as cores de estado usam as mesmas palavras de força. No erro,
  `danger-bg` virou `bg-danger-soft`, `danger-subtle` virou `bg-danger-mid`,
  `danger` virou `fg-danger`, `danger-strong` virou `fg-danger-strong`,
  `danger-solid` virou `bg-danger` e `danger-solid-fg` virou `fg-on-danger`.
  Sucesso, aviso e informação seguem a mesma regra, com `success`, `warning`
  e `info` no lugar de `danger`.
- **Mudança:** as cores de apoio passam a se chamar cores de destaque, com a
  palavra `accent` e o nome da paleta. No verde-água, `support-aqua-bg`
  virou `bg-accent-aqua-soft`, `support-aqua-subtle` virou
  `bg-accent-aqua-mid`, `support-aqua` virou `fg-accent-aqua`,
  `support-aqua-strong` virou `fg-accent-aqua-strong` e `support-aqua-solid`
  virou `bg-accent-aqua`. O texto sobre o fundo cheio passa de
  `support-solid-fg` para `fg-on-accent`. Quatro cores trocam também a
  palavra da cor, porque a paleta delas tinha outro nome. O `support-blue` é
  hoje `accent-sky`, o `support-orange` é `accent-peach`, o `support-magenta`
  é `accent-fuchsia` e o `support-pink` é `accent-rose`.
- **Novo:** as cores de destaque passam de 11 para 20. Agora há uma para cada
  paleta de cor da biblioteca, com o nome da paleta, e o cinza, que segue a
  marca. Entram `blue`, `coral`, `teal`, `magenta`, `amber`, `violet`,
  `red`, `pink` e `gold`, cada uma nos cinco tons, como
  `bg-accent-coral-soft` e `fg-accent-coral-strong`. Badge e Avatar aceitam
  as 20 em `color`. Vermelho, âmbar e verde servem de cor de etiqueta, e
  erro, atenção e certo continuam com `danger`, `warning` e `success`.
- **Mudança que pede ajuste:** em Badge e Avatar, três nomes de `color`
  passaram a dar outra cor. `color="blue"`, `color="magenta"` e
  `color="pink"` hoje são as paletas blue, magenta e pink da biblioteca,
  mais fortes que as de antes. Para manter a cor, escreva `color="sky"`,
  `color="fuchsia"` e `color="rose"`. `color="orange"` continua dando a
  mesma cor até a 1.0, e o nome de hoje é `peach`.
- **Mudança:** nas classes, o utilitário do Tailwind (o começo da classe, como
  `bg` ou `border`) já diz a parte, e ela não aparece duas vezes. O fundo da
  página é `bg-page` (antes `bg-bg`), o fundo de seção é `bg-soft` (antes
  `bg-bg-subtle`) e a borda discreta é `border-soft` (antes
  `border-border`). No texto, a classe é o utilitário mais o nome inteiro,
  como `text-fg-strong` (antes `text-fg`) e `text-fg-mid` (antes
  `text-fg-muted`). O mesmo vale quando uma cor pinta outra parte, como
  `bg-fg-strong` no bloco invertido.
- **Novo:** nove cores que faltavam, todas com um padrão que copia uma cor que
  já existia. São `bg-brand-strong` (o tom forte da marca como fundo),
  `border-brand` e `border-brand-strong`, as bordas de estado
  `border-danger`, `border-success`, `border-warning` e `border-info`, e o
  texto sobre os fundos cheios de aviso e de informação, `fg-on-warning` e
  `fg-on-info`. Antes um nome só, `status-solid-fg`, servia aos três
  estados, e hoje ele é o `fg-on-success`.
- **Novo:** os nomes antigos seguem valendo até a 1.0, para ninguém precisar
  trocar tudo no mesmo dia. Valem na variável (`--ds-color-fg`), na classe
  (`text-fg-muted`) e nas exceções de uma marca escrita com `defineTheme`.
  Em `hyperion-ds/tokens`, `LEGACY_SEMANTIC_NAMES` traz cada nome antigo com
  o novo, e `findLegacyColorNames` lista os nomes antigos que ainda estão
  num texto de código.
- **Novo:** `fieldControlVariants({ invalid: true })` desenha a caixa de
  campo com a borda de erro. Serve para um desenho parado de campo com erro,
  como os exemplos da documentação, porque o `aria-invalid` só vale num
  campo de verdade.
- **Mudança:** o branco e o preto puros viraram as duas pontas da régua dos
  cinzas, `neutral.0` e `neutral.1000`, e nenhum papel de cor e nenhum token
  de componente escreve mais `white` ou `black`. O cartão do modo claro, por
  exemplo, passou de `white` para `neutral.0`. Entram as variáveis
  `--ds-neutral-0` e `--ds-neutral-1000`. As antigas, `--ds-white` e
  `--ds-black`, e as palavras `"white"` e `"black"` numa marca feita com
  `defineTheme` continuam valendo até a 1.0. Nenhuma cor mudou.
- **Mudança:** as sombras e o véu escuro atrás das janelas (`--ds-scrim`)
  usam o preto da régua, `neutral.1000`, com transparência, e não mais um
  preto escrito à mão. Os valores continuam os mesmos. O corpo do celular
  (`color-device`) passou a usar o tom 950 da paleta violet-gray, igual em
  toda marca, e ficou um pouco mais escuro. Agora toda cor dos papéis, das
  sombras e do véu sai da régua.
- **Mudança que pede ajuste:** `border-strong` mudou de sentido. Antes era a
  borda do meio, e agora é a mais forte, a do contorno de campo (antes
  `border-control`). A do meio passou a ser `border-mid`. A classe antiga
  `border-border-strong` continua dando a borda do meio. Quem usa a variável
  `--ds-color-border-strong`, ou esse nome numa classe que não é de borda,
  como `bg-border-strong` e `ring-border-strong`, troca por `border-mid`
  para manter a cor.
- **Mudança que pede ajuste:** as classes `bg-danger`, `bg-success`,
  `bg-warning` e `bg-info` agora dão o fundo cheio, o do botão de perigo.
  Antes davam o tom do meio, o do ícone. Para o tom do meio como fundo, como
  na barra do `Progress`, use `bg-fg-danger`. Vale também nos degradês, como
  `from-danger`. Pelo mesmo motivo, `bg-brand-strong` e
  `border-brand-strong` agora dão o tom forte da marca, o dos links, e não
  mais a cor do título. Para ela, use `bg-fg-brand` e `border-fg-brand`.
- **Mudança que pede ajuste:** o nome antigo serve para ler a cor, e não para
  trocar. Um CSS de marca que escreve `--ds-color-accent`, feito à mão ou
  baixado do Crie sua marca antes desta versão, deixa de mudar os
  componentes. Gere o arquivo de novo no Crie sua marca, ou troque os nomes
  pelos novos. Na marca escrita em TypeScript, com `defineTheme`, os nomes
  antigos seguem valendo, com um cuidado. Quem trocava `border-strong` nas
  exceções passa a escrever `border-mid`, porque hoje esse nome é o do
  contorno de campo. O mesmo vale para uma classe própria que troca
  `--ds-color-ring` num bloco colorido, como fazem as `on-*`. Nela, escreva
  `--ds-color-border-focus`.
- **Mudança que pede ajuste:** quem lê as cores pelo código recebe só os nomes
  de hoje. O resultado de `resolveTheme`, o `hyperion-tokens.json` e as
  variáveis do Figma não trazem os nomes antigos, e o branco e o preto puros
  aparecem ali como `neutral.0` e `neutral.1000`. Onde o código lia
  `resolveTheme(tema, "light").accent`, leia `resolveTheme(tema,
  "light")["fg-brand-strong"]`. O `LEGACY_SEMANTIC_NAMES` diz o nome novo de
  cada cor. E o `supportName` recebe o tom com a palavra de hoje, `"soft"`
  no lugar de `"bg"` e `"mid"` no lugar de `"subtle"`.
- **Documentação:** a página Cor tinha 28 telas de altura e virou quatro,
  como no Atlassian e no Primer. Na Cor ficaram o contrato, a cor do
  escolhido, as cores de estado, como usar e o contraste. A régua, o tom que
  cada papel usa e as paletas da biblioteca foram para Paletas
  (`tokens/palettes`). As cores de destaque ganharam a página delas
  (`tokens/accent-colors`), e o gradiente, o fundo pontilhado e o véu de
  rolagem foram para Efeitos de cor (`tokens/color-effects`).
- **Documentação:** a página Cor mostra as cores do tema em seis quadros.
  Quatro seguem a parte que o nome diz, como fundos e bordas, um junta as
  que pintam mais de uma parte e o último traz as cores de uma peça só, como
  `color-dots`, que no código é a variável `--ds-color-dots`. A lista delas
  sai de `PIECE_COLORS`, nova em `hyperion-ds/tokens`. Cada cor tem uma
  ficha, com a cor em uso em cima e, embaixo, o nome, para que serve e o
  padrão das que já vêm prontas. Dentro de cada quadro, as fichas ficam em
  grupos pequenos, como marca, escolhido e estado. A ficha da página e a do
  cartão mostram o cartão por cima da página, com a borda que separa os
  dois, e o celular tem uma ficha para o corpo e outra para o contorno.
- **Documentação:** nas páginas Cor e Cores de destaque, os tons de forma,
  forte e cheio aparecem desenhados no uso de cada um, como contorno, texto e
  fundo com texto por cima, e uma tabela diz para que serve cada um dos cinco
  tons. Na página
  Paletas, a seção Que tom cada papel usa virou um mapa com a cor de verdade
  no claro e no escuro, ao lado do endereço dela na régua, e avisa o que a
  marca escolhida troca. Na página Efeitos de cor, a seção Gradiente ganhou
  uma bancada para montar um gradiente linear, radial ou cônico com as cores
  do sistema e copiar o código.
- **Documentação:** a página Tipografia diz que a fonte é de cada marca,
  mostra o nome da fonte da marca escolhida no topo e lista os três tokens
  de fonte. Na página Espaço e layout, as medidas de layout estão em seis
  grupos, cada um com as fichas dele.
- **Documentação:** as páginas de Comece aqui, Nomenclatura, Conteúdo,
  Acessibilidade e Governança ficaram mais visuais e mais curtas, com
  cartões, passos numerados e perguntas que abrem. As regras de texto
  aparecem montadas no componente, com o certo e o errado lado a lado. A
  Acessibilidade abre com os números medidos e separa o que o Hyperion já
  faz do que continua com quem monta a tela. Os guias de troca de versão
  saíram da Governança para a página nova Trocar de versão, e nas Novidades
  cada entrada tem uma etiqueta e só a versão atual fica aberta.
- **Testes:** dois testes novos falham quando um nome antigo volta ao código
  do Hyperion ou das telas do site, e outro confere que cada nome antigo dá
  a mesma cor do novo, na variável, na classe e numa marca escrita com os
  nomes antigos. Um terceiro falha se `white` ou `black` voltar aos mapas de
  cor, aos tokens de componente ou ao CSS gerado.

## 0.7.0

Não saiu como arquivo para baixar, e o que ela traz chega junto com a
0.9.0. São cinco novidades no `Button`. Nenhuma muda os botões de hoje, e
uma importação pede ajuste, marcada abaixo.

- **Novo:** o `Button` ganhou o tamanho `xs`, de 36 px de altura, para onde
  nem o `sm` cabe, como uma tabela com muitas linhas. A área de toque
  continua com 44 px. Vieram junto os tokens `--ds-button-height-xs` (36 px)
  e `--ds-button-padding-x-xs` (12 px).
- **Novo:** `iconOnly` no `Button` deixa o botão só com ícone, quadrado, em
  qualquer tamanho (36, 44, 48 ou 56 px de lado). O nome antigo,
  `size="icon"`, continua funcionando até a 1.0. Ele dá o mesmo quadrado de
  44 px que `size="sm"` com `iconOnly`, com o ícone em 24 px, e não em 20.
- **Novo:** `loading` no `Button` mostra o círculo do `Spinner` antes do
  texto e faz o botão parar de responder enquanto a ação acontece, com o
  foco do teclado ainda nele. O clique, o Enter e o envio do formulário não
  valem de novo até acabar. No botão só com ícone, o círculo fica no lugar
  do ícone. Antes era preciso montar à mão, com um `Spinner` dentro do
  botão.
- **Novo:** `fullWidth` no `Button` faz o botão ocupar a largura toda do
  lugar onde está.
- **Novo:** `radius` no `Button` (`none`, `md` ou `pill`) troca o canto de
  um botão só. Sem ele, vale o canto da marca, como antes.
- **Mudança que pede ajuste:** o `Button` passou a ser um componente de
  navegador, para barrar o próprio clique enquanto carrega, e o
  `buttonVariants` foi para um arquivo só de estilos. Quem importa do
  pacote, com `import { buttonVariants } from "hyperion-ds"`, não muda
  nada. Quem importava de `hyperion-ds/components/button` troca por essa
  importação do pacote.

## 0.6.1

Sai como arquivo para baixar, o `.tgz` da página Instalação, e ainda não
está no npm. Traz uma mudança só: a cortina de abertura volta ao tempo de
antes.

- **Mudança:** a cortina de abertura volta a durar 1,95 s no total, e não
  mais 0,75 s (`--ds-intro-hold` 1350ms, `--ds-intro-exit` 600ms). O
  símbolo, desenhado ou em fios, volta ao ritmo da 0.5 (`--ds-intro-draw`
  300ms, `--ds-intro-stagger` 125ms, `--ds-intro-thread` 950ms,
  `--ds-intro-thread-lag` 260ms, `--ds-intro-thread-tail` 760ms,
  `--ds-intro-thread-stagger` 70ms). A cortina continua sem segurar clique
  nem toque. Quem tira a cortina de cena pelo próprio app e usa
  `introTotalMs` não precisa mudar nada.

## 0.6.0

Sai como arquivo para baixar, o `.tgz` da página Instalação, e ainda não
está no npm. Traz a escala de espaço como token, os arquivos de variáveis para o Figma, o `container` em sete
componentes (o menu, a janela, a gaveta, o `Select`, o `Autocomplete`, o
`Tooltip` e o `ColorField`) e várias correções. Quatro mudanças podem pedir ajuste nas
telas, marcadas abaixo como "Mudança que pede ajuste": o `Button`, o
`NumberField` que pode ficar vazio, o `Disclosure` controlado e o traço do
`Checkbox`. O guia "Da 0.5 para a 0.6", na página Trocar de versão, junta tudo o que muda
para quem já usa.

- **Pacote:** a instalação continua pelo arquivo `.tgz` da página
  Instalação: `npm install ./hyperion-ds-0.6.0.tgz lucide-react`. O
  `package.json` ganhou `engines` (Node 20 ou mais novo) e
  `publishConfig`, que preparam a publicação no npm. Ela ainda não
  aconteceu, e o pacote fica marcado como `private` no repositório, para
  ninguém publicar sem querer; só o arquivo `.tgz` sai sem a marca.
- **Novo:** a escala de espaço virou token: `--ds-space`, a unidade de 4 px,
  e os passos `--ds-space-0` a `--ds-space-24`, também no `tokens.json`. O
  `--spacing` do Tailwind passa a vir do `--ds-space`, então `p-4`, `gap-6`
  e as outras classes continuam com as mesmas medidas, e trocar o
  `--ds-space` no `:root` (vale para a página toda) muda a escala toda.
- **Novo:** as variáveis do Figma, na pasta `figma/` do pacote e num `.zip`
  na página "Para quem está começando". As cores e as medidas das quatro
  marcas vêm prontas para importar sem plugin, em três coleções (Primitivas,
  Marca e Semânticas), com um modo por marca e o claro e o escuro, mais um
  arquivo para o plugin Tokens Studio. Saem do mesmo código, pelo
  `tokens:build`. Os modos pedem o plano Professional do Figma ou acima. O
  passo a passo está em `figma/LEIAME.md`. Os arquivos são conferidos por
  teste, mas a importação ainda não foi feita num Figma de verdade: se algo
  não entrar, conte pelo "Encontrou um problema?" do README.
- **Mudança:** o `themes/projects.css`, com Viagens, Pet e Finanças juntas,
  continua funcionando e sai na 1.0. Importe uma linha para cada marca que
  você usa.
- **Mudança:** o teste de contraste mede o texto de estado no tom forte
  (`-strong`, 7:1) e o tom do meio como ícone, barra e contorno (3:1). A
  página Cor passa a pedir o tom forte para mensagem de estado escrita em
  cor. Os valores das cores não mudaram. Com os pares novos desta versão
  (abaixo), são 1728 pares no piso AA (100%) e 1002 de 1016 pares de texto
  na meta AAA. Os 14 de fora passam no AA: o link sobre o realce, em todas as
  marcas, e 6 pares da marca Pet.
- **Novo:** o papel `brand-strong`, a cor da marca quando ela vira texto,
  como no título com `tone="brand"`. Nas 4 marcas prontas ele é igual a
  `brand`, e nada muda na tela. Numa marca do `createBrand` com a cor clara
  demais para texto (um amarelo `#FFD400` fica com 1,37:1 sobre a página), o
  gerador anda na escala da própria marca até o primeiro tom com 3:1 sobre a
  página, a seção e o cartão, no claro e no escuro. O `Heading` com
  `tone="brand"` passou a usar esse papel.
- **Correção:** no Pet escuro, a trilha vazia do `Slider` ficava com 2,94:1
  sobre a faixa (`band`) e o realce (`highlight`), abaixo dos 3:1 que uma
  forma pede (WCAG 1.4.11). Ela passou para o cinza `neutral.400` e chega a
  6,82:1.
- **Correção:** numa marca do `createBrand` com cor terciária, o realce do
  modo escuro anda na escala até o link, a trilha do `Slider` e o controle
  marcado passarem sobre ele. Antes, o link ficava com 4,19:1 e a trilha com
  2,17:1.
- **Testes:** o teste de contraste mede os mesmos controles (link, contorno
  de foco, borda de campo, erro, trilha e controle marcado) sobre a página,
  a seção, o cartão, a faixa e o realce. Entraram o texto, o foco e o sinal
  de escolhido sobre o item em destaque e o item apertado das listas
  (`Select`, `Menu` e `Autocomplete`), e o foco sobre o cabeçalho apertado
  da `Table`. Saíram dois pares que nenhum componente usa. Um teste novo
  falha quando um par medido não tem componente que o use, ou quando um
  componente usa um par que ninguém mede.
- **Mudança:** cortina de abertura bem mais curta: 0,75 s no total, e não
  mais 1,95 s (`--ds-intro-hold` 450ms, `--ds-intro-exit` 300ms). O símbolo,
  desenhado ou em fios, ficou três vezes mais rápido e continua inteiro
  antes de a cortina subir (`--ds-intro-draw` 100ms, `--ds-intro-stagger`
  30ms, `--ds-intro-thread` 320ms, `--ds-intro-thread-lag` 90ms,
  `--ds-intro-thread-tail` 240ms, `--ds-intro-thread-stagger` 25ms). A
  cortina não segura mais clique nem toque (`pointer-events: none`). Quem
  tira a cortina de cena pelo próprio app e usa `introTotalMs` não precisa
  mudar nada.
- **Mudança:** uma `<section>` com `motion-load`, como a tela de um dia, só
  sobe e não esmaece mais. Ela costuma ser o maior bloco da primeira tela no
  celular, e com o esmaecer demorava a contar como pronta no LCP (a medida
  de quando o maior bloco da tela aparece). No Chrome em modo celular, com o
  processador 4 vezes mais lento, a tela passou a contar como pronta 1,2 s
  depois da primeira pintura, e não mais 2,9 s (mediana de 5 rodadas).
  Títulos e parágrafos já só subiam; listas, botões e fotos continuam
  esmaecendo e subindo.
- **Novo:** as fontes Instrument Sans e Plus Jakarta Sans no gerador de
  marcas. São 15 fontes do Google Fonts, além da fonte do sistema.
- **Novo:** a classe `scroll-hint`, um véu nas pontas de uma área que rola
  de lado (a tabela que não cabe), para mostrar que tem mais conteúdo. O véu
  de cada ponta some quando a rolagem chega nela.
- **Novo:** a classe `target-area`, a área de toque de 44 × 44 px desenhada
  por fora, sem mudar o tamanho do elemento.
- **Novo:** o token `--ds-opacity-track` (0.25, classe `opacity-track`), o
  círculo apagado por baixo do arco do `Spinner`. Antes era a classe
  `opacity-25` do Tailwind, fora dos tokens. A aparência não muda.
- **Correção:** o `TextLink` com `standalone` não fica mais largo que o
  texto: a altura de 44 px continua na caixa, e a largura mínima vem da
  `target-area`. Os vãos entre os links de uma lista ficam iguais.
- **Correção:** o `NumberField` desativado mostra o cursor de "não dá para
  usar" (antes a trava de clique escondia esse sinal).
- **Correção:** a caixinha do `CodeField` só cresce enquanto a pessoa
  digita: conferindo ou desativada, fica do tamanho das outras.
- **Correção:** o `motion-follow` acompanha o cursor também quando a página
  rola por baixo dele, e o caminho nunca passa do tamanho da janela.
- **Correção:** o `TextWrap` não parte mais uma palavra com hífen
  ("e-mail") ao juntar as últimas palavras de um parágrafo.
- **Correção:** o botão de pausar do `Marquee` fica ao lado da área que
  anda, e não mais por cima dela. Em telas largas ele cobria a última
  palavra visível; agora as palavras esmaecem antes de chegar nele.
- **Mudança:** o título do `Chapter` centralizado vem na cor do texto
  (`fg`), e não mais na cor de destaque: com o mesmo roxo do botão
  principal, ele disputava a atenção com o botão. Nos layouts `split` e
  `media` o título continua na cor de destaque. Para outra cor, use
  `titleClassName`.
- **Mudança:** a distância entre seções (`--ds-section`), o respiro dos
  lados (`--ds-gutter`) e o espaço entre colunas (`--ds-grid-gap`) seguem a
  mesma curva das letras: só chegam ao máximo em telas de 1920 px. Antes
  chegavam entre 1150 e 1400 px, e um notebook mostrava os espaços de um
  monitor grande. O mínimo e o máximo de cada um continuam os mesmos.
- **Mudança:** o `Button`, e todo link com `buttonVariants()`, deixa o texto
  descer para a linha de baixo quando falta largura, numa tela estreita ou
  com a letra do navegador em 200%, e cresce para baixo. Antes, o texto saía
  da borda (WCAG 1.4.4). Com espaço, nada muda: uma linha só, na altura de
  sempre. Uma palavra maior que o botão quebra no meio. Vale também para os
  botões com texto do `FileUpload`, do `Reel` e do `ColorField`.
- **Novo:** os tokens `--ds-button-padding-x-sm`, `-md` e `-lg` (16, 24 e
  32 px), a folga dos lados do botão. Ficam em px de propósito: com a letra
  do navegador maior, o texto cresce e a folga não, e o espaço que sobra vai
  para o texto.
- **Mudança que pede ajuste:** confira na tela três lugares. Numa coluna que
  cresce até caber o conteúdo (uma grade com `1fr` ou `auto`, uma tabela) ou
  numa caixa em volta do botão numa fileira apertada, o botão agora pode ser
  espremido até a palavra quebrar no meio: dê uma largura mínima à coluna ou
  `shrink-0` à caixa. Numa fileira que não quebra, com um vizinho, o botão
  não encolhe e pode sair dela: ponha `flex-wrap` na fileira ou `shrink` no
  botão. Onde o botão precisa ficar numa linha só, passe
  `whitespace-nowrap flex-nowrap` no `className`.
- **Correção:** abrir e fechar um `Select`, um `Menu`, uma janela (`Dialog`)
  ou um painel (`Drawer`) não faz mais a página tremer. Para travar a
  rolagem, a Base UI liga `scrollbar-gutter: stable` no `<html>`, e com ele o
  Chrome tira a barra de rolagem da medida `vw`: as letras fluidas encolhiam
  um pouco enquanto a lista estava aberta, e o texto subia meio pixel. Agora
  o `<html>` reserva sempre o espaço da barra, e nada muda na hora da trava.
  No Windows, as letras fluidas ficam cerca de 0,5% menores; no celular e no
  Mac, nada muda.
- **Novo:** a moldura de celular do `DeviceFrame` marca a tela com
  `data-device-screen` e a barra de status com `data-device-status`. Com
  eles, uma tela de fundo próprio (um papel de parede, um topo em cor) pinta a
  área da barra de status com o mesmo fundo, como num celular de verdade.
  Nada muda para quem não usa.
- **Novo:** o `MenuContent` aceita `container` e `anchor`. Com `container`,
  o menu abre dentro de uma área, como a tela de um celular desenhada na
  página, e não passa da borda dela. Com `anchor`, ele sai de outro elemento
  que não o `MenuTrigger`, como um ícone que se segura. Nada muda para quem
  não usa.
- **Novo:** o `DialogContent` e o `DrawerContent` aceitam `container`. A
  janela, a gaveta e o fundo escuro ficam dentro da área e são medidos por
  ela, como a folha que sobe num app desenhado na página. O `drawerVariants`
  e o `dialogVariants` ganharam `contained`, com as mesmas medidas, para uma
  gaveta ou janela feita direto com a Base UI (sem o valor, o
  `dialogVariants` continua dando só a largura), e o fundo escuro saiu como
  `overlayBackdropVariants({ contained })`. Nada muda para quem não usa.
- **Novo:** o `Select`, o `Autocomplete`, o `Tooltip` e o `ColorField`
  aceitam `container`, como o `MenuContent`. A lista, a dica e o seletor de
  cor abrem dentro de uma área, como a tela de um celular desenhada na
  página, e não passam da borda dela; numa área baixa, o seletor de cor rola
  por dentro. Nada muda para quem não usa.
- **Novo:** o `DeviceFrame` ganhou `statusBar` (`"auto"`, `"light"` ou
  `"dark"`), o tom das figuras da barra de status, como o `statusBarStyle` do
  iPhone, o `screenClassName`, para pintar a tela de dentro (e com ela a
  barra), e os tokens `--ds-device-status-height` (a altura da barra, 2rem),
  `--ds-device-status-light` e `--ds-device-status-dark`. Antes, para
  clarear as figuras sobre um alto de tela escuro, era preciso redefinir
  `--ds-color-fg` na barra, e isso dependia da cor da marca.
- **Novo:** o `PauseButton` ganhou `showLabel`: o nome aparece ao lado do
  ícone, num botão pequeno com texto. O `Reel` passou a usar o
  `PauseButton` assim, no lugar de um botão próprio: um só desenho de pausa
  no sistema. Na tela, o Reel fica igual.
- **Correção:** uma cena em laço (`motion-loop-*`) num bloco que começa
  pausado aparecia vazia, parada no primeiro quadro. Agora o `PauseButton`
  com `defaultPaused` marca o bloco com `data-paused="start"`, e a cena
  aparece completa até a pessoa apertar Continuar; uma pausa depois disso
  congela onde estiver, como antes. No HTML do bloco, escreva
  `data-paused="start"`: sem o valor, a cena fica vazia até o JavaScript
  chegar.
- **Correção:** o `Select`, o `RadioGroup`, o `Autocomplete`, o
  `FileUpload`, o `ToggleChipChoice`, o `Slider` e o `Calendar` aceitam
  `form`, o id do formulário dono do campo, quando ele fica fora do `<form>`.
  O valor vai no envio e volta ao de partida quando o formulário é limpo, como
  a 0.5.0 já dizia e só o `ColorField` fazia.
- **Correção:** o campo do `NumberField` cobre a caixa inteira. Antes ele
  tinha só a altura da letra (26 px dentro da caixa de 48) e, no `lg`, só a
  largura do número, e um toque em boa parte da caixa não chegava a ele.
- **Correção:** o `NumberField` não barra mais o envio de um número que ele
  mesmo aceita. O campo escondido, o que vai no envio, recebia o passo
  (`step`), o mínimo e o máximo dos botões, e o navegador recusava 1,5 num
  campo de uma casa decimal (o passo era 1) ou um número fora da faixa. O
  aviso do navegador aparecia longe do campo, e o `error` do Hyperion não
  chegava a aparecer. Agora esse campo leva só o número: o `NumberField`
  arredonda as casas (`digits`), a faixa fica com quem usa, e o `required`
  continua barrando o campo vazio.
- **Mudança que pede ajuste:** o `NumberField` pode voltar a ficar vazio.
  Quando a pessoa apaga o número, o `onValueChange` recebe `null` e o envio
  leva o valor vazio, como num campo de texto; com `required`, o navegador
  segura o envio. Antes, o campo apagado enviava o número antigo. O
  `onValueChange` passou a receber `number | null`, e o `value` aceita
  `null` (controlado e vazio). Com um estado `useState<number>`, o
  TypeScript aponta a troca: use `useState<number | null>` e decida o que a
  tela faz com o campo vazio.
- **Correção:** o `Calendar` guarda o dia sozinho, como os outros campos.
  Antes, sem `selected` e `onSelect`, o clique num dia não marcava nada, e o
  formulário enviava a data vazia, sem aviso. Entrou o `defaultSelected`: o
  dia marcado ao abrir e o dia que volta quando o formulário é limpo. O
  `selected` aceita `null`, controlado e sem dia. Com `selected` escrito na
  tag, o `Calendar` continua controlado mesmo quando o valor é `undefined`,
  que é o que o `onSelect` manda ao desmarcar: o `useState<Date>()` com
  `onSelect={setDia}`, o exemplo da documentação, segue igual.
- **Correção:** o `Calendar` com `required` segura o envio do formulário
  sem um dia. Antes, a propriedade só impedia desmarcar o dia escolhido. Na
  tentativa de enviar (o clique no botão de enviar ou o Enter num campo de
  uma linha), a mensagem aparece embaixo do mês (a do `error`, ou a do
  navegador, no idioma dele) e, se o calendário é o primeiro campo com
  problema, o foco vai para um dia, para a pessoa escolher ali mesmo. Uma
  conferência que o app faz fora do envio, como um `checkValidity()` a cada
  tecla, só mostra a mensagem: o foco fica no campo onde a pessoa digita.
  Num formulário com `noValidate`, o navegador não confere nada no envio:
  chame `form.reportValidity()` no `onSubmit`, e a mensagem e o foco
  funcionam do mesmo jeito. Num formulário em etapas, deixe no formulário só
  os campos da etapa da vez, faça do Próximo um botão de enviar
  (`type="submit"`) e troque de etapa no `onSubmit`: o clique nele conta como
  tentativa de enviar. Guarde no estado do seu componente (`useState`) o que
  a pessoa preencheu em cada etapa, porque o campo que sai do formulário some
  com o valor dele. Devolva esse valor ao campo quando ela voltar à etapa
  (`defaultValue`, ou `defaultSelected` no `Calendar`) e junte tudo no envio
  final. Num atalho seu, como Ctrl+Enter, cancele a tecla
  (`event.preventDefault()` no keydown) e chame o `click()` do botão de
  enviar. O `click()` também conta como tentativa de enviar. Num formulário
  sem botão de enviar, o navegador manda o formulário com o Enter só quando
  ele tem no máximo um campo de digitar de uma linha. O campo escondido que
  confere o dia não entra nessa conta: com um `TextField` e um `Calendar`,
  o Enter no `TextField` continua contando como tentativa de enviar.
- **Correção:** o `RadioGroup` com `required` e sem `name` segura o envio
  sem uma opção escolhida. Antes, sem nome, cada opção ficava num grupo só
  dela. O Chrome não confere uma opção obrigatória sem nome, e o formulário
  ia sem nada marcado. Pela regra do HTML, cada opção desmarcada ficaria
  inválida, e o formulário não iria nem com uma escolhida. Agora, sem
  `name`, o grupo cria um nome próprio, como o React Aria e o Mantine fazem,
  e esse nome vai no envio junto com a opção escolhida. Passe um `name` se o
  valor vai para o servidor. Com `name`, ou sem `required`, o nome não muda.
- **Correção:** o `RadioGroup` com `required` mostra a mensagem do navegador
  embaixo do grupo quando o formulário tenta ir sem opção. Antes, ela ficava
  só no balão do navegador; no Chrome, o balão não chegava ao leitor de
  tela, porque o foco passa do campo escondido para a opção. Agora a
  mensagem fica ligada ao grupo e é anunciada, e some quando uma opção é
  marcada ou o formulário é limpo. O `error`, quando você passa um, vem no
  lugar dela.
- **Correção:** quando o envio para num campo inválido fora da tela, a
  página rola até ele com uma folga de 64 px em cima e embaixo
  (`scroll-my-16`), e a frase de erro aparece junto com o campo. Antes, o
  navegador rolava só o necessário para o campo aparecer, colado na borda da
  janela, e o erro podia ficar de fora. Vale para o `TextField`, o `Select`,
  o `Autocomplete`, o `NumberField`, o `CodeField`, o `ColorField`, o
  `FileUpload`, o `Checkbox`, o `Switch` e o `RadioGroup`. O desenho não
  muda: a folga só conta na rolagem. Ficam de fora o `Slider`, que nunca
  fica vazio, e o `Calendar`, que é mais alto que uma janela baixa. Um campo
  mais alto que a janela continua sem caber junto com o erro. No
  `RadioGroup`, a folga conta a partir da opção que recebe o foco, e o erro
  fica embaixo da última opção: quando o grupo está mais abaixo na página,
  ele aparece no pé da janela, e o erro pode ficar de fora. No
  `NumberField`, o mouse nos botões de menos e mais leva o foco ao campo sem
  rolar a página: perto da borda da janela, o botão continua embaixo do
  ponteiro.
- **Correção:** um campo controlado que recebe `undefined` no `value` volta
  ao valor de partida. Antes, ele mostrava a primeira escolha que tinha
  guardado: limpar por fora um `ToggleChipChoice`, um `NumberField` ou um
  `Slider` deixava o valor antigo na tela. Em desenvolvimento, essa troca
  mostra um aviso no console, uma vez por campo: `undefined` quer dizer que
  o campo guarda o próprio valor, e para esvaziar e continuar no controle o
  certo é `null` (num campo de texto, `""`). Vale para o `Select`, o
  `RadioGroup`, o `Autocomplete`, o `NumberField`, o `ToggleChipChoice`, o
  `Slider`, o `ColorField` e o `CodeField`. O `ToggleChipChoice` passou a
  aceitar `null` no `value`, controlado e sem escolha.
- **Novo:** o `Slider` ganhou a API dos outros campos: `label` (o nome
  visível, em cima da barra), `hint`, `description`, `error`, `errorLive`,
  `onBlur` e `form`. Com duas alças e `label`, o bloco vira um `fieldset`, e
  o nome, a `legend` dele. Com `error`, as alças ficam marcadas como
  inválidas (`aria-invalid`) e recebem o erro como descrição. O `value`
  aceita `null` e, no intervalo, a lista vazia: a barra volta ao valor de
  partida e continua controlada. O `ref` passou a ser `Ref<HTMLElement>`,
  porque com duas alças e `label` ele aponta para o `fieldset`. O
  `className` vale para o bloco inteiro (nome, barra, ajuda e erro), e a
  folga dos lados e o apagado do desativado passaram para a barra.
- **Mudança que pede ajuste:** o `Disclosure` com `open` passou a ser
  controlado de verdade. O clique no título (e o Enter e o Espaço) só chama
  o `onOpenChange`, e o bloco abre ou fecha quando você muda o `open`; se
  você não mudar, ele volta ao que o `open` diz. Antes, o navegador abria e
  fechava o bloco sozinho, e a tela e o seu estado podiam se separar. No
  TypeScript, o `open` pede o `onOpenChange` junto. Em JavaScript sem tipos,
  o `open` sem `onOpenChange` continua abrindo no clique, com um aviso no
  console em desenvolvimento. Para só dizer como o bloco começa, use
  `defaultOpen`.
- **Mudança que pede ajuste:** o traço do `Checkbox` com `indeterminate`
  fica depois de um clique, até você mudar a propriedade. Antes, o navegador
  tirava o traço no clique, com o `indeterminate` ainda `true`, e a caixa
  deixava de mostrar o que o app pedia. Quem calcula o `indeterminate` a
  partir dos itens, como no exemplo do "Todos", não precisa mudar nada. Quem
  contava com o navegador para tirar o traço precisa trocar os itens no
  `onChange` e calcular o `indeterminate` de novo.
- **Correção:** o `CodeField` com `readOnly` ou `disabled` não troca mais o
  código quando a pessoa cola um código inteiro. A troca no colar é do
  Hyperion e passava por cima das duas travas (o campo de código da Base UI
  faz a mesma conferência). Desativado, ele também não aceita um valor posto
  por script.
- **Correção:** no alto contraste do Windows, os números do `CodeField` com
  erro, conferindo ou desativado apareciam todos juntos em cima da primeira
  caixinha. O texto do campo é invisível, porque quem mostra os números são
  as caixinhas, e o sistema trocava essa cor invisível pela cor do texto.
  Agora o campo fica fora das cores forçadas (`forced-color-adjust: none`), e
  o anel de foco do alto contraste continua.
- **Novo:** o `ColorField` aceita `texts`, para trocar os textos do seletor
  de cor por outro idioma ou outro jeito de dizer. Antes ele só falava
  português ou inglês, pelo `locale`. Você passa só os textos que quer
  trocar, e o resto continua o do idioma; o tipo `ColorFieldTexts` sai do
  pacote. O valor da barra de matiz é uma função (`hueValue`), porque cada
  idioma tem a sua ordem e o seu plural: em português, "1 grau" e "220
  graus" (antes saía "1 graus").
- **Novo:** os tipos `ControlSize` (`"md" | "lg"`) e `ControlTone`
  (`"default" | "accent-2"`) saem do pacote, para tipar um componente seu
  que repassa o `size` ou o `tone` aos campos.
- **Correção:** no `FileUpload`, o nome do arquivo entra nas mensagens como
  foi escrito, e todo `{name}` do texto é trocado. Antes, um nome com `$&`,
  como "foto$&.png", saía como "foto{name}.png", e só o primeiro `{name}`
  era trocado.
- **Correção:** o `Carousel` sem JavaScript, ou antes de ele chegar, mostra
  os cartões de verdade. Antes, os primeiros cartões à vista eram cópias (as
  que deixam a fileira dar a volta), e o clique neles não fazia nada. As
  cópias agora nascem só no navegador. As setas e as bolinhas também, porque
  sem JavaScript não fariam nada: até lá ficam invisíveis, guardando o lugar
  para a página não pular.
- **Correção:** com as abas quebradas em mais de uma linha (um `flex-wrap`
  no `TabsList`), a barra da aba ativa fica embaixo da aba escolhida. Antes,
  ela ficava sempre no pé da última linha, embaixo de outra aba ou de um
  espaço vazio. Ao trocar de linha, a barra desliza na diagonal até a aba
  nova. Numa linha só, nada muda.
- **Correção:** o `TextWrap` (o texto sem viúva) não alarga mais uma célula
  de tabela ao colar as últimas palavras. A célula crescia, a tabela mudava,
  ele descolava para medir de novo, e o vaivém não acabava: a página ficava
  recalculando sem parar e, numa tabela que rola, a área às vezes saía do
  alcance do Tab. Agora a cola que alargaria o bloco volta um passo.
- **Correção:** o `Calendar` não quebra mais o `next build` de um app Next 16
  com Cache Components (o erro "encountered the unstable value `new Date()`
  in a Client Component"). O mês depende da data de hoje e agora é desenhado
  só no navegador; o HTML que vem do servidor traz o nome do calendário e um
  espaço do tamanho do mês, para a página não pular. O `<Suspense>` em volta
  dele deixa de ser preciso (se já tem, pode ficar).
- **Correção:** numa área (`container`) dentro de uma página com cabeçalho
  fixo, a lista do `Select` e do `Autocomplete`, o `MenuContent`, a dica do
  `Tooltip` e do `InfoTip` e o seletor do `ColorField` não abrem mais por
  baixo do cabeçalho (WCAG 2.4.11). Eles descontam a altura que a página
  declara no `scroll-padding-top` do `<html>`, a mesma que o navegador já
  usa para não esconder o foco atrás do cabeçalho. O mesmo vale embaixo: o
  que fica fixo no pé da página, como um botão flutuante, a página declara
  no `scroll-padding-bottom`. Direto na página, sem `container`, as listas e
  o seletor de cor também descontam essas faixas: aberta pelo teclado, a
  lista que entrava na faixa do cabeçalho fazia a página rolar, porque a
  Base UI leva a opção destacada à vista e o navegador a tirava de baixo do
  `scroll-padding-top` (visto num notebook de 1366 × 768). A dica e o balão,
  direto na página, ficam como antes. Sem esses `scroll-padding`, nada muda.
- **Correção:** a lista do `Select`, do `Autocomplete` e do `Menu` não rola
  mais a página para abrir. Ela abre do lado com mais espaço, em cima ou
  embaixo, encolhe até a borda da tela e rola por dentro, como nos outros
  design systems que pesquisamos. Antes, a página pulava de 160 a 360 px num
  notebook (1366 × 768) e, dentro de um `Dialog` ou de um `Drawer`, mexia na
  página escondida atrás do fundo escuro. No `Select` e no `Menu`, que abrem
  quando o botão do mouse é apertado, a página fica parada até o botão ser
  solto, também quando a Base UI leva o foco ao primeiro item. Antes, esse
  foco rolava a página com o botão ainda apertado, e o clique terminava
  noutro lugar. Vale também num app com `<html class="h-full">`, como o que
  o create-next-app cria, com a página rolada e o botão perto do topo da
  janela. A única rolagem que sobrou é a do piso da lista, na entrada logo
  abaixo.
- **Correção:** se o campo do `ColorField` estiver espremido, sem lugar para
  o seletor de cor, a página rola sem animação até ele ficar onde o seletor
  cabe (WCAG 2.4.11 e 2.4.7): no meio, no alto ou no pé do pedaço livre da
  tela, ou, se não cabe em nenhum, onde sobra mais espaço. Vale numa área
  (`container`) e fora dela, numa janela baixa, como a de 320 × 256 px que
  um notebook mostra com o zoom em 400%. Dentro de um `Dialog`, de um
  `Drawer` ou de uma barra fixa, a página não rola, porque o campo não
  andaria junto com ela.
- **Correção:** a lista do `Select`, do `Autocomplete` e do `Menu` e o
  seletor do `ColorField` nunca ficam mais baixos que uma área de toque e um
  respiro (`--ds-target-min` mais 1 rem; com a letra padrão do navegador, de
  16 px, são 44 + 16 = 60 px). Numa janela de 320 × 256 px, sem espaço em
  cima nem embaixo, o menu ficava com 20 px de altura e o item com foco
  sumia no corte (WCAG 1.4.10, 2.5.8 e 2.4.11). Quando o piso da lista não
  cabe nem em cima nem embaixo do campo, a página rola sem animação só o que
  falta para ele (24 px nessa janela), e só se o botão ou o campo que abriu a
  lista continuar à vista. Dentro de um `Dialog`, de um `Drawer` ou de uma
  barra fixa, ela não rola. Se nem assim couber, como com o campo colado no
  cabeçalho fixo, o piso pode passar um pouco da borda.
- **Correção:** fora de uma área, o seletor do `ColorField` também tem
  altura máxima e rola por dentro. Antes, numa janela de 320 × 256 px, ele
  abria com 410 px de altura e mais da metade ficava fora da tela, com o
  código da cor e o botão Fechar (WCAG 1.4.10 e 2.4.11).
- **Correção:** o texto do `InfoTip` passa a ser também a descrição do botão
  (`aria-describedby`). O leitor de tela lê o nome e a explicação juntos, com
  o balão aberto ou fechado. Antes, aberto pelo teclado, ele dizia só
  "expandido", e o Tab fechava o balão antes da leitura (WCAG 4.1.2 e
  1.3.1). Com o mouse, o balão que abriu porque o ponteiro parou em cima
  agora fica preso aberto com um clique; antes, o clique o fechava. Também
  fica preso o clique que chega logo depois de o balão abrir, no primeiro
  meio segundo: antes, nesse caso, o `onOpenChange` recebia um segundo
  "abriu" com o balão já aberto.
- **Correção:** a dica do `Tooltip`, o balão do `InfoTip` e a lista do
  `Select` nunca passam da largura que sobra até a borda da janela. Antes,
  esse limite só valia numa área (`container`), e numa janela estreita, como
  a de 320 px que um notebook mostra com o zoom em 400%, a dica podia sair
  da tela (WCAG 1.4.10).
- **Correção:** a dica do `Tooltip` e o balão do `InfoTip` usam a sombra das
  camadas (`--ds-overlay-shadow`), a mesma do menu, da lista e da janela.
  Antes usavam a sombra média direto, e trocar o token não mudava os dois.
  Na tela, a sombra da dica fica um pouco maior.
- **Correção:** o botão Fechar do `Toast` fica fora do Tab enquanto a Base
  UI o esconde do leitor de tela, até o foco ou o mouse chegarem aos avisos.
  O aviso urgente (`priority: "high"`) também, até o foco chegar aos avisos:
  o mouse em cima não o traz de volta. Antes, o Fechar tinha
  `aria-hidden="true"` e `tabindex="0"` ao mesmo tempo: o Tab parava num
  botão que o leitor de tela não anunciava (WCAG 4.1.2).
- **Correção:** com um aviso na tela, o Tab chega à área dos avisos, depois
  do último item da página. Antes, só o F6 levava o teclado ao aviso urgente,
  e quem não conhecia o atalho não chegava a ele nem ao Fechar dele (WCAG
  2.1.1). Com o foco
  na área, os avisos aparecem para o leitor de tela e entram no Tab; sem
  aviso, a área fica fora do Tab. O Shift+Tab na área volta para onde o foco
  estava antes de chegar a ela. O leitor de tela anuncia a área com o atalho
  no fim, como "Avisos (F6)": o componente acrescenta o " (F6)" ao
  `regionLabel`, e quem já passa o nome não muda nada.
- **Correção:** o aviso fica pelo menos 5 segundos na tela. Um `timeout`
  menor, no `ToastProvider`, no `add`, no `update` ou no `promise`, vira 5000,
  para dar tempo de ler (WCAG 2.2.1). O `timeout: 0` continua deixando o aviso
  na tela até a pessoa fechar.
- **Novo:** o `actionProps` do `useToast().add` desenha o botão de ação, como
  um Desfazer. Antes, a propriedade existia no tipo e nada aparecia; quem já
  a passava vai ver o botão. O aviso com ação não some sozinho e fica até ser
  fechado. O clique na ação não fecha o aviso: chame `close(id)` no
  `onClick`.
- **Correção:** ao abrir o seletor do `ColorField`, uma janela (`Dialog`) ou
  um painel (`Drawer`), o resto da página fica inerte (fora do Tab, do clique e do leitor de tela)
  desde o primeiro instante, quando o foco ainda está no botão que abriu.
  Antes, nesse intervalo, os controles da página já estavam escondidos do
  leitor de tela, mas o Tab ainda chegava neles (WCAG 4.1.2). Numa aba do
  Chromium em segundo plano, o intervalo durou quase um segundo.
- **Correção:** em inglês (sem `locale`), o nome de cada dia do `Calendar`
  traz o número como ele aparece no botão: "Tuesday, December 1, 2026", e
  não mais "December 1st". Com o ordinal, o nome não batia com o texto
  visível, e quem usa comando de voz ("clicar em 1") podia não achar o dia
  (WCAG 2.5.3). As palavras de "hoje" e de "escolhido" continuam vindo do
  `locale`; em português, nada muda.
- **Correção:** o dia do `Calendar` ocupa toda a largura da coluna, até
  44 px, em qualquer tela; a folga de 2 px fica só em cima e embaixo. Antes,
  ela ficava também dos lados. Numa tela de 320 px, dentro de um `Card` numa
  página com 32 px de margem, cada dia passa de 23 px para 27 px de largura e
  de altura. Com 23 px, ele ficava abaixo dos 24 px do WCAG 2.5.8 e só
  passava pela exceção do espaçamento. Onde a coluna tem 48 px ou mais, o
  dia continua com 44 px.
- **Correção:** com a lista aberta, o campo do `Autocomplete` perdia o nome
  no leitor de tela, porque a Base UI esconde do leitor o resto da página,
  rótulo incluído. Agora o nome vem também pelo `aria-labelledby` (WCAG
  4.1.2).
- **Correção:** no alto contraste do Windows, cada item da lista do
  `Select`, do `Autocomplete` e do `Menu` ganhava um contorno fixo, e a lista
  virava uma pilha de caixas. O mesmo contorno aparecia em volta da lista do
  `Autocomplete` e no campo parado do `NumberField`, que parecia ter o foco.
  A causa era o `outline-hidden` da 0.3.0: nesse modo, ele desenha o
  contorno o tempo todo. Os itens e o campo passaram para `outline-none`,
  porque o sinal de foco deles vem de outra peça (a cor de seleção no item,
  o anel na caixa do campo), e a lista só esconde o contorno quando recebe o
  foco. Agora só o item em destaque tem contorno.
- **Testes:** a auditoria de acessibilidade com a camada aberta, no Chrome,
  passou a cobrir a lista do `Select` e a do `Autocomplete`, além da janela,
  da gaveta e do menu. Um teste novo abre o `CodeField`, o `Select`, o
  `Autocomplete` e o `NumberField` com as cores forçadas do Windows e
  confere borda, contorno e cor de seleção.
- **Documentação:** o README mostra o `<script>` pronto para colar no
  `index.html` do Vite (um teste confere que ele é igual ao `modeScript`) e
  como passar o português (`locale="pt-BR"` e `locale={ptBR}`).
- **Documentação:** o README e a página Instalação mostram como carregar um
  componente com o `next/dynamic`. Os caminhos de `hyperion-ds/components/`
  exportam cada peça pelo nome e não têm `export default`. O exemplo junta as
  peças num arquivo `"use client"`, carrega esse arquivo pelo nome num
  segundo arquivo `"use client"`, como recomenda o guia de lazy loading do
  Next, e usa o menu numa página do servidor.
- **Documentação:** o README ganhou a seção Acessibilidade: os nomes que o
  leitor de tela lê e que cada componente pede (como o `closeLabel` do
  `ToastProvider` e o `aria-label` do botão só com ícone), o
  `render={<Button />}` nos botões que abrem um menu ou uma janela, o link
  "Pular para o conteúdo" e o `data-theme` junto com o `data-mode`. Ela leva
  ao `A11Y.md`, que vem no pacote.
- **Documentação:** o `A11Y.md` explica a violação `aria-hidden-focus` que
  o axe e o AccessLint acusam com o `Autocomplete` aberto. A Base UI esconde
  o resto da página do leitor de tela sem deixá-lo inerte. No teclado, o foco
  continua no campo, e o Tab e o Shift+Tab fecham a lista antes de o foco
  sair dele. É um risco pequeno e conhecido, aceito na auditoria de
  acessibilidade da 0.6.0.
- **Documentação:** a tabela de propriedades do `TextField` ganhou o `ref`,
  como as do `Select` e do `RadioGroup`: ele é o campo de digitar (com
  `multiline`, a caixa de várias linhas), e `ref.current.focus()` leva o foco
  a ele depois de um erro ao enviar, como no padrão Formulário.
- **Pacote:** o `package.json` que vai no `.tgz` não leva mais as
  `devDependencies` nem os `scripts`, que só servem dentro do repositório do
  Hyperion: as `devDependencies` traziam o `@repo/typescript-config`, que
  não existe fora dele, e os `scripts` rodavam arquivos que não vêm no
  pacote. Quem instala não percebe diferença.
- **Pacote:** um teste confere que o `.tgz` oferecido para baixar é o código
  de agora: os mesmos arquivos, o `dist/` montado a partir deles e o mesmo
  `package.json`. Na 0.5.0, o código mudou depois de o `.tgz` ser gerado:
  34 arquivos ficaram diferentes, e a documentação ensinava propriedades que
  o pacote baixado não tinha. O teste roda junto com os outros, antes de cada
  entrega.

## 0.5.0

Lançada em 02/12/2026, no pacote para baixar (ainda não está no npm). Traz o
pacote compilado, que funciona em qualquer projeto React com Tailwind, e as
correções da auditoria de código de 01/12. Catorze mudanças pedem ajuste de
quem usa (marcadas abaixo).

### Auditoria de 01/12

- **Mudança que pede ajuste:** o pacote vem compilado (JavaScript e os tipos
  do TypeScript, em `dist/`). Funciona em Next.js, Vite e qualquer projeto
  React com Tailwind, e o TypeScript de quem instala não confere mais o
  código do Hyperion com as regras dele. Pode tirar o `transpilePackages` do
  `next.config.ts` e o `allowImportingTsExtensions` do `tsconfig.json`. O
  GSAP, o `@gsap/react` e o Lenis viraram opcionais: instale os três só se
  usar o `hyperion-ds/motion`.
- **Mudança que pede ajuste:** o Tailwind mínimo é o 4.1 (o pacote já usava
  classes que só existem a partir dele).
- **Mudança que pede ajuste:** as escalas padrão de cantos e sombras do
  Tailwind saem, como já tinha acontecido com as cores: ficam só as do
  Hyperion (`rounded-sm` a `rounded-2xl`, `rounded-pill`, `shadow-sm`,
  `shadow-md`, `shadow-lg`, `shadow-brand` e `shadow-overlay`; `rounded-none`,
  `rounded-full` e os cantos de componente, como `rounded-button`,
  continuam). Somem `rounded` e `shadow`
  sozinhos, `rounded-xs`, `rounded-3xl`, `rounded-4xl`, `shadow-2xs`,
  `shadow-xs`, `shadow-xl`, `shadow-2xl`, `shadow-inner` e as famílias
  `inset-shadow-*`, `drop-shadow*` e `text-shadow-*`. Para o redondo, use
  `rounded-pill`.
- **Mudança que pede ajuste:** o `type` do `useToast().add` aceita só os tons
  que o Hyperion desenha (`"success"`); um aviso de erro vai num `Alert`.
- **Mudança que pede ajuste:** o `TabsList` exige um nome (`aria-label` ou
  `aria-labelledby`), como o `Carousel`, o `Reel` e a `Pagination`. Sem ele,
  o TypeScript avisa.
- **Mudança:** uma cor só para o que está escolhido: chips, caixas de marcar,
  rádios, paginação, passos e os pontos do carrossel usam o token
  `--ds-control-selected-bg` (com `-hover` e `-fg`), que aponta para os
  papéis novos `selected`, `selected-hover` e `selected-fg`. O padrão é a cor
  do botão da marca; no Pet, tudo fica no coral (no escuro, no coral claro,
  como o item atual do menu: o coral do botão com o mouse em cima ficava a
  2,7:1 sobre o azul-marinho). O `Calendar` continua com o dia escolhido em
  cores invertidas. Uma marca do gerador com botão claro ou escuro demais
  para isso usa a cor de destaque.
- **Mudança:** o texto do `Tooltip` vai em `content`, e as classes do balão em
  `popupClassName`. Os nomes antigos (`label` e `className`) funcionam até a
  1.0. Novos: `open`, `defaultOpen`, `onOpenChange` e `delay`.
- **Mudança que pede ajuste:** no "Crie sua marca", a paleta de uma marca com nome reservado
  ganha `brand-` na frente (`--ds-brand-coral-500`; antes, `-brand` no fim).
  Os nomes dos grupos de tokens (`shadow`, `radius`, `text`…) também são
  reservados.
- **Mudança:** as sementes do magenta (Viagens) e do teal (Finanças) cabem
  agora na tela comum (sRGB): saturação 0.192 e 0.088. Antes o navegador
  cortava a cor sem avisar; a diferença quase não se vê.
- **Novo:** o `CheckboxGroup` (grupo de caixas com nome, ajuda e erro, num
  `fieldset` de verdade; o erro chega pela descrição do grupo) e o
  `indeterminate` do `Checkbox` (o "selecionar todos" com só alguns
  marcados). São 54 componentes.
- **Mudança que pede ajuste:** o nome do `Calendar` (`label`) aparece em cima do mês; antes
  ele só existia para o leitor de tela. Se você já tinha um título ali,
  apague o seu ou use `hideLabel`. Novos: `required` (só impede desmarcar o
  dia: não bloqueia o envio sem data), `name` (a data vai no envio,
  AAAA-MM-DD), `description` e `error` (que chega pela descrição do grupo).
- **Novo:** o `Toast` ganhou `limit` (padrão 3: além dele, o mais antigo sai
  da tela; se o tempo dele não acabou, volta quando outro sai) e o tipo
  `ToastManager`.
- **Novo:** a `Disclosure` aceita `open` e `onOpenChange` (controlada); o
  `isIconName()`, o `cssCommentText()` e a lista
  `tokenGroups` passam a ser exportados.
- **Correção:** os campos que guardam o próprio valor (`Select`,
  `RadioGroup`, `Autocomplete`, `ColorField` e `FileUpload`) voltam ao valor
  de partida quando o formulário é limpo, junto com os nativos, também
  quando ficam fora do `<form>` e são ligados a ele pelo atributo `form`.
- **Correção:** um tema dentro de uma ilha clara (numa página escura) saía
  escuro; a sombra da marca (`--ds-shadow-brand`) acompanha um trecho escuro;
  o movimento lê os tempos no próprio trecho, e não no `<html>`.
- **Correção:** o contraste de fundos transparentes é medido no pior caso
  (a página, a seção e os cartões), e a meta AAA de um par não depende mais
  de uma palavra do rótulo. Entraram os pares do escolhido, também com o
  mouse em cima. São 1472 pares no piso AA (100%) e 983 de 1016
  pares de texto na meta AAA.
- **Correção:** o leitor de cor aceita o oklch() como o CSS escreve
  (porcentagem, `deg`, `turn`, matiz negativo e `none`); a transparência de
  uma referência só vai de 0 a 100; uma paleta que sai fora de ordem para com
  o motivo; o nome da marca não fecha mais o comentário do CSS gerado.
- **Correção:** o `tokens.json` confere o espaço de cor, o hexadecimal e o
  matiz de cada cor, e os tokens de componente de tempo e de número saem com
  o tipo certo.
- **Novo:** tokens para medidas que estavam soltas: `--ds-field-width-lg`
  (a caixa do `NumberField` grande), `--ds-overlay-inset` (o espaço entre o
  que abre por cima e a borda da tela: janela, aviso, e agora também menu,
  lista e dica, que antes ficavam a 12 px), `--ds-overlay-offset` (a
  distância de um flutuante até quem o abriu), `--ds-drawer-gap` (a faixa da
  página à vista ao lado do painel lateral), `--ds-drawer-max-height` (o
  painel que sobe de baixo), `--ds-opacity-veil` e `--ds-border-width-ring`
  (o véu e o anel em volta de um destaque, juntos na classe nova
  `spotlight`). O véu escuro atrás das janelas (`--ds-scrim`) passou para a
  fonte única dos fundamentos e, no `tokens.json`, mora em
  `base.color.scrim`.
- **Mudança:** a dica (`Tooltip`) segue o padrão do WAI-ARIA: quando o texto
  dela é diferente do nome do elemento (um atalho, uma explicação), o leitor
  de tela ouve o texto como descrição (`aria-describedby`); quando é igual,
  não se repete.
- **Novo:** o resultado do `createBrand` diz quando o escolhido foi para a
  cor de destaque e por quê (`selectedOnAccent`, com o contraste medido), e
  o `themeCss` escreve os comentários em inglês com `lang: "en"`.
- **Mudança:** o sinal do item escolhido no `Select` usa a cor do escolhido,
  como os outros controles.
- **Correção:** os scripts mostram o erro do Biome e apagam a pasta
  temporária; o `create-component` confere tudo antes de escrever o primeiro
  arquivo.
- **Testes:** a auditoria de acessibilidade (AccessLint) roda em todos os 54
  componentes, os formulários são testados de verdade (envio e limpeza), e a
  suíte inteira roda em 8 segundos.
- **Documentação:** a Instalação vale para qualquer projeto React com
  Tailwind e ganhou a seção "Em projeto que já existe" e os navegadores
  suportados; a Governança ganhou os guias "Da 0.4 para a 0.5" e "Da 0.3
  para a 0.4"; o `PauseButton` explica o `data-paused` escrito no HTML; e as
  tabelas de propriedades foram conferidas com o código.
- **Mudança que pede ajuste:** o `ToggleChip` ligado mostra um visto antes
  do texto, como o chip de filtro do Material, e fica cerca de 24 px mais
  largo (decisão do Franklin sobre um ponto que a auditoria deixou com ele).
  A escolha única (`ToggleChipChoice`) não tem visto: com um chip ligado, a
  pessoa vê se ali os chips se somam ou se cabe uma opção só. Se o texto do
  chip tinha um sinal de certo (✓) ou um ícone, tire. Confira as fileiras de
  chips que já encostam na borda. O `toggleChipVariants()` não desenha o
  visto: ele vem só com o componente.
- **Correção:** no alto contraste, o anel de foco usa a cor do texto do
  sistema também no chip ligado e na opção escolhida. Na cor do tema, ele
  quase sumia quando o modo do site era diferente do modo do sistema.
- **Novo:** a classe `forced-ring-on-selected`, para o anel de foco
  desenhado por dentro de um item cheio da cor de seleção do sistema, como
  o link da página atual num menu lateral. O item em destaque do `Menu`, do
  `Select` e do `Autocomplete` já usa.

### Antes da auditoria

- **Mudança que pede ajuste:** um nome só para o mesmo botão: no `Reel`,
  `prevLabel` virou `previousLabel`, como no `Carousel` e na `Pagination`.
- **Mudança que pede ajuste:** um padrão de idioma só: o `ColorField` troca
  `lang="pt"` por `locale` ("pt-BR", "en"…), e o `FileUpload` deixa de usar o
  idioma do navegador. Os três (com o `Progress`) usam "en" quando nada é
  passado.
- **Mudança que pede ajuste:** o `tokens.json` segue de verdade o formato
  dos design tokens do W3C (DTCG 2025.10): tempos, curvas, sombras, medidas,
  pesos e fontes saem como objetos e listas, não como texto de CSS; o que
  aponta para outra variável vira apelido; os tokens de componente saem para
  cada marca e modo (`component.<marca>.<modo>.<grupo>`). Medida fluida sai no
  tamanho do computador, com a fórmula em `$extensions`; o que não tem
  tradução (em, ch, svh) fica em `$extensions["com.franklindesigner.hyperion"].cssOnly`. O
  token que tem o nome do próprio grupo sai como `$root` (`base.gutter.$root`),
  o nome que o formato reserva para isso. Um teste confere cada token contra
  o formato.
- **Mudança:** os cantos com nome de componente primeiro, como os outros
  tokens de componente: `--ds-button-radius`, `--ds-device-radius` e
  `--ds-device-screen-radius`. Até a 1.0, o nome antigo `--ds-radius-button`
  ainda troca o canto do botão numa marca própria, e `--ds-radius-device` e
  `--ds-radius-device-screen` ainda servem para ler o valor.
- **Novo:** README em inglês (`README.en.md`), com o endereço da
  documentação, como relatar um problema e as licenças de terceiros (o GSAP
  tem licença própria, que não é MIT); o `package.json` ganha `description`,
  `homepage`, `bugs` e `keywords`.
- **Mudança que pede ajuste:** o `className` do `Dialog`, do `Menu` e das
  `Tabs` aceita só texto. Uma função ali sumia sem aviso; agora o TypeScript
  avisa.
- **Novo:** a cor opcional `accent-2-strong`, a cor de apoio quando ela marca
  um controle (a alça do `Slider`, a caixinha do `CodeField`, a caixa do
  `NumberField`), com 3:1 conferido no teste. No Pet, o azul das formas era
  claro demais para isso.
- **Novo:** a cor opcional `track`, a trilha vazia de um controle (a barra do
  `Slider` no tom `accent-2`): o cinza mais claro com 3:1 sobre o fundo,
  conferido no teste de contraste.
- **Novo:** a variante `page-dark:`, que segue só o modo da página (o
  `<html>`), e o `isBrandIdAvailable()`, que diz se um id serve para uma marca
  nova.
- **Correção:** a variante `dark:` segue o `data-mode` mais perto: um trecho
  escuro dentro de uma página clara é escuro.
- **Correção:** `Select` e `RadioGroup` aceitam `value={null}`: controlados e
  sem nada escolhido.
- **Correção:** o `createBrand()` devolve `undefined` com um id vazio, fora do
  formato ou de uma marca pronta, em vez de lançar erro ou passar por cima
  dela.
- **Correção:** o conferidor de ícones lê o que o `<g>` declara e recusa
  etiquetas como `clipPath`.
- **Correção:** `motion-fill`, `motion-kenburns` e a cortina respeitam o
  movimento reduzido dentro do próprio pacote.
- **Novo:** a cor de estado em tons: `success`, `warning`, `info` e `danger`
  ganham `-bg`, `-subtle`, `-strong` (texto, 7:1) e `-solid` (com
  `status-solid-fg`), como as cores de apoio. O teste de contraste confere
  1.408 pares.
- **Novo:** os tamanhos do `Dialog` (`size` sm, md e lg) e larguras por token
  no `Dialog`, `Drawer`, `Toast`, `Tooltip`, `InfoTip`, `Menu` e no seletor do
  `ColorField` (`--ds-dialog-width-md` e parecidos): uma marca pode trocar.
- **Novo:** variantes que as telas pintavam por fora: `Section` com `tone`
  (subtle, band) e `divider`; `Container size="media"`; `Heading` com os
  tons `brand` (só com tamanho de 24 px para cima, `heading-lg` em diante: a
  cor do botão passa no contraste de letra grande, não no de texto; o
  TypeScript avisa) e `inverse`; `Avatar bordered="subtle"`; os cantos xl e 2xl do
  `Card` por token.
- **Novo:** as classes `focus-ring` e `focus-ring-within` (o contorno de foco
  pelos tokens), a camada `z-raised`, os pesos `light` e `extrabold`, e a
  fonte do tema Pet no próprio tema.
- **Mudança que pede ajuste:** as escalas padrão de peso e de entrelinha do Tailwind saem:
  ficam só as do Hyperion (`font-normal` vira `font-regular`,
  `leading-relaxed` vira `leading-body`). Os componentes usam os estilos de
  texto do sistema (`text-label-*`, `text-body-*`, `text-caption`); a
  entrelinha de alguns rótulos ficou uns pixels mais justa.
- **Mudança que pede ajuste:** tempos, curvas, escalas e sombras moram na fonte única
  (`foundations.ts`, com `introTotalMs` e `introReplayMs`), e a altura padrão
  do cabeçalho (`--ds-header-height`) passa a ser neutra, 4rem: cada produto
  põe a do seu.
- **Correção:** o `cn()` conhece as classes de desenho (`bg-dots`,
  `text-gradient`, `mask-fade`…): `bg-bg` não apaga mais os pontinhos.

- **Novo:** o `PauseButton` (botão de pausar), para tudo o que se move
  sozinho por mais de 5 segundos (WCAG 2.2.2). O nome troca com o estado
  (Pausar, Continuar), some para quem pediu menos movimento e pode pausar um
  bloco que não sabe dele (`controls`, que marca o bloco com `data-paused`).
  O site tinha quatro botões de pausar feitos à mão; agora todos são este.
- **Novo:** três peças que nasceram no site e já apareciam em mais de um
  projeto: o `BackLink` (o link "voltar" em pílula, com `linkAs` para o
  Link do Next), o `SkipLink` ("Pular para o conteúdo", WCAG 2.4.1) e o
  `ModeToggle` (o botão de modo claro e escuro, com `useMode()`,
  `modeScript` e `modeStorageKey`). A escolha fica na chave `hyperion-mode`
  (a antiga, `mode`, ainda é lida), e o botão acompanha outras abas e o
  modo do sistema.
- **Novo:** quatro peças que as telas faziam por fora: o `Slider`
  (controle deslizante, com uma alça ou duas), o `InfoTip` (dica que abre
  com o toque, que o Tooltip não faz), o `CodeField` (código em caixinhas,
  um campo só por baixo) e o `NumberField` (número com menos e mais, que
  envia o número e não o texto formatado). O `NumberField` e o `CodeField`
  têm o `md` de 48 px, a altura de todo campo, e um `lg` de 72 px
  (`--ds-field-height-lg`); as caixinhas do `CodeField` médio têm a borda
  fina dos outros campos médios. O tom de cor se chama `default` ou
  `accent-2` no `NumberField`, no `CodeField` e no `Slider`, que pinta a
  parte escolhida na cor do escolhido. Os três voltam ao valor de partida quando o
  formulário é limpo, sem tirar o foco de onde estava.
  O filtro de idade do AdotaPet e os Dias 1 e 2 dos 365 dias passaram a usar
  essas peças. São 53 componentes.
- **Correção:** os cartões-cópia das pontas do `Carousel` aparecem na tela e
  agora respondem ao clique e ao toque como os de verdade. Continuam fora do
  leitor de tela e do Tab.
- **Novo:** o `ToggleChipChoice`, a escolha única do ToggleChip (um chip
  ligado por vez), no padrão de grupo de rádio (WAI-ARIA): uma parada só no
  Tab, e as setas trocam a escolha; volta à escolha de partida quando o
  formulário é limpo. As telas montavam essa conta à mão em 12 lugares.
- **Novo:** a classe `cardLinkClassName`, para o link de dentro cobrir o
  cartão inteiro; o `Card interactive` já é a referência dela (`relative`).
  Era feito à mão em 6 lugares.
- **Novo:** a cor opcional `brand-subtle`, fundo suave na cor do botão da
  marca, com o par `fg` sobre ela no teste de contraste (1176 pares). O
  `BackLink tone="brand"` usa ela.
- **Novo:** o `modeScript`, o script do `<head>` que liga o modo guardado
  antes de a página aparecer.

- **Mudança:** os tamanhos de letra fluidos (`text-lg` até
  `text-display-2xl`) só chegam ao máximo em telas de 1920 px. Antes
  chegavam perto de 1300 px, e um notebook com a escala do Windows em 125%
  mostrava as letras do tamanho de um monitor grande. O mínimo e o máximo
  de cada um continuam os mesmos.

- **Novo:** o gerador de marcas (`createBrand`, "Crie sua marca") ganhou
  três fontes do Google Fonts, com licença livre: a **Unbounded** (larga e
  arredondada, com cara de cartaz de festa, boa para títulos) e a **Rubik**
  (arredondada, para o texto). Depois entrou a **Sora** (geométrica e
  larga, com números fáceis de ler de longe, boa para títulos e texto). São
  13 fontes do Google Fonts, além da fonte do sistema.
- **Correção:** um link para um ponto da mesma página que mora numa área que
  rola sozinha (com `data-lenis-prevent`, como a tela de um dia do Daily UI)
  agora rola essa área até o destino, mesmo quando ela está reduzida com
  `scale`, e não a janela. Antes, o link não levava a lugar nenhum.
- **Novo:** o `Badge` ganhou o `size` (`sm`, o de sempre, e `md`, maior e em
  negrito), para quando a etiqueta é a informação principal, como a situação
  de um item por cima de uma foto.

## 0.4.0

Lançada em 30/11/2026, no pacote para baixar (ainda não está no npm). Traz a
cor `band`, uma entrada por componente no pacote e correções de foco e de
leitor de tela. Uma mudança pede ajuste: o `pauseLabel` do `Marquee` passou a
ser obrigatório.

- **Novo:** a cor opcional `band`, para uma faixa de destaque com texto por
  cima. O padrão é o fundo de seção (`bg-subtle`), então nada muda numa marca
  que não a define; o teste de contraste confere o texto, o texto secundário,
  o link e o contorno de foco sobre ela, e também o texto secundário e o
  foco sobre o realce (`highlight`). **Mudança de
  contrato:** `accent-2` e `glow` são só para formas e enfeites, nunca para
  fundo de texto. No Pet, as faixas com texto passaram para `band` e os
  selos, cartões e resumos com texto para `highlight`, com as mesmas cores de
  antes.
- **Novo:** o `Chapter` ganhou o `layout="media"`: o texto de um lado e uma
  tela (`media`) do outro, numa coluna mais larga. `mediaSide` (`"end"` ou
  `"start"`) troca o lado no computador, para a página alternar em
  ziguezague; no celular, a tela fica embaixo do texto.
- **Novo:** tokens do botão para as bordas do de contorno
  (`button-secondary-border` e `button-secondary-border-hover`) e para o
  fundo de hover do de contorno e do sem fundo (`button-quiet-bg-hover`). O
  padrão de cada um é a cor de antes, então nada muda na tela.
- **Novo:** a classe `on-image`, para áreas sobre uma foto com um véu escuro
  por cima. Ela troca só os tokens do botão: a borda do de contorno
  (`secondary`) fica na cor do texto e, no hover, na cor da marca, e o fundo
  de hover dele e do sem fundo (`ghost`) vira a cor da marca transparente
  (`button-on-image-bg-hover`). Sem ela, o hover era um bloco opaco por cima
  da foto. Use num bloco de dentro do trecho com `data-mode`, nunca no mesmo
  elemento.
- **Correção:** `motion-scale` agora vai sempre do tamanho de partida até o
  tamanho inteiro. Um bloco com `data-scale-top` pode nascer no tamanho de
  partida pelo CSS (por exemplo, `motion-ok:[transform:scale(0.8)]`), e assim
  não aparece inteiro e encolhe quando a animação carrega.
- **Mudança que pede ajuste:** no `Marquee`, a propriedade `pauseLabel`
  passou a ser obrigatória. A faixa anda sozinha por mais de 5 segundos, e a
  WCAG 2.2.2 pede um jeito de parar pelo teclado e pelo toque. Quem usava a
  faixa sem o botão de pausar precisa passar o nome dele, por exemplo
  `pauseLabel="Pausar a faixa"`.
- **Correção:** o campo com sugestões (`Autocomplete`) não trava mais depois
  da primeira letra. O resto da página só fica inerte com o foco dentro de uma
  camada que esconde a página: a janela (`Dialog`), a gaveta (`Drawer`) e o
  seletor do `ColorField`. Com a lista de sugestões aberta, o campo e o resto
  da página continuam livres, e o Tab segue para o próximo item. Um
  `Autocomplete` dentro de uma janela não destrava mais a página de trás.
- **Correção:** com um `Menu`, um `Select` ou uma janela aberta, o Tab não
  some mais para a barra do navegador: as sentinelas de foco da Base UI (que
  levam o Tab ao lugar certo) ficam fora do inert.
- **Novo:** cada componente também tem uma entrada própria no pacote,
  `hyperion-ds/components/<arquivo>`, com o nome do arquivo em
  `src/components` (por exemplo `hyperion-ds/components/menu`). Um arquivo
  pode trazer vários componentes: `TextField`, `Checkbox` e `Switch` vêm de
  `hyperion-ds/components/field`; `Heading` e `Text`, de
  `hyperion-ds/components/typography`. Ela serve para carregar um componente
  só quando ele aparece na tela (com `next/dynamic` ou `import()`), sem trazer
  o pacote inteiro. O jeito de sempre, `import { Menu } from "hyperion-ds"`,
  continua igual.
- **Correção:** o `TextWrap` não mexe mais no texto de um trecho que o React
  começou a assumir e largou, enquanto esperava um pedaço carregado sob
  demanda. Antes, se esse pedaço atrasava, o React acusava diferença (erro
  #418) e redesenhava o trecho, e o foco ia para o topo da página.
- **Correção:** os avisos do `FieldError`, do `Alert`, do `FileUpload` e do
  `Spinner` levam o `aria-live` escrito, além do `role`. Com uma janela, uma
  gaveta, o seletor do `ColorField` ou a lista do `Autocomplete` aberta, a
  Base UI esconde o resto da página do leitor de tela e só poupa as áreas
  que têm esse atributo. No `Alert`, o `aria-live` vem também quando você
  passa `role="status"` ou `role="alert"`.
- **Correção:** a lista de sugestões do `Autocomplete` leva o nome do campo.
  Antes, o leitor de tela anunciava só "lista".
- **Correção:** no `Marquee`, o nome do interruptor de pausar fica só nele
  (`aria-label`). Antes, ele também vinha num texto escondido ao lado e era
  lido duas vezes no modo de leitura.

## 0.3.0

O Hyperion vira um sistema que dá para usar de
dois jeitos, os dois completos: como ele vem, com uma das marcas prontas, ou
com a sua marca por cima.

### Cores em quatro camadas

- Fonte única das cores em `src/tokens`: paletas de 11 tons (50 a 950) numa
  régua única, a escolha de paletas de cada marca, o mesmo mapa de papéis para
  todas as marcas e os tokens de componente. O CSS (`primitives.css`,
  `semantic.css`, `components.css`, `themes/*.css`) e o `tokens.json` agora
  são gerados: `tokens:build` escreve e `tokens:check` falha se alguém editar
  um arquivo gerado à mão.
- No claro, o botão principal de cada marca ficou igual. No escuro, ele mudou
  um pouco no Portfolio, no Viagens e no Finanças. O texto principal, os
  fundos e as cores de sucesso, aviso e erro também mudaram um pouco para
  seguir a régua; confira as telas nos dois modos.
- Cada marca tem o próprio arquivo (`themes/viagens.css`, `pet.css`,
  `financas.css`). `themes/portfolio.css` e `themes/projects.css` continuam
  valendo.
- Tema (`data-theme`) e modo (`data-mode`) funcionam juntos no `<html>` e em
  qualquer trecho que tenha os dois atributos (um trecho com modo próprio leva
  também o `data-theme`).
- O AdotaPet passa a usar o vermelho de erro comum a todas as marcas.
- **Exige ajuste de quem lia o `tokens.json`:** as cores saíram de `themes` e
  estão em camadas (`primitive`, `theme` e `semantic`, ao lado de `component`
  e `base`), com apelidos no formato DTCG. Quem lia
  `themes.portfolio.light.color` passa a ler `semantic.portfolio.light.color`.
  O valor de cada cor agora é um apelido para a camada de baixo ou um objeto
  DTCG com o hexadecimal. Os cantos e as sombras de cada marca foram para
  `theme.<marca>.<modo>`, e o `radius.2xl` saiu do JSON (ele é calculado a
  partir do `xl`).

### Crie sua marca

- `createBrand` (em `hyperion-ds/tokens`) monta uma marca inteira a partir de
  uma cor, em hexadecimal, `rgb()` ou `oklch()`: a cor entra exata no botão principal,
  com texto branco ou escuro, o que passar no contraste; no escuro ela fica
  quando aparece sobre o fundo (3:1), senão o botão usa o tom 400. Ao passar
  o mouse, o botão vai para o tom vizinho mais escuro, também nas cores
  claras; o mais claro só entra quando o texto não passaria no contraste.
  Com uma primária bem clara (nos tons de cima da régua, até o 300, como um
  verde-limão ou um amarelo) e uma secundária, os links, o foco e as opções
  marcadas (`accent`, e o realce que segue ele) vêm da secundária: a primária
  escurecida até ter contraste virava um tom apagado. O botão e o brilho
  continuam na primária.
- `useInertOutside`, exportado: deixa o resto da página inerte enquanto uma
  camada modal feita direto na Base UI está aberta (a janela e a gaveta do
  Hyperion já usam).
- Até três cores, usando a regra 60-30-10 como referência: os cinzas cobrem
  a maior parte da tela, a primária fica nas ações (botão principal, links,
  foco), a secundária (`secondary`) vai no fundo de seção (`bg-subtle`: seções
  alternadas, alertas, tabela, trilho do `Progress`, campos desativados) e
  nas formas decorativas (`accent-2`), e a terciária (`tertiary`) vai no
  realce (`highlight`) e no brilho decorativo (`glow`). As duas são
  opcionais: sem secundária, o fundo de seção fica cinza e as formas ficam
  azuis; sem terciária, o realce e o brilho usam tons da primária. Cada cor
  entra exata no tom de claridade mais parecida da sua paleta.
- A opção `support` do `createBrand` (e a lista `brandSupports`), que
  apareceu no pacote para baixar desta versão, saiu: no lugar dela entrou a
  `secondary`.
- `suggestHarmony` sugere a secundária e a terciária a partir da primária, em
  três combinações da roda de cores: análoga, complementar (a secundária
  oposta e a terciária ao lado da primária) e tríade.
- Um tema pode trazer as próprias paletas (`palettes`), geradas pela mesma
  régua. `themeCss`, `dtcgColors`, `brandTokensJson` e `brandThemeSource`
  devolvem o CSS, o JSON e o arquivo do tema.
- `createBrand` também escolhe a forma dos botões (`buttons`: `sharp`, 4 px;
  `soft`, 12 px; ou `pill`, o padrão), separada dos cantos, e as fontes dos títulos e do texto
  (`displayFont` e `bodyFont`), de uma lista de fontes livres do Google Fonts
  (`brandFonts`). `buttons` entrou no lugar de `pill`, que apareceu no pacote
  para baixar desta versão. No CSS, cada fonte procura primeiro a variável
  do next/font (`--font-brand-display`, `--font-brand-body`) e depois o nome
  da fonte; no JSON, sai como `fontFamily`.
- Página nova "Crie sua marca", com o gerador vivo, os 50 pares de
  contraste nos dois modos e o arquivo para copiar ou baixar. Os ajustes
  ficam em três grupos (Nome e cores; Cinzas e formas; Tipografia), e a
  prévia fica ao lado, acompanhando a rolagem.

### Tokens e fundamentos

- Cores de apoio: 11 cores que não são da marca e não dizem certo ou errado
  (azul, laranja, verde-água, magenta, amarelo, índigo, verde, rosa, lima,
  lilás e cinza), para etiquetas, passos, avatares, ilustrações e gráficos.
  Cada uma tem cinco tons: `support-blue-bg` (fundo de área),
  `support-blue-subtle` (etiqueta), `support-blue` (forma e gráfico, nunca
  texto), `support-blue-strong` (texto colorido) e `support-blue-solid`
  (cheio, com `support-solid-fg` por cima). `chart-1` a `chart-8` dão a ordem
  das séries de um gráfico. Classes prontas (`bg-support-blue-subtle`,
  `text-support-blue-strong`, `fill-chart-1`…). Cinco paletas novas na
  biblioteca: `yellow`, `lime`, `aqua`, `indigo` e `fuchsia`. O teste de
  contraste confere 8 pares por cor, em toda marca e todo modo.
- `Badge` e `Avatar` ganharam a propriedade `color`, com uma das 11 cores de
  apoio: o Badge no tom suave, com texto `fg`, e o Avatar no tom cheio, com
  as iniciais em `support-solid-fg`. Para várias categorias que precisam se
  diferenciar, como Macho e Fêmea.
- O AdotaPet troca o bege e os tons bebê por faixas em azul bem claro, texto
  azul-marinho, lilás claro nos selos e modo escuro azul-marinho; o coral do
  botão não muda.
- Tokens de componente (`--ds-button-*`, `--ds-field-*`, cartão, selo,
  janelas e listas, dica), com classes prontas (`bg-button-primary`,
  `rounded-field`, `shadow-overlay`…). Por padrão apontam para os papéis.
- 18 estilos de texto (`text-display-2xl` a `text-code`), cada um com tamanho,
  entrelinha, espaço entre letras e peso. `Heading` e `Text` usam os estilos;
  os tamanhos antigos continuam valendo.
- Pesos, cantos (com `none`), espessura de borda (`border-thick`), opacidade
  (`opacity-disabled`), tempos (`instant` a `slower`) e curvas, pontos de
  quebra e grid (`grid-columns`: 4, 8 e 12 colunas) viram tokens.
- O sobretítulo (`Eyebrow`) ganhou entrelinha fixa de 1,5 (1 px a mais).
- Os tamanhos `display` (mínimo de 2,75rem para 2,8rem) e `display-2xl`
  (máximo de 9,5rem para 8,125rem) foram ajustados para o texto dobrar com o
  zoom do navegador (WCAG 1.4.4). Um teste confere a conta em todos os
  tamanhos.
- Largura nova `--ds-container-media` (`max-w-media`, 72rem): imagens e
  diagramas largos dentro de uma faixa larga, como as telas de um estudo de
  caso.
- Largura nova `--ds-container-narrow` (`max-w-narrow`, 56rem): um bloco
  centrado, como o título e a frase que abrem uma seção. O `Container`
  ganhou `size="narrow"`.
- Espessura nova `--ds-border-width-bar` (4 px, `border-l-bar`,
  `border-t-bar`): a faixa de destaque do `Alert` e dos títulos de seção.
- Camada nova `--ds-layer-behind` (`z-behind`): enfeite atrás do conteúdo,
  dentro de um bloco com `isolate`. O `Backdrop` usa.
- Classe `top-below-header`: o que gruda ao rolar para logo abaixo do
  cabeçalho fixo, com 2rem de respiro. Um trecho com cabeçalho de outra
  altura só troca o `--ds-header-height` ali.
- `cn()` conhece todos os nomes próprios do sistema. Antes, `border-l-bar`
  era lida como cor e apagada pelo `border-accent` ao lado; faltavam também
  `media`, `narrow`, `chapter`, `title`, `below-header`, `reel`,
  `device` e `behind`. Um teste lê os nomes do CSS e falha se algum ficar
  de fora.

### Componentes

- `Alert`: o tom `info` usa a cor nova `info` (azul, igual em todas as
  marcas), e não mais a cor de destaque da marca, que no AdotaPet é vermelha e
  parecia erro. Agora os quatro tons seguem o padrão de toda plataforma: erro
  vermelho, aviso amarelo, sucesso verde e informação azul. `info` é uma cor
  opcional (padrão `blue.600` no claro e `blue.300` no escuro), com classe
  pronta (`text-info`, `border-info`) e dois pares novos no teste de contraste.
- `Disclosure`: propriedade `hover` (`"title"` ou `"icon"`), para o retorno
  ao passar o mouse ficar só na seta. Correção: o fundo do título, na caixa,
  saía com cantos quadrados (o `inherit` não passa pela camada interna do
  `<details>`); agora usa os mesmos cantos da caixa.
- Cada componente é base ou composto; o `Select` usa a mesma caixa do campo e
  a `Pagination` usa as alturas do botão.
- `componentNames`: a lista oficial dos 45 componentes, conferida por teste.
- Componente novo `ColorField` (campo de cor): a pessoa cola o código da cor
  (hexadecimal, rgb() ou oklch()) ou abre o seletor pelo quadradinho com a
  cor, com o quadrado de saturação e brilho, a barra de matiz e o
  conta-gotas (onde o navegador deixa). Feito sobre o Popover e o Slider da
  Base UI; o quadrado são duas barras de verdade, para teclado e leitor de
  tela. O foco fica dentro do seletor, como numa janela, e o botão "Voltar
  para" devolve a cor de quando ele abriu.
- Componente novo `Carousel` (carrossel): uma fileira de cartões que passa
  para o lado pelas setas, pelas bolinhas, arrastando com o mouse ou com o
  dedo; nada anda sozinho. Responde ao próprio espaço (`@container`), não à
  largura da tela: num espaço estreito, um cartão e as pontas dos vizinhos; a
  partir de 36rem, um cartão inteiro no meio e metade de cada vizinho; a
  partir de 56rem, três cartões. As bolinhas aparecem a partir de 28rem de
  espaço; abaixo disso, `3 / 9` entre as setas. A fileira dá a volta: depois do último cartão vem
  o primeiro, sem espaço vazio nas pontas (cópias só de desenho, com
  `aria-hidden` e `inert`). A bolinha atual é uma pílula na cor da marca
  (no escuro, `accent`) que desliza até a escolhida. Feito
  com a rolagem do navegador e encaixe (scroll-snap). O arraste com o mouse
  só começa depois de 6 px, para um clique em link ou botão dentro do cartão
  continuar funcionando. Segue o padrão de carrossel do WAI-ARIA: a fileira é
  uma região com nome que recebe o foco, cada cartão é um grupo com nome, a
  bolinha atual tem `aria-current` e o leitor de tela ouve onde está depois
  de usar os botões. O cartão do centro ganha `data-active`, para quem usa
  destacar com o prefixo `group-data-[active=true]/slide:` (e a classe
  `on-inverse`, se o destaque inverter as cores). Com movimento reduzido, a
  troca pula direto. Todos os textos chegam por propriedade.
- `Toast` ganha o aviso de sucesso: `toast.add({ type: "success", … })` deixa
  o aviso verde bem clarinho, com o sinal de certo num círculo verde. Tokens
  novos `toast-success-bg` e `toast-success-border`, misturas do `success`
  com o fundo dos avisos, que acompanham o modo.
- `ToggleChip` marcado passa a usar a cor da marca (`brand` e `brand-fg`),
  como o botão principal, no lugar da cor do texto.
- Item em destaque nas listas (`Menu`, `Select`, `Autocomplete`): o fundo
  agora é um tom bem clarinho da cor do contorno (`ring`), para os dois
  combinarem em toda marca. Tokens novos `list-item-highlight` e
  `list-item-pressed`.
- Componente novo `Rating` (nota em estrelas): mostra uma nota inteira, de 0
  até `max` (padrão 5), em dois tamanhos (`sm`, 20 px, e `md`, 24 px, o
  padrão). Só mostra: não é campo. O leitor de tela ouve o `label` uma vez
  só. Tokens novos: `rating-star` e `rating-star-edge` (miolo dourado vivo e
  contorno dourado mais fundo, da paleta nova `gold`, iguais nos dois modos) e
  `rating-star-empty` (`border-control`, o contorno dos campos). Os contornos
  passam de 3:1 em fundo claro e escuro (critério 1.4.11). Dentro de
  `on-inverse`, o contorno da estrela vazia troca sozinho pela cor do fundo.
- Ajudantes em `hyperion-ds/tokens` para desenhar as escolhas de uma marca:
  `brandCornerRadius`, `brandButtonRadius`, `brandNeutralPalette`,
  `systemFontStacks` e a lista `brandFontInfo` (nome de cada fonte).
- `Select` e `RadioGroup`: cada opção aceita `preview`, um desenho pequeno
  antes do texto (a amostra de uma fonte, de uma cor, de uma forma). É
  enfeite: o leitor de tela continua ouvindo só o texto.
- `inheritTheme`: janelas, menus e dicas abertos num trecho com `data-mode`
  próprio seguem o modo desse trecho.
- Ícone dentro do botão: o tamanho pedido no `Icon` passa a valer.
- `Badge` ganhou a variante `highlight`, no realce da marca (a cor terciária,
  quando a marca tem uma). Nas marcas prontas, só o AdotaPet tem realce
  próprio; nas outras, ela fica igual à `accent`.
- `Autocomplete`: a altura e o contorno da lista aberta vêm dos tokens do
  campo (`--ds-field-height`), com a mesma aparência de antes.
- `Marquee`: a propriedade `playLabel`, que não fazia nada desde a 0.2, saiu.
  Quem ainda passa só precisa apagar.
- `Select` e `Menu`: o item em destaque usa a cor de seleção do alto contraste do
  Windows, como o `Autocomplete` (a janela e o item agora são as mesmas peças
  nos três).
- Título do `Dialog` e do `Drawer` com o estilo `text-heading-md` (o
  mesmo tamanho de antes).
- `Drawer`: a medida de tela baixa vigia também o que entra depois de a
  gaveta abrir.
- `FileUpload`: nome de arquivo longo quebra no fim da linha, e não no meio
  de qualquer palavra.
- `Drawer`, `Autocomplete` e os itens de lista usam `outline-hidden`: no
  alto contraste do Windows o contorno de foco continua aparecendo.
- `ToggleChipGroup` (junto do `ToggleChip`): o grupo com nome para os chips,
  com `label` sempre visível, `description` (lida junto com o nome do grupo,
  boa para dizer por que uma opção está desativada), `layout`: `stacked`
  (o nome em cima, o padrão) ou `inline` (o nome e os chips na mesma linha),
  e `weight`: `semibold` (o padrão) ou `bold`, para marcas de rótulos mais
  fortes, como o AdotaPet.
  Quem liga e desliga cada chip é quem usa, então o mesmo grupo serve para
  filtros que se somam e para uma escolha só.
- `RadioGroup`: `ref` para levar o foco ao grupo, como num erro ao enviar um
  formulário (WCAG 3.3.1). `ref.current.focus()` foca a opção marcada ou, sem
  nenhuma marcada, a primeira que pode ser escolhida, sem marcar nada. É o
  `inputRef` da Base UI.
- `Calendar`: os textos vêm de quem usa, como nos outros componentes.
  `navLabel` (obrigatório) dá o nome da barra de trocar de mês, e `locale`
  escolhe o idioma dos meses e dos dias entre todos os do react-day-picker,
  repassados em `hyperion-ds/locale` (`import { ptBR } from
  "hyperion-ds/locale"`). Sem `locale`, o calendário sai em inglês. Tipo novo:
  `CalendarLocale`. Os dias indisponíveis usam a opacidade de desativado do
  sistema (`opacity-disabled`, 50%; antes, 60%).
  **Exige ajuste de quem já usava:** a propriedade `lang` saiu. Troque
  `lang="pt"` por `locale={ptBR}` e passe `navLabel` (antes o `Calendar`
  escrevia sozinho "Trocar de mês: " antes do `label`). O padrão mudou: sem
  `lang`, o calendário saía em português; sem `locale`, sai em inglês. Quem
  não passava `lang` também precisa de `locale={ptBR}`. O pacote para baixar
  desta versão que saiu antes desta mudança ainda tinha `lang`.
- `Chapter`: um tipo para cada layout. `band` e `wide` só existem no
  centralizado e `body` só no `"split"`; o TypeScript recusa a mistura, que
  antes sumia sem aviso. Se ele acusar uma delas, apague: ela não fazia nada
  naquele layout. Por dentro, a casca da seção é o `Section`.
- Tipos exportados para as peças que não tinham: `TabsProps`,
  `TabsListProps`, `TabProps`, `TabsPanelProps`, `MenuItemProps`,
  `MenuSeparatorProps`, `TableHeaderProps`, `TableBodyProps`,
  `TableFooterProps`, `TableRowProps`, `FieldLabelProps`,
  `FieldDescriptionProps`, `FieldErrorProps` e `MotionProps` (em
  `hyperion-ds/motion`). O `MarqueeItem` passa a sair do pacote.
- `Reel`: quando todos os cartões cabem na tela (faixa parada), eles crescem
  por igual até encher a largura entre os dois recuos (`inset`), sem vazio
  no fim. A faixa passa a andar em laço quando os cartões não cabem entre
  os dois recuos (antes, só o da esquerda contava).
- `Marquee`: a bolinha entre um item e o seguinte saiu; quem separa agora é
  só o espaço. Parada, esse espaço nunca fica menor que 1,5rem
  (`--ds-marquee-gap-still`).

### Ícones

- Ícones próprios pelas regras do Lucide: o SVG vai em `src/icons/svg/`,
  `icons:build` confere a grade, o traço, as pontas e as junções e gera o
  componente. O pacote exporta `createIcon` e `checkIconSvg`.
- Primeiro ícone próprio: `hyperion`, o símbolo do sistema.
- Ícone novo com nome: `pipette` (conta-gotas, do Lucide).
- `checkIconSvg` lê cada medida pelo nome, recusa unidade (como `1px`),
  aceita aspas simples e confere também as linhas (`x1`, `y1`, `x2`, `y2`),
  que antes passavam sem conferência.

### Movimento

- Toda transição sem tempo nem curva usa os do Hyperion.
- "Posso animar?" num lugar só: `isMotionAllowed()` e `useMotionAllowed()`
  em `hyperion-ds/motion` e a variante `motion-ok:` no CSS, com a mesma
  regra do motor (movimento reduzido do sistema e `data-motion` do site).
- `setMotionChoice("on" | "off", keep?)`, em `hyperion-ds/motion`, liga ou
  desliga as animações do site na hora, sem recarregar a página. O motor
  desfaz e refaz os efeitos sozinho, e nada some para entrar de novo; o
  elemento passado em `keep` (o botão apertado) fica parado debaixo do
  cursor. Guardar a escolha para a próxima visita fica com o app.
- `motion-settle`: classe nova para ilustrações que tocam uma vez só, ao lado
  de `motion-blink` e `motion-drop`. A peça sai de outra posição
  (`--settle-from`, um transform; padrão 1.5rem acima) e assenta no lugar
  dela no seu passo (`--step`), em 1 s, freando no fim. Espera a cortina de
  abertura; parada, a peça já aparece no lugar. O lugar final é o `transform`
  da própria peça (a animação não diz onde termina) e, no fim, ela não fica
  presa: um hover pode trocar esse `transform` com transição. Num SVG, não
  junte com `translate`, `rotate` ou `scale` soltos: o Chrome para de
  desenhar essas propriedades enquanto a animação roda.
- Abas: só a posição da barra anima. Opção (Radio): a bolinha entra e sai
  crescendo e esmaecendo.
- As classes `motion-*` moram em `@layer components`: uma classe do
  Tailwind no mesmo elemento passa a valer por cima delas (antes, a regra de
  movimento ganhava e o `className` parecia não funcionar). Cada regra é
  escrita uma vez, com `@variant motion-ok`, e a entrada do topo usa a
  variante nova `motion-entry:`.
- Tempos novos para o movimento feito em JavaScript (`--ds-duration-reveal`,
  `-reveal-text`, `-count`, `-follow` e `-hue`): o GSAP e a faixa
  `Reel` leem os tempos do CSS, e uma marca que troca um tempo troca nos dois.
- O gradiente do `hover-gradient` só acende com mouse; no celular o toque
  não o deixa mais aceso. A pilha (`motion-stack`) ganhou `isolate`.
- Rolagem suave: um link com `%` solto no endereço não dá mais erro.
- `motion-stack-cover`: o bloco de trás só encolhe e esmaece quando o
  topo do próximo chega a 60% da altura da tela. Antes começava assim que o próximo apontava
  na base, e o de trás apagava enquanto ainda era lido.
- `hover-gradient` enche em 0,25 s (`--ds-duration-base`), e não mais em
  0,5 s: devagar assim, o botão parecia lento para responder ao mouse.
- Cortina de abertura mais curta: 1,95 s no total, e não mais 2,4 s. O
  símbolo desenhado traço a traço ficou mais rápido (`--ds-intro-draw`
  300ms, `--ds-intro-stagger` 125ms) e, desenhado ou em fios, está inteiro
  antes de a cortina subir (`--ds-intro-hold` 1350ms, `--ds-intro-exit`
  600ms). Quem tira a cortina de cena pelo próprio app precisa ajustar o
  tempo dele.
- Abertura em fios: `motion-intro-thread`, num `<path>` com
  `pathLength="1"`, faz cada traço do símbolo chegar como um fio. Ele vem de
  longe, fino, balança no caminho, desenha a letra e recolhe o resto do fio
  para dentro dela, engrossando. O caminho é o trajeto pela tela seguido da
  letra; quem usa dá `--thread-share` (a parte da letra no caminho inteiro),
  `--thread-from` (o mesmo caminho mais ondulado, em `path("…")`), `--i` e,
  se quiser, `--thread-thin`. `motion-intro-dot` faz o ponto final crescer
  no lugar quando chega o fio de mesma ordem (`--i`). Tempos novos: `--ds-intro-thread`,
  `--ds-intro-thread-ease`, `--ds-intro-thread-lag`,
  `--ds-intro-thread-tail` e `--ds-intro-thread-stagger`. O tamanho do
  símbolo na cortina é `--ds-intro-mark-size`: 64 px até 1440 px de largura
  de tela e, acima disso, a mesma proporção (e, numa tela muito alta, também
  a proporção da altura), para não ficar pequeno nos monitores grandes e
  para os fios continuarem começando fora da tela. A ponta e a cauda
  do fio usam `@property`: num navegador sem ela, o fio inteiro aparece por
  um instante e logo sobra só a letra.
- `motion-stagger` e os blocos que entram juntos ao rolar: o intervalo entre
  um item e o seguinte encurta ao longo do grupo (o tempo total é o mesmo),
  para o grupo entrar como uma onda, e não como um metrônomo.
  `data-stagger` passa a ser o intervalo médio.
- `TextWrap`: não mexe em `code`, `kbd`, `pre` e `samp` (quem copia um
  comando não leva espaço invisível junto) e divide o trabalho em quadros de
  até 8 ms (medido: 93 ms num celular lento, numa página longa).

### Acessibilidade

- Piso AA obrigatório e meta AAA medida: o teste de contraste mostra quantos
  pares de texto chegam a 7:1 (210 de 232 nas marcas prontas).
- Janela, painel lateral, menu, `Select` e `Autocomplete` deixam o resto da
  página inerte enquanto abertos.
- Tokens de foco (`--ds-focus-width`, `--ds-focus-offset`) e de área de toque
  (`--ds-target-min`, 44 px).
- O pacote leva o `A11Y.md`, em português e em inglês.

### Ferramentas

- `create-component`: monta o componente, o teste, a exportação e a entrada
  na lista, e mostra o que falta.

## 0.2.0

Não publicada no npm (distribuída só como arquivo para baixar).

### Componentes

- 13 componentes novos (o sistema passa de 29 para 42), todos com página
  completa na documentação, exemplos vivos e testes:
  - `Table` (tabela de dados): legenda obrigatória, colunas ordenáveis
    (`sort`, `onSort`, `aria-sort`), números alinhados à direita (`numeric`),
    linhas zebradas (`striped`) e densidade `sm`. Em tela estreita rola de lado
    dentro de uma região que recebe foco; a caixa só vira região (com nome e
    `tabIndex`) quando a tabela de fato rola, então a tabela que cabe não ganha
    uma parada a mais no Tab. A medida é o hook `useScrollable`, exportado pelo
    pacote.
  - `Pagination` (paginação): links (`href`, `linkAs`) ou botões
    (`onPageChange`), reticências para listas longas e o resumo "Página 3 de
    10" quando falta espaço. Todos os textos chegam por propriedade.
  - `Breadcrumb` (trilha de navegação): `<nav>` com `<ol>`; a página atual
    vem marcada com `aria-current` e sai sem link. Aceita o Link do Next.
  - `Autocomplete` (campo com sugestões): a lista mostra as opções que
    combinam enquanto a pessoa digita, sem diferenciar maiúsculas nem acentos.
    Padrão combobox do WAI-ARIA (setas, Enter, Esc). Mesma API dos outros campos.
  - `FileUpload` (envio de arquivo): um campo de arquivo de verdade com área
    de soltar; arrastar é só atalho e clicar sempre funciona (WCAG 2.5.7).
    Confere `accept` e `maxSize` na hora e lista os arquivos com botão de remover.
    **Exige ajuste de quem já usava:** os avisos para leitores de tela
    `listText` ("Arquivos na lista: {count}.") e `removedText` ("{name} saiu da
    lista.") são obrigatórios, `typeErrorText` é obrigatório junto com `accept`
    e `sizeErrorText` junto com `maxSize`. O rótulo entra no nome do campo
    (WCAG 2.5.3), e sem `multiple` só o primeiro arquivo é conferido.
  - `Progress` (barra de progresso): rótulo visível, valor em texto, modo
    indeterminado (`value={null}`), tons `accent`, `success` e `danger`. A barra
    anda só por `transform` e fica parada com movimento reduzido. O `locale` tem
    padrão fixo, `"en"`, para o número sair igual no servidor e no navegador
    (numa página em português, passe `locale="pt-BR"`). A barra usa
    `forced-mark` e continua visível no alto contraste do Windows. A animação do
    modo indeterminado é a classe `motion-indeterminate`, do módulo de movimento.
  - `Drawer` (gaveta lateral): entra pela direita, pela esquerda ou por baixo,
    em quatro larguras, com corpo que rola e rodapé para as ações. Mesmas
    garantias da janela: foco preso, Esc fecha, o foco volta. Em tela baixa (um
    celular deitado, zoom alto), quando o cabeçalho e o rodapé deixam pouco
    espaço, o painel inteiro rola e o rodapé vai junto, logo abaixo do conteúdo.
  - `Avatar` e `AvatarGroup`: foto redonda com `alt` obrigatório, ou iniciais
    quando não há foto ou ela falha; o grupo sobrepõe as fotos e conta as que
    ficaram de fora.
  - `Stepper` (passos): lista ordenada de etapas (concluída, atual, próxima),
    na horizontal ou na vertical, com `aria-current="step"` e o ícone de certo
    nas concluídas.
  - `Disclosure` (abre e fecha): `<details>` e `<summary>` do HTML, sem
    JavaScript, com variantes `card` e `plain`. Vários com o mesmo `name`
    viram um acordeão. Ao passar o mouse, a caixa ganha um fundo suave
    (`card`) ou o título ganha sublinhado (`plain`); ao apertar, a seta encolhe.
  - `ToggleChip` (filtro que liga e desliga): pílula com `aria-pressed`, cores
    invertidas quando ligada e `onPressedChange`.
  - `Backdrop` (fundo com pontinhos e brilho): enfeite escondido dos leitores
    de tela; o brilho segue o cursor, fica parado ou não existe. Tokens novos
    `--ds-glow-size`, `--ds-glow-size-lg` e `--ds-glow-blur`.
  - `Chapter` (abertura de capítulo) sai do portfolio e entra no sistema:
    título, frase que liga ao capítulo anterior, layouts `center` e `split`,
    faixa de cor `band`, nível do título em `as` e classes extras do título
    em `titleClassName`.
- `TextWrap`: vai uma vez no layout e cuida dos parágrafos. Quando a última
  linha de um parágrafo fica curta (menos de 40% da mais larga), ele iguala as
  linhas dele (`text-wrap: balance`); os outros continuam com as linhas cheias
  (`text-wrap: pretty`). O `pretty` do Chrome só evita uma palavra solta, e
  duas ou três ainda sobravam. Começa depois que a página carrega, para não
  atrapalhar a montagem do React, e mede de novo quando a largura ou o texto
  muda.
- `motion-loop-scroll` aceita `data-loop-slow`: a mesma rolagem, seis vezes mais devagar.
- `motion-scale` aceita `data-scale-from` (tamanho de partida, padrão 0,9) e `data-scale-top` (cresce desde o topo da página, para blocos da primeira tela).
- `motion-drift` aceita `data-drift-fade`: o topo também esmaece (até 25%) enquanto se afasta, para um bloco que sobe por cima dele.
- `Input` e `TextField`: propriedade nova `icon`, para um ícone no começo da
  caixa (como a lupa de uma busca).
- `Input` e `TextField`: ação opcional de apagar, com `onClear` e `clearLabel`.
  O botão × aparece no fim da caixa só quando há texto e o campo está
  editável, mede 44 px, tem o nome de `clearLabel` e devolve o foco ao campo.
  Com `type="search"`, o × do navegador fica escondido.
- Campos: `errorLive` em todos (`TextField`, `Select`, `RadioGroup`,
  `Checkbox`, `Switch`, `Autocomplete` e `FileUpload`). Com `errorLive={false}`
  o erro não se anuncia sozinho (sem `role="alert"`), para o formulário que
  mostra vários erros ao enviar e leva o foco ao primeiro; o erro continua
  ligado ao campo pelo `aria-describedby`. Por baixo, `FieldError` ganhou `live`.
- `Badge`: variante nova `count`, o contador para um número curto dentro de um
  botão (como as novidades da conta). Cores invertidas (7:1), número com
  largura fixa, pelo menos tão largo quanto alto. Esconda o número com
  `aria-hidden` e escreva o sentido num texto `sr-only` ao lado.
- `DialogContent`: o `title` aceita um desenho (como uma logo), com o nome num
  texto escondido.

- Títulos grandes (`display`, `xl` e `lg`) passam de leves para semibold, como
  os pequenos: todo título do sistema tem o mesmo peso (decisão do Franklin).
  O `Heading` ganha `weight="bold"`, para o título de maior impacto da página.

- `Spinner` (indicador de carregamento) e `Skeleton` (blocos no lugar do
  conteúdo que ainda chega). O Spinner pega a cor do texto em volta, então
  funciona dentro de qualquer botão (`tone="current"`, `decorative`). Para quem
  pediu menos movimento, nenhum dos dois anima.
- `Calendar` (e o tipo `CalendarMatcher`): escolher um dia num mês, como a
  data de uma visita. Feito sobre o `react-day-picker` (dependência nova do
  pacote), com os tokens e os ícones do Hyperion. Dia disponível tem contorno, o
  indisponível fica sem contorno e apagado, o escolhido tem as cores invertidas
  (7:1 em todos os temas) e hoje fica sublinhado. Teclado de grade do WAI-ARIA:
  setas, Page Up e Page Down (com Shift, troca de ano), Home e End, Enter e
  Espaço. Meses e nomes lidos por leitores de tela em português ou inglês
  (`lang`).
- `fieldControlVariants()`: o visual da caixa de campo, para o que deve parecer
  um campo sem ser um (como o botão que abre uma busca).
- `Reel` e `ReelItem`: a faixa de telas, uma fileira de cartões grandes que
  passa sozinha, se arrasta (mouse, dedo, trackpad) e tem botões de anterior,
  próximo e pausar. Para quem pediu menos movimento, não anda sozinha. Usar
  as setas ou soltar um arraste pausa a faixa (padrão de carrossel do
  WAI-ARIA); com poucos cartões, que cabem na tela, ela fica parada e sem
  botões. A faixa e os botões ficam numa região com nome (`section`), e o selo
  do cursor sai com Esc. Sem JavaScript, ou antes de ele chegar, a faixa rola
  de lado, recebe o foco do teclado e é lida como um grupo com o mesmo nome.
- Faixa rolante (`Marquee`): o botão de pausar agora é redondo, só com o
  ícone, dentro da faixa na ponta direita. Ele é um interruptor com um nome só
  (`pauseLabel`), que o leitor de tela anuncia como ligado quando a faixa está
  parada. `playLabel` não é mais usado.
- `Card`: raio novo `radius="2xl"`, para o cartão grande de uma seção, e a
  variante `interactive`, para o cartão que é um link: com o mouse em cima, ele
  sobe um pouco, reforça a borda e ganha sombra. O link de verdade vai no título.
  Com o foco do teclado no link de dentro (`has-[a:focus-visible]`), o cartão
  faz o mesmo e ganha o contorno de foco em volta dele todo. Só o foco num
  link conta: um botão de dentro, como o de favoritar, não levanta o cartão.
- `linkVariants()` e `TextLink`: propriedade nova `weight`, `"medium"` (o
  padrão) ou `"bold"`, para marcas que pedem links mais fortes (AdotaPet).
- `Calendar`: a barra dos botões de mês anterior e próximo ganha nome, "Trocar
  de mês" (em inglês, "Change month").
- Botão no alto contraste do Windows: todo botão (e todo link com
  `buttonVariants()`) ganha uma borda na cor do sistema, para continuar
  parecendo botão sem o fundo.
- `Reel`: as setas de anterior e próximo ganham contorno e ícone na cor de
  destaque e, com o mouse em cima ou o foco, enchem com a cor de destaque, com
  o ícone na cor do texto sobre ela (o mesmo par do botão principal).
- `Reel`: a faixa anda sozinha por uma animação que o navegador roda por conta
  própria (Web Animations), e não mais pelo JavaScript a cada quadro. As cenas
  dos cartões que não aparecem (cortados pela lateral, ou com a faixa fora da
  tela) ficam congeladas; cada cartão e a cópia dele tocam juntos e no mesmo
  compasso, então a cena não pula quando a faixa dá a volta. A aparência e o
  comportamento são os mesmos.
- `Marquee`: para quando sai da tela (marca `data-paused`). Continua andando
  por CSS; sem JavaScript, anda como antes.
- `DeviceFrame`: o celular ganha a forma geral de um celular moderno, com corpo
  quase preto nos dois modos e em todos os temas, borda fina, cantos bem
  redondos, botões na lateral e uma barra de status no alto da tela (ilha no
  meio; sinal, wi-fi e bateria à direita), tudo enfeite com `aria-hidden`, sem
  marca de fabricante. O conteúdo começa abaixo da barra, então a ilha não cobre
  mais o alto da tela. A barra acompanha a largura: num aparelho com menos de
  13,5rem de tela fica só a bateria, para nenhum ícone cair embaixo da ilha.
  Um contorno de 1 px separa o corpo de um fundo escuro. Cores opcionais novas
  `--ds-color-device` (classes `bg-device` e `border-device`) e
  `--ds-color-device-edge` (contorno), e tokens de forma `--ds-radius-device`,
  `--ds-radius-device-screen` e `--ds-device-bezel` (classes `rounded-device` e
  `rounded-device-screen`).
- `Marquee`: token novo `--ds-marquee-gap-still`, o espaço entre as palavras
  com a faixa parada (movimento reduzido), que encolhe com a tela para as
  palavras caberem numa linha só.
- `Dialog` e `Drawer`: a roda do mouse sobre o fundo escuro não rola mais a
  página escondida atrás.

### Pacote

- O pacote passa a se chamar `hyperion-ds`, o mesmo nome que vai ter no npm.
  **Exige ajuste** de quem instalou o arquivo antigo
  (`repo-design-system-0.2.0.tgz`):
  1. `npm uninstall @repo/design-system`;
  2. `npm install ./hyperion-ds-0.2.0.tgz lucide-react`;
  3. no `next.config.ts`, `transpilePackages: ["hyperion-ds"]`;
  4. no `globals.css`, trocar `@repo/design-system/` por `hyperion-ds/` nos
     `@import`;
  5. no código, trocar os imports de `@repo/design-system` (e de
     `@repo/design-system/motion`) por `hyperion-ds` (e `hyperion-ds/motion`).
- Licença MIT (arquivo `LICENSE`).
- O pacote leva só o código, o leia-me, a licença e o histórico (campo `files`).
- `lucide-react` passa de dependência comum a dependência par
  (`peerDependencies`), para o app e o Hyperion usarem o mesmo pacote de ícones.
  **Exige ajuste:** instale os dois juntos,
  `npm install ./hyperion-ds-0.2.0.tgz lucide-react`.

### Cores e temas

- Cor nova no contrato, `--ds-color-highlight` (classe `bg-highlight`): o
  realce, fundo de selos pequenos que precisam chamar atenção. Texto `fg` por
  cima, com 7:1 testado em todos os temas. Na maioria dos temas é igual a
  `accent-subtle`; o Pet usa um rosa bebê. O contrato passa a ter 26 cores
  e o teste de contraste, 400 pares.
- Bloco sempre claro: um elemento com `data-theme="nome"` e `data-mode="light"`
  fica com as cores do modo claro mesmo numa página escura (cartões, selos,
  botões sobre foto). A variante `dark:` do Tailwind não vale dentro dele.

### Ícones

- Os ícones passam a vir do Lucide (`lucide-react`, licença ISC): mais de
  1.600 desenhos no mesmo traço. Os nomes de sempre continuam funcionando
  (`<Icon name="search" />`), e qualquer outro ícone do Lucide entra pela
  propriedade nova `icon` (`<Icon icon={Rocket} />`). Só o que é importado
  entra no site.
- Tamanhos novos: `sm` 20 px, `md` 24 px (o padrão) e `lg` 32 px. O traço tem
  sempre 1,75 px na tela, em qualquer tamanho. Dentro do `Button` o ícone tem
  24 px (20 px no botão pequeno). Quem passava `size` ganha o tamanho novo.
- Ícone novo com nome: `flag`, para um ponto de chegada.
- Ícone novo `hand` (mão aberta), usado no selo "Arraste" do `Reel`. A prop
  `dragIcon` do `Reel` troca o ícone do selo pelo de um projeto (20 px, como o
  `Icon size="sm"`, no traço do sistema).
- 32 ícones novos no mesmo traço, para o uso do dia a dia: setas, menu, mais
  opções, início, editar, lixeira, copiar, baixar, enviar arquivo, atualizar,
  filtro, usuário, e-mail, celular, local, idioma, calendário, relógio, sino,
  olho (mostrar e esconder), cadeado, coração, estrela, imagem, sol e lua. A
  biblioteca passa a ter 48 ícones.
- 10 ícones para produtos com bichos, nascidos no AdotaPet: `paw` (pata),
  `bone` (osso), `dog` (cachorro), `cat` (gato), `ruler` (régua: tamanho ou
  porte), `palette` (paleta: cor), `building` (prédio: abrigo ou empresa),
  `clipboard-check` (prancheta com sinal de certo: pedido ou ficha), `male` e
  `female` (sexo de um animal, sempre com o texto ao lado). A biblioteca passa
  a ter 58 ícones.

### Movimento

- Classes para cenas em laço dentro de cartões: `motion-loop-rise`,
  `motion-loop-grow`, `motion-loop-type` e `motion-loop-press`, com o passo de
  cada peça em `--step`, e `motion-loop-scroll`, que rola devagar uma captura de
  página inteira dentro do cartão (altura da janela em `--loop-frame`). Dentro de
  um elemento com `data-paused`, a cena congela.
- Classes para ilustrações que tocam uma vez só: `motion-blink` (a peça pisca
  duas vezes) e `motion-drop` (uma gota aparece e escorre até o lugar dela,
  distância em `--drop-from`), cada peça no seu passo em `--step`. Esperam a
  cortina de abertura sair e, com `--step` de 0 a 4, terminam antes de 5
  segundos. Paradas, mostram o estado final.
- Correção: com `data-motion="off"` (animações desligadas no site), as
  transições também param, como já acontecia com o movimento reduzido do
  sistema. Antes, passar o mouse ainda animava.
- `motion-spin` e `motion-pulse`: o giro do Spinner e o brilho do Skeleton. Param
  para quem pediu menos movimento.
- `motion-step`: monta uma sequência peça por peça, uma vez só. Cada peça cresce
  de leve e aparece no seu passo (`--step`, um a cada `--ds-duration-base`).
  Para tocar de novo, monte a peça de novo. Funciona em SVG. Parada, a peça já
  aparece pronta. Com o foco do teclado dentro (`.motion-step:focus-within`),
  ela também aparece pronta, para o contorno de foco nunca ficar invisível.
- `motion-stagger` aceita `data-stagger`, o intervalo entre um filho e o
  próximo, em segundos (`data-stagger="0.3"`); sem ele, 0,1 s.
- `motion-stack-cover`: enquanto o próximo bloco sobe, o de trás encolhe de
  leve (para 0,94) e esmaece ao fundo, com um pouco de inércia, no lugar de
  uma troca seca.
- `motion-indeterminate`: o pedaço da barra de progresso sem valor passa de um
  lado para o outro, no ritmo de `--ds-duration-indeterminate`. Para quem pediu
  menos movimento, fica parado no meio.
- Mais fluidez (medido no Chrome com o processador 4 vezes mais lento: na
  página inicial do portfolio, no celular, os quadros lentos caíram de 18,6%
  para 1,4% e as tarefas longas na rolagem sumiram):
  - a saída da cortina de abertura roda na placa de vídeo (o `visibility` saiu
    da mesma animação do `transform`), e o motor só é baixado depois que o
    traço do símbolo termina de se desenhar;
  - a rolagem suave (Lenis) é uma só para o site inteiro, para sozinha quando
    uma janela ou gaveta trava a página (`autoToggle`) e não leva a inércia
    para a página seguinte;
  - sem o "marcapasso" que rodava a cada quadro para sempre; no lugar, a página
    confere as animações quando a aba volta a aparecer;
  - na troca de página, o motor lê tudo antes de escrever e deixa para depois
    da primeira pintura o que não esconde conteúdo;
  - `motion-stack`: os blocos de trás ganham camada própria (`will-change`) só
    em telas grandes, e o empilhar segue a mesma condição de tamanho do CSS,
    desfeito sozinho quando a janela diminui;
  - `Backdrop`: no celular, ou sem movimento, uma camada só e sem `will-change`.
- Aviso `motion:release` e marca `html[data-lang-switch]`: quem troca a página
  por baixo de uma foto da tela (como a troca de idioma) pede para o movimento
  da página atual ser desfeito na hora e para o que está à vista ficar parado,
  sem esconder e animar de novo.
- Tipo `lang-switch` da View Transition e classe `motion-lang`: nessa troca,
  nada se move; a foto esmaece enquanto o texto novo aparece no mesmo lugar.
  A página Movimento mostra o passo a passo, com código.

### Cor

- O papel de `--ds-color-accent-2` ficou escrito: cor de formas, faixas e
  preenchimentos decorativos, sem contraste garantido com o fundo, com o texto
  nem com o contorno de foco. Texto ou algo focável em cima dela, só depois de
  conferir no tema; desenho sobre o fundo leva contorno.

### Acessibilidade

- Alto contraste do Windows: as classes `forced-selected`, `forced-mark` e
  `forced-on-selected` repõem o estado selecionado (aba ativa, caixa marcada,
  item atual) com as cores do sistema. Fora desse modo não fazem nada. `Tabs`,
  `RadioGroup`, `Checkbox` e `Calendar` já usam.

### Documentação

- 6 páginas novas de Padrões, com exemplos vivos e as telas do AdotaPet como
  referência: Entrar e criar conta, Busca e filtros, Estado vazio, Avisos e
  notificações, Acompanhar um pedido, Erros e página não encontrada.
- Selo de maturidade em cada componente (Experimental, Beta ou Estável),
  explicado na página Governança, junto com os testes que rodam a cada mudança.
- Página dos campos de formulário: o erro aparece em quatro dos cinco campos,
  do mesmo jeito em todos.

### Ferramentas

- Tokens em JSON (`tokens.json`, no formato aberto do grupo de design tokens
  da W3C): cores de cada tema nos dois modos e os tokens de base, gerados do
  próprio CSS (`pnpm --filter hyperion-ds tokens:json`). Servem para o
  Figma (plugins como o Tokens Studio) e para apps de celular.
- Testes visuais (`pnpm test:visual`): uma foto do primeiro exemplo de cada
  componente, no claro e no escuro, comparada com a foto guardada.

- Página nova "Para quem está começando": o que é o Hyperion em palavras simples,
  um glossário e o primeiro passo para quem desenha e para quem programa. Toda
  página leva a ela pelo link do glossário.
- Página "Instalação" refeita e testada do zero num projeto novo, com o arquivo
  do pacote para baixar.
- Página "Estados da tela": padrão novo, "Página não encontrada", com exemplo
  vivo, código e as regras (404 de verdade, caminho de volta, quando
  redirecionar).
- Página "Cor": quando usar `accent-2` e qual classe deixa o contorno de foco
  visível sobre fundos de cor (`on-accent`, `on-brand`, `on-inverse`).
- A capa ganhou um caminho de quatro passos para quem chega, e as páginas Cor,
  Tipografia, Raio e elevação e Acessibilidade passaram a explicar o gradiente,
  as cores opcionais, o espaço entre letras, `rounded-button`, `shadow-brand`,
  `bg-scrim`, `inheritTheme` e o alto contraste.

### Tokens

- Texto em gradiente: classe `text-gradient` (destaque, `--ds-color-gradient-via` e
  `--ds-color-gradient-to`), para títulos grandes; as três cores passam em 4,5:1.
  Os dois tokens são opcionais: o padrão das duas é o destaque, então sem elas o
  gradiente vira uma cor só. Só o tema portfolio define as duas (por isso ele
  tem 28 cores; o contrato obrigatório continua com 26).
- Fundo em gradiente: `bg-gradient` (o mesmo gradiente no fundo) e
  `hover-gradient` (o botão se enche do gradiente ao passar o mouse ou com o
  foco do teclado). O texto por cima usa `accent-fg`, testado em 4,5:1. No alto
  contraste do sistema, os dois somem.
- Fundo pontilhado: classes `bg-dots` (grade de pontinhos na cor do tema) e
  `mask-fade` (some nas bordas), com `--ds-color-dots`, `--ds-dots-gap` e `--ds-dots-size`.
- `--ds-duration-spin`, `--ds-duration-pulse` e `--ds-skeleton-dim` (giro do Spinner e
  brilho do Skeleton) e a cor `--ds-color-skeleton`.
- `--ds-duration-indeterminate` (1,4 s): uma passada do pedaço da barra de
  progresso sem valor.
- `--ds-color-device`: cor opcional do corpo do celular do `DeviceFrame`, um
  quase preto igual em todos os temas e nos dois modos.
- `--ds-reel-height`, `--ds-reel-sm`, `--ds-reel-md`, `--ds-reel-lg`,
  `--ds-reel-xl`, `--ds-reel-gap`, `--ds-loop-duration` e `--ds-loop-step`.
- `--ds-reel-stage`: altura dos cartões quando a faixa divide uma tela cheia
  com um título (`lg:[--ds-reel-height:var(--ds-reel-stage)]` no bloco).
- `--ds-reel-stage-open`: o mesmo, com cartões mais altos, para o último bloco
  da pilha, que pode passar da altura da tela. O `--ds-reel-stage` reserva
  25rem para o texto (antes, 27rem).
- `--ds-measure-title` (classe `max-w-title`), para a frase grande de apoio, e
  `--ds-inset-wide`, para alinhar uma faixa de ponta a ponta (prop `inset` do
  `Reel`) com o texto da página.
- `--ds-measure-text` (classe `max-w-prose`) passa de 62 para 80 caracteres:
  com 62 sobrava um vazio à direita e o texto ficava em muitas linhas curtas.
- `--ds-measure-chapter` (classe `max-w-chapter`, 18ch): largura do título de
  capítulo (`Chapter`), em duas linhas nas telas largas. Títulos de chamada
  mais longos usam `--ds-measure-title`.
- Texto corrido (`p`, `li`, `dt`, `dd`, `figcaption`) passa de
  `text-wrap: balance` para `text-wrap: pretty`: as linhas vão até o fim e a
  última não fica com uma palavra solta (para mais de uma, veja `TextWrap`). Títulos continuam com
  `balance`.

## 0.1.0

Primeira versão, ainda não publicada.

### Temas e tokens

- Quatro temas (Portfolio, Viagens, Pet e Finanças), cada um com modo claro e escuro.
- Tokens de cor, tipografia, espaço, raio, elevação, movimento e camadas.
- Teste automático de contraste para todos os temas.

### Componentes

- Ação: `Button` (com a variante `danger`) e `Menu`.
- Formulário: `TextField`, `Select`, `RadioGroup`, `Checkbox`, `Switch`, `Input` e `Textarea`.
  Os cinco campos completos usam `label`, `description`, `error` e `className`
  (bloco inteiro) do mesmo jeito. `hint` vale para TextField, Select e RadioGroup;
  `controlClassName` (só a caixa) para TextField e Select. As peças comuns
  (`FieldLabel`, `FieldDescription`, `FieldError` e `useFieldIds`) também são
  exportadas, para montar campos próprios.
- Botão de perigo com cores próprias (`danger-solid`, `danger-solid-hover`, `danger-solid-fg`),
  com 7:1 de contraste em todos os temas.
- Navegação e sobreposição: `Tabs`, `TextLink`, `Dialog` e `Tooltip`.
- Retorno: `Alert` e `Toast`.
- Conteúdo e layout: `Heading`, `Text`, `Eyebrow`, `Badge`, `Card`, `DeviceFrame`,
  `Marquee`, `Container` e `Section`.
- Ícones: o componente `Icon`, com dezesseis desenhos no mesmo traço.

### Documentação

- Páginas de padrões (formulário e estados da tela) e de tom de voz.

### Movimento

- Módulo de movimento por classes (`motion-*`), que respeita quem pediu menos animação.
- A entrada do topo (`motion-load`) é feita em CSS e não espera o JavaScript. O
  `<Motion />` só baixa o GSAP e o Lenis depois que a página aparece. Com a
  cortina de abertura, o app marca o `<html>` com `data-intro-load`.

### Em preparação

- Pacote publicado no npm.
- Arquivo do Figma com os mesmos tokens e componentes.
- Mais ícones na biblioteca.
