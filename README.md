# Lume

[Baixar o APK para Android](https://github.com/lfquerobin/lume/releases/latest) · [Instalação e créditos](android/README.md)

Leitor bilíngue com biblioteca offline, dicionário contextual, pronúncia local e revisão por repetição espaçada. [Abrir o Lume](https://lfquerobin.github.io/lume/).

## Iniciar no computador

Use Node.js 24 e npm. Na pasta do projeto, execute `npm ci` apenas na primeira instalação ou quando as dependências mudarem. Em seguida, rode `npm start` e abra [Lume local](http://127.0.0.1:4174/). Mantenha a origem, a porta e o perfil do navegador para acessar os mesmos dados. Para encerrar o servidor, use Ctrl+C no terminal dele.

Aguarde **Disponível offline** na Biblioteca. Abra um texto, toque em uma palavra, selecione a palavra ou a expressão e escolha **Adicionar ao treino**. Para experimentar os exercícios sem alterar o histórico, entre em **Revisão → Treino livre**. A pronúncia requer uma voz local em inglês reconhecida pelo navegador. O app não recorre a vozes remotas.

A página HTML da pasta dist precisa ser servida por HTTP local ou HTTPS. Abrir o arquivo por clique duplo não instala o aplicativo.

## Estudar e proteger os dados

- O FSRS usa retenção de 90%, uma etapa de 10 minutos e a hora real da resposta. A cota inicial é de 10 cartões novos por dia local. Ajuste em Configurações. Os dados ficam no IndexedDB do navegador.
- O primeiro treino mede compreensão. Dois acertos em dias diferentes habilitam produção a partir do dia seguinte. Produção e compreensão têm agendas próprias. As alternativas são geradas localmente a partir do catálogo e de exemplos preparados. Escrita pede a forma do trecho, com normalização de caixa, espaços e apóstrofo.
- Em **Configurações → Backup e restauração**, exporte um JSON ou use o compartilhamento do celular para enviá-lo ao Drive quando disponível. Para restaurar, abra o app no dispositivo de destino e escolha **Importar JSON**. A substituição exige confirmação e guarda o estado anterior. O arquivo é legível, mantenha-o privado. O checksum verifica a integridade, sem atestar a origem. Importe apenas cópias confiáveis.
- O backup inclui o progresso e os exemplos estudados. Guarde os textos pessoais originais separadamente. A exclusão de dados do navegador pode apagar o banco local. Evite estudar em duas janelas simultâneas.
- Para levar um texto anotado a outro aparelho sem distribuí-lo publicamente, transfira de forma privada seu arquivo JSON e escolha **Configurações → Textos pessoais → Escolher arquivo JSON** na instalação de destino. Os materiais pessoais não são enviados ao GitHub.

## Instalação no celular e GitHub Pages

O endereço 127.0.0.1 só vale no computador que está rodando o servidor. Para instalar no telefone, sirva a versão publicada por HTTPS. O fluxo está em `.github/workflows/pages.yml`.

1. Use um repositório com os arquivos do projeto e a branch principal `main`. Confira os arquivos antes do envio. Mantenha materiais pessoais fora do repositório. Não envie arquivos privados ao repositório.
2. Em Settings → Pages → Build and deployment, selecione **GitHub Actions**. A execução manual do fluxo ou um envio à main valida e publica o catálogo público. O fluxo usa `LUME_PUBLIC_BUILD=1` e inclui apenas livros marcados com `permission: "public"`. O conto original *A Paper Boat* é o exemplo público. A cópia de desenvolvimento de dist contém textos privados. Não publique essa pasta manualmente.
3. No Android, abra o site e escolha instalar pelo menu do navegador. No iPhone, use Safari → Compartilhar → Adicionar à Tela de Início. Abra o ícone e aguarde a indicação de disponibilidade offline. O app consulta o catálogo ao abrir, ao voltar ao primeiro plano e quando a rede retorna. O conteúdo em leitura é preservado até sair do leitor. A nova interface é ativada ao fechar todas as abas da versão anterior e voltar a abrir.
4. A instalação pública tem armazenamento próprio. Use o backup para transferir o progresso. Não há sincronização automática de dados pessoais entre aparelhos.

## Google Drive opcional

A opção de compartilhamento do sistema e o JSON funcionam sem identificador OAuth. Para a conexão direta, use um projeto no Google Cloud com a Drive API ativada e um cliente OAuth do tipo aplicação web. Cadastre a origem de produção (por exemplo, `https://usuario.github.io`, sem caminho) e a origem local se precisar. Durante testes, autorize apenas as contas desejadas. Configure a permissão `https://www.googleapis.com/auth/drive.file`. Nunca adicione segredo de cliente, token ou chave privada ao código.

Defina apenas o ID público na variável de repositório **VITE_GOOGLE_CLIENT_ID** para o workflow ou no arquivo local `.env.local` conforme `.env.example`, depois refaça a compilação. O script do Google é solicitado somente ao iniciar a conexão. O token fica em memória. A pasta **English App Backups** recebe arquivos datados. O app confere o checksum após cada envio. Mantenha cópias anteriores e acompanhe o espaço disponível. A integração requer autorização do titular da conta. Veja a [documentação de autorização](https://developers.google.com/identity/oauth2/web/reference/js-reference) e [envio de arquivos](https://developers.google.com/workspace/drive/api/guides/manage-uploads).

## Adicionar textos e testar

Use `content/Contos/paper-boat.json` como referência de formato. Cada texto tem um ID estável, revisão inteira crescente e frases anotadas. As posições são intervalos UTF-16 com fim exclusivo. Reutilize o senseId apenas para o mesmo significado. A validação do catálogo ocorre antes da compilação.

- `npm run dev` abre o servidor de desenvolvimento, sem service worker.
- `npm run build` valida e compila o catálogo, os recursos e o service worker.
- `npm test` exercita a agenda, a persistência, o backup, o catálogo e o Drive com respostas simuladas.
- `npm run test:browser` usa a versão compilada já servida na porta 4174. No Windows usa o Edge. Nos demais sistemas instale o Chromium do Playwright. As variáveis LUME_URL e BROWSER_CHANNEL permitem selecionar outro endereço e navegador. O teste usa perfis isolados.


