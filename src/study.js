import { fsrs, FSRSVersion, createEmptyCard, State, Rating } from 'ts-fsrs'

export const config = {
  request_retention: 0.9,
  learning_steps: ['10m'],
  relearning_steps: ['10m'],
  enable_fuzz: false,
}
const engine = fsrs(config)
const formats = {
  mix: 'Misto',
  choice: 'Significado',
  gap: 'Lacuna',
  write: 'Escrita',
  flip: 'Cartão',
}
const asJSON = (v) => JSON.parse(JSON.stringify(v))
const day = (t) => {
  const d = new Date(t)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((x) => String(x).padStart(2, '0'))
    .join('-')
}
const midnight = (t) => new Date(t).setHours(24, 0, 0, 0)
const direction = (reverse) => (reverse ? 'production' : 'comprehension')
const current = (c) => c.examples[c.primary]
const normalized = (x) => x.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim()
const sameSource = (a, b) => a.bookId === b.bookId && a.sentenceId === b.sentenceId
const getCard = (s, id) => s.cards.find((c) => c.senseId === id)
export const hasSense = (s, id) => !!getCard(s, id)

export function addExample(s, e, now = Date.now()) {
  let c = getCard(s, e.senseId)
  if (c?.examples.some((v) => sameSource(v, e))) return false
  if (!c) {
    c = {
      senseId: e.senseId,
      examples: [],
      primary: 0,
      note: '',
      paused: false,
      created: now,
      comprehension: asJSON(createEmptyCard(now)),
      production: null,
    }
    s.cards.push(c)
  }
  c.examples.push(asJSON(e))
  return true
}

export function undoExample(s, e) {
  const c = getCard(s, e.senseId)
  const i = c?.examples.findIndex((v) => sameSource(v, e))
  if (!c || i < 0 || (c.examples.length === 1 && c.comprehension.reps)) return false
  c.examples.splice(i, 1)
  if (!c.examples.length) s.cards.splice(s.cards.indexOf(c), 1)
  else if (c.primary >= i) c.primary = Math.max(0, c.primary - 1)
  return true
}

const nonempty = (v) => typeof v === 'string' && !!v.trim()
const validDate = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v))
const integer = (n) => Number.isSafeInteger(n) && n >= 0
function validMemory(m) {
  return (
    m &&
    [0, 1, 2, 3].includes(m.state) &&
    validDate(m.due) &&
    [m.reps, m.lapses, m.scheduled_days, m.learning_steps].every(integer) &&
    [m.stability, m.difficulty].every((n) => Number.isFinite(n) && n >= 0) &&
    m.difficulty <= 10 &&
    (!m.reps ? m.state === 0 : validDate(m.last_review))
  )
}

export function validateStudy(s) {
  if (
    !Array.isArray(s?.cards) ||
    !Array.isArray(s.events) ||
    (s.mode != null && !Object.hasOwn(formats, s.mode))
  )
    return false
  const ids = new Set(),
    attempts = new Set(),
    previous = new Map()
  for (const c of s.cards) {
    if (
      !c ||
      !nonempty(c.senseId) ||
      ids.has(c.senseId) ||
      !integer(c.created) ||
      !Array.isArray(c.examples) ||
      !integer(c.primary) ||
      !c.examples[c.primary] ||
      typeof c.paused !== 'boolean' ||
      typeof c.note !== 'string' ||
      !validMemory(c.comprehension) ||
      !(c.production === null || validMemory(c.production))
    )
      return false
    ids.add(c.senseId)
    for (const e of c.examples) {
      if (
        !e ||
        e.senseId !== c.senseId ||
        ![e.bookId, e.sentenceId, e.term, e.en, e.pt, e.translation, e.meaning].every(nonempty) ||
        !integer(e.start) ||
        !integer(e.end) ||
        e.end > e.en.length ||
        e.en.slice(e.start, e.end) !== e.term
      )
        return false
    }
  }
  for (const e of s.events) {
    if (
      !e ||
      !nonempty(e.id) ||
      attempts.has(e.id) ||
      !ids.has(e.senseId) ||
      !integer(e.t) ||
      !nonempty(e.day) ||
      !nonempty(e.dueDay) ||
      typeof e.reverse !== 'boolean' ||
      typeof e.good !== 'boolean' ||
      e.rating !== (e.good ? Rating.Good : Rating.Again) ||
      !validMemory(e.before) ||
      !validMemory(e.after) ||
      e.after.reps !== e.before.reps + 1
    )
      return false
    const key = JSON.stringify([e.senseId, e.reverse])
    if ((previous.get(key)?.reps ?? 0) !== e.before.reps) return false
    previous.set(key, e.after)
    attempts.add(e.id)
  }
  for (const c of s.cards) {
    for (const reverse of [false, true]) {
      const actual = c[direction(reverse)]
      const saved = previous.get(JSON.stringify([c.senseId, reverse]))
      if (
        (!saved && actual?.reps) ||
        (saved && (!actual || Object.keys(saved).some((k) => actual[k] !== saved[k])))
      )
        return false
    }
  }
  return true
}

