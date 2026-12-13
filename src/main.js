import './base.css'
import './reader.css'
import './study.css'
import './shell.css'
import { esc, icon, ib, btn } from './ui.js'
import { profile, Conflict } from './storage.js'
import { renderReader, renderLibrary } from './reader.js'
import { renderStudy, dueCount, hasSense, addExample, undoExample } from './study.js'
import { loadCatalog, syncCatalog, registerSW, lastChecked, personalBooks } from './catalog.js'
import { sound, stopAudio } from './speech.js'
import { preferences } from './preferences.js'

const root = document.querySelector('main'),
  header = document.querySelector('header'),
  toast = document.querySelector('#toast')
const routes = [
  ['lib', 'Biblioteca', 'library'],
  ['read', 'Leitor', 'book'],
  ['vocab', 'Vocabulário', 'bookmark'],
  ['review', 'Revisão', 'cards'],
  ['stats', 'Progresso', 'chart'],
]
let db,
  state,
  books = [],
  page,
  cleanup,
  timer,
  syncing,
  ready = false,
  checked = 0,
  failure = '',
  settings,
  blocked = false,
  restoring = false
const android = import.meta.env.MODE === 'android'
let bundled = []
async function order(arr) {
  const personal = await personalBooks()
  for (const book of bundled) {
    if (
      !arr.some((other) => other.id === book.id) &&
      !personal.some((other) => other.id === book.id)
    )
      arr.push(book)
  }
  return [...arr, ...personal.filter((b) => !arr.some((x) => x.id === b.id))].sort(
    (a, b) => Number(b.permission === 'local') - Number(a.permission === 'local'),
  )
}
function msg(text) {
  clearTimeout(timer)
  toast.textContent = text
  timer = setTimeout(() => (toast.textContent = ''), 3400)
}
function appearance() {
  document.body.classList.toggle('dark', state.dark)
  document.body.style.setProperty('--fs', state.size + 'px')
}
function updateCount() {
  const badge = header.querySelector('[data-count]')
  if (!badge) return
  const n = dueCount(state)
  badge.textContent = n || ''
  badge.hidden = !n
}
function save() {
  if (restoring || blocked) return Promise.resolve()
  const job = db.write(state)
  job.then(updateCount, (err) => {
    if (err instanceof Conflict) {
      blocked = true
      root.innerHTML =
        '<div class="panel">O progresso mudou em outra janela. Recarregue antes de continuar. ' +
        btn('reload', 'Recarregar', 'primary') +
        '</div>'
    } else msg('Não foi possível salvar. Confira o espaço e exporte seus dados.')
  })
  return job
}
function drawHeader() {
  appearance()
  header.innerHTML = `<div>${btn('read', 'Lume', 'brand', 'logo')}<nav aria-label="Principal">${routes.map(([name, title, image]) => `<button data-shell="${name}" ${page === name ? 'class="active" aria-current="page"' : ''}>${icon(image)}${title}${name === 'review' ? '<span data-count hidden></span>' : ''}</button>`).join('')}</nav><div class="row">${ib('theme', 'moon', 'Alternar tema')}${ib('settings', 'settings', 'Configurações e backup')}</div></div>${page === 'read' ? '<div class="bar"><i></i></div>' : ''}`
  updateCount()
}
function status() {
  const local = ready && books.length ? 'Disponível offline' : ''
  if (syncing) return 'Verificando atualizações…'
  return (
    [
      local,
      failure ||
        (checked
          ? 'Verificado em ' +
            new Date(checked).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
          : ''),
    ]
      .filter(Boolean)
      .join(' · ') || 'Biblioteca local'
  )
}
function updateStatus() {
  document.querySelectorAll('[data-status]').forEach((n) => (n.textContent = status()))
  document.querySelectorAll('[data-sync]').forEach((b) => (b.disabled = !!syncing))
}
async function sync() {
  if (syncing) return syncing
  const old = books
  syncing = (async () => {
    try {
      const result = await order(await syncCatalog())
      checked = await lastChecked()
      failure = ''
      const changed = JSON.stringify(result) !== JSON.stringify(old)
      books = result
      if (changed && page && (page === 'lib' || (!old.length && page === 'read')))
        go(page, {}, false)
      else if (changed && page) msg('Biblioteca atualizada. O texto aberto foi preservado.')
    } catch (e) {
      failure = navigator.onLine ? 'Falha na atualização. Tente novamente.' : 'Sem conexão'
      if (!window.isSecureContext) failure = 'Abra o app em HTTPS ou localhost.'
      if (!books.length && page === 'read') go(page, {}, false)
      console.warn('Catálogo', e.message)
    } finally {
      syncing = null
      updateStatus()
    }
  })()
  updateStatus()
  return syncing
}
function go(next, params = {}, push = true) {
  if (blocked) return
  if (!routes.some(([name]) => name === next)) next = 'read'
  cleanup?.()
  cleanup = null
  stopAudio()
  if (push && page !== next) history.pushState({}, '', '#' + next)
  page = next
  drawHeader()
  document.title = 'Lume · ' + routes.find((r) => r[0] === page)[1]
  root.replaceChildren()
  scrollTo(0, 0)
  if (!books.length && ['lib', 'read'].includes(page)) {
    root.innerHTML = `<div class="narrow panel"><h2>Biblioteca</h2><p data-status>${esc(status())}</p><p>A primeira leitura precisa de conexão para baixar os textos.</p><button data-sync class="primary">Verificar agora</button></div>`
    return
  }
  const ctx = {
    root,
    page,
    params,
    state,
    books,
    save,
    msg,
    settings,
    icon,
    esc,
    go,
    sound,
    status,
    sync,
    has: (id) => hasSense(state, id),
    add: async (e) => {
      const ok = addExample(state, e)
      if (ok)
        try {
          await save()
        } catch {
          undoExample(state, e)
          return false
        }
      return ok
    },
    undo: async (e) => {
      const prior = structuredClone(state.cards)
      const ok = undoExample(state, e)
      if (ok)
        try {
          await save()
        } catch {
          state.cards = prior
          return false
        }
      return ok
    },
  }
  const fn = page === 'lib' ? renderLibrary : page === 'read' ? renderReader : renderStudy
  const result = fn(ctx)
  if (typeof result === 'function') cleanup = result
  updateStatus()
}
async function boot() {
  db = await profile('lume-profile-v1:' + new URL('.', document.baseURI).pathname)
  state = db.state
  settings = preferences({
    db,
    state,
    save,
    appearance,
    status,
    books: () => books,
    msg,
    refresh: () => go(page, {}, false),
    async restore(snapshot) {
      restoring = true
      try {
        await db.write(snapshot, true)
        location.reload()
      } catch (error) {
        restoring = false
        throw error
      }
    },
    async reloadBooks(bookId) {
      if (!android) await syncing
      books = await order(await loadCatalog())
      if (bookId) {
        state.current = bookId
        await save()
      }
      go(bookId ? 'read' : 'lib', { bookId })
    },
  })
  document.addEventListener('click', async (event) => {
    if (event.target.closest('[data-sync]')) {
      await sync()
      return
    }
    const a = event.target.closest('[data-shell]')?.dataset.shell
    if (a === 'reload') location.reload()
    if (a === 'theme') {
      state.dark = !state.dark
      appearance()
      save()
    }
    if (a === 'settings') settings()
    if (routes.some((r) => r[0] === a)) go(a)
  })
  window.addEventListener('popstate', () => go(location.hash.slice(1), {}, false))
  registerSW().then((active) => {
    ready = active
    updateStatus()
  })
  if (android) {
    bundled = await (await fetch('./library.json')).json()
    window.lumeBack = () => {
      const dialog = document.querySelector('dialog[open]')
      if (dialog) {
        dialog.requestClose ? dialog.requestClose() : dialog.close()
        return true
      }
      const close = document.querySelector('aside.open button[data-read="close"]')
      if (close) {
        close.click()
        return true
      }
      return false
    }
  }
  books = await order(await loadCatalog())
  checked = await lastChecked()
  const pending = sync()
  if (!books.length) await pending
  go(location.hash.slice(1), {}, false)
  window.addEventListener('online', sync)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      sync()
      updateCount()
    }
  })
}
boot().catch((err) => {
  console.error(err)
  root.innerHTML =
    '<div class="panel">Não foi possível iniciar o Lume. Confira se o navegador permite armazenamento local e recarregue a página.</div>'
})
