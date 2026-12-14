import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'
function extract(apk) {
  const dir = mkdtempSync(resolve('.lume/android/check-'))
  execFileSync('jar', ['xf', resolve(apk), 'assets'], { cwd: dir })
  return join(dir, 'assets')
}
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const latest = extract(`Lume-${version}.apk`)
let assets = process.argv[2] ? extract(process.argv[2]) : latest
const library = JSON.parse(readFileSync(join(latest, 'library.json'), 'utf8'))
const re = library.find((b) => b.folder === 'Re:Zero')
assert.equal(re.sentences.length, 50)
const phrases = re.revision === 1 ? 21 : 29
assert.equal(re.sentences.flatMap((s) => s.annotations).length, 559 + phrases)
assert.equal(re.author, 'Tappei Nagatsuki')
assert.equal(re.translator, 'SNUserTL')
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 840 } })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url())
    if (u.host !== 'appassets.androidplatform.net' || u.pathname.startsWith('/updates/'))
      return route.abort()
    assert.match(u.pathname, /^\/[\w.-]+$/)
    return route.fulfill({ path: join(assets, u.pathname.slice(1)) })
  })
  await page.addInitScript(() => {
    window.LumeAndroid = {
      say: (id, t) => {
        window.term = t
        window.lumeSpoken(id, false)
      },
      silence: () => {},
      saveBackup: (name, t) => {
        window.backup = JSON.parse(t)
      },
    }
  })
  await page.goto('https://appassets.androidplatform.net/index.html')
  await page.locator('article').waitFor()
  async function openBook(book) {
    await page.locator('[data-shell=lib]').first().click()
    await page.locator('input.search').fill(book.title)
    await page.locator('button.book-entry').filter({ hasText: book.title }).click()
    await page.locator('article').waitFor()
  }
  await openBook(re)
  const credits = await page.locator('details.source').textContent()
  assert.ok(credits.includes(re.author) && credits.includes(re.translator))
  assert.equal(await page.locator('article p').count(), 50)
  assert.equal(await page.locator('article .word').count(), 559)
  await page.getByText('collapsed', { exact: true }).first().click()
  await page.locator('[data-speech=word]').click()
  assert.equal(await page.evaluate(() => window.term), 'had collapsed')
  await page.locator('[data-read=add]').click()
  await page.locator('[data-read=undo]').waitFor()
  await page.locator('button[data-read=close]').click()
  await page.reload()
  await page.locator('.trained').first().waitFor()
  await page.locator('[data-shell=review]').first().click()
  for (const action of ['mode:flip', 'flip', 'good', 'advance'])
    await page.locator('[data-study="' + action + '"]').click()
  async function backup() {
    await page.locator('[data-shell=settings]').first().click()
    await page.locator('[data-shell=backup]').click()
    await page.locator('[data-shell=export]').click()
    await page.waitForFunction(() => window.backup?.state.cards.length === 1)
    return page.evaluate(() => window.backup.state)
  }
  const before = await backup()
  assert.equal(before.events.length, 1)
  assets = latest
  await page.reload()
  await page.locator('[data-shell=settings]').first().waitFor()
  const after = await backup()
  assert.deepEqual(after.cards, before.cards)
  assert.deepEqual(after.events, before.events)
  await page.locator('[data-shell=dismiss]').click()
  for (const book of library) {
    await openBook(book)
    assert.equal(await page.locator('article p').count(), book.sentences.length)
    console.log(book.title, book.sentences.length)
  }
  assert.deepEqual(errors, [])
  console.log(
    `APK offline OK: Re:Zero, 50 frases, 559 palavras, ${phrases} expressões, treino persistido, interfaces de voz e cópia simuladas.`,
  )
} finally {
  await browser.close()
}
