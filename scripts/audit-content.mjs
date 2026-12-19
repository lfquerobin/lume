import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { validateBook } from '../src/catalog.js'
import { canonicalSense } from '../src/senses.js'
import { normalizeAnswer, tokens } from '../src/text.js'

const ids = new Set()
const senses = new Map()
const lemmas = new Map()
const spellings = new Map()
const warnings = new Set()
const warn = (where, issue) => warnings.add(where + ' · ' + issue)

// Basta uma ocorrência de referência por variante, inclusive nos refrões.
function record(index, key, variant, where) {
  if (!index.has(key)) index.set(key, new Map())
  const group = index.get(key)
  if (!group.has(variant)) group.set(variant, where)
}

function checkText(text, where) {
  if (
    /[\p{Cf}\uFFFD\u0000-\u0008\u000B-\u001F\u007F-\u009F]|[ÃÂ][\u0080-\u00BF]|â€|ï»¿/u.test(text)
  )
    warn(where, 'Caractere invisível ou possível erro de codificação')
  for (const [word] of tokens(text)) {
    if (/\p{Script=Latin}/u.test(word) && /[^\p{Script=Latin}’ʼ'-]/u.test(word))
      warn(where, 'Alfabetos misturados em “' + word + '”')
  }
}

function auditSentence(sentence, where, subtitles) {
  const { en, pt, annotations } = sentence
  checkText(en, where + '/en')
  checkText(pt, where + '/pt')
  if (/\p{L}[‘ʼ‐‑]\p{L}/u.test(en))
    warn(where, 'Conferir separação de palavras com apóstrofo ou hífen tipográfico')
  if (subtitles) return
  const phrases = []
  for (const a of annotations) {
    const ref = where + '/' + a.id
    for (const field of ['lemma', 'kind', 'translation', 'meaning', 'senseId'])
      checkText(a[field], ref + '/' + field)
    const sense = canonicalSense(a.senseId)
    const entry = normalizeAnswer(a.lemma) + ' (' + normalizeAnswer(a.kind) + ')'
    record(senses, sense, entry, ref)
    // Um lema pode ter vários sentidos. Verifique glosas iguais e os cartões
    // antigos cujo ID reproduz a forma flexionada em vez de indicar o sentido.
    const word = normalizeAnswer(a.term)
    record(lemmas, entry + ' · ' + normalizeAnswer(a.translation), sense, ref)
    if (word.replace(/\s+/g, '-') === a.senseId)
      record(lemmas, entry + ' · IDs por grafia', sense, ref)
    if (tokens(a.term).length > 1) {
      for (const other of phrases)
        if (a.start < other.end && other.start < a.end)
          warn(ref, 'Expressões sobrepostas com ' + other.id)
      phrases.push(a)
      continue
    }
    record(spellings, word, a.term.toLowerCase(), ref)
    if (/(?:n't|'(?:d|ll|m|re|ve|s))$/.test(word) && word === normalizeAnswer(a.lemma))
      warn(ref, 'Conferir a expansão da contração “' + a.term + '” no lema')
    const before = en[a.start - 1]
    const after = en[a.end]
    if (
      (word.endsWith('in') && /['’]/.test(after) && !/['‘]/.test(before)) ||
      (word === 'cause' && /['’]/.test(before))
    )
      warn(ref, 'Apóstrofo fora da palavra no treino de escrita · ' + a.term)
  }
}

function reportVariants(index, label) {
  for (const [key, variants] of index) {
    if (variants.size < 2) continue
    const examples = [...variants].map(([name, ref]) => name + ' em ' + ref)
    warn(label + ' · ' + key, examples.join(' | '))
  }
}

const decoder = new TextDecoder('utf-8', { fatal: true })
for (const path of (await readdir('content', { recursive: true })).sort()) {
  if (!path.endsWith('.json')) continue
  try {
    const book = JSON.parse(decoder.decode(await readFile(join('content', path))))
    validateBook(book)
    if (ids.has(book.id)) throw new Error('ID de texto duplicado · ' + book.id)
    ids.add(book.id)
    for (const [field, value] of Object.entries(book))
      if (typeof value === 'string') checkText(value, path + '/' + field)
    for (const sentence of book.sentences)
      auditSentence(sentence, path + '/' + sentence.id, book.format === 'subtitles')
  } catch (error) {
    console.error(path + ' · ' + error.message)
    process.exitCode = 1
  }
}
reportVariants(senses, 'Mesmo sentido com lemas ou classes diferentes')
reportVariants(lemmas, 'Possíveis cartões duplicados')
reportVariants(spellings, 'Grafias equivalentes no treino')
for (const warning of warnings) console.log(warning)
console.log(
  'Lume · ' + ids.size + ' texto(s) válido(s) · ' + warnings.size + ' aviso(s) para revisão',
)
