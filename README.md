# Lume

[Baixar APK 1.0.2 para Android](https://github.com/lfquerobin/lume/releases/download/v1.0.2/Lume-1.0.2.apk) · [Instalação e créditos](android/README.md) · [Histórico de mudanças](CHANGELOG.md) · [Todas as versões](https://github.com/lfquerobin/lume/releases)

Leitor bilíngue com biblioteca offline, dicionário contextual, pronúncia local e revisão por repetição espaçada. [Abrir o Lume](https://lfquerobin.github.io/lume/).

Para lançar uma atualização, siga o [roteiro de publicação do APK](android/README.md#publicar-e-verificar-o-apk). O download acima corresponde à versão publicada no GitHub Releases. A compilação local e o GitHub Pages não atualizam esse arquivo.

## Iniciar no computador

Use Node.js 24 e npm. Na pasta do projeto, execute `npm ci` apenas na primeira instalação ou quando as dependências mudarem. Em seguida, rode `npm start` e abra [Lume local](http://127.0.0.1:4174/). Mantenha a origem, a porta e o perfil do navegador para acessar os mesmos dados. Para encerrar o servidor, use Ctrl+C no terminal dele.

Aguarde **Disponível offline** na Biblioteca. Abra um texto, toque em uma palavra, selecione a palavra ou a expressão e escolha **Adicionar ao treino**. Para experimentar os exercícios sem alterar o histórico, entre em **Revisão → Treino livre**. A pronúncia requer uma voz local em inglês reconhecida pelo navegador. O app não recorre a vozes remotas.

A página HTML da pasta dist precisa ser servida por HTTP local ou HTTPS. Abrir o arquivo por clique duplo não instala o aplicativo.

## Estudar e proteger os dados

- O FSRS usa retenção de 90%, uma etapa de 10 minutos e a hora real da resposta. A cota inicial é de 10 cartões novos por dia local. Ajuste em Configurações. Os dados ficam no IndexedDB do navegador.
- O primeiro treino mede compreensão. Dois acertos em dias diferentes habilitam produção a partir do dia seguinte. Produção e compreensão têm agendas próprias. O treino livre prioriza cartões ativos e completa a seleção com sentidos da biblioteca. As alternativas são geradas localmente e priorizam a mesma classe gramatical.
- A escrita pede a forma do trecho. A comparação aceita variações de maiúsculas, espaços, apóstrofos, hífens tipográficos e algumas letras cirílicas visualmente iguais às latinas em palavras de alfabeto misto. O leitor preserva a grafia original.
- [Equivalências revisadas](src/senses.js) permitem adicionar exemplos de um mesmo sentido a um cartão existente. Se já houver dois cartões equivalentes, cada um mantém seus exemplos, notas, pausas, histórico e datas de revisão. Para um novo exemplo, o cartão com o ID exato tem preferência.
- Em **Configurações → Backup e restauração**, exporte um JSON ou use o compartilhamento do celular para enviá-lo ao Drive quando disponível. Para restaurar, abra o app no dispositivo de destino e escolha **Importar JSON**. A substituição exige confirmação e guarda o estado anterior. O arquivo é legível, mantenha-o privado. O checksum verifica a integridade, sem atestar a origem. Importe apenas cópias confiáveis.
- O backup inclui o progresso e os exemplos estudados. Guarde os textos pessoais originais separadamente. A exclusão de dados do navegador pode apagar o banco local. Evite estudar em duas janelas simultâneas.
- Para levar um texto anotado a outro aparelho sem distribuí-lo publicamente, transfira de forma privada seu arquivo JSON e escolha **Configurações → Textos pessoais → Escolher arquivo JSON** na instalação de destino. Os materiais pessoais não são enviados ao GitHub.
- Na versão web, abra **Biblioteca → Filmes → Mickey 17**. Use **Bilíngue** para mostrar as traduções disponíveis e toque numa fala traduzida para ouvir a pronúncia e criar um cartão. O horário de cada trecho indica a posição no vídeo. Legendas pessoais no formato JSON do Lume também podem ser importadas pelo menu **Textos pessoais**.

## Instalação no celular e GitHub Pages

O endereço 127.0.0.1 só vale no computador que está rodando o servidor. Para instalar no telefone, sirva a versão publicada por HTTPS. O fluxo está em `.github/workflows/pages.yml`.

1. Use um repositório com os arquivos do projeto e a branch principal `main`. Confira os arquivos antes do envio. Mantenha materiais pessoais fora do repositório. Não envie arquivos privados ao repositório.
2. Em Settings → Pages → Build and deployment, selecione **GitHub Actions**. O fluxo publica o site e o [catálogo único](https://lfquerobin.github.io/lume/catalog/manifest.json) a cada envio à `main` ou execução manual. Após a publicação, use **Biblioteca → Verificar agora** no site ou no APK 1.0.2. Saia do texto aberto e volte à biblioteca para ver a atualização. O conteúdo baixado fica disponível offline.
3. No Android, abra o site e escolha instalar pelo menu do navegador. No iPhone, use Safari → Compartilhar → Adicionar à Tela de Início. Abra o ícone e aguarde a indicação de disponibilidade offline. O app consulta o catálogo ao abrir, ao voltar ao primeiro plano e quando a rede retorna. O conteúdo em leitura é preservado até sair do leitor. A nova interface é ativada ao fechar todas as abas da versão anterior e voltar a abrir.
4. A instalação pública tem armazenamento próprio. Use o backup para transferir o progresso. Não há sincronização automática de dados pessoais entre aparelhos.

## Google Drive opcional

A opção de compartilhamento do sistema e o JSON funcionam sem identificador OAuth. Para a conexão direta, use um projeto no Google Cloud com a Drive API ativada e um cliente OAuth do tipo aplicação web. Cadastre a origem de produção (por exemplo, `https://usuario.github.io`, sem caminho) e a origem local se precisar. Durante testes, autorize apenas as contas desejadas. Configure a permissão `https://www.googleapis.com/auth/drive.file`. Nunca adicione segredo de cliente, token ou chave privada ao código.

Defina apenas o ID público na variável de repositório **VITE_GOOGLE_CLIENT_ID** para o workflow ou no arquivo local `.env.local` conforme `.env.example`, depois refaça a compilação. O script do Google é solicitado somente ao iniciar a conexão. O token fica em memória. A pasta **English App Backups** recebe arquivos datados. O app confere o checksum após cada envio. Mantenha cópias anteriores e acompanhe o espaço disponível. A integração requer autorização do titular da conta. Veja a [documentação de autorização](https://developers.google.com/identity/oauth2/web/reference/js-reference) e [envio de arquivos](https://developers.google.com/workspace/drive/api/guides/manage-uploads).

## Adicionar textos e testar

Siga o [guia de preparação e revisão de textos](AGENTS.md) e use [A Paper Boat](content/Contos/paper-boat.json) como modelo. O catálogo lê os arquivos JSON de todas as subpastas de `content/`. Salve cada obra ou capítulo em `content/<coleção>/<id>.json` com `permission: "public"`. Todos os JSON dessa pasta entram no catálogo. A compilação para se encontrar uma permissão diferente. Mantenha rascunhos e backups fora de `content/`.

- `npm run catalog` valida os textos e gera o catálogo. A qualidade das traduções e o uso de cada `senseId` exigem revisão contextual.
- `npm run audit:content` verifica os textos da biblioteca e aponta grafias suspeitas, variações de contrações, expressões sobrepostas e possíveis conflitos entre sentidos e lemas. Os avisos pedem revisão humana e não alteram os textos. Erros estruturais ou de codificação UTF-8 inválida fazem o comando falhar.
- Os testes de atualização do catálogo e dos textos pessoais usam a revisão atual de *A Paper Boat* e simulam a seguinte. Para conferir o conteúdo empacotado e a preservação do treino, consulte o [teste de atualização do Android](android/README.md#gerar-uma-nova-versão).
- `npm run dev` abre o servidor de desenvolvimento, sem service worker.
- `npm run build` valida e compila o catálogo, os recursos e o service worker.
- `npm test` exercita a agenda, a persistência, o backup, o catálogo e o Drive com respostas simuladas. Também compara os links de download dos dois guias com a última versão numerada do histórico, sem acessar a rede.
- `npm run test:browser` usa a versão compilada já servida na porta 4174. No Windows usa o Edge. Nos demais sistemas instale o Chromium do Playwright. As variáveis LUME_URL e BROWSER_CHANNEL permitem selecionar outro endereço e navegador. O teste usa perfis isolados.
