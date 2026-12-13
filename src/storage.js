import { openDB } from 'idb'

export const defaults = () => ({
  size: 22,
  dark: false,
  both: false,
  current: '',
  reading: {},
  cards: [],
  events: [],
  production: true,
  limit: 10,
  mode: 'mix',
})
const copy = (x) => JSON.parse(JSON.stringify(x))
export class Conflict extends Error {}
export async function profile(dbName = 'lume-profile-v1') {
  const db = await openDB(dbName, 1, { upgrade: (db) => db.createObjectStore('user') })
  const initial = await db.get('user', 'live')
  let version = initial?.version || 0,
    queue = Promise.resolve()
  function write(snapshot, restore = false) {
    const state = copy(snapshot)
    const job = queue.then(async () => {
      const tx = db.transaction('user', 'readwrite')
      const live = await tx.store.get('live')
      if ((live?.version || 0) !== version)
        throw new Conflict('O progresso mudou em outra janela. Recarregue o app.')
      if (restore) await tx.store.put(live?.state ?? defaults(), 'recovery')
      await tx.store.put({ state, version: version + 1 }, 'live')
      await tx.done
      return ++version
    })
    queue = job.catch(() => {})
    return job
  }
  return {
    state: initial?.state || defaults(),
    write,
    recovery: () => db.get('user', 'recovery'),
    lastBackup: () => db.get('user', 'backup'),
    remember: (info) => db.put('user', info, 'backup'),
    close: () => db.close(),
    flush: async () => {
      await queue
      return version
    },
  }
}
export async function sha(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, '0')).join('')
}
export async function pack(state, books) {
  const data = {
    format: 'lume',
    version: 1,
    created: new Date().toISOString(),
    catalog: books.map(({ id, revision }) => [id, revision]),
    state: copy(state),
  }
  const checksum = await sha(JSON.stringify(data))
  return JSON.stringify({ ...data, checksum })
}
export async function unpack(text, validateStudy) {
  const { checksum, ...data } = JSON.parse(text, (key, value) => {
    if (['__proto__', 'prototype', 'constructor'].includes(key)) throw Error('Chave inválida')
    return value
  })
  if (
    data.format !== 'lume' ||
    data.version !== 1 ||
    !Number.isFinite(Date.parse(data.created)) ||
    checksum !== (await sha(JSON.stringify(data)))
  )
    throw Error('Formato ou integridade inválidos')
  const s = data.state
  if (
    !Number.isInteger(s.size) ||
    s.size < 16 ||
    s.size > 32 ||
    !Number.isInteger(s.limit) ||
    s.limit < 0 ||
    s.limit > 100 ||
    typeof s.current !== 'string' ||
    ![s.dark, s.both, s.production].every((v) => typeof v === 'boolean') ||
    !s.reading ||
    Array.isArray(s.reading) ||
    typeof s.reading !== 'object' ||
    !Object.values(s.reading).every(
      (p) =>
        p &&
        typeof p.sentenceId === 'string' &&
        Number.isFinite(p.percent) &&
        p.percent >= 0 &&
        p.percent <= 100,
    ) ||
    !validateStudy(s)
  )
    throw Error('Dados de estudo inválidos')
  return data
}
