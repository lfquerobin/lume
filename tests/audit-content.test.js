import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tokens } from '../src/text.js'

const script = fileURLToPath(new URL('../scripts/audit-content.mjs', import.meta.url))
async function fixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'lume-audit-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const dir = join(cwd, 'content', 'Local', 'teste')
  await mkdir(dir, { recursive: true })
  return {
    cwd,
    dir,
    run: () => spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' }),
  }
}
function book(id, en) {
  const annotations = tokens(en).map(([term], i, matches) => ({
    id: 'a' + i,
    term,
    start: matches[i].index,
    end: matches[i].index + term.length,
    lemma: term,
    kind: 'verbo',
    senseId: term,
    translation: term,
    meaning: 'Teste.',
  }))
  return {
    id,
    title: id,
    author: 'Teste',
    folder: 'Teste',
    source: 'Teste',
    permission: 'local',
    revision: 1,
    sentences: [{ id: 's1', en, pt: 'Teste.', annotations }],
  }
}

test('audita os textos locais juntos, sem alterar originais nem gerar catálogo', async (t) => {
  const { cwd, dir, run } = await fixture(t)
  const a = book('a', 'some go home')
  const b = book('b', 'som\u0435 go home didn’t')
  const { annotations } = b.sentences[0]
  annotations[1].senseId = 'another-go'
  annotations[2].lemma = 'other'
  annotations[2].meaning = 'TraduÃ§Ã£o'
  annotations.push(
    { ...annotations[0], id: 'p1', senseId: 'phrase-one', term: 'som\u0435 go', end: 7 },
    { ...annotations[1], id: 'p2', senseId: 'phrase-two', term: 'go home', end: 12 },
  )
  await writeFile(join(dir, 'a.json'), JSON.stringify(a))
  await writeFile(join(dir, 'b.json'), JSON.stringify(b))
  const { status, stdout, stderr } = run()
  assert.equal(status, 0, stderr)
  assert.match(stdout, /Alfabetos misturados/)
  assert.match(stdout, /Grafias equivalentes/)
  assert.match(stdout, /codificação/)
  assert.match(stdout, /Expressões sobrepostas/)
  assert.match(stdout, /expansão da contração/)
  assert.match(stdout, /Possíveis cartões duplicados.*a\.json.*b\.json/)
  assert.match(stdout, /lemas ou classes diferentes.*home/)
  assert.deepEqual(await readdir(cwd), ['content'])
  assert.equal(await readFile(join(dir, 'b.json'), 'utf8'), JSON.stringify(b))
})

test('não acusa cartões equivalentes já revisados nem palavras dentro de expressões', async (t) => {
  const { dir, run } = await fixture(t)
  const b = book('b', 'feel felt')
  const { annotations } = b.sentences[0]
  annotations[1].lemma = 'feel'
  annotations[1].translation = 'feel'
  annotations.push({
    ...annotations[0],
    id: 'p1',
    kind: 'expressão',
    term: 'feel felt',
    senseId: 'phrase',
    end: 9,
  })
  await writeFile(join(dir, 'b.json'), JSON.stringify(b))
  const { status, stdout, stderr } = run()
  assert.equal(status, 0, stderr)
  assert.match(stdout, /· 0 aviso/)
})

test('reporta UTF-8 inválido e erros estruturais no mesmo comando', async (t) => {
  const { dir, run } = await fixture(t)
  await writeFile(join(dir, 'a.json'), Buffer.from([0xff]))
  await writeFile(join(dir, 'b.json'), '{}')
  const { status, stderr } = run()
  assert.equal(status, 1)
  assert.match(stderr, /a\.json.*utf-8/i)
  assert.match(stderr, /b\.json.*campo ausente/)
})
