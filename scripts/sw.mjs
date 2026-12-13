import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sha } from '../src/catalog.js'

// O catálogo fica no IndexedDB e tem versão própria. O SW armazena
// exclusivamente a interface estática da compilação atual.
const files = {}
for (const file of (await readdir('dist', { recursive: true, withFileTypes: true })).filter((f) =>
  f.isFile(),
)) {
  const path = join(file.parentPath, file.name).replaceAll('\\', '/').slice('dist/'.length)
  if (path.startsWith('catalog/') || path === 'sw.js') continue
  files[path] = await sha(await readFile(join('dist', path)))
}
if (!files['index.html']) throw new Error('Build incompleto: index.html ausente.')

function offlineShell(assets, version) {
  const scope = self.registration.scope
  const key = 'lume:shell:' + scope + '::'
  const cacheName = key + version
  const urls = new Map(Object.entries(assets).map(([path, digest]) => [new URL(path, scope).href, digest]))
  const index = new URL('index.html', scope).href
  async function install() {
    // Não expor um conjunto parcial se o deploy mudou durante a instalação.
    const entries = await Promise.all(
      [...urls].map(async ([url, expected]) => {
        const response = await fetch(url, { cache: 'reload' })
        if (!response.ok) throw new Error('Não foi possível baixar ' + url)
        const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer())
        const hex = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
        if (hex !== expected) throw new Error('Versão divergente de ' + url)
        return [url, response]
      }),
    )
    const cache = await caches.open(cacheName)
    await Promise.all(entries.map(([url, response]) => cache.put(url, response)))
  }
  // Sem skipWaiting. Uma aba aberta continua usando a versão anterior.
  self.addEventListener('install', (event) => event.waitUntil(install()))
  self.addEventListener('activate', (event) =>
    event.waitUntil(
      (async () => {
        const obsolete = (await caches.keys()).filter((name) => name.startsWith(key) && name !== cacheName)
        await Promise.all(obsolete.map((name) => caches.delete(name)))
        await self.clients.claim()
      })(),
    ),
  )
  self.addEventListener('fetch', (event) => {
    const req = event.request
    if (req.method !== 'GET' || !req.url.startsWith(scope)) return
    const url = new URL(req.url)
    url.search = ''
    url.hash = ''
    const resource = url.href === scope ? index : url.href
    if (!urls.has(resource)) return
    event.respondWith(
      caches.open(cacheName).then(async (cache) => (await cache.match(resource)) || fetch(req)),
    )
  })
}
const payload = JSON.stringify(files)
const version = await sha(Buffer.from(offlineShell.toString() + payload))
await writeFile('dist/sw.js', '(' + offlineShell.toString() + ')(' + payload + ',"' + version + '");\n')
console.log('Lume · Interface offline · ' + Object.keys(files).length + ' arquivo(s)')
