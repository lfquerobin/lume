# Histórico de mudanças do Lume

## Ainda sem versão

- O [guia do projeto](AGENTS.md) registra como padrão a publicação de textos novos e revisados no catálogo único, com verificação do download pelo GitHub Pages.
- O site e o Android usam o mesmo catálogo do GitHub Pages. A biblioteca reúne *A Paper Boat*, *Navigating*, o prólogo e o capítulo 1 do arco 1 de *Re:Zero*. Em **Biblioteca → Verificar agora**, o APK 1.0.1 recebe os textos sem reinstalação.
- O novo capítulo inclui 117 trechos traduzidos, 1.590 ocorrências de palavras e números e 132 expressões na revisão 1. Os três textos anteriores estão na revisão 2 e mantêm seus IDs.
- A compilação do site e a do Android validam a mesma lista de arquivos. O teste do catálogo confere a inclusão de subpastas, a remoção das edições antigas e a rejeição de arquivos sem marcação pública.
- A revisão 2 dos três textos anteriores preserva os IDs dos 109 trechos e das anotações anteriores. Corrige traduções, contrações e sentidos no contexto, acrescenta oito expressões ao prólogo e ajusta seis versos à edição de *Navigating* conferida no Genius. O APK público 1.0.1 continua com a revisão 1.
- Antes da inclusão do capítulo, a auditoria da revisão 2 registrou 19 avisos. Sete tratam da grafia da fonte e dos limites de palavras. Doze apontam possíveis duplicações de cartões. Mantivemos separados os usos distintos e deixamos a unificação de formas verbais antigas para revisão com os históricos dos cartões.
- O [guia Android](android/README.md#publicar-e-verificar-o-apk) explica como publicar e retomar uma release, conferir os dois botões sem login e comparar o SHA-256 do download com o APK testado.
- `npm test` verifica se os dois botões de download correspondem à versão mais recente registrada no histórico.
- O [guia editorial](AGENTS.md#continuidade-e-revisão-de-séries) orienta a consulta ao glossário e às referências de voz e a revisão de trechos afetados por mudanças na fonte.

## 1.0.2 · 19 de dezembro de 2026

- O APK inclui *Mickey 17* na pasta Filmes, com 1.838 trechos em inglês e 1.647 com tradução. A legenda funciona offline desde a primeira abertura.
- O Android aceita o formato de legendas do catálogo e pode receber revisões em **Biblioteca → Verificar agora**. Toque numa fala traduzida para criar um cartão com o trecho inteiro.
- A atualização mantém o identificador e o certificado do APK 1.0.1. O teste simulado confirmou a preservação dos cartões e do histórico e a sincronização de uma revisão de legenda.
- O guia de contribuição usa o pedido de publicação para definir o destino público do conteúdo.

## 1.0.1 · 14 de dezembro de 2026

### Leitura e treino

- O leitor abre a consulta no parágrafo atual. O treino livre prioriza cartões ativos, respeita pausas e completa os seis exercícios com exemplos da biblioteca.
- As respostas e a busca no vocabulário reconhecem variações de caixa, espaços, apóstrofos, hífens e algumas letras cirílicas semelhantes às latinas em palavras de alfabeto misto. A grafia original permanece visível.
- As lacunas respeitam os limites de palavras, contrações, compostos com hífen e percentuais. Ocultar `I` preserva `I'm`.
- Novos exemplos de sentidos equivalentes podem usar um cartão já existente. Quando ambos os cartões têm histórico, cada um conserva sua agenda, seus exemplos e suas notas.

### Catálogo e Android

- O comando `npm run audit:content` aponta grafias suspeitas, contrações, expressões sobrepostas e possíveis conflitos de vocabulário para revisão humana.
- O [APK 1.0.1](android/README.md) inclui *Navigating* com 52 versos anotados, além de *A Paper Boat* e do prólogo de *Re:Zero*. O README e o guia Android apontam diretamente para o APK publicado. O catálogo web permanece com um texto.
- O código de versão do Android passou de 1 para 2. O identificador e o certificado de assinatura foram mantidos. O teste de atualização simulada comparou cartões e revisões antes e depois da troca de versão.
