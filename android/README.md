# Lume para Android

## Instalar ou atualizar para a versão 1.0.2

[Baixar Lume-1.0.2.apk](https://github.com/lfquerobin/lume/releases/download/v1.0.2/Lume-1.0.2.apk). O pacote inclui *A Paper Boat*, *Navigating*, o prólogo e o capítulo 1 do arco 1 de *Re:Zero* e a legenda de *Mickey 17*.

1. Se já usa o Lume, exporte uma cópia em **Configurações → Backup e restauração**.
2. Baixe o APK no celular e abra-o pelo gerenciador de arquivos. Use Android 8 ou mais recente com o Android System WebView atualizado.
3. Se a versão 1.0.1 estiver instalada, escolha **Atualizar**. Os APKs têm o mesmo identificador e certificado de assinatura. Preserve a instalação atual. Se o Android recusar a atualização, preserve a instalação e o backup.
4. Abra **Biblioteca → Filmes → Mickey 17** e toque em **Bilíngue**. Os cinco materiais do pacote funcionam offline desde a primeira abertura. Com internet, use **Biblioteca → Verificar agora** para receber revisões pelo [catálogo do GitHub Pages](https://lfquerobin.github.io/lume/catalog/manifest.json).

Veja as [mudanças da versão](../CHANGELOG.md). A atualização do 1.0.1 para o 1.0.2 foi simulada no Edge com os arquivos dos dois APKs. A instalação em aparelho físico ainda não foi verificada.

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

Use Node 24, JDK 25, a plataforma Android 36 e Build Tools 36.0.0 com ANDROID_HOME definido. Instale as dependências com `npm ci` e execute `npm run apk`. A compilação usa o mesmo catálogo de `content/` que o site. Confira os créditos e o conteúdo antes de publicar. O APK 1.0.1 mantém os três textos originais no pacote e recebe os demais pela rede. Para verificar a interface empacotada em um perfil temporário do Edge, rode `node tests/android.mjs` na versão com o prólogo.

Para atualizar sem desinstalar, mantenha o identificador do app e a assinatura, aumente versionCode e versionName no manifesto e atualize a versão em `package.json` e `package-lock.json`. O script usa essa versão no nome do APK. Para simular a atualização e comparar os cartões e o histórico, passe o APK anterior como argumento, por exemplo `node tests/android.mjs Lume-1.0.0.apk`. Preserve de forma privada a pasta `%USERPROFILE%\.android\lume-signing`, inclusive o arquivo de senha. A chave é necessária para assinar novas versões compatíveis. Nunca envie essa pasta ao GitHub. Faça backup dos dados antes de atualizar ou remover o aplicativo.
