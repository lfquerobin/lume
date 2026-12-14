import test from 'node:test'
import assert from 'node:assert/strict'
import { tokens, normalizeAnswer } from '../src/text.js'
import { maskAnswer } from '../src/study.js'

test('tokenização preserva os intervalos UTF-16 do catálogo', () => {
  const en = "🌿 I'm fine-tuning 75% of it."
  assert.deepEqual(
    tokens(en).map((m) => [m.index, m[0]]),
    [
      [3, "I'm"],
      [7, 'fine-tuning'],
      [19, '75%'],
      [23, 'of'],
      [26, 'it'],
    ],
  )
})

test('comparação reconhece grafias equivalentes e preserva distinções importantes', () => {
  assert.equal(normalizeAnswer(' \tＳＯＭ\u0435   TiMe\n'), 'some time')
  assert.equal(normalizeAnswer('She’s well‑known'), "she's well-known")
  assert.equal(normalizeAnswer('cafe\u0301'), 'café')
  assert.notEqual(normalizeAnswer('е'), 'e')
  assert.notEqual(normalizeAnswer('résumé'), 'resume')
  assert.notEqual(normalizeAnswer("we're"), 'were')
  assert.notEqual(normalizeAnswer('re-sign'), 'resign')
})

test('lacuna respeita contrações, hífens, letras Unicode, números e porcentagens', () => {
  assert.equal(
    maskAnswer({ en: "I said I'm fine, I’m sure I am.", term: 'I' }),
    "_____ said I'm fine, I’m sure _____ am.",
  )
  assert.equal(maskAnswer({ en: 'Élan, LAN, lan-party.', term: 'lan' }), 'Élan, _____, lan-party.')
  assert.equal(maskAnswer({ en: '5, 15, 5%, 15%', term: '5' }), '_____, 15, 5%, 15%')
})

test('lacuna cobre expressões equivalentes sem alterar pontuação ou o exemplo salvo', () => {
  const example = Object.freeze({
    en: '🌿 Som\u0435 time, some   time! Some, time? Some time-out.',
    term: 'Som\u0435 time',
  })
  assert.equal(maskAnswer(example), '🌿 _____, _____! Some, time? Some time-out.')
  assert.equal(maskAnswer({ en: 'Go go go!', term: 'go go' }), '_____!')
})
