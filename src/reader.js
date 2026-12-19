import { cardForExample, hasSource } from './senses.js'

function landscape() {
  let seed = 291192,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    p = (d, c) => `<path fill="${c}" d="${d}"/>`,
    art = `<svg aria-hidden="true" viewBox="0 0 1120 240" preserveAspectRatio="xMaxYMid slice"><defs><radialGradient id="sky" cx=".77" cy=".72" r=".58"><stop stop-color="#ffbca8"/><stop offset=".35" stop-color="#bd82b3"/><stop offset=".67" stop-color="#735595"/><stop offset="1" stop-color="#332751"/></radialGradient><filter id="grain"><feTurbulence baseFrequency=".56" numOctaves="3" stitchTiles="stitch"/></filter></defs><path fill="url(#sky)" d="M0 0h1120v240H0z"/>`
  for (let i = 0; i < 125; i++)
    art += `<circle fill="#ffebd7" cx="${r() * 1120}" cy="${r() * 155}" r="${r() * 0.94}"/>`
  art += `<circle fill="#ffdbbc" opacity=".17" cx="811" cy="97" r="74"/><circle fill="#ffe5c7" cx="811" cy="97" r="63"/>`
  for (let i = 0; i < 26; i++) {
    let x = 500 + r() * 640,
      y = 55 + r() * 103
    art += `<g opacity=".35" transform="translate(${x} ${y}) scale(${r() + 0.3} ${r() + 0.2})">${p('M-120 0l75 -4 23 -7 54 3 9 4 96 3 -90 2 -41 3z', i % 3 ? '#ffc6b6' : '#976897')}</g>`
  }
  function ridge(xs, c) {
    let d = 'M0 250'
    for (let i = 1; i < xs.length; i++) {
      let [a, b] = xs[i - 1],
        [x, y] = xs[i]
      for (let j = a; j < x; j += 3)
        d += `L${j} ${Math.round(b + ((y - b) * (j - a)) / (x - a) + r() * 5)}`
    }
    art += p(d + 'L1120 250z', c)
  }
  ridge(
    [
      [0, 90],
      [500, 160],
      [642, 95],
      [690, 139],
      [726, 125],
      [800, 175],
      [900, 146],
      [963, 176],
      [1088, 95],
      [1125, 123],
    ],
    '#926591',
  )
  ridge(
    [
      [0, 80],
      [431, 119],
      [552, 83],
      [677, 160],
      [719, 152],
      [815, 195],
      [925, 157],
      [1060, 105],
      [1124, 132],
    ],
    '#604b80',
  )
  function tower(x, y, w, h, c) {
    art +=
      `<g transform="translate(${x} ${y})">` +
      p(
        `M0 235V0l-3 -2L${w / 2 - 2} ${-h * 0.86}l2 ${-h * 0.42} 2 ${h * 0.42}L${w + 3} -2l-3 2V235z`,
        c,
      ) +
      p(`M0 0l${w / 2} -${h}v${h - 2}z`, '#846088')
    for (let j = 6; j < 46; j += 10)
      for (let k = 3; k < w - 2; k += 6)
        if (r() > 0.4) art += `<rect x="${k}" y="${j}" width="2" height="5" fill="#ffc69a"/>`
    art += '</g>'
  }
  for (let t of [
    [851, 143, 14, 25],
    [874, 117, 15, 36],
    [924, 106, 19, 32],
    [942, 132, 17, 41],
    [902, 81, 21, 53],
    [888, 106, 21, 35],
    [913, 133, 19, 37],
    [863, 146, 18, 32],
    [894, 140, 26, 38],
    [959, 151, 13, 27],
  ])
    tower(...t, '#372954')
  ridge(
    [
      [0, 115],
      [530, 180],
      [645, 153],
      [744, 217],
      [787, 206],
      [852, 169],
      [903, 154],
      [969, 163],
      [1080, 122],
      [1125, 77],
    ],
    '#35294f',
  )
  function pine(x, y, h, c) {
    let d = `M${x} ${y - h}`
    for (let sign of [1, -1]) {
      for (let i = 1; i <= 9; i++) {
        let a = sign == 1 ? i : 10 - i
        d += `L${x + (sign * h * a) / 59} ${y - h + (a * h) / 10}l${(-sign * h * a) / 110} -2`
      }
      if (sign === 1) d += `L${x} ${y}`
    }
    art += p(d + 'z', c)
  }
  for (let i = 0; i < 160; i++) {
    let x = 375 + r() * 749,
      y = 245 - Math.abs(x - 805) * 0.28
    pine(x, y, (r() * 0.17 + 0.035) * Math.abs(x - 805), '#241c3d')
  }
  ridge(
    [
      [0, 65],
      [400, 109],
      [644, 206],
      [730, 241],
      [935, 231],
      [1104, 141],
      [1124, 113],
    ],
    '#211935',
  )
  for (let x of [486, 543, 580, 1020, 1050, 1094, 1120]) pine(x, 218, 66 + r() * 126, '#201934')
  for (let [x, y, s] of [
    [714, 84, 1],
    [733, 72, 0.7],
    [749, 93, 0.6],
    [980, 62, 0.8],
    [996, 51, 0.55],
  ])
    art += `<g transform="translate(${x} ${y}) scale(${s})">${p('M-10 -4Q-3 -4 0 0Q3 -6 11 -6Q5 -4 0 3Z', '#352948')}</g>`
  return art + '<rect width="1120" height="240" filter="url(#grain)" opacity=".09"/></svg>'
}

