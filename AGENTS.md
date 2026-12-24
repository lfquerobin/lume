# Lume · Instruções do projeto

## Documentação obrigatória ao final de toda implementação

Esta regra vale para todo o repositório, inclusive correções, mudanças de
conteúdo, ferramentas, testes e versões para Android.

1. Depois de implementar e testar, confira o que mudou no diff e atualize
   a documentação correspondente na mesma entrega. Registre a mudança no
   [CHANGELOG.md](CHANGELOG.md). Para trabalho sem versão definida, use a
   seção “Ainda sem versão” até a preparação da próxima versão.
2. Atualize o [README principal](README.md) quando mudarem o uso, os comandos,
   os requisitos ou os testes. Atualize o [guia Android](android/README.md)
   quando mudarem o APK, a instalação, os créditos ou a distribuição. Mantenha
   este guia alinhado a mudanças no fluxo de trabalho.
3. Confira comandos, caminhos e links. Compare versões e nomes de arquivos
   com os artefatos gerados. Diferencie arquivos locais de versões publicadas.
   Não publique material privado nem inclua dados pessoais ou segredos na documentação.
4. Na resposta final, indique os documentos atualizados, as verificações
   realizadas e as pendências. Não declare concluída uma implementação com
   documentação desatualizada.

## Publicação do APK