// The schedule lives only in FSRS. Quotas and sibling deferrals change eligibility, never the due date.
export function schedule(s, now = Date.now()) {
  const today = day(now),
    tomorrow = midnight(now),
    latest = new Map()
  let slots = s.limit ?? 10
  for (const e of s.events) {
    if (e.day === today && e.before.state === State.New) slots--
    latest.set(e.senseId, e)
  }
  const queue = []
  let next = Infinity
  for (const c of s.cards) {
    if (c.paused) continue
    const last = latest.get(c.senseId)
    const eligible = []
    for (const reverse of [false, true]) {
      const memory = c[direction(reverse)]
      if (!memory || (reverse && !s.production)) continue
      const rank = memory.state === State.New ? 2 : memory.state === State.Review ? 1 : 0
      const due = Date.parse(memory.due)
      const hidden = last?.day === today && last.reverse !== reverse
      const at = hidden || (rank === 2 && slots <= 0) ? Math.max(due, tomorrow) : due
      if (at > now) next = Math.min(next, at)
      else eligible.push({ senseId: c.senseId, reverse, version: memory.reps, rank, due })
    }
    if (eligible.length)
      queue.push(eligible.find((q) => last && q.reverse !== last.reverse) ?? eligible[0])
  }
  queue.sort((a, b) => a.rank - b.rank || a.due - b.due || a.senseId.localeCompare(b.senseId))
  const ready = queue.filter((item) => {
    if (item.rank < 2) return true
    if (slots > 0) {
      slots--
      return true
    }
    next = Math.min(next, tomorrow)
    return false
  })
  return { ready, next }
}
export const dueCount = (s) => schedule(s).ready.length

export function evaluate(s, task, good, now = Date.now()) {
  const { id, senseId, reverse, version, mode } = task
  const previous = s.events.find((e) => e.id === id)
  if (previous) return previous
  if (
    !task.revealed ||
    !id ||
    !schedule(s, now).ready.some(
      (q) => q.senseId === senseId && q.reverse === reverse && q.version === version,
    )
  )
    throw Error('O cartão mudou. Abra a revisão novamente.')
  const c = getCard(s, senseId),
    dir = direction(reverse),
    before = c[dir]
  const rating = good ? Rating.Good : Rating.Again
  const after = asJSON(engine.next({ ...before }, new Date(now), rating).card)
  const event = {
    id,
    senseId,
    reverse,
    good,
    mode,
    rating,
    t: now,
    day: day(now),
    dueDay: day(before.due),
    before,
    after,
    engine: FSRSVersion,
    config,
  }
  if (good && !reverse && !c.production) {
    for (let i = s.events.length - 1; i >= 0; i--) {
      const e = s.events[i]
      if (e.senseId !== senseId || e.reverse) continue
      if (!e.good) break
      if (e.day !== event.day) {
        c.production = asJSON(createEmptyCard(midnight(now)))
        break
      }
    }
  }
  c[dir] = after
  s.events.push(event)
  return event
}

