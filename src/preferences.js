import { btn, ib, esc } from './ui.js'
import { pack, unpack } from './storage.js'
import { validateStudy } from './study.js'
import * as drive from './drive.js'
import { personalBooks, importBook, removeBook, validateBook } from './catalog.js'

const date = (t) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const action = (a, t, primary = false) =>
  btn(a, t, (primary ? 'primary' : 'outline') + ' full tall')
const title = 'Backup e restauração'
const android = import.meta.env.MODE === 'android'
export function preferences({
  db,
  state,
  save,
  appearance,
  books,
  status,
  refresh,
  reloadBooks,
  restore,
}) {
  const dlg = document.querySelector('#preferences'),
    upload = document.querySelector('#upload')
  let pending,
    files = [],
    busy = false,
    needsRefresh = false,
    installPrompt,
    readingBook = false,
    book,
    local = []
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    installPrompt = event
  })
  function show(label, content) {
    dlg.innerHTML = `<div class="spread"><h2 id="modal-title">${label}</h2>${ib('dismiss', 'x', 'Fechar')}</div><hr>${content}<div class="error" role="status"></div>`
    if (!dlg.open) dlg.showModal()
    dlg.scrollTop = 0
  }
  function message(t) {
    dlg.querySelector('[role=status]').textContent = t
  }
  function prefs() {
    show(
      'Configurações',
      `<div class="spread">Tamanho da letra<div class="row">${btn('minus', 'A−', 'outline')}${state.size}${btn('plus', 'A+', 'outline')}</div></div>
 <div class="list spread">Tema ${btn('toggle', state.dark ? 'Escuro' : 'Claro', 'active', 'moon')}</div>
 <label class="list spread">Novos cartões por dia<select id="limit">${[0, 5, 10, 15, 20, 30].map((n) => `<option ${n === state.limit ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
 <div class="list spread">Treino de produção ${btn('production', state.production ? 'Ativado' : 'Desativado', 'outline')}</div>
 <p class="muted">Lacunas e escrita após dois acertos em dias diferentes. O treino livre permite praticar antes.</p>
 ${btn('backup', title, 'primary full', 'cloud')}
 ${action('personal', 'Textos pessoais')}
 <hr><small data-status>${esc(status())}</small>
 ${android ? '' : action('install', installPrompt ? 'Instalar Lume' : 'Como instalar no celular')}
 <p class="muted tall">O progresso fica neste ${android ? 'aplicativo' : 'navegador'}. Faça uma cópia antes de trocar de aparelho ou limpar os dados.</p>`,
    )
  }
  async function backups() {
    const last = await db.lastBackup(),
      version = await db.flush()
    const recovery = await db.recovery()
    const share = navigator.share && navigator.canShare
    if (android) {
      show(
        title,
        `<h3>Arquivos do Android</h3><p>Escolha onde salvar a cópia. Para usar o Google Drive, selecione o Drive no menu do seletor de arquivos, se disponível.</p><p class="muted">${state.cards.length} palavras · ${state.events.length} respostas. Guarde o arquivo em local privado.</p>${action('export', 'Salvar cópia', true)}${action('import', 'Restaurar de um arquivo')}${recovery ? action('recover', 'Recuperar estado anterior') : ''}${btn('prefs', 'Configurações', 'full tall')}`,
      )
      return
    }
    show(
      title,
      `<h3>Google Drive</h3>
 <p class="muted">${last ? 'Último envio confirmado em ' + date(last.time) + (version !== last.version ? ' · Há alterações locais.' : ' · Em dia.') : 'Nenhum envio confirmado neste aparelho.'}</p>
 ${drive.configured ? (drive.connected() ? action('send', 'Salvar no Google Drive', true) + action('list', 'Restaurar do Google Drive') + btn('disconnect', 'Desconectar', 'full tall') : `<p class="muted">Autorize o acesso aos arquivos do Lume para salvar ou restaurar.</p>${action('prepare', 'Conectar ao Google Drive', true)}`) : `<p class="muted">A conexão direta com o Drive precisa de configuração. ${share ? 'Use Compartilhar e escolha o Drive no celular.' : 'Exporte o arquivo e envie-o ao Drive pelo celular.'}</p>`}
 <hr><h3>Arquivo local</h3><p class="muted">${state.cards.length} palavras · ${state.events.length} respostas. A cópia contém seu histórico e exemplos em texto legível. Mantenha-a privada.</p>
 ${share ? action('share', 'Compartilhar cópia') : ''}
 <div class="row">${action('export', 'Exportar JSON')}${action('import', 'Importar JSON')}</div>
 ${recovery ? action('recover', 'Recuperar estado anterior') : ''}
 ${btn('prefs', 'Configurações', 'full tall')}`,
    )
  }
  function preview(data) {
    pending = data.state
    show(
      'Restaurar progresso?',
      `<p>${data.created ? 'Cópia de ' + date(data.created) : 'Cópia local de recuperação'}</p>
 <p>${pending.cards.length} palavras · ${pending.events.length} respostas.</p>
 <p>Esta ação substituirá o progresso atual, inclusive alterações mais recentes. Uma cópia de recuperação será mantida no aparelho até a próxima restauração.</p>
 ${action('restore', 'Substituir progresso', true)}${action('backup', 'Cancelar')}`,
    )
  }
  async function read(text) {
    try {
      preview(await unpack(text, validateStudy))
    } catch {
      throw Error('Cópia inválida, incompleta ou de outra versão. Seus dados foram preservados.')
    }
  }
  async function run(fn) {
    if (busy) return
    busy = true
    const controls = [...dlg.querySelectorAll('button,select')]
    controls.forEach((el) => (el.disabled = true))
    message('Aguarde…')
    try {
      await fn()
      if (dlg.querySelector('[role=status]').textContent === 'Aguarde…') message('')
    } catch (err) {
      message(
        err.name === 'AbortError'
          ? 'Operação cancelada.'
          : err.message || 'A operação falhou. Tente novamente.',
      )
    } finally {
      controls.forEach((el) => (el.disabled = false))
      busy = false
    }
  }
  dlg.addEventListener('cancel', (e) => {
    if (busy) e.preventDefault()
  })
  dlg.addEventListener('close', () => {
    pending = null
    if (needsRefresh) {
      needsRefresh = false
      refresh()
    }
  })
  dlg.addEventListener('change', (e) => {
    if (e.target.id === 'limit') {
      state.limit = Number(e.target.value)
      needsRefresh = true
      save()
    }
  })
  upload.onchange = () => {
    let file = upload.files[0]
    upload.value = ''
    if (file)
      run(async () => {
        const content = await file.text()
        if (!readingBook) return read(content)
        try {
          book = JSON.parse(content)
          validateBook(book)
        } catch {
          throw Error(
            'Escolha um texto ou uma legenda no formato JSON do Lume. O arquivo selecionado não é compatível.',
          )
        }
        show(
          'Importar texto?',
          `<h3>${esc(book.title)}</h3><p>${esc(book.folder)} · ${book.sentences.length} trechos</p>${action('storeBook', 'Salvar neste aparelho', true)}${action('personal', 'Cancelar')}`,
        )
      })
  }
  dlg.addEventListener('click', (event) => {
    const control = event.target.closest('[data-shell]')
    if (!control) return
    event.stopPropagation()
    const [a, i] = control.dataset.shell.split(':')
    run(async () => {
      switch (a) {
        case 'dismiss':
          dlg.close()
          return
        case 'prefs':
          prefs()
          return
        case 'minus':
        case 'plus':
          state.size = Math.max(18, Math.min(32, state.size + (a === 'plus' ? 2 : -2)))
          break
        case 'toggle':
          state.dark = !state.dark
          break
        case 'production':
          state.production = !state.production
          state.mode = 'mix'
          needsRefresh = true
          break
        case 'backup':
          return backups()
        case 'prepare':
          await drive.prepare()
          show(
            'Conectar ao Drive',
            '<p>Escolha a conta para armazenar seus backups. A conexão é temporária.</p>' +
              action('connect', 'Escolher conta Google', true) +
              action('backup', 'Cancelar'),
          )
          return
        case 'connect':
          await drive.connect()
          return backups()
        case 'disconnect':
          drive.disconnect()
          return backups()
        case 'list':
          files = await drive.list()
          show(
            'Cópias do Drive',
            (files.length
              ? files
                  .map((f, i) =>
                    btn(
                      'download:' + i,
                      esc(date(f.createdTime) + ' · ' + f.name),
                      'backup-item outline full tall',
                    ),
                  )
                  .join('')
              : 'Nenhuma cópia encontrada nesta conta.') + action('backup', 'Voltar'),
          )
          return
        case 'download':
          return read(await drive.download(files[i].id))
        case 'recover':
          return preview({ state: await db.recovery() })
        case 'restore':
          return restore(pending)
        case 'install':
          if (installPrompt) {
            await installPrompt.prompt()
            installPrompt = null
          } else
            show(
              'Instalar Lume',
              '<p>No Android, abra o menu do navegador e selecione “Instalar aplicativo” ou “Adicionar à tela inicial”.</p><p>No iPhone, abra o site no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p><p>Use uma página HTTPS e espere a indicação “Disponível offline”.</p>' +
                action('prefs', 'Voltar'),
            )
          return
        case 'personal':
          local = await personalBooks()
          show(
            'Textos pessoais',
            '<p>Escolha um texto anotado ou uma legenda bilíngue em JSON do Lume. Guarde o arquivo separadamente do backup do progresso.</p>' +
              action('importBook', 'Escolher arquivo JSON', true) +
              local
                .map((b, i) => btn('forget:' + i, 'Remover ' + esc(b.title), 'outline full tall'))
                .join('') +
              action('prefs', 'Voltar'),
          )
          return
        case 'importBook':
        case 'import':
          readingBook = a === 'importBook'
          upload.click()
          return
        case 'forget':
          book = local[i]
          show(
            'Remover texto?',
            `<p>${esc(book.title)} sairá da biblioteca. Seus cartões e exemplos continuarão disponíveis.</p>${action('removeBook', 'Remover deste aparelho', true)}${action('personal', 'Cancelar')}`,
          )
          return
        case 'storeBook':
        case 'removeBook':
          if (a === 'storeBook') await importBook(book)
          else await removeBook(book.id)
          needsRefresh = false
          dlg.close()
          await reloadBooks(a === 'storeBook' ? book.id : null)
          return
        case 'send':
        case 'share':
        case 'export': {
          const version = await db.flush()
          const body = await pack(state, books())
          const name = 'lume-' + new Date().toISOString().replaceAll(':', '-') + '.json'
          if (android) {
            window.LumeAndroid.saveBackup(name, body)
            return
          }
          if (a === 'send') {
            await drive.upload(body, name)
            await db.remember({ time: Date.now(), version })
            await backups()
            message('Cópia verificada no Google Drive.')
            return
          }
          const file = new File([body], name, { type: 'application/json' })
          if (a === 'share') {
            if (!navigator.canShare({ files: [file] }))
              throw Error('Este navegador não compartilha arquivos. Use Exportar JSON.')
            await navigator.share({ files: [file] })
            return
          }
          const link = document.createElement('a')
          link.href = URL.createObjectURL(file)
          link.download = name
          link.click()
          setTimeout(() => URL.revokeObjectURL(link.href), 15000)
          return
        }
        default:
          return
      }
      appearance()
      await save()
      prefs()
    })
  })
  return prefs
}
