# Lume para Android

Baixe [Lume-1.0.0.apk](https://github.com/lfquerobin/lume/releases/download/v1.0.0/Lume-1.0.0.apk) e abra o arquivo pelo gerenciador de arquivos do Android. Requer Android 8 ou mais recente e Android System WebView atualizado. A biblioteca, o leitor e as revisões funcionam desde a primeira abertura sem internet. O catálogo público é consultado para buscar atualizações quando há rede.

## Créditos de Re:Zero

O APK 1.0.0 inclui o prólogo *Waste Heat Of The Beginning*, do primeiro arco de *Re:Zero − Starting Life in Another World*.

- **Autor da obra original em japonês** — [Tappei Nagatsuki](https://ncode.syosetu.com/n2267be/503/).
- **Tradução para o inglês** — [SNUserTL](https://twitter.com/SNUserTL), da SNUser Translations. Publicada em [Witch Cult Translations](https://witchculttranslation.com/2021/05/19/prologue-waste-heat-of-the-beginning/) em 19 de maio de 2021.

O material em português foi preparado para estudo. Os direitos da obra e da tradução pertencem aos respectivos titulares. Os créditos também aparecem em **Créditos e fontes** no final do texto.

O aplicativo tem armazenamento próprio. Para recuperar o progresso da versão web, exporte o JSON no navegador e use **Configurações → Backup e restauração → Restaurar de um arquivo** no Android. **Salvar cópia** abre o seletor do sistema. Escolha o Drive se o provedor estiver disponível. A voz depende de um pacote em inglês instalado no mecanismo de síntese do aparelho.

## Gerar uma nova versão

Use Node 24, JDK 25, a plataforma Android 36 e Build Tools 36.0.0 com ANDROID_HOME definido. Instale as dependências com `npm ci` e execute `npm run apk`. A compilação inclui todos os textos anotados da pasta content, inclusive os pessoais. Confira os direitos e o conteúdo antes de publicar. O JSON do prólogo foi incluído no APK distribuído, mas fica fora da árvore Git e do site. Para verificar a interface empacotada em um perfil temporário do Edge, rode `node tests/android.mjs` na versão com o prólogo.

Para atualizar sem desinstalar, mantenha o identificador do app e a assinatura, aumente versionCode e versionName no manifesto e ajuste o nome de saída no script. Preserve de forma privada a pasta `%USERPROFILE%\.android\lume-signing`, inclusive o arquivo de senha. A chave é necessária para assinar novas versões compatíveis. Nunca envie essa pasta ao GitHub. Faça backup dos dados antes de atualizar ou remover o aplicativo.