export function retention(events) {
  const seen = new Set()
  const metrics = [
    [[], []],
    [[], []],
  ]
  for (const e of events) {
    const id = JSON.stringify([e.day, e.senseId, e.reverse])
    if (seen.has(id)) continue
    seen.add(id)
    if (e.before.state !== State.Review) continue
    metrics[+e.reverse][+(e.day !== e.dueDay)].push(e.good)
  }
  return metrics
}

const shuffled = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
const reviewAt = (t) => {
  if (!Number.isFinite(t)) return 'Sem previsão'
  if (t <= Date.now()) return 'Agora'
  return new Date(t).toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}
export function maskAnswer(e) {
  const escaped = e.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]")
  return e.en.replace(new RegExp('(?<![a-z])' + escaped + '(?![a-z])', 'gi'), '_____')
}
// Keep distractors in the same tense and semantic category for introductory exercises.
const distractors = new Map([
  [
    'had collapsed',
    [
      ['had stumbled', 'had recovered', 'had vanished'],
      ['havia tropeçado', 'havia se recuperado', 'havia sumido'],
    ],
  ],
  [
    'collapsed',
    [
      ['stumbled', 'recovered', 'vanished'],
      ['tropeçou', 'se recuperou', 'sumiu'],
    ],
  ],
  [
    'strength',
    [
      ['breath', 'voice', 'balance'],
      ['respiração', 'voz', 'equilíbrio'],
    ],
  ],
  [
    'cheek',
    [
      ['neck', 'forehead', 'shoulder'],
      ['pescoço', 'testa', 'ombro'],
    ],
  ],
  [
    'excruciating',
    [
      ['unusual', 'pleasant', 'distant'],
      ['incomum', 'agradável', 'distante'],
    ],
  ],
  [
    'ripples',
    [
      ['circles', 'shadows', 'cracks'],
      ['círculos', 'sombras', 'rachaduras'],
    ],
  ],
  [
    'safety',
    [
      ['return', 'voice', 'future'],
      ['volta', 'voz', 'futuro'],
    ],
  ],
  [
    'got on',
    [
      ['ran to', 'got off', 'missed'],
      ['corri até', 'desembarquei', 'perdi'],
    ],
  ],
  [
    'paper boat',
    [
      ['paper plane', 'paper flower', 'paper hat'],
      ['avião de papel', 'flor de papel', 'chapéu de papel'],
    ],
  ],
])
function alternatives(pool, e, reverse) {
  const field = reverse ? 'term' : 'translation'
  const options = [e[field]]
  const authored = distractors.get(normalized(e.term))?.[reverse ? 0 : 1]
  if (authored && !authored.some((x) => normalized(x) === normalized(e[field])))
    return shuffled([...options, ...authored])
  const type = (a) => (a.term.includes(' ') ? 'phrase' : a.kind)
  const candidates = shuffled(pool.filter((a) => a.senseId !== e.senseId))
  candidates.sort((a, b) => Number(type(b) === type(e)) - Number(type(a) === type(e)))
  for (const a of candidates) {
    if (options.length >= 4) break
    if (options.some((v) => normalized(a[field]) === normalized(v))) continue
    if (!reverse && normalized(e.term) === normalized(a.term)) continue
    options.push(a[field])
  }
  return shuffled(options)
}

