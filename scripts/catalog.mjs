import { mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { makeManifest, sha, validateBook } from '../src/catalog.js'

const out = join('public', 'catalog')
const publicBuild = process.env.LUME_PUBLIC_BUILD === '1'
const files = []
const ids = new Set()
await mkdir(out, { recursive: true })
for (const path of (await readdir('content', { recursive: true })).sort()) {
  if (!path.endsWith('.json')) continue
  const book = JSON.parse((await readFile(join('content', path), 'utf8')).replace(/^\uFEFF/, ''))
  validateBook(book)
  if (ids.has(book.id)) throw new Error('ID duplicado: ' + book.id)
  ids.add(book.id)
  if (publicBuild && book.permission !== 'public') continue
  const data = Buffer.from(JSON.stringify(book))
  const sha256 = await sha(data)
  const filename = book.id + '.' + sha256 + '.json'
  await writeFile(join(out, filename), data)
  files.push({ id: book.id, path: filename, sha256 })
}
if (!files.length) throw new Error('Nenhum texto disponível para esta distribuição.')
const result = await makeManifest(files)
const allowed = new Set(files.map((file) => file.path))
for (const old of await readdir(out)) {
  if (old === 'manifest.json' || allowed.has(old)) continue
  // Somente artefatos gerados anteriormente, inclusive após um build local.
  if (!/^[a-z0-9-]+\.[a-f0-9]{64}\.json$/.test(old))
    throw new Error('Arquivo inesperado em ' + out + ': ' + old)
  await unlink(join(out, old))
}
await writeFile(join(out, 'manifest.json'), JSON.stringify(result))
console.log(
  'Lume · Catálogo ' +
    (publicBuild ? 'público' : 'local') +
    ' · ' +
    files.length +
    ' texto(s) · ' +
    result.version.slice(0, 10),
)
