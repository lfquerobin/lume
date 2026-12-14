import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaults, pack, unpack } from '../src/storage.js'
import { canonicalSense } from '../src/senses.js'
import {
  addExample,
  alternatives,
  evaluate,
  hasSense,
  schedule,
  undoExample,
  validateStudy,
} from '../src/study.js'

const example = (senseId, sentenceId = senseId) => ({
  senseId,
  sentenceId,
  bookId: 'demo',
  id: 'a',
  term: senseId,
  en: senseId,
  start: 0,
  end: senseId.length,
  pt: 'Senti.',
  translation: 'senti',
  meaning: 'Percebi pelo tato.',
  kind: 'verbo',
})

// Simulate a pre-alias backup, including both directions of the FSRS schedule.
function legacy(id) {
  const s = defaults()
  const initial = Date.UTC(2026, 0, 1, 12)
  addExample(s, example(id), initial)
  const card = s.cards[0]
  card.senseId = card.examples[0].senseId = id
  card.note = 'Nota ' + id
  for (const t of [initial, initial + 30 * 86400000, initial + 32 * 86400000]) {
    const task = schedule(s, t).ready[0]
    evaluate(s, { ...task, revealed: true, id: crypto.randomUUID(), mode: 'flip' }, true, t)
  }
  assert.equal(card.production.reps, 1)
  return s
}

test('exemplo equivalente reutiliza o cartão legado e pode ser desfeito sem mexer na agenda', async () => {
  const s = legacy('felt')
  s.cards[0].paused = true
  const original = structuredClone(s)
  const e = example('feel')
  assert.ok(hasSense(s, 'feel'))
  assert.ok(addExample(s, e))
  assert.equal(s.cards.length, 1)
  assert.equal(s.cards[0].examples[1].senseId, 'felt')
  assert.equal(e.senseId, 'feel')
  assert.equal(addExample(s, e), false)
  const restored = (await unpack(await pack(s, []), validateStudy)).state
  assert.ok(undoExample(restored, e))
  assert.deepEqual(restored, original)
})

test('dois históricos anteriores continuam válidos e recebem exemplos pelo ID exato', async () => {
  const s = legacy('feel'),
    other = legacy('felt')
  s.cards.push(...other.cards)
  s.events.push(...other.events)
  s.events.sort((a, b) => a.t - b.t)
  const restored = (await unpack(await pack(s, []), validateStudy)).state
  assert.deepEqual(restored, s)
  assert.equal(addExample(restored, example('felt', 'feel')), false)
  assert.ok(addExample(restored, example('felt', 'new')))
  assert.deepEqual(
    restored.cards.map((c) => c.examples.length),
    [1, 2],
  )
  assert.deepEqual(restored.events, s.events)
  assert.ok(validateStudy(restored))
  const now = Date.UTC(2027, 0, 1)
  assert.deepEqual(schedule(restored, now), schedule(s, now))
  assert.equal(schedule(s, now).ready.length, 2)
})

test('novos exemplos equivalentes compartilham cartão e sentidos diferentes continuam separados', () => {
  const s = defaults()
  for (const id of ['felt', 'feel', 'feel-impression', 'feel-way-touch']) addExample(s, example(id))
  assert.deepEqual(
    s.cards.map((c) => c.senseId),
    ['feel', 'feel-impression', 'feel-way-touch'],
  )
  assert.equal(canonicalSense('felt-like'), 'felt-like')
  assert.ok(validateStudy(s))
})

test('alternativas excluem equivalências, pistas idênticas e grafias visualmente iguais', () => {
  const e = example('feel')
  const pool = [
    { ...example('felt'), translation: 'sentia' },
    example('other'),
    { ...example('fеel'), translation: 'outra' },
    { ...example('walk'), translation: 'andar' },
  ]
  assert.deepEqual(alternatives(pool, e, true).sort(), ['feel', 'walk'])
  assert.deepEqual(alternatives(pool, e, false).sort(), ['andar', 'senti'])
})
