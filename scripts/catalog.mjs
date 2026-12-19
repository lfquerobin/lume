import { mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { makeManifest, sha } from '../src/catalog.js'

import { readBooks } from './books.mjs'

const out = join('public', 'catalog')
const files = []
const subtitles = []
await mkdir(out, { recursive: true })
for (const book of await readBooks()) {
  const data = Buffer.from(JSON.stringify(book))
  const sha256 = await sha(data)
  const filename = book.id + '.' + sha256 + '.json'
  await writeFile(join(out, filename), data)
  const list = book.format === 'subtitles' ? subtitles : files
  list.push({ id: book.id, path: filename, sha256 })
}
const result = await makeManifest(files)
// Leitores anteriores continuam usando files; os atuais leem as duas listas.
if (subtitles.length) result.subtitles = await makeManifest(subtitles)
const allowed = new Set([...files, ...subtitles].map((file) => file.path))
for (const old of await readdir(out)) {
  if (old === 'manifest.json' || allowed.has(old)) continue
  // Somente artefatos gerados anteriormente, inclusive após um build local.
  if (!/^[a-z0-9-]+\.[a-f0-9]{64}\.json$/.test(old))
    throw new Error('Arquivo inesperado em ' + out + ': ' + old)
  await unlink(join(out, old))
}
await writeFile(join(out, 'manifest.json'), JSON.stringify(result))
console.log('Lume · Catálogo · ' + files.length + ' texto(s) · ' + subtitles.length + ' legenda(s)')
