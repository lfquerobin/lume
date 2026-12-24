# Lume para Android

## Instalar ou atualizar para a versão 1.0.2

[Baixar Lume-1.0.2.apk](https://github.com/lfquerobin/lume/releases/download/v1.0.2/Lume-1.0.2.apk). O pacote inclui *A Paper Boat*, *Navigating*, o prólogo e o capítulo 1 do arco 1 de *Re:Zero* e a legenda de *Mickey 17*.

1. Se já usa o Lume, exporte uma cópia em **Configurações → Backup e restauração**.
2. Baixe o APK no celular e abra-o pelo gerenciador de arquivos. Use Android 8 ou mais recente com o Android System WebView atualizado.
3. Se a versão 1.0.1 estiver instalada, escolha **Atualizar**. Os APKs têm o mesmo identificador e certificado de assinatura. Preserve a instalação atual. Se o Android recusar a atualização, preserve a instalação e o backup.
4. Abra **Biblioteca → Filmes → Mickey 17** e toque em **Bilíngue**. Os cinco materiais do pacote funcionam offline desde a primeira abertura. Com internet, use **Biblioteca → Verificar agora** para receber revisões pelo [catálogo do GitHub Pages](https://lfquerobin.github.io/lume/catalog/manifest.json).

Veja as [mudanças da versão](../CHANGELOG.md). A atualização do 1.0.1 para o 1.0.2 foi simulada no Edge com os arquivos dos dois APKs. A instalação em aparelho físico ainda não foi verificada.

## Publicar e verificar o APK

O comando `npm run apk` gera um arquivo local. O fluxo do GitHub Pages publica apenas o site. O botão **Baixar** precisa apontar diretamente para um arquivo anexado a uma release pública.

1. **Prepare a versão.** Siga [Gerar uma nova versão](#gerar-uma-nova-versão). Guarde o APK assinado que passou nos testes. Confira a versão e o código no manifesto empacotado com `aapt dump badging` e compare o certificado com o anterior usando `apksigner verify --print-certs`. Confira os títulos, as revisões e os créditos em `assets/library.json` dentro do APK. Qualquer pessoa que baixar o APK pode extrair esse arquivo, com todos os textos do pacote. Confirme o escopo autorizado antes do envio.
2. **Prepare os documentos.** Mantenha as mudanças locais em “Ainda sem versão” até preparar a release. Use a versão de `package.json` para abrir a seção numerada no [histórico](../CHANGELOG.md), acima das anteriores. Atualize o título de instalação, o conteúdo do pacote, os créditos e os dois botões **Baixar** neste guia e no [README principal](../README.md). Use a tag `vX.Y.Z` e o arquivo `Lume-X.Y.Z.apk` na URL direta. Rode `npm test`, `npm run audit:content`, `npm run build` e o teste de atualização com o APK anterior. O teste dos links lê a primeira seção numerada do histórico e funciona offline.
3. **Publique o arquivo.** Com a publicação autorizada, confira o diff e crie a tag no commit testado. Em [Releases](https://github.com/lfquerobin/lume/releases), anexe o APK assinado à tag, confira o nome e o SHA-256, publique a release e marque-a como a mais recente. Se a execução foi interrompida, procure a tag, o rascunho e o anexo antes de repetir qualquer envio. Preserve os arquivos das versões anteriores.
4. **Atualize a página do projeto.** Teste o anexo sem login antes de enviar os novos links à `main`. Depois do envio, execute a conferência abaixo na raiz do projeto com o APK testado. Verifique também o resultado do [fluxo do site](https://github.com/lfquerobin/lume/actions/workflows/pages.yml).

### Conferir o download público no PowerShell

O comando consulta a release mais recente e os dois documentos públicos da `main`, baixa o arquivo sem credenciais e compara os bytes com o APK local. Execute após a publicação da versão de `package.json`.

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $version = (Get-Content package.json -Raw | ConvertFrom-Json).version
  $file = "Lume-$version.apk"
  $localHash = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
  $api = 'https://api.github.com/repos/lfquerobin/lume'
  $release = Invoke-RestMethod "$api/releases/latest"
  if ($release.tag_name -cne "v$version") { throw "Release atual: $($release.tag_name)" }
  $url = "https://github.com/lfquerobin/lume/releases/download/v$version/$file"
  if ($release.assets.browser_download_url -cnotcontains $url) { throw "Falta o anexo $file" }
  foreach ($path in 'README.md', 'android/README.md') {
    $doc = Invoke-RestMethod "$api/contents/${path}?ref=main"
    $md = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($doc.content))
    $button = [regex]::Match($md, '\[Baixar [^\]]+\]\(([^)]+)\)')
    if ($button.Groups[1].Value -cne $url) { throw "Confira o botão em $path" }
  }
  $temp = New-TemporaryFile
  try {
    Invoke-WebRequest -Uri $url -OutFile $temp.FullName -UseBasicParsing
    $hash = (Get-FileHash -LiteralPath $temp.FullName -Algorithm SHA256).Hash
    if ($hash -ne $localHash) { throw 'O APK baixado difere do arquivo testado' }
    "$url SHA-256 $hash"
  } finally {
    Remove-Item -LiteralPath $temp.FullName
  }
}
```

Se a tag estiver antiga, confira se a release saiu do rascunho e foi marcada como mais recente. Se faltar o anexo, confira nome, caixa e versão. Se o hash divergir, interrompa a divulgação e identifique o arquivo enviado. Se o erro estiver apenas nos botões, corrija os dois documentos e repita a conferência sem gerar outro APK.

## Créditos de Navigating

*Navigating*, do álbum *Clancy* (2024), é interpretada por **Twenty One Pilots**. A composição é de **Paul Meany e Tyler Joseph**. A [letra em inglês no Letras](https://www.letras.mus.br/twenty-one-pilots/navigating/) serviu de fonte para os 52 versos do APK 1.0.1. A revisão 2 do catálogo segue a [edição do Genius](https://genius.com/Twenty-one-pilots-navigating-lyrics). A tradução em português e as anotações foram preparadas para estudo no Lume.

## Créditos de Re:Zero

O APK 1.0.1 mantém o prólogo *Waste Heat Of The Beginning*, do primeiro arco de *Re:Zero − Starting Life in Another World*.

- **Autor da obra original em japonês** — [Tappei Nagatsuki](https://ncode.syosetu.com/n2267be/503/).
- **Tradução para o inglês** — [SNUserTL](https://twitter.com/SNUserTL), da SNUser Translations. Publicada em [Witch Cult Translations](https://witchculttranslation.com/2021/05/19/prologue-waste-heat-of-the-beginning/) em 19 de maio de 2021.

O catálogo inclui também o [capítulo 1, *Unusable Ridged 10*](https://witchculttranslation.com/2021/05/19/arc-1-chapter-1-ususable-ridged-10/), traduzido para o inglês por SNUserTL a partir do [original de Tappei Nagatsuki](https://ncode.syosetu.com/n2267be/2/).

O material em português foi preparado para estudo. Os direitos da obra e da tradução pertencem aos respectivos titulares. Os créditos também aparecem em **Créditos e fontes** no final do texto.

## Créditos de Mickey 17

O APK inclui a faixa de legenda em inglês de *Mickey 17* (2025), dirigido por Bong Joon Ho, e a legenda em português creditada a **Tecsamp**. A revisão 1 apresenta 1.838 trechos, dos quais 1.647 têm tradução alinhada pelo tempo.

## Progresso e pronúncia

O aplicativo tem armazenamento próprio. Para recuperar o progresso da versão web, exporte o JSON no navegador e use **Configurações → Backup e restauração → Restaurar de um arquivo** no Android. **Salvar cópia** abre o seletor do sistema. Escolha o Drive se o provedor estiver disponível. A voz depende de um pacote em inglês instalado no mecanismo de síntese do aparelho.

## Gerar uma nova versão

O teste Android confere os 50 trechos e as 559 palavras do prólogo. A revisão 1 do APK 1.0.1 contém 21 expressões e a revisão 2 do catálogo contém 29. A revisão do texto é independente da versão do aplicativo. Para testar um pacote experimental, compile em uma pasta separada e preserve o APK publicado para comparação.

Use Node 24, JDK 25, a plataforma Android 36 e Build Tools 36.0.0 com ANDROID_HOME definido. Instale as dependências com `npm ci` e execute `npm run apk`. A compilação usa o mesmo catálogo de `content/` que o site. Confira os créditos e o conteúdo antes de publicar. O APK 1.0.1 mantém os três textos originais no pacote e recebe os demais pela rede. Para verificar a interface empacotada em um perfil temporário do Edge, rode `node tests/android.mjs` na versão com o prólogo.

Para atualizar sem desinstalar, mantenha o identificador do app e a assinatura, aumente versionCode e versionName no manifesto e atualize a versão em `package.json` e `package-lock.json`. O script usa essa versão no nome do APK. Para simular a atualização e comparar os cartões e o histórico, passe o APK anterior como argumento, por exemplo `node tests/android.mjs Lume-1.0.0.apk`. Preserve de forma privada a pasta `%USERPROFILE%\.android\lume-signing`, inclusive o arquivo de senha. A chave é necessária para assinar novas versões compatíveis. Nunca envie essa pasta ao GitHub. Faça backup dos dados antes de atualizar ou remover o aplicativo.
