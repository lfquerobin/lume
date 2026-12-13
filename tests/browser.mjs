import { chromium } from '@playwright/test'
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
const url = process.env.LUME_URL || 'http://127.0.0.1:4174/'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
})
await mkdir('test-results', { recursive: true })
const errors = []
try {
  for (const width of [390, 1280, 320]) {
    const ctx = await browser.newContext({
      viewport: { width, height: 880 },
      acceptDownloads: true,
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(4500)
    p.on('pageerror', (e) => {
      console.error(e)
      errors.push(e)
    })
    const cmd = (a) =>
      p
        .locator('[data-shell="' + a + '"]')
        .first()
        .click()
    const study = (a) =>
      p
        .locator('[data-study="' + a + '"]')
        .first()
        .click()
    const read = (a) =>
      p
        .locator('button[data-read="' + a + '"]')
        .first()
        .click()
    const snap = async (name) => {
      await p.screenshot({ path: 'test-results/' + name + width + '.png' })
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    }
    await p.goto(url)
    await p.locator('article').waitFor()
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await snap('leitor')
    await ctx.setOffline(true)
    await p.reload()
    await p.locator('article').waitFor()
    const local = await p.locator('article').getByText('collapsed', { exact: true }).count()
    await p.locator('[data-tr="1"]').click()
    await read('both')
    if (local) await p.locator('article').getByText('collapsed', { exact: true }).first().click()
    else await p.locator('article .word').first().click()
    await snap('consulta')
    await read('add')
    await read('undo')
    await read('add')
    await read('close')
    await cmd('review')
    await snap('treino')
    await study('mode:flip')
    await study('flip')
    await study('good')
    await study('advance')
    await study('mode:mix')
    await study('practice')
    await study('pick:0')
    await study('advance')
    await study('mode:write')
    assert.equal(await p.locator('[data-speech]').count(), 0)
    await p.locator('#study-write input').fill('teste')
    await p.locator('#study-write input').press('Enter')
    await study('advance')
    await cmd('stats')
    await snap('stats')
    await cmd('vocab')
    await study('open:0')
    await snap('detalhe')
    await study('close')
    await cmd('settings')
    await cmd('toggle')
    await cmd('backup')
    const dl = p.waitForEvent('download')
    await cmd('export')
    const data = await readFile(await (await dl).path())
    const saved = JSON.parse(data).state
    assert.equal(saved.events.length, 1)
    assert.equal(saved.cards.length, 1)
    await cmd('dismiss')
    await study('pause:0')
    await cmd('settings')
    await cmd('backup')
    await p.locator('[data-shell="import"]').waitFor()
    await p
      .locator('#upload')
      .setInputFiles({ name: 'erro.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
    await p.getByText(/Cópia inválida/).waitFor()
    await p
      .locator('#upload')
      .setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: data })
    await Promise.all([p.waitForEvent('load'), cmd('restore')])
    await p.locator('[data-study="open:0"]').waitFor()
    assert.equal(await p.locator('[data-study="pause:0"]').innerText(), 'Pausar')
    await cmd('lib')
    await snap('pasta')
    await cmd('read')
    await p.locator('article .trained').first().waitFor()
    await cmd('settings')
    await cmd('personal')
    const custom = JSON.parse(await readFile('content/Contos/paper-boat.json', 'utf-8'))
    custom.id = 'test-import'
    custom.title = 'Another Journey'
    const file = p.waitForEvent('filechooser')
    await cmd('importBook')
    await (
      await file
    ).setFiles({
      name: 'conto.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(custom)),
    })
    await cmd('storeBook')
    await p.getByRole('heading', { name: custom.title }).waitFor()
    await p.reload()
    await p.getByRole('heading', { name: custom.title }).waitFor()
    await ctx.setOffline(false)
    await ctx.close()
    console.log(width + 'px OK, offline, treino, vocabulário, progresso, backup')
  }
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
