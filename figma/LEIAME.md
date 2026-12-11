# Hyperion no Figma: as variáveis

Os arquivos desta pasta são as cores e medidas do Hyperion prontas para virar
variáveis no Figma. Saem da mesma fonte do código (`src/tokens/`), pelo script
`scripts/figma-variables.mjs`, junto com os outros tokens (`pnpm --filter
hyperion-ds tokens:build`): não edite à mão.

[English version](./README.en.md)

## O que tem aqui

| Arquivo                                               | Coleção no Figma | Modos                                           | O que tem                                                                                                                                                                                                |
| ----------------------------------------------------- | ---------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1-primitivas/Primitivas.tokens.json`                 | **Primitivas**   | 1                                               | todas as paletas (11 tons cada) e as pontas `neutral/0` e `neutral/1000` (branco e preto puros); espaço, cantos, bordas, quebras de tela, opacidades e tamanhos de letra, em px                          |
| `2-marca/<marca>.tokens.json`                         | **Marca**        | 1 por marca (portfolio, viagens, pet, financas) | os 6 papéis de paleta da marca (neutral, accent, accent2, success, warning, danger) × 11 tons, apontando para as Primitivas; os cantos que a marca troca; e `papel/…`: as cores que só aquela marca muda |
| `3-semanticas/light.tokens.json` e `dark.tokens.json` | **Semânticas**   | claro e escuro                                  | `color/<papel>`: fundo, texto, contorno, marca, estados, cores de destaque e de gráfico. **É o que se usa no desenho**                                                                                   |
| `hyperion.tokens-studio.json`                         | (plugin)         |                                                 | tudo num arquivo só, para o plugin Tokens Studio                                                                                                                                                         |

Cada cor das Semânticas aponta para a Marca ou para as Primitivas. Assim, um
mesmo desenho troca de marca (modo da coleção Marca) e de claro/escuro (modo
da coleção Semânticas) sem refazer nada. As variáveis `papel/…` da Marca são
peças internas: no desenho, use sempre `color/…` das Semânticas.

## Importar no Figma (sem plugin)

A ordem importa: a Marca aponta para as Primitivas e as Semânticas apontam
para a Marca **pelo nome da coleção**. O Figma só liga o apelido se achar a
variável na hora de importar; se não achar, fica a cor pronta (a da marca
portfolio, nas Semânticas), sem ligação.

**Ainda não testado num Figma de verdade.** Os arquivos seguem o formato que a
ajuda do Figma descreve e são conferidos por teste a cada `tokens:build`, mas
a importação em si ainda não foi feita num arquivo do Figma. Se algo não
entrar como os passos abaixo dizem, conte para quem mantém o Hyperion (veja
"Encontrou um problema?" no README do pacote).

1. No arquivo do Figma, clique em **Variables** na barra da esquerda (abre a
   visão de variáveis).
2. Crie uma coleção chamada exatamente **Primitivas** e arraste para a visão de
   variáveis o arquivo `1-primitivas/Primitivas.tokens.json`.
3. Crie a coleção **Marca** e arraste **os 4 arquivos** de `2-marca/` juntos.
   O Figma cria um modo por arquivo.
4. Crie a coleção **Semânticas** e arraste `light.tokens.json` e
   `dark.tokens.json` juntos.
5. Confira os modos: um por marca na Marca, claro e escuro nas Semânticas. Se o
   nome do modo não vier do nome do arquivo, ou se sobrar um modo vazio da
   coleção nova, renomeie ou apague (a ajuda do Figma não diz como o nome é
   escolhido).
6. Para trocar a marca ou o modo de um quadro ou página: selecione, e no
   painel da direita clique em **Apply variable mode** e escolha a coleção e o
   modo.

**Versão nova do Hyperion:** na coleção, clique com o botão direito no modo,
**Import mode**, escolha o arquivo do mesmo modo e **Open**. O Figma atualiza
as variáveis com o mesmo nome e tipo. A ajuda não diz se ele cria as variáveis
novas; se uma versão trouxer papéis novos, confira e, se faltar, importe de
novo numa coleção nova.

## Alternativa: plugin Tokens Studio

Use `hyperion.tokens-studio.json`. Ele está no formato **W3C DTCG**: no
plugin, troque o formato em Settings (o padrão é "legacy"). Os conjuntos
(token sets) são `primitivas`, `marca/<marca>` e `semanticas/<modo>`, e os
temas já vêm em três grupos: Primitivas, Marca e Semânticas.

- **Exportar com temas** (plano Team do Tokens Studio): cada grupo de temas
  vira uma coleção e cada tema vira um modo, como na importação acima.
- **Plano Free do Tokens Studio**: exporta por conjunto; cada conjunto vira
  uma coleção, sem modos, e sem apelido para variáveis de outro arquivo.
- O arquivo é um só: use uma sincronização de arquivo único (por exemplo, a
  por URL, que é só leitura, ou GitHub apontando para o arquivo).

## Limites de plano

- **Figma**: variáveis existem em todos os planos, mas modos não. Starter:
  sem modos (a Marca precisa de 4, as Semânticas de 2). Professional: até 10
  modos por coleção. Organization: até 20. Enterprise: sem limite (com
  coleções estendidas). Publicar as variáveis numa biblioteca do time: do
  Professional para cima.
- Segundo a doc do Tokens Studio, arquivo nos **Rascunhos (Drafts)** fica
  limitado a 1 modo: ponha o arquivo num projeto.
- **Tokens Studio**: exportar com modos exige o plano Team.

## O que não vem para o Figma

- Fontes, sombras, movimento e o canto próprio do botão do pet: estão no CSS
  e no `tokens.json`, não aqui.
- Letra fluida (que cresce com a tela) vira duas medidas: `min` (tela de
  320 px) e `max` (tela de 1920 px). Variável do Figma não cresce com a tela.
- Os tokens de cada componente (a camada `component` do `tokens.json`, como o
  fundo e o canto do botão) também ficam de fora: no Figma, monte o componente
  com as `color/…` das Semânticas.
- O Hyperion guarda as cores em OKLCH; o Figma importa sRGB. A descrição de
  cada primitiva traz o OKLCH exato.
- As opacidades vão como número de 0 a 1 (0.5 é metade). A ajuda do Figma não
  diz a escala que ele espera na importação: se no Figma aparecer 0,5 % em vez
  de 50 %, troque na mão (0.5 vira 50) e avise o time do Hyperion.

## Fontes

- Figma, importar e exportar modos (formato, apelidos, nomes, passos):
  https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables
- Figma, planos: https://help.figma.com/hc/en-us/articles/360040328273-Compare-Figma-plans-and-features
- Tokens Studio, formato: https://docs.tokens.studio/manage-settings/token-format
- Tokens Studio, exportar com temas: https://docs.tokens.studio/figma/export/themes
- Tokens Studio, exportar por conjunto: https://docs.tokens.studio/figma/export/token-sets
