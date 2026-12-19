import { openDB } from 'idb'
import { tokens } from './text.js'

const schema = 1
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
function ensure(ok, message) {
  if (!ok) throw new Error(message)
}
function fields(obj, names, where) {
  for (const field of names) {
    ensure(
      typeof obj?.[field] === 'string' && obj[field].trim(),
      where + ' · campo ausente ou vazio: ' + field,
    )
  }
}
function unique(ids, id, where) {
  ensure(!ids.has(id), where + ' · ID duplicado: ' + id)
  ids.add(id)
}

// Offsets são índices UTF-16 da frase original. Anotações de expressões
// podem abranger palavras, mas não substituem as glosas individuais.
export function validateBook(book) {
  fields(book, ['id', 'title', 'author', 'folder', 'source', 'permission'], 'Texto')
  const { id, revision, sentences, permission } = book
  ensure(slug.test(id), 'ID de texto inválido: ' + id)
  ensure(!Object.hasOwn(Object.prototype, id), 'Identificador de texto reservado')
  for (const field of ['published', 'chapter', 'arc', 'original', 'translator']) {
    ensure(book[field] === undefined || typeof book[field] === 'string', 'Metadados inválidos')
  }
  ensure(Number.isSafeInteger(revision) && revision > 0, id + ' · revisão inválida')
  ensure(['local', 'public'].includes(permission), id + ' · permissão de publicação inválida')
  const subtitles = book.format === 'subtitles'
  ensure(Array.isArray(sentences) && sentences.length, id + ' · texto sem frases')
  const sentenceIds = new Set(),
    annotationIds = new Set()
  for (const sentence of sentences) {
    fields(sentence, subtitles ? ['id', 'en'] : ['id', 'en', 'pt'], id + ' · frase ' + sentence?.id)
    const { en, annotations } = sentence
    unique(sentenceIds, sentence.id, id)
    const where = id + '/' + sentence.id
    ensure(Array.isArray(annotations), where + ' · anotações ausentes')
    if (subtitles) {
      ensure(
        Number.isInteger(sentence.startMs) && sentence.startMs >= 0 && sentence.startMs < 86400000,
        where + ' · tempo da legenda inválido',
      )
      ensure(typeof sentence.pt === 'string', where + ' · tradução inválida')
      ensure(
        annotations.length === Number(!!sentence.pt.trim()),
        where + ' · cartão de fala inválido',
      )
    }
    const words = subtitles ? [] : tokens(en)
    const starts = new Set(words.map((t) => t.index)),
      ends = new Set(words.map((t) => t.index + t[0].length))
    const spans = new Set()
    for (const a of annotations) {
      fields(
        a,
        ['id', 'senseId', 'term', 'lemma', 'translation', 'meaning', 'kind'],
        where + ' · anotação ' + a?.id,
      )
      unique(annotationIds, a.id, where)
      if (subtitles) {
        ensure(
          a.kind === 'fala' &&
            a.start === 0 &&
            a.end === en.length &&
            a.term === en &&
            a.translation === sentence.pt,
          where + ' · o cartão deve corresponder à fala e à tradução completas',
        )
        continue
      }
      ensure(
        Number.isInteger(a.start) &&
          Number.isInteger(a.end) &&
          starts.has(a.start) &&
          ends.has(a.end) &&
          en.slice(a.start, a.end) === a.term,
        where + ' · trecho inválido: ' + a.term,
      )
      unique(spans, a.start + ':' + a.end, where + ' · trecho')
    }
    for (const token of words) {
      ensure(
        spans.has(token.index + ':' + (token.index + token[0].length)),
        where + ' · falta anotar ' + token[0],
      )
    }
  }
}

