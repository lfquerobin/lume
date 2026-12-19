import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdir, mkdtemp, readdir, writeFile, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  syncCatalog,
  loadCatalog,
  lastChecked,
  makeManifest,
  validateBook,
  sha,
} from '../src/catalog.js'

const book = JSON.parse(
  await readFile(new URL('../content/Contos/paper-boat.json', import.meta.url), 'utf8'),
)
const encode = (input) => new TextEncoder().encode(JSON.stringify(input))
const en = "It's ready!"
const pt = 'Está pronto!'
const subtitles = {
  ...book,
  id: 'legendas-de-teste',
  format: 'subtitles',
  sentences: [
    {
      id: 'fala',
      startMs: 1200,
      en,
      pt,
      annotations: [
        {
          id: 'cartao',
          senseId: 'fala-de-teste',
          term: en,
          start: 0,
          end: en.length,
          lemma: en,
          kind: 'fala',
          translation: pt,
          meaning: 'A legenda indica que algo está pronto.',
        },
      ],
    },
    {
      id: 'sem-traducao',
      startMs: 3500,
      en: 'Thanks!',
      pt: '',
      annotations: [],
    },
  ],
}

test('o catálogo reúne todas as coleções e remove arquivos de edições antigas', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'lume-catalog-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const run = () =>
    execFileSync(
      process.execPath,
      [fileURLToPath(new URL('../scripts/catalog.mjs', import.meta.url))],
      { cwd, stdio: 'pipe' },
    )
  const content = join(cwd, 'content')
  await mkdir(join(content, 'serie'), { recursive: true })
  await writeFile(join(content, 'original.json'), encode(book))
  const path = join(content, 'serie', 'capitulo.json')
  const chapter = { ...book, id: 'capitulo' }
  await writeFile(path, encode(chapter))
  run()
  const dir = join(cwd, 'public', 'catalog')
  const manifest = async () => JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'))
  const first = await manifest()
  assert.deepEqual(
    first.files.map((f) => f.id),
    [book.id, chapter.id],
  )
  await writeFile(path, encode({ ...chapter, revision: chapter.revision + 1 }))
  run()
  const second = await manifest()
  assert.notEqual(first.files[1].path, second.files[1].path)
  assert.deepEqual(
    (await readdir(dir)).sort(),
    ['manifest.json', ...second.files.map((f) => f.path)].sort(),
  )
  await writeFile(path, encode({ ...chapter, permission: 'local' }))
  assert.throws(run, /permission/)
  assert.deepEqual(await manifest(), second)
  await writeFile(path, encode(subtitles))
  run()
  const extended = await manifest()
  assert.deepEqual(extended.files, first.files.filter((entry) => entry.id === book.id))
  assert.equal(extended.version, (await makeManifest(extended.files)).version)
  assert.deepEqual(extended.subtitles.files.map((entry) => entry.id), [subtitles.id])
})

test('valida palavras, expressões, IDs e permissões de distribuição', () => {
  validateBook(book)
  assert.equal(book.permission, 'public')
  for (const mutate of [
    (b) => {
      b.id = '../invalido'
    },
    (b) => {
      b.permission = ''
    },
    (b) => {
      b.sentences[0].pt = ' '
    },
    (b) => {
      b.sentences[1].id = b.sentences[0].id
    },
    (b) => {
      b.sentences[0].annotations[0].senseId = ''
    },
    (b) => {
      b.sentences[0].annotations[0].translation = ''
    },
    (b) => {
      b.sentences[0].annotations[0].id = b.sentences[0].annotations[1].id
    },
    (b) => {
      b.sentences[0].annotations[0].end++
    },
    (b) => {
      b.sentences[0].annotations = b.sentences[0].annotations.filter((a) => a.term !== 'got')
    },
  ]) {
    const changed = structuredClone(book)
    mutate(changed)
    assert.throws(() => validateBook(changed))
  }
})

