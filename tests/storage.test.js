import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, profile, pack, unpack, Conflict } from '../src/storage.js'
import { validateStudy } from '../src/study.js'
import { importBook, personalBooks, removeBook } from '../src/catalog.js'
import { readFile } from 'node:fs/promises'

test('serializa gravações, preserva a recuperação e rejeita outra aba desatualizada', async () => {
  const a = await profile('test-user'),
    b = await profile('test-user')
  const s = a.state
  const pending = a.write(s)
  s.dark = true
  await Promise.all([pending, a.write(s)])
  await assert.rejects(b.write(b.state), Conflict)
  await a.write(defaults(), true)
  assert.equal((await a.recovery()).dark, true)
  const fresh = await profile('test-user')
  assert.equal(fresh.state.dark, false)
  for (const tab of [a, b, fresh]) tab.close()
})
test('pacote de backup valida formato, checksum e dados restaurados', async () => {
  const state = defaults()
  const exported = await pack(state, [])
  assert.deepEqual((await unpack(exported, validateStudy)).state, state)
  await assert.rejects(unpack(exported.replace('22', '24'), validateStudy))
  await assert.rejects(unpack(await pack({ ...state, size: 42 }, []), validateStudy))
  await assert.rejects(unpack(await pack({ ...state, cards: [{}] }, []), validateStudy))
})
test('textos pessoais são validados e atualizados por versão', async () => {
  const book = JSON.parse(await readFile('content/Contos/paper-boat.json', 'utf-8'))
  book.id = 'pessoal'
  await importBook(book)
  await assert.rejects(importBook(book))
  const revision = book.revision + 1
  await assert.rejects(importBook({ ...book, revision, sentences: [] }))
  assert.deepEqual(await personalBooks(), [book])
  await importBook({ ...book, revision })
  assert.equal((await personalBooks())[0].revision, revision)
  await removeBook(book.id)
  assert.deepEqual(await personalBooks(), [])
})