Siga o [roteiro de publicação](android/README.md#publicar-e-verificar-o-apk).
Gerar o APK, enviar o código e publicar a release são etapas distintas.
O GitHub Pages publica o site e o catálogo. Enquanto o APK novo for local, mantenha
os dois links de download na versão pública e registre o trabalho em
“Ainda sem versão”. Prepare a mudança dos links junto com a seção numerada
do histórico e publique esses documentos na `main` depois de validar o anexo.

Antes de distribuir, confira os textos incluídos no APK. Site e APK usam o
mesmo catálogo. Preserve os backups e originais de trabalho fora do Git. Na entrega, informe a tag, o link direto verificado sem
login e o resultado da comparação SHA-256. Se algo falhar, identifique a
última etapa confirmada e a versão que o botão ainda entrega.

## Preparação de textos para leitura e treino

Siga este guia ao adicionar, importar ou corrigir textos em `content/`. O aluno
precisa conseguir ler a tradução, tocar em qualquer palavra e estudar o sentido
daquela ocorrência. Prepare todo o conteúdo antes da distribuição, inclusive
as explicações em português brasileiro. O leitor funciona offline.

## 1. Confira a fonte e escolha o destino

- Leia o material completo antes de anotar. Confira início, fim, ordem, falas e
  créditos. Se o link estiver inacessível ou faltar um trecho, peça o original
  necessário. Não complete lacunas por conta própria.
- Procure a obra em `content/`. Verifique
  se é uma correção, um capítulo novo ou outro texto. Consulte o modelo
  [A Paper Boat](content/Contos/paper-boat.json) e o [validador](src/catalog.js).
- Use um JSON UTF-8 por texto ou capítulo, com recuo de dois espaços. O
  [gerador](scripts/catalog.mjs) lê recursivamente todo arquivo `.json` em
  `content/`. Guarde rascunhos e glossários auxiliares fora dessa árvore.

O projeto tem um catálogo único. Salve textos em `content/<coleção>/<id>.json`
com `permission: "public"` e inclua os JSON no Git. Mantenha a pasta e os IDs
das obras existentes. Site e APK leem todos os textos com [readBooks](scripts/books.mjs).
Uma permissão diferente interrompe a compilação. Mantenha rascunhos, backups e
originais de trabalho fora de `content/` e do Git.

O pedido de publicação já define o destino público.

Ao adicionar ou corrigir textos do Lume, inclusive capítulos de séries, siga
por padrão o fluxo completo de publicação. Só mantenha a entrega local se o
usuário pedir. Não crie um catálogo privado nem ignore a pasta da obra no Git.

1. Após os testes, confira com `git ls-files -- <caminho>` se o JSON entrou
   no Git e envie a alteração à `main`.
2. Acompanhe o fluxo do GitHub Pages até a conclusão. Consulte o
   [manifesto publicado](https://lfquerobin.github.io/lume/catalog/manifest.json)
   sem login e confira o ID, a revisão e o SHA-256 do texto baixado com a
   compilação testada.
3. Informe ao usuário que pode sincronizar em **Biblioteca → Verificar agora**.
   Atualizações de conteúdo dispensam novo APK e importação manual. Se a
   publicação falhar, indique a última etapa confirmada e o que falta.

## 2. Organize a obra e preserve o progresso

- **Identidade** — Use um `id` único no catálogo, com letras minúsculas de
  `a` a `z`, números e hífens simples entre partes. Comece com `revision: 1`.
  Em correções, mantenha o arquivo e o ID, incremente a revisão inteira e
  preserve os IDs das frases e anotações que continuam correspondendo à mesma
  ocorrência. Não renumere o restante ao inserir uma frase. Não recicle IDs.
- **Biblioteca** — Preencha `title`, `folder`, `author` e `source` com strings
  não vazias. A biblioteca agrupa pelo valor exato de `folder`. Repita a grafia
  da coleção e mantenha cada título identificável. Registre a fonte da versão
  inglesa. Se faltar autoria ou origem, indique “Não informado” no campo
  obrigatório correspondente.
- **Séries** — Use `arc` e `chapter` quando aplicáveis. Para uma série nova,
  prefira nomes com zeros à esquerda para manter a ordem dos arquivos, como
  `rio-arco-01-cap-002.json`. Na interface, use rótulos legíveis como “Arco 1”
  e “Capítulo 2”. Preserve a distinção entre prólogo, capítulos e epílogo.
- **Créditos opcionais** — Registre `original` (link da obra original),
  `translator` (crédito da tradução de origem) e `published` (data de publicação,
  preferencialmente AAAA-MM-DD) como strings quando conhecidos. Omita dados
  opcionais desconhecidos.

## 3. Traduza cada trecho

Em `sentences`, mantenha a ordem de leitura. Cada item tem `id` único no texto,
`en`, `pt` e `annotations`. O leitor exibe cada item como um parágrafo com
tradução própria. Prefira uma frase por item, respeite as quebras de parágrafo
e preserve a separação de falas. Não corte em abreviações ou reticências
automaticamente.

1. Copie em `en` a grafia, maiúsculas, pontuação, apóstrofos e travessões da
   fonte. Preserve hesitações e fragmentos intencionais.
2. Traduza em `pt` a fala ou frase inteira em português brasileiro natural.
   Confira quem fez o quê, negação, tempo, hipótese, intensidade, humor e
   registro. Mantenha nomes, tratamentos e termos recorrentes consistentes
   com os capítulos anteriores.
3. Releia o português em sequência para conferir fluidez e referências entre
   frases. Depois compare cada par com o original para detectar omissões,
   acréscimos ou mudanças de sentido.

### Continuidade e revisão de séries

Quando houver um projeto de tradução da obra, confira se o capítulo, a edição
e a fonte inglesa coincidem. Consulte o glossário, as vozes, as pendências
e a cena anterior para conferir nomes, tratamentos, falantes e tom. Use só
o contexto disponível ao leitor naquele ponto da história.

O aluno estuda a ocorrência em inglês. Se uma tradução literária adaptou
uma fala ou corrigiu a fonte inglesa com base em outro idioma, preserve
`en` e explique o inglês efetivamente presente. Registre a divergência para
revisão sem reproduzir material privado na documentação pública.

Ao corrigir um trecho, confira a transição com os vizinhos e procure outras
ocorrências do termo e do `senseId`. Se a edição mudou, compare novamente a
fonte inteira com o capítulo. Informe na entrega a revisão do JSON, a fonte
consultada, o alcance da releitura e as dúvidas abertas. A validação técnica
por si só não comprova a revisão da tradução.

### Legendas de vídeo

Use `format: "subtitles"` e registre o início de cada trecho em `startMs`.
Alinhe as faixas pela edição e pelo tempo. Se um trecho em inglês não tiver
correspondência segura, deixe `pt` vazio e `annotations` como lista vazia.
Para cada trecho traduzido, registre uma anotação de tipo `fala` que abranja
todo o texto em inglês e use `pt` como tradução. O leitor treina a fala
completa nesse formato. Registre os créditos e o alcance da revisão.

## 4. Anote cada ocorrência

| Campo | Como preencher |
| --- | --- |
| `id` | Identificador único da anotação em todo o texto, por exemplo `t01-3`. |
| `term` | Trecho exato de `en`, inclusive caixa e espaços internos. |
| `start`, `end` | Índices UTF-16 relativos a `en`, começando em zero e com fim exclusivo. |
| `lemma` | Forma de consulta em inglês, como `go` para `went`, `child` para `children` ou `get on` para `got on`. Preserve nomes próprios. |
| `kind` | Classe ou função em português, coerente com o catálogo, como `verbo`, `artigo`, `contração` ou `expressão`. |
| `translation` | Equivalente curto em PT-BR, flexionado quando útil. Se não houver equivalente isolado, indique a função, como “auxiliar de pergunta”. |
| `meaning` | Explique em uma ou duas frases simples a contribuição do termo naquele trecho. Esclareça a forma gramatical quando ajudar a entender a leitura. |
| `senseId` | Identificador compartilhado pelo mesmo item de vocabulário no mesmo sentido. Siga a seção 5. |

Calcule as posições com código sobre a versão final de `en`. Use a mesma
função [tokens](src/text.js) de `validateBook` em [src/catalog.js](src/catalog.js).
Use `normalizeAnswer` apenas para comparações. Calcule os índices no original.

```js
import { tokens } from './src/text.js'

for (const match of tokens(en)) {
  const term = match[0]
  const start = match.index
  const end = start + term.length
  // en.slice(start, end) === term
}
```

- Anote individualmente **todas** as ocorrências, inclusive repetições, nomes,
  artigos, auxiliares, números e percentuais. Em `didn't`, explique que
  `did not` marca a negação no passado. Mantenha a contração em um único trecho.
  Em `she's`, determine pelo contexto se a forma é `she is` ou `she has`.
- Acrescente anotações para expressões idiomáticas, verbos frasais e combinações
  que mereçam ser aprendidas juntas. Use um intervalo contínuo da primeira à
  última palavra. Preserve as anotações individuais e explique nelas a função
  de cada parte. Não duplique intervalos.
- O [leitor](src/reader.js) reconhece expressões por espaços em branco e oferece
  a primeira expressão que contém a palavra tocada. Evite expressões concorrentes
  sobre a mesma palavra. Em `turn it off`, use o trecho completo com lema
  `turn off` e explique o pronome separadamente. Nunca invente um trecho
  descontínuo ou que atravesse duas frases.

**Exemplo do modelo** — Em `I got on the last train home.`, `got` ocupa
`[2, 5)`, `on` ocupa `[6, 8)` e `got on` ocupa `[2, 8)`. A expressão significa
“embarquei”. Explique em `got` que é passado de `get` e em `on` que, junto de
`get`, indica a entrada no transporte. Traduzir `got` como “obtive” ensinaria
outro sentido.

## 5. Decida o que pertence ao mesmo cartão

O [treino](src/study.js) agrupa exemplos por `senseId` em toda a biblioteca.
Antes de criar um ID, procure pelo lema, pelas formas flexionadas e pelas
expressões correspondentes nos JSON existentes. Compare
as frases e explicações, pois a tradução isolada pode ser ambígua.

Consulte também as [equivalências revisadas](src/senses.js). Use o ID
canônico para novas ocorrências confirmadas. Antes de registrar uma nova
equivalência, confira os contextos dos dois IDs e teste a inclusão de exemplos
com um e com dois cartões preexistentes. Preserve IDs, históricos e agendas
dos cartões salvos.

- Reutilize o ID quando lema, função e sentido coincidirem, mesmo que a pessoa,
  o tempo verbal ou a tradução flexionada mudem. Para `get on` no sentido de
  embarcar, o modelo já usa `got-on`.
- Separe a expressão de seus componentes. Separe também sentidos diferentes.
  Em `ran into a friend`, “encontrar por acaso”, e `ran into a problem`,
  “deparar-se com uma dificuldade”, use IDs distintos.
- Para um sentido novo, prefira um identificador inglês curto e descritivo,
  como `run-into-meet`. Confira se já existe antes de adotá-lo. Não inclua
  número de capítulo ou posição. Se encontrar conflitos antigos, informe-os
  sem renomear cartões existentes em massa.

## 6. Checklist antes de entregar

- [ ] Comparei a fonte inteira com os trechos e conferi a ordem dos capítulos,
      os créditos e o destino.
- [ ] Revisei cada tradução, as palavras funcionais, as expressões e os
      sentidos compartilhados. Conferi se a explicação ajuda mesmo quando a
      palavra aparece isolada no treino.
- [ ] Verifiquei IDs e revisão contra a versão anterior, quando houver.
- [ ] Executei `npm run audit:content` na raiz. Corrigi erros estruturais e
      de UTF-8 e examinei os avisos de grafia, contrações, expressões sobrepostas
      e possíveis conflitos entre lemas e sentidos. O comando verifica o catálogo e não altera arquivos. Um aviso pode corresponder a uma escolha
      legítima da fonte. Registre pendências sem expor trechos privados.
- [ ] Executei `npm run build` na raiz e conferi a quantidade de
      textos. O comando inclui `npm run catalog`, que valida campos, IDs de
      textos, frases e anotações, intervalos e cobertura. Ele não avalia a
      tradução, a escolha de sentidos ou o aumento da revisão entre versões.
- [ ] Executei `npm test` e investiguei eventuais falhas. Se alterei a interação
      no leitor, também testei a consulta e o treino na interface conforme o
      [README](README.md#adicionar-textos-e-testar).
- [ ] Atualizei a documentação e o histórico de mudanças conforme a regra
      geral deste guia. Conferi os créditos e os arquivos da entrega.
- [ ] Conferi `git status --short` e os arquivos alterados. Não editei
      `public/catalog/` nem `dist/` manualmente. Publique pelo fluxo do GitHub Pages.

Ao entregar, informe o caminho do JSON, a revisão, a quantidade de trechos,
a permissão, os testes executados e qualquer pendência de fonte ou revisão.
Se uma verificação falhar, indique o que ficou sem confirmação.