test('aceita legendas com cartões de fala e preserva a validação de palavras nos textos', () => {
  assert.doesNotThrow(() => validateBook(subtitles))
  assert.doesNotThrow(() => validateBook({ ...subtitles, permission: 'local' }))
  assert.throws(() => validateBook({ ...subtitles, format: undefined }), /trecho inválido/)
  const invalid = structuredClone(subtitles)
  invalid.sentences[0].annotations[0].end--
  assert.throws(() => validateBook(invalid), /fala e à tradução completas/)
})

async function prepare(...books) {
  const data = new Map()
  const files = []
  for (const item of books) {
    const bytes = encode(item)
    const sha256 = await sha(bytes)
    const path = item.id + '.' + sha256 + '.json'
    files.push({ id: item.id, sha256, path })
    data.set(path, bytes)
  }
  const manifest = await makeManifest(files)
  data.set('manifest.json', encode(manifest))
  return { data, files, manifest }
}
test('rejeita IDs duplicados e caminhos fora do catálogo', async () => {
  const {
    files: [file],
  } = await prepare(book)
  await assert.rejects(makeManifest([file, file]), /duplicado/)
  await assert.rejects(makeManifest([{ ...file, path: '../' + file.path }]), /inválida/)
})

test('sincronização incremental preserva a versão local e reaproveita arquivos após interrupção', async (t) => {
  let release = await prepare(book),
    interrupted = '',
    requests = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.cache, 'no-store')
    const path = url.split('/').at(-1)
    requests.push(path)
    if (path === interrupted) throw new Error('offline')
    return new Response(release.data.get(path))
  })
  assert.deepEqual(await loadCatalog(), [])
  assert.equal(await lastChecked(), 0)
  const first = syncCatalog()
  assert.equal(first, syncCatalog())
  assert.deepEqual(await first, [book])
  assert.ok((await lastChecked()) > 0)
  assert.equal(requests.length, 2)
  requests = []
  await syncCatalog()
  assert.deepEqual(requests, ['manifest.json'])

  const changed = {
    ...book,
    revision: book.revision + 1,
    title: 'Nova edição',
  }
  const second = { ...book, id: 'second-book' }
  release = await prepare(changed, second)
  interrupted = release.files[1].path
  await assert.rejects(syncCatalog(), /offline/)
  assert.deepEqual(await loadCatalog(), [book])
  requests = []
  interrupted = ''
  assert.deepEqual(await syncCatalog(), [changed, second])
  assert.deepEqual(requests, ['manifest.json', release.files[1].path])

  release = await prepare(book)
  release.data.set(release.files[0].path, encode(changed))
  await assert.rejects(syncCatalog(), /integridade/)
  release.data.set('manifest.json', encode({ ...release.manifest, schema: 101 }))
  await assert.rejects(syncCatalog(), /mais recente/)
  release.data.set('manifest.json', encode({ ...release.manifest, version: 'invalido' }))
  await assert.rejects(syncCatalog(), /incompleto/)
  release = await prepare({ ...book, sentences: [] })
  await assert.rejects(syncCatalog(), /sem frases/)
  assert.deepEqual(await loadCatalog(), [changed, second])
  release = await prepare(second)
  assert.deepEqual(await syncCatalog(), [second])
  assert.deepEqual(await loadCatalog(), [second])

  const extension = await prepare(subtitles)
  release.data.set(extension.files[0].path, extension.data.get(extension.files[0].path))
  release.data.set(
    'manifest.json',
    encode({ ...release.manifest, subtitles: { ...extension.manifest, version: 'invalido' } }),
  )
  await assert.rejects(syncCatalog(), /índice de legendas/)
  assert.deepEqual(await loadCatalog(), [second])
  release.data.set(
    'manifest.json',
    encode({ ...release.manifest, subtitles: extension.manifest }),
  )
  assert.deepEqual(await syncCatalog(), [second, subtitles])
  assert.deepEqual(await loadCatalog(), [second, subtitles])
})