const art = landscape()
function hero(book, { icon, esc }) {
  const total = book.sentences.reduce(
    (n, item) => n + item.annotations.filter((a) => !/\s/.test(a.term)).length,
    0,
  )
  const parts = book.title.trim().split(/\s+/)
  const split = Math.ceil(parts.length / 2)
  const title =
    parts.length > 3 && book.title.length > 20
      ? esc(parts.slice(0, split).join(' ')) + '<br>' + esc(parts.slice(split).join(' '))
      : esc(book.title)
  const label = [book.folder, book.arc, book.chapter].filter(Boolean).join(' · ')
  return `<section class="hero">${art}<div>
    <div class="eyebrow">${esc(label)}</div>
    <h1 lang="en">${title}</h1>
    <div class="row">${icon('clock')} ${book.format === 'subtitles' ? `${book.sentences.length} trechos de legenda` : `${Math.max(1, Math.ceil(total / 150))} min de leitura &nbsp; · &nbsp; ${total} palavras`}</div>
  </div></section>`
}

function emptyCatalog(ctx) {
  ctx.root.innerHTML = `<div class="narrow panel"><h1>Biblioteca</h1>
    <p>Conecte-se para baixar o primeiro texto. Depois você poderá estudar offline.</p>
    <small data-status>${ctx.esc(ctx.status())}</small>
    <button data-sync class="primary full tall">Verificar agora</button></div>`
}
function renderLibrary(ctx) {
  const { root, state, books, go, params, icon, esc } = ctx
  if (!books.length) return emptyCatalog(ctx)
  const current = books.find((b) => b.id === state.current) || books[0]
  const progress = state.reading[current.id]
  const folderNames = [...new Set(books.map((b) => b.folder))]
  const pct = progress?.done ? 100 : progress?.percent || 0
  root.innerHTML = `<div class="narrow">
    <h1>Biblioteca</h1>
    <div class="panel library">${hero(current, ctx)}
      <div class="libbody">
        <div class="spread wrap">
          <span>${progress?.done ? 'Concluído' : pct + '% lido'}</span>
          <button data-open="${books.indexOf(current)}" class="primary">${icon('book')}${progress?.done ? 'Ler de novo' : progress ? 'Continuar leitura' : 'Começar leitura'}</button>
        </div>
        <div class="bar tall"><i style="width:${Number(pct)}%"></i></div>
      </div>
    </div>
    <div class="spread wrap tall">
      <h3 style="margin:0">Pastas</h3>
      <input class="search" type="search" aria-label="Buscar texto" placeholder="Buscar texto ou pasta">
    </div>
    <div class="panel tall" data-folders></div>
    <div class="spread wrap tall">
      <small data-status>${esc(ctx.status())}</small>
      <button data-sync class="outline">Verificar agora</button>
    </div>
  </div>`
  const search = root.querySelector('input')
  const normalize = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
  function folders() {
    const q = normalize(search.value)
    root.querySelector('[data-folders]').innerHTML =
      folderNames
        .map((folder) => {
          const found = books.filter(
            (b) =>
              b.folder === folder &&
              normalize([b.title, b.arc, b.chapter, folder].join(' ')).includes(q),
          )
          if (!found.length) return ''
          return `<details class="book-folder" ${q || params?.folder === folder ? 'open' : ''}>
        <summary>${icon('folder')}${esc(folder)} <span class="between"></span><small>${found.length} texto${found.length === 1 ? '' : 's'}</small>${icon('next')}</summary>
        ${found
          .map((b) => {
            const read = state.reading[b.id]
            const status = !read
              ? 'Novo'
              : read.done
                ? 'Concluído'
                : `${Number(read.percent)}% lido`
            return `<button class="book-entry full" data-open="${books.indexOf(b)}">${icon('book')}<span class="between">
            <span lang="en">${esc(b.title)}</span>
            <small>${esc([b.arc, b.chapter, b.author].filter(Boolean).join(' · '))}</small>
          </span><small>${status}</small></button>`
          })
          .join('')}
      </details>`
        })
        .join('') || '<span class="muted">Nenhum texto encontrado.</span>'
  }
  folders()
  search.oninput = folders
  const onClick = (ev) => {
    const button = ev.target.closest('button[data-open]')
    if (!button) return
    const b = books[button.dataset.open]
    go('read', { bookId: b.id, restart: !!state.reading[b.id]?.done })
  }
  root.addEventListener('click', onClick)
  return () => root.removeEventListener('click', onClick)
}

