import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fsrs, Rating, State } from 'ts-fsrs'
import {
  addExample,
  undoExample,
  evaluate,
  validateStudy,
  schedule,
  config,
  retention,
  maskAnswer,
} from '../src/study.js'

const t0 = +new Date(2026, 0, 18, 14, 30)
const period = 86400000
const midnight = (t) => new Date(t).setHours(24, 0, 0, 0)
const example = (senseId = 'wind', sentenceId = 'p1') => ({
  senseId,
  id: 'one',
  sentenceId,
  bookId: 'test',
  en: 'Wind and wind.',
  pt: 'Vento e vento.',
  term: 'Wind',
  start: 0,
  end: 4,
  translation: 'vento',
  meaning: 'Ar em movimento.',
})
const state = (n = 1) => {
  const s = { cards: [], events: [], limit: 10, production: true }
  for (let i = 0; i < n; i++) addExample(s, example('wind' + i), t0)
  return s
}
const task = (s, t) => ({
  ...schedule(s, t).ready[0],
  id: crypto.randomUUID(),
  revealed: true,
  mode: 'flip',
})
const grade = (s, t, good) => evaluate(s, task(s, t), good, t)
const copy = (data) => JSON.parse(JSON.stringify(data))

test('um sentido guarda exemplos independentes do catálogo e deduplica a mesma frase', () => {
  const s = state(0),
    e = example()
  assert.equal(addExample(s, e, t0), true)
  assert.equal(addExample(s, e, t0), false)
  addExample(s, example('wind', 'p2'), t0)
  e.en = 'alterado'
  assert.equal(s.cards[0].examples[0].en, 'Wind and wind.')
  assert.equal(s.cards[0].examples.length, 2)
  assert.equal(s.cards.length, 1)
  addExample(s, example('wind-other'), t0)
  assert.equal(s.cards.length, 2)
  assert.ok(undoExample(s, example('wind-other')))
  assert.ok(undoExample(s, example('wind', 'p2')))
  assert.equal(s.cards[0].examples.length, 1)
  assert.equal(validateStudy(s), true)
})

test('a lacuna oculta todas as ocorrências, mantendo palavras maiores e apóstrofes', () => {
  assert.equal(maskAnswer(example()), '_____ and _____.')
  assert.equal(maskAnswer({ en: 'He said he was here', term: 'he' }), '_____ said _____ was here')
  assert.equal(
    maskAnswer({ en: "It’s early. It's dark.", term: 'It’s' }),
    '_____ early. _____ dark.',
  )
})

test('só respostas reveladas, não duplicadas e com a versão certa chegam ao FSRS', () => {
  const s = state(),
    q = task(s, t0)
  assert.throws(() => evaluate(s, { ...q, revealed: false }, true, t0))
  assert.equal(s.events.length, 0)
  const first = evaluate(s, q, true, t0)
  assert.equal(first.after.state, State.Review)
  assert.deepEqual(evaluate(s, q, true, t0), first)
  assert.throws(() => evaluate(s, { ...q, id: 'novo' }, true, Date.parse(first.after.due)))
  assert.equal(s.events.length, 1)
  assert.ok(validateStudy(copy(s)))
})

test('erro em revisão volta em dez minutos, sem antecipação, e usa a hora real após atraso', () => {
  const s = state()
  const due = Date.parse(grade(s, t0, true).after.due)
  const failure = grade(s, due, false)
  assert.equal(failure.after.state, State.Relearning)
  assert.equal(Date.parse(failure.after.due), due + 600000)
  assert.equal(schedule(s, due + 599999).ready.length, 0)
  const late = due + 6 * 3600000
  const success = grade(s, late, true)
  const expected = fsrs({ ...config }).next(failure.after, new Date(late), Rating.Good).card
  assert.deepEqual(success.after, copy(expected))
  assert.equal(s.cards[0].production, null)
  assert.deepEqual(retention(s.events), [
    [[false], []],
    [[], []],
  ])
})

test('dois acertos em dias distintos liberam no dia seguinte, com agenda independente', () => {
  const s = state()
  const due = Date.parse(grade(s, t0, true).after.due)
  grade(s, due, true)
  const tomorrow = midnight(due)
  assert.equal(schedule(s, tomorrow - 1).ready.length, 0)
  assert.equal(schedule(s, tomorrow).ready[0].reverse, true)
  s.production = false
  assert.equal(schedule(s, tomorrow).ready.length, 0)
  s.production = true
  const left = s.cards[0].comprehension
  const reverse = grade(s, tomorrow, true)
  assert.equal(reverse.before.reps, 0)
  assert.equal(s.cards[0].comprehension, left)
  assert.ok(validateStudy(copy(s)))
})

test('modalidades vencidas alternam em dias distintos e o cartão não é antecipado', () => {
  const s = state()
  const due = Date.parse(grade(s, t0, true).after.due)
  grade(s, due, true)
  const t = Date.parse(s.cards[0].comprehension.due)
  assert.equal(schedule(s, t).ready[0].reverse, true)
  grade(s, t, false)
  assert.equal(schedule(s, t).ready.length, 0)
  assert.equal(schedule(s, t + 600000).ready[0].reverse, true)
  assert.equal(schedule(s, t + period).ready[0].reverse, false)
})

test('limite local só restringe novos, a pausa não altera datas e a prioridade vai para as etapas curtas', () => {
  const s = state(12)
  assert.equal(schedule(s, t0).ready.length, 10)
  grade(s, t0, false)
  assert.equal(schedule(s, t0 + 600000).ready[0].rank, 0)
  for (let i = 0; i < 9; i++) grade(s, t0, true)
  assert.equal(schedule(s, t0).ready.length, 0)
  assert.equal(schedule(s, t0 + 600000).ready.length, 1)
  const c = s.cards.find((c) => c.comprehension.state === State.Learning)
  const due = c.comprehension.due
  c.paused = true
  assert.equal(schedule(s, t0 + 600000).next, midnight(t0))
  c.paused = false
  assert.equal(c.comprehension.due, due)
  assert.equal(schedule(s, midnight(t0)).ready.length, 3)
})

test('a restauração rejeita exemplos inválidos, eventos duplicados e datas corrompidas', () => {
  const s = state()
  grade(s, t0, true)
  const invalid = copy(s)
  invalid.cards[0].examples[0].term = 'different'
  assert.equal(validateStudy(invalid), false)
  const duplicate = copy(s)
  duplicate.events.push(duplicate.events[0])
  assert.equal(validateStudy(duplicate), false)
  s.cards[0].comprehension.due = 'invalid'
  assert.equal(validateStudy(s), false)
})
