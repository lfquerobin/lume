import assert from 'node:assert/strict'
import test from 'node:test'
import { practiceExamples } from '../src/study.js'

test('treino livre usa a biblioteca sem depender de obra ou palavra específica', () => {
  const pool = Array.from({ length: 40 }, (_, i) => ({
    senseId: 'term-' + (i % 8),
  }))
  const before = structuredClone(pool)
  const result = practiceExamples([], pool)
  assert.equal(result.length, 6)
  assert.equal(new Set(result.map(({ e }) => e.senseId)).size, 6)
  assert.ok(result.every(({ e }) => pool.includes(e)))
  assert.deepEqual(pool, before)
})

test('treino livre preserva exemplo principal e nota, respeita pausas e evita sentidos duplicados', () => {
  const cards = [
    {
      senseId: 'felt',
      primary: 1,
      examples: [{ senseId: 'felt' }, { senseId: 'felt', term: 'feeling' }],
      note: 'Minha anotação',
      paused: false,
    },
    { senseId: 'made', paused: true, note: 'Não mostrar' },
  ]
  const before = structuredClone(cards)
  const library = [{ senseId: 'feel' }, { senseId: 'making' }, { senseId: 'read' }]
  assert.deepEqual(practiceExamples(cards, library), [
    { e: cards[0].examples[1], note: cards[0].note },
    { e: library[2] },
  ])
  assert.deepEqual(cards, before)
  assert.deepEqual(practiceExamples([cards[1]], [library[1]]), [])
})

test('cartões antigos equivalentes contam uma vez e levam a nota do próprio exemplo', () => {
  const cards = ['feel', 'felt'].map((senseId) => ({
    senseId,
    primary: 0,
    paused: false,
    examples: [{ senseId }],
    note: 'Exemplo de ' + senseId,
  }))
  const session = practiceExamples(cards, [])
  assert.equal(session.length, 1)
  assert.equal(session[0].note, 'Exemplo de ' + session[0].e.senseId)
})