function credits(b, esc) {
  const link = (url, title) =>
    /^https?:\/\//i.test(url || '')
      ? ` · <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${title}</a>`
      : ''
  return `<details class="source">
    <summary>Créditos e fontes</summary>
    <p>${esc(b.folder)} · ${esc(b.title)}. Autoria de ${esc(b.author)}.
    ${b.translator ? `Tradução para o inglês por ${esc(b.translator)}.` : ''}
    ${b.published ? `Publicado em ${esc(b.published.split('-').reverse().join('/'))}.` : ''}
    ${link(b.source, 'Fonte do texto')}${link(b.original, 'Obra original')}</p>
    <p>Tradução em português para estudo. Direitos reservados aos autores e tradutores.</p>
  </details>`
}
function renderReader(ctx) {
  const { root, books, state, params = {}, icon, esc, has, sound, go, save } = ctx
  if (!books.length) return emptyCatalog(ctx)
  const b = books.find((v) => v.id === (params.bookId || state.current)) || books[0]
  const subtitles = b.format === 'subtitles'
  const rows = b.sentences
  const last = state.reading[b.id] || {}
  const target = rows.findIndex((s) => s.id === (params.sentenceId || last.sentenceId))
  const fallback = Number.isInteger(last.index)
    ? Math.max(0, Math.min(rows.length - 1, last.index))
    : 0
  let index = params.restart ? 0 : target < 0 ? fallback : target
  let offset =
    params.restart || params.sentenceId || target < 0 || !Number.isFinite(last.offset)
      ? 0
      : last.offset
  let done = !!last.done
  const percent = () => (done ? 100 : Math.min(99, Math.round((100 * index) / rows.length)))
  const cleanup = new AbortController()
  const { signal } = cleanup
  const mobile = matchMedia('(max-width:800px)')
  const words = []
  const phrases = []
  const toExample = (annotation, row) => ({
    ...annotation,
    bookId: b.id,
    sentenceId: row.id,
    en: row.en,
    pt: row.pt,
  })
  const contains = (group, w) =>
    group.sentenceId === w.sentenceId && group.start <= w.start && group.end >= w.end
  const write = () => {
    state.current = b.id
    state.reading[b.id] = {
      sentenceId: rows[index].id,
      index,
      offset,
      percent: percent(),
      done,
      updatedAt: Date.now(),
    }
  }
  function paragraph(row, i) {
    let text = '',
      pos = 0
    for (const annotation of [...row.annotations].sort((a, b) => a.start - b.start)) {
      const w = toExample(annotation, row)
      if (!subtitles && /\s/.test(w.term)) {
        phrases.push(w)
        continue
      }
      text +=
        esc(row.en.slice(pos, w.start)) +
        `<button class="word" data-word="${words.length}">${esc(w.term)}</button>`
      pos = w.end
      words.push(w)
    }
    const time = subtitles
      ? `<small class="quiet">${new Date(row.startMs).toISOString().slice(11, 19)}</small> `
      : ''
    const translation = row.pt.trim()
      ? `<button class="translate" aria-label="Tradução do trecho ${i + 1}" aria-controls="tr-${i}" data-tr="${i}">${icon('lang')}</button>
      <span class="translation" id="tr-${i}">${esc(row.pt)}</span>`
      : ''
    return `<p>${time}<span lang="en">${text + esc(row.en.slice(pos))}</span> ${translation}</p>`
  }
  root.innerHTML = `<div class="row crumb">
    <button data-read="lib">Biblioteca</button>${icon('next')}
    <button data-read="folder">${esc(b.folder)}</button>${icon('next')}
    <span>${esc(b.chapter || b.title)}</span>
  </div>${hero(b, ctx)}
  <div class="grid reading">
    <div>
      <div class="tools">
        <div class="row">
          <button data-read="single">Original</button>
          <button data-read="both">${icon('lang')}Bilíngue</button>
        </div>
        <div class="row">
          <span class="quiet" data-pct></span>
          <button data-read="type" aria-label="Ajustar leitura">Aa</button>
        </div>
      </div>
      <article>${rows.map(paragraph).join('')}</article>
      <button data-read="done" class="primary full">${icon('ok')} ${done ? 'Reabrir leitura' : 'Concluir leitura'}</button>
      ${credits(b, esc)}
    </div>
    <aside aria-label="${subtitles ? 'Fala' : 'Dicionário'}" tabindex="-1"></aside>
    <div class="shade" data-read="close"></div>
  </div>`
  const el = (q) => root.querySelector(q)
  const side = el('aside')
  const paras = [...root.querySelectorAll('article p')]
  const buttons = [...root.querySelectorAll('[data-word]')]
  const single = el('[data-read="single"]'),
    both = el('[data-read="both"]')
  const groups = words.map((w) => phrases.find((p) => contains(p, w)))
  function toggleTranslation(p, visible) {
    const btn = p.querySelector('.translate')
    if (!btn) return
    p.querySelector('.translation').classList.toggle('hide', !visible)
    btn.classList.toggle('purple', visible)
    btn.setAttribute('aria-expanded', visible)
  }
  function translateAll() {
    for (const btn of [single, both]) {
      const active = btn === both ? state.both : !state.both
      btn.classList.toggle('active', active)
      btn.setAttribute('aria-pressed', active)
    }
    paras.forEach((p) => toggleTranslation(p, state.both))
  }
  function progress() {
    el('[data-pct]').textContent = percent() + '% lido'
    const bar = document.querySelector('header .bar i')
    if (bar) bar.style.width = percent() + '%'
  }
  const updateHighlights = () => {
    buttons.forEach((btn, i) =>
      btn.classList.toggle(
        'trained',
        has(words[i].senseId) || !!(groups[i] && has(groups[i].senseId)),
      ),
    )
  }
  let chosen, variants, anchor, undoable
  function consult(w, focus = false) {
    chosen = w
    const phrase = w && (phrases.includes(w) ? w : groups[words.indexOf(w)])
    variants = phrase ? [phrase, ...words.filter((u) => contains(phrase, u))] : []
    buttons.forEach((btn, i) => btn.classList.toggle('selected', !!w && contains(w, words[i])))
    side.classList.toggle('open', !!w)
    const head = `<div class="spread"><div class="row sidehead">${icon('dictionary')} ${subtitles ? 'Fala' : 'Dicionário'}</div>
      ${w ? `<button class="close quiet" data-read="close" aria-label="Fechar consulta">${icon('x')}</button>` : ''}</div><hr>`
    if (!w) {
      side.innerHTML = `<div class="panel">${head}<p class="muted">${subtitles ? 'Toque em uma fala com tradução para ouvir a pronúncia e adicionar ao treino.' : 'Toque em uma palavra para consultar seu significado, ouvir a pronúncia e adicionar ao treino.'}</p></div>`
      return
    }
    const card = cardForExample(state.cards, w)
    const saved = card && hasSource(card, w)
    const choices = variants
      .map(
        (v, i) =>
          `<button lang="en" class="chip ${w === v ? 'active' : 'outline'}" aria-pressed="${w === v}" data-variant="${i}">${esc(v.term)}</button>`,
      )
      .join('')
    side.innerHTML = `<div class="panel sheet">${head}
      <div class="row wrap">${choices}</div>
      <h2 class="meaning" lang="en">${esc(w.term)}</h2>
      ${subtitles ? sound(w.term) : `<div class="phon">${esc(w.lemma)} · ${esc(w.kind)}</div>${sound(w.term, w.en)}`}
      <h3 class="purple tall">${esc(w.translation)}</h3>
      ${subtitles ? '' : `<p class="muted">${esc(w.meaning)}</p>`}
      <button class="primary full" data-read="${saved ? 'vocab' : 'add'}">${saved ? icon('ok') + ' Em treino · Ver palavras' : icon('plus') + (card ? ' Adicionar exemplo' : ' Adicionar ao treino')}</button>
      ${undoable === w && saved ? '<button class="full quiet" data-read="undo">Desfazer inclusão</button>' : ''}
      ${
        subtitles
          ? ''
          : `<div class="context"><div class="eyebrow">No texto</div>
        <span lang="en">${esc(w.en.slice(0, w.start))}<mark>${esc(w.term)}</mark>${esc(w.en.slice(w.end))}</span>
        <div class="muted tall">${esc(w.pt)}</div>
      </div>`
      }
    </div>`
    side.scrollTop = 0
    if (focus) side.focus({ preventScroll: true })
  }
  function close() {
    consult(null)
    anchor?.focus({ preventScroll: true })
  }
  function remember() {
    const top = document.querySelector('header')?.offsetHeight + 12 || 90
    let i = 0,
      end = paras.length
    while (i + 1 < end) {
      const mid = Math.floor((i + end) / 2)
      if (paras[mid].getBoundingClientRect().top <= top) i = mid
      else end = mid
    }
    const rect = paras[i].getBoundingClientRect()
    const nextOffset = Math.max(0, Math.min(rect.height, Math.round(top - rect.top)))
    if (index === i && offset === nextOffset) return
    index = i
    offset = nextOffset
    write()
    progress()
    clearTimeout(timer)
    timer = setTimeout(flush, 300)
  }
  let timer
  function flush() {
    if (!timer) return
    clearTimeout(timer)
    timer = null
    save()
  }
  function onScroll() {
    if (!mobile.matches || !side.classList.contains('open')) remember()
  }
  root.addEventListener(
    'click',
    async (e) => {
      const btn = e.target.closest('button, .shade')
      if (!btn) return
      const { word, variant, tr, read } = btn.dataset
      if (word !== undefined) {
        anchor = btn
        consult(groups[word] || words[word], true)
      }
      if (variant !== undefined) consult(variants[variant], true)
      if (tr !== undefined)
        toggleTranslation(paras[tr], btn.getAttribute('aria-expanded') !== 'true')
      switch (read) {
        case 'type':
          ctx.settings()
          break
        case 'lib':
          go('lib')
          break
        case 'folder':
          go('lib', { folder: b.folder })
          break
        case 'vocab':
          go('vocab')
          break
        case 'both':
        case 'single':
          state.both = read === 'both'
          translateAll()
          save()
          break
        case 'done':
          done = !done
          write()
          progress()
          save()
          if (done) go('stats')
          else btn.innerHTML = icon('ok') + ' Concluir leitura'
          break
        case 'close':
          close()
          break
        case 'undo':
        case 'add': {
          const w = chosen
          btn.disabled = true
          try {
            const changed = await (read === 'add' ? ctx.add(w) : ctx.undo(w))
            if (signal.aborted) return
            undoable = read === 'add' && changed !== false ? w : null
            updateHighlights()
            if (chosen === w) consult(w, true)
          } finally {
            btn.disabled = false
          }
          break
        }
      }
    },
    { signal },
  )
  document.addEventListener(
    'keydown',
    (e) => {
      if (!chosen || document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') close()
      if (e.key === 'Tab' && mobile.matches) {
        const list = side.querySelectorAll('button')
        if (e.shiftKey && (document.activeElement === list[0] || document.activeElement === side)) {
          e.preventDefault()
          list[list.length - 1].focus()
        } else if (!e.shiftKey && document.activeElement === list[list.length - 1]) {
          e.preventDefault()
          list[0].focus()
        }
      }
    },
    { signal },
  )
  mobile.addEventListener('change', () => consult(null), { signal })
  write()
  save()
  translateAll()
  progress()
  updateHighlights()
  const selected = [...words, ...phrases].find(
    (w) => w.sentenceId === rows[index].id && w.id === params.annotationId,
  )
  const initial =
    !mobile.matches &&
    (selected ||
      phrases.find((w) => w.sentenceId === rows[index].id) ||
      words.find((w) => w.sentenceId === rows[index].id))
  consult(initial || null)
  if (selected && mobile.matches)
    buttons.forEach((btn, i) => btn.classList.toggle('selected', contains(selected, words[i])))
  if (index || offset || params.sentenceId) {
    const top = document.querySelector('header')?.offsetHeight + 12 || 90
    const rect = paras[index].getBoundingClientRect()
    window.scrollTo(0, window.scrollY + rect.top - top + Math.min(rect.height, offset))
  }
  window.addEventListener('scroll', onScroll, { passive: true, signal })
  window.addEventListener('pagehide', flush, { signal })
  document.addEventListener('visibilitychange', flush, { signal })
  return () => {
    cleanup.abort()
    flush()
  }
}
export { renderReader, renderLibrary }
