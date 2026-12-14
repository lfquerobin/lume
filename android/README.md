# Lume para Android

## Instalar ou atualizar para a versão 1.0.1

[Baixar Lume-1.0.1.apk](https://github.com/lfquerobin/lume/releases/download/v1.0.1/Lume-1.0.1.apk). O APK inclui *A Paper Boat*, *Navigating* e o prólogo de *Re:Zero*. O catálogo web continua com *A Paper Boat*.

1. Se já usa o Lume, exporte uma cópia em **Configurações → Backup e restauração**.
2. Baixe o APK no celular e abra-o pelo gerenciador de arquivos. Use Android 8 ou mais recente com o Android System WebView atualizado.
3. Se a versão 1.0.0 estiver instalada, escolha **Atualizar** e mantenha o aplicativo instalado. Os dois APKs têm o mesmo identificador e certificado de assinatura. Se o Android recusar a atualização, preserve a instalação e o backup.
4. Abra a biblioteca e confira o vocabulário e as revisões. Os três textos do pacote funcionam offline desde a primeira abertura. Quando há rede, o aplicativo consulta o catálogo público.

Veja as [mudanças da versão](../CHANGELOG.md). A atualização foi simulada no Edge com os arquivos dos dois APKs. A instalação em aparelho físico ainda não foi verificada.

## Créditos de Navigating

*Navigating*, do álbum *Clancy* (2024), é interpretada por **Twenty One Pilots**. A composição é de **Paul Meany e Tyler Joseph**. A [letra em inglês no Letras](https://www.letras.mus.br/twenty-one-pilots/navigating/) serviu de fonte para os 52 versos. A tradução em português e as anotações foram preparadas para estudo no Lume.

## Créditos de Re:Zero

O APK 1.0.1 mantém o prólogo *Waste Heat Of The Beginning*, do primeiro arco de *Re:Zero − Starting Life in Another World*.

- **Autor da obra original em japonês** — [Tappei Nagatsuki](https://ncode.syosetu.com/n2267be/503/).
- **Tradução para o inglês** — [SNUserTL](https://twitter.com/SNUserTL), da SNUser Translations. Publicada em [Witch Cult Translations](https://witchculttranslation.com/2021/05/19/prologue-waste-heat-of-the-beginning/) em 19 de maio de 2021.

O material em português foi preparado para estudo. Os direitos da obra e da tradução pertencem aos respectivos titulares. Os créditos também aparecem em **Créditos e fontes** no final do texto.

## Progresso e pronúncia

O aplicativo tem armazenamento próprio. Para recuperar o progresso da versão web, exporte o JSON no navegador e use **Configurações → Backup e restauração → Restaurar de um arquivo** no Android. **Salvar cópia** abre o seletor do sistema. Escolha o Drive se o provedor estiver disponível. A voz depende de um pacote em inglês instalado no mecanismo de síntese do aparelho.

## Gerar uma nova versão

Use Node 24, JDK 25, a plataforma Android 36 e Build Tools 36.0.0 com ANDROID_HOME definido. Instale as dependências com `npm ci` e execute `npm run apk`. A compilação inclui todos os textos anotados da pasta content, inclusive os pessoais. Confira os direitos e o conteúdo antes de publicar. Os JSON de Navigating e do prólogo ficam fora do Git e do site. Uma compilação a partir do repositório inclui apenas A Paper Boat. O APK publicado contém os três textos. Para verificar a interface empacotada em um perfil temporário do Edge, rode `node tests/android.mjs` na versão com o prólogo.

Para atualizar sem desinstalar, mantenha o identificador do app e a assinatura, aumente versionCode e versionName no manifesto e atualize a versão em `package.json` e `package-lock.json`. O script usa essa versão no nome do APK. Para simular a atualização e comparar os cartões e o histórico, passe o APK anterior como argumento, por exemplo `node tests/android.mjs Lume-1.0.0.apk`. Preserve de forma privada a pasta `%USERPROFILE%\.android\lume-signing`, inclusive o arquivo de senha. A chave é necessária para assinar novas versões compatíveis. Nunca envie essa pasta ao GitHub. Faça backup dos dados antes de atualizar ou remover o aplicativo.