export async function sha(bytes) {
  ensure(
    globalThis.crypto?.subtle,
    'Abra o Lume via HTTPS ou localhost para verificar a biblioteca.',
  )
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function makeManifest(files) {
  const ids = new Set()
  ensure(Array.isArray(files), 'Lista de textos inválida.')
  for (const file of files) {
    fields(file, ['id', 'path', 'sha256'], 'Catálogo')
    unique(ids, file.id, 'Catálogo')
    ensure(
      slug.test(file.id) &&
        /^[a-f0-9]{64}$/.test(file.sha256) &&
        file.path === file.id + '.' + file.sha256 + '.json',
      'Referência de texto inválida.',
    )
  }
  const version = await sha(new TextEncoder().encode(JSON.stringify(files)))
  return { schema, version, files }
}

let connection, inFlight
function database() {
  // Scoping the database avoids leaking a local catalog to a sibling Pages app.
  const base = globalThis.document?.baseURI ? new URL('.', document.baseURI).pathname : '/'
  return (connection ??= openDB('lume:catalog:' + base, 1, {
    upgrade(db) {
      db.createObjectStore('files')
      db.createObjectStore('state')
    },
    blocking() {
      connection?.then((db) => db.close())
      connection = undefined
    },
    terminated() {
      connection = undefined
    },
  }).catch((error) => {
    connection = undefined
    throw error
  }))
}

export async function lastChecked() {
  return (await (await database()).get('state', 'current'))?.checked ?? 0
}

// Materiais pessoais permanecem separados dos arquivos substituídos pelo catálogo.
export async function personalBooks() {
  return (await (await database()).get('state', 'personal')) || []
}
export async function importBook(book) {
  validateBook(book)
  const tx = (await database()).transaction('state', 'readwrite')
  const current = await tx.store.get('current')
  const local = (await tx.store.get('personal')) || []
  if (
    current?.files.some((f) => f.id === book.id) ||
    local.some((b) => b.id === book.id && b.revision >= book.revision)
  )
    throw Error('O texto já está disponível nesta versão ou em uma versão mais recente.')
  await tx.store.put([...local.filter((b) => b.id !== book.id), book], 'personal')
  await tx.done
}
export async function removeBook(id) {
  const tx = (await database()).transaction('state', 'readwrite')
  const local = (await tx.store.get('personal')) || []
  await tx.store.put(
    local.filter((b) => b.id !== id),
    'personal',
  )
  await tx.done
}

export async function loadCatalog() {
  const db = await database()
  const tx = db.transaction(['state', 'files'])
  const current = await tx.objectStore('state').get('current')
  if (!current || current.schema !== schema) return []
  const books = await Promise.all(current.files.map((f) => tx.objectStore('files').get(f.sha256)))
  await tx.done
  return books.every(Boolean) ? books : []
}

async function fetchFile(path) {
  const ctrl = new AbortController()
  const timeout = setTimeout(() => ctrl.abort(), 30000)
  try {
    const base = import.meta.env?.MODE === 'android' ? './updates/' : './catalog/'
    const response = await fetch(base + path, { cache: 'no-store', signal: ctrl.signal })
    ensure(response.ok, 'Falha ao baixar a biblioteca (HTTP ' + response.status + ').')
    return await response.arrayBuffer()
  } finally {
    clearTimeout(timeout)
  }
}

const decode = (bytes) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
async function update() {
  const db = await database()
  const manifest = decode(await fetchFile('manifest.json'))
  ensure(manifest.schema === schema, 'A biblioteca exige uma versão mais recente do Lume.')
  const base = await makeManifest(manifest.files)
  ensure(manifest.version === base.version, 'O índice da biblioteca está incompleto.')
  let catalog = base
  if (manifest.subtitles !== undefined) {
    const subtitles = await makeManifest(manifest.subtitles.files)
    ensure(manifest.subtitles.version === subtitles.version, 'O índice de legendas está incompleto.')
    catalog = await makeManifest([...base.files, ...subtitles.files])
  }
  const { files, version } = catalog
  const needed = new Set(files.map((file) => file.sha256))
  for (const file of files) {
    if (await db.getKey('files', file.sha256)) continue
    const bytes = await fetchFile(file.path)
    ensure((await sha(bytes)) === file.sha256, 'Falha de integridade em ' + file.id)
    const book = decode(bytes)
    ensure(book.id === file.id, 'Identificador incorreto no texto ' + file.id)
    validateBook(book)
    // Um arquivo completo pode ser reaproveitado mesmo após interrupção.
    // A biblioteca anterior continua sendo a única visível até o commit.
    await db.put('files', book, file.sha256)
  }
  const tx = db.transaction(['files', 'state'], 'readwrite')
  const contents = tx.objectStore('files')
  const keys = await contents.getAllKeys()
  if (files.some((file) => !keys.includes(file.sha256))) {
    await tx.done
    throw new Error('A biblioteca mudou em outra aba. Verifique novamente.')
  }
  await Promise.all([
    ...keys.filter((k) => !needed.has(k)).map((k) => contents.delete(k)),
    tx.objectStore('state').put({ schema, version, files, checked: Date.now() }, 'current'),
    tx.done,
  ])
  return loadCatalog()
}

export function syncCatalog() {
  return (inFlight ??= update().finally(() => {
    inFlight = undefined
  }))
}

export async function registerSW() {
  if (import.meta.env?.MODE === 'android') return true
  if (!import.meta.env?.PROD || !navigator.serviceWorker) return false
  try {
    const active = await navigator.serviceWorker.getRegistration('./')
    if (active?.active && active.scope === new URL('.', document.baseURI).href) {
      // O navegador pode estar sem rede. A atualização não bloqueia o uso.
      if (navigator.onLine) active.update().catch(() => {})
      return true
    }
    const registration = await navigator.serviceWorker.register('./sw.js', {
      updateViaCache: 'none',
    })
    if (registration.active) return true
    const sw = registration.installing ?? registration.waiting
    if (!sw) return false
    return await new Promise((resolve) => {
      const check = () => {
        if (!['activated', 'redundant'].includes(sw.state)) return
        sw.removeEventListener('statechange', check)
        resolve(sw.state === 'activated')
      }
      sw.addEventListener('statechange', check)
      check()
    })
  } catch {
    return false
  }
}
