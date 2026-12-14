import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { validateBook } from '../src/catalog.js'

// Site e APK usam os mesmos textos. Importações pessoais ficam no aparelho.
export async function readBooks() {
  const books = []
  const ids = new Set()
  for (const path of (await readdir('content', { recursive: true })).sort()) {
    if (!path.endsWith('.json')) continue
    const book = JSON.parse((await readFile(join('content', path), 'utf8')).replace(/^\uFEFF/, ''))
    validateBook(book)
    if (book.permission !== 'public')
      throw new Error(path + ' · o catálogo único exige permission "public"')
    if (ids.has(book.id)) throw new Error('ID duplicado: ' + book.id)
    ids.add(book.id)
    books.push(book)
  }
  if (!books.length) throw new Error('Catálogo vazio')
  return books
}