export function renderStudy(ctx) {
  const { root, page, state: s, go, books, save, icon, msg, esc, sound } = ctx
  const wrap = document.createElement('section')
  wrap.className = 'study'
  root.replaceChildren(wrap)
  const button = (action, label, style = 'outline', symbol = '') =>
    `<button type="button" data-study="${action}" class="${style}">${symbol ? icon(symbol) : ''}${label}</button>`
  const top = (name, extra = '') => `<div class="study-top"><h1>${name}</h1>${extra}</div>`
  const quote = (e) =>
    `${esc(e.en.slice(0, e.start))}<mark>${esc(e.term)}</mark>${esc(e.en.slice(e.end))}`
  let search = '',
    busy = false,
    quiz = null,
    free = null,
    practiceMode,
    timer,
    session = [],
    disposed = false
  const pool = books.flatMap((book) =>
    book.sentences.flatMap((line) =>
      line.annotations.map((a) => ({
        ...a,
        bookId: book.id,
        sentenceId: line.id,
        en: line.en,
        pt: line.pt,
      })),
    ),
  )
  const nextDue = (c) => {
    const reverse = s.production && c.production ? Date.parse(c.production.due) : Infinity
    const direct = Date.parse(c.comprehension.due)
    const practiced = c.comprehension.last_review
      ? Date.parse(c.comprehension.last_review)
      : -Infinity
    const produced = c.production?.last_review ? Date.parse(c.production.last_review) : -Infinity
    const now = Date.now(),
      tomorrow = midnight(now)
    if (day(practiced) === day(now)) return Math.min(direct, Math.max(reverse, tomorrow))
    if (day(produced) === day(now)) return Math.min(reverse, Math.max(direct, tomorrow))
    return Math.min(direct, reverse)
  }
  const pronunciation = (e) => sound(e.term, e.en)

  function vocab() {
    wrap.innerHTML =
      top('Vocabulário', button('review', 'Revisar', 'primary', 'cards')) +
      `<div class="panel"><input id="study-search" type="search" value="${esc(search)}" class="study-search" aria-label="Buscar por palavra ou tradução" placeholder="Buscar por palavra ou tradução">
        <div id="study-list"></div></div><dialog aria-labelledby="word-title"></dialog>`
    list()
  }
  function list() {
    const result = wrap.querySelector('#study-list')
    const key = (text) => normalized(text.normalize('NFD').replace(/\p{M}/gu, ''))
    const matches = s.cards
      .map((c, i) => ({ i, c }))
      .filter(({ c }) =>
        c.examples.some((e) =>
          key([e.term, e.lemma, e.translation, c.note].join(' ')).includes(key(search)),
        ),
      )
    if (!s.cards.length) {
      result.innerHTML = `<h3 class="tall">Seu primeiro cartão</h3><p>Toque em uma palavra no leitor e escolha “Adicionar ao treino”.</p>${button('read', 'Abrir leitor', 'primary', 'book')}`
      return
    }
    result.innerHTML =
      `<small class="study-inline" role="status">${matches.length} ${matches.length === 1 ? 'resultado' : 'resultados'}</small>` +
      matches
        .reverse()
        .map(({ i, c }) => {
          const e = current(c)
          return `<div class="study-line">${button('open:' + i, `<span><strong lang="en">${esc(e.term)}</strong><small>${esc(e.translation)}</small></span>`, 'entry-open')}
        <small>${c.paused ? 'Pausado' : reviewAt(nextDue(c))}</small>
        ${button('pause:' + i, c.paused ? 'Retomar' : 'Pausar')}</div>`
        })
        .join('')
  }
  function detail(i, confirm = false) {
    const dialog = wrap.querySelector('dialog'),
      c = s.cards[i],
      e = current(c)
    const scheduled = (m) => (c.paused ? 'Pausado' : reviewAt(Date.parse(m.due)))
    const canJump = books
      .find((b) => b.id === e.bookId)
      ?.sentences.some((o) => o.id === e.sentenceId)
    dialog.innerHTML =
      `<div class="study-top"><h2 id="word-title">${esc(e.term)}</h2>${button('close', 'Fechar', 'quiet', 'x')}</div>` +
      (confirm
        ? `<p>Remover este sentido, seus exemplos e todo o histórico de revisões dele? Esta ação não pode ser desfeita.</p>
        <div class="study-buttons">${button('open:' + i, 'Cancelar')}${button('delete:' + i, 'Remover', 'primary')}</div>`
        : `${pronunciation(e)}<h3>${esc(e.translation)}</h3><p>${esc(e.meaning)}</p>
        ${c.examples.length > 1 ? `<label>Exemplo principal<select class="full study-search" data-primary="${i}">${c.examples.map((ex, j) => `<option value="${j}" ${c.primary === j ? 'selected' : ''}>${j + 1} · ${esc(ex.en.slice(0, 40))}</option>`).join('')}</select></label>` : ''}
        <blockquote lang="en" class="study-example">${quote(e)}</blockquote><p class="muted">${esc(e.pt)}</p>
        ${canJump ? button('jump:' + i, 'Ver no texto', 'outline full', 'book') : ''}
        <div class="study-line">Compreensão <small>${scheduled(c.comprehension)}</small></div>
        <div class="study-line">Produção <small>${!s.production ? 'Desativada' : c.production ? scheduled(c.production) : 'Após dois acertos em dias distintos'}</small></div>
        <form data-note="${i}"><label>Nota pessoal<textarea class="study-notes" rows="3" maxlength="2000">${esc(c.note)}</textarea></label>
        <button class="primary full">Salvar nota</button></form>${button('remove:' + i, 'Remover do treino', 'quiet full tall')}`)
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
  }

  function stats() {
    const now = Date.now(),
      agenda = schedule(s, now),
      today = day(now)
    const historical = retention(s.events)
    const complete = books.filter((b) => s.reading[b.id]?.done).length
    const due = agenda.ready.filter((q) => q.rank !== 2),
      added = agenda.ready.length - due.length
    const oldest = Math.min(...due.map((q) => q.due))
    const seen = new Set(s.events.map((e) => e.day)).size
    const activity = s.events.filter((e) => e.day === today)
    const metric = (a) =>
      a.length
        ? `${Math.round((100 * a.filter(Boolean).length) / a.length)}% · ${a.filter(Boolean).length} de ${a.length}`
        : 'Sem dados'
    const counters = (values) =>
      `<div class="study-counters">${values.map(([n, l]) => `<div><b>${n}</b><small>${l}</small></div>`).join('')}</div>`
    wrap.innerHTML =
      top('Progresso') +
      `<section class="panel">
      <h3>Hoje</h3>${counters([
        [activity.length, 'Respostas'],
        [due.length, 'Revisões'],
        [added, 'Novos'],
      ])}
      <p class="muted">${due.length ? 'Revisão mais antiga prevista para ' + new Date(oldest).toLocaleDateString('pt-BR') + '.' : !added && Number.isFinite(agenda.next) ? 'Próxima revisão em ' + reviewAt(agenda.next) + '.' : 'Você está em dia com as revisões.'}</p>
      ${button('review', 'Abrir revisão', 'primary full', 'cards')}</section>
      <section class="panel"><h3>Recordação</h3>
      <p class="muted tall">Primeira tentativa por cartão e dia durante a fase de revisão. Cartões novos e repetições de aprendizagem ficam fora deste cálculo.</p>
      ${historical.map(([on, late], i) => `<h3 class="tall">${i ? 'Produção' : 'Compreensão'}</h3><div class="study-line">No prazo <strong>${metric(on)}</strong></div><div class="study-line">Com atraso <strong>${metric(late)}</strong></div>`).join('')}
      </section><section class="panel"><h3>Seu histórico</h3>${counters([
        [s.cards.length, 'Sentidos'],
        [seen, 'Dias de treino'],
        [complete + '/' + books.length, 'Concluídos'],
      ])}
      ${books.map((b) => `<div class="study-line"><span>${esc(b.title)}</span><small>${s.reading[b.id]?.done ? 100 : Math.round(Number(s.reading[b.id]?.percent) || 0)}% lido</small></div>`).join('')}
      ${button('lib', 'Biblioteca', 'full outline tall', 'library')}</section>`
  }

  function createTask(q, selected) {
    const c = q && getCard(s, q.senseId)
    const e = free ? free[session.length % free.length] : current(c)
    const sequence = free
      ? s.production
        ? ['choice', 'gap', 'write', 'flip']
        : ['choice', 'flip']
      : q.reverse
        ? ['gap', 'write', 'flip']
        : ['choice', 'flip']
    const mode =
      selected === 'mix'
        ? sequence[(free ? session.length : q.version) % sequence.length]
        : selected
    const hide = ['gap', 'write'].includes(mode) || (mode === 'flip' && q?.reverse)
    const options = alternatives(pool.length ? pool : s.cards.map(current), e, hide)
    return {
      ...q,
      id: crypto.randomUUID(),
      e,
      mode,
      hide,
      options,
      answer: hide ? e.term : e.translation,
      revealed: false,
      result: null,
      given: '',
      note: c?.note,
    }
  }
  function modes(selected, locked) {
    return `<div class="study-modes" role="group" aria-label="Formato do exercício">${Object.entries(
      formats,
    )
      .filter(([k]) => s.production || !['gap', 'write'].includes(k))
      .map(
        ([k, v]) =>
          `<button data-study="mode:${k}" aria-pressed="${k === selected}" ${locked ? 'disabled' : ''}>${v}</button>`,
      )
      .join('')}</div>`
  }
  function exercise() {
    const { e, mode, hide, revealed, result, options, given, note } = quiz
    const prompt = {
      choice: 'Qual é o significado?',
      gap: 'Complete a frase',
      write: 'Escreva em inglês',
      flip: hide ? 'Complete a frase' : 'O que significa?',
    }[mode]
    const mask = hide && !revealed
    let body = `<div class="eyebrow">${free ? 'Livre' : quiz.reverse ? 'Produção' : 'Compreensão'} · ${formats[mode]}</div>
      <h2 class="tall">${prompt}</h2>
      <blockquote class="study-quote" lang="en">${mask ? esc(maskAnswer(e)) : quote(e)}</blockquote>
      ${mask ? `<p class="purple">Pista · ${esc(e.translation)}</p>` : pronunciation(e)}`
    if (revealed) {
      const attempts = free
        ? []
        : s.events.filter((a) => a.senseId === quiz.senseId && a.reverse === quiz.reverse).slice(-5)
      const difficult = attempts.length === 5 && attempts.filter((a) => !a.good).length >= 3
      body += `<div role="status" class="study-result">
        ${result === null ? '' : `<h3>${result ? 'Acertou!' : 'Vamos relembrar'}</h3>`}
        ${!result && given ? `<p>Sua resposta foi “${esc(given)}”.</p>` : ''}
        <b>${esc(e.term)} · ${esc(e.translation)}</b><p>${esc(e.meaning)}</p><p class="muted">${esc(e.pt)}</p>
        ${note ? `<small>Sua nota · ${esc(note)}</small>` : ''}
        ${difficult ? '<p class="study-hint">Esta palavra tem sido difícil. No vocabulário, experimente trocar o exemplo, fazer uma anotação ou pausar o treino.</p>' : ''}</div>`
      if (result !== null)
        return (
          body +
          button(
            'advance',
            session.length === (free ? 6 : 20) ? 'Ver resultado' : 'Continuar',
            'primary full',
          )
        )
      return (
        body +
        `<p class="muted">Só marque “Lembrei” se conseguiu responder antes de revelar.</p><div class="study-buttons">${button('again', 'Esqueci', 'outline', 'x')}${button('good', 'Lembrei', 'primary', 'ok')}</div>`
      )
    }
    if (mode === 'flip' || (mode !== 'write' && options.length < 2))
      return body + button('flip', 'Revelar resposta', 'primary full')
    if (mode === 'write')
      body += `<form id="study-write"><input class="study-search" placeholder="Digite o trecho original" aria-label="Resposta em inglês" maxlength="200" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" required><button class="primary full tall">Conferir</button></form>`
    else
      body += `<div class="study-answers">${options.map((opt, j) => button('pick:' + j, `<span>${'ABCD'[j]}</span>${esc(opt)}`)).join('')}</div>`
    return body + button('skip', 'Não sei', 'quiet tall')
  }
  function review() {
    clearTimeout(timer)
    const agenda = schedule(s),
      limit = free ? 6 : 20
    const preferred = free ? practiceMode : s.mode
    const selected =
      !s.production && ['write', 'gap'].includes(preferred) ? 'mix' : preferred || 'mix'
    const next = agenda.ready.find(
      (q) =>
        selected === 'mix' ||
        selected === 'flip' ||
        (selected === 'choice' ? !q.reverse : q.reverse),
    )
    if (!quiz && session.length < limit && (free || next)) quiz = createTask(next, selected)
    const n = session.length,
      score = session.filter((a) => a.good).length
    const first = session.filter(
      (a, i) => session.findIndex((b) => b.senseId === a.senseId && b.reverse === a.reverse) === i,
    )
    let body = ''
    if (quiz) body = exercise()
    else {
      const count = agenda.ready.length
      const title = free
        ? 'Treino concluído'
        : n
          ? 'Resumo da sessão'
          : count
            ? 'Outros formatos disponíveis'
            : s.cards.length
              ? 'Treino em dia'
              : 'Experimente o treino'
      body = `<h2>${title}</h2>`
      if (n)
        body += `<p>${score} de ${n} acertos</p>${free ? '' : `<p class="muted">${first.length} cartões distintos · ${first.filter((a) => a.good).length} acertos na primeira tentativa</p>`}`
      if (count && !free) {
        body += `<p>${count} ${count === 1 ? 'cartão disponível' : 'cartões disponíveis'}. ${!next && ['gap', 'write'].includes(selected) ? 'A produção é liberada no dia seguinte a dois acertos em dias distintos. Experimente o treino livre para praticar agora.' : ''}</p>`
        body += button('more', next ? 'Continuar revisão' : 'Revisar no modo misto', 'primary full')
      } else if (!free && Number.isFinite(agenda.next))
        body += `<p>Próxima revisão em ${reviewAt(agenda.next)}.</p>`
      if (!free && !n)
        body += `<p class="muted">${s.cards.some((c) => !c.paused) ? 'Pratique sem alterar a agenda.' : 'Marque uma palavra no leitor ou pratique com exemplos da biblioteca.'}</p>`
      if (free || pool.length || s.cards.some((c) => !c.paused))
        body += button(
          'practice',
          free ? 'Praticar novamente' : 'Treino livre · 6 exercícios',
          (count ? 'outline' : 'primary') + ' full tall',
          'cards',
        )
      body += button('read', 'Voltar à leitura', 'full tall', 'book')
      if (!free && !count && Number.isFinite(agenda.next))
        timer = setTimeout(review, Math.min(2147483647, agenda.next - Date.now() + 100))
    }
    wrap.innerHTML =
      top(
        'Revisão',
        `<small>${free ? 'Livre · ' + Math.min(6, n + (quiz?.result === null ? 1 : 0)) + '/6' : n + ' respostas · ' + score + ' acertos'}</small>`,
      ) +
      modes(selected, quiz?.revealed) +
      `<section class="panel study-quiz">${body}</section><div class="study-foot">
      ${free ? button('leave', 'Sair do treino livre') : quiz && !quiz.revealed ? button('practice', 'Treino livre · 6 exercícios') : ''}
      <small class="study-inline">${free ? 'Este treino não altera datas nem estatísticas.' : 'FSRS · ' + agenda.ready.length + ' disponíveis agora'}</small></div>`
  }

  async function respond(value, manual = false) {
    if (!quiz || quiz.result !== null) return
    const good = manual ? value : normalized(value) === normalized(quiz.answer)
    const target = quiz
    const old = { ...quiz }
    target.revealed = true
    target.result = good
    if (!manual) target.given = value
    if (free) session.push({ good })
    else {
      const c = getCard(s, target.senseId)
      const before = { ...c },
        length = s.events.length
      try {
        const event = evaluate(s, target, good)
        await save()
        session.push(event)
      } catch (error) {
        Object.assign(c, before)
        if (s.events[length]?.id === target.id) s.events.splice(length, 1)
        Object.assign(target, old)
        throw error
      }
    }
    if (disposed) return
    review()
    wrap.querySelector('[role=status].study-result')?.scrollIntoView({ block: 'nearest' })
    wrap.querySelector('[data-study=advance]')?.focus({ preventScroll: true })
  }
  function reset() {
    quiz = null
    session = []
    free = null
  }
  async function perform(action, payload) {
    const [name, arg] = action.split(':'),
      index = Number(arg),
      c = s.cards[index]
    const dialog = wrap.querySelector('dialog')
    if (['lib', 'read', 'review', 'vocab'].includes(name)) return go(name)
    switch (name) {
      case 'open':
        return detail(index)
      case 'close':
        return dialog.close()
      case 'remove':
        return detail(index, true)
      case 'jump': {
        const { bookId, sentenceId, id: annotationId } = current(c)
        dialog.close()
        return go('read', { bookId, sentenceId, annotationId })
      }
      case 'note':
      case 'primary':
      case 'pause':
      case 'delete': {
        const old = { ...c },
          oldEvents = s.events
        if (name === 'note') c.note = payload.trim()
        if (name === 'primary') c.primary = Number(payload)
        if (name === 'pause') c.paused = !c.paused
        if (name === 'delete') {
          s.cards.splice(index, 1)
          s.events = s.events.filter((a) => a.senseId !== c.senseId)
        }
        try {
          await save()
        } catch (error) {
          if (name === 'delete') {
            s.cards.splice(index, 0, c)
            s.events = oldEvents
          } else Object.assign(c, old)
          throw error
        }
        if (disposed) return
        if (name === 'primary') detail(index)
        else if (dialog.open) dialog.close()
        if (name === 'note') msg('Nota salva.')
        return list()
      }
      case 'mode':
        if (quiz?.revealed) return
        quiz = null
        if (free) practiceMode = arg
        else {
          s.mode = arg
          await save()
        }
        break
      case 'practice':
        if (!free) practiceMode = s.mode
        reset()
        free = shuffled(s.cards.filter((c) => !c.paused).map(current))
        if (!free.length) {
          const selected = ['collapsed', 'strength', 'cheek', 'excruciating', 'ripples', 'safety']
          free = shuffled(selected.map((k) => pool.find((a) => a.senseId === k)).filter(Boolean))
          if (!free.length) free = shuffled(pool.slice())
          if (!free.length) {
            free = null
            return
          }
        }
        break
      case 'leave':
        reset()
        break
      case 'more': {
        const previous = session.length
        reset()
        if (previous < 20) {
          s.mode = 'mix'
          await save()
        }
        break
      }
      case 'flip':
        quiz.revealed = true
        break
      case 'again':
      case 'good':
        if (quiz.revealed) return respond(name === 'good', true)
        return
      case 'skip':
        return respond('')
      case 'write':
        if (payload.trim()) return respond(payload)
        return
      case 'pick':
        return respond(quiz.options[index])
      case 'advance':
        quiz = null
        break
    }
    if (!disposed) {
      review()
      if (name === 'advance' || name === 'practice' || name === 'more')
        wrap.scrollIntoView({ block: 'start' })
    }
  }
  async function run(...args) {
    if (busy || disposed) return
    busy = true
    try {
      await perform(...args)
    } catch (error) {
      msg(error.message || 'Não foi possível salvar. Tente novamente.')
    } finally {
      busy = false
    }
  }
  wrap.addEventListener('input', (event) => {
    if (event.target.id === 'study-search') {
      search = event.target.value
      list()
    }
  })
  wrap.addEventListener('change', (event) => {
    const select = event.target
    if (select.hasAttribute('data-primary')) run('primary:' + select.dataset.primary, select.value)
  })
  wrap.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-study]')
    if (trigger) run(trigger.dataset.study)
  })
  wrap.addEventListener('submit', (event) => {
    event.preventDefault()
    const form = event.target
    if (form.id === 'study-write') run('write', form.querySelector('input').value)
    else run('note:' + form.dataset.note, form.querySelector('textarea').value)
  })
  if (page === 'review') review()
  if (page === 'vocab') vocab()
  if (page === 'stats') stats()
  return () => {
    disposed = true
    clearTimeout(timer)
  }
}
