import {chromium} from '@playwright/test'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(resolve('.lume/android/check-'))
execFileSync('jar',['xf',resolve('Lume-1.0.0.apk'),'assets'],{cwd:dir})
const assets=join(dir,'assets')
const library=JSON.parse(readFileSync(join(assets,'library.json'),'utf8'))
const re=library.find(b=>b.folder==='Re:Zero')
assert.equal(re.sentences.length,50)
assert.equal(re.sentences.flatMap(s=>s.annotations).length,580)
assert.equal(re.author,'Tappei Nagatsuki')
assert.equal(re.translator,'SNUserTL')
const browser=await chromium.launch({channel:'msedge'})
try{
const page=await browser.newPage({viewport:{width:390,height:840}})
page.setDefaultTimeout(4000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.route('**/*',route=>{
 const u=new URL(route.request().url())
 if(u.host!=='appassets.androidplatform.net'||u.pathname.startsWith('/updates/'))return route.abort()
 assert.match(u.pathname,/^\/[\w.-]+$/)
 return route.fulfill({path:join(assets,u.pathname.slice(1))})
})
await page.addInitScript(()=>{
 window.LumeAndroid={say:(id,t)=>{window.term=t;window.lumeSpoken(id,false)},silence:()=>{},saveBackup:(name,t)=>{window.backup=JSON.parse(t)}}
})
await page.goto('https://appassets.androidplatform.net/index.html')
await page.locator('article').waitFor()
const credits=await page.locator('details.source').textContent()
assert.ok(credits.includes(re.author)&&credits.includes(re.translator))
assert.equal(await page.locator('article p').count(),50)
assert.equal(await page.locator('article .word').count(),559)
await page.getByText('collapsed',{exact:true}).first().click()
await page.locator('[data-speech=word]').click()
assert.equal(await page.evaluate(()=>window.term),'had collapsed')
await page.locator('[data-read=add]').click()
await page.locator('[data-read=undo]').waitFor()
await page.locator('button[data-read=close]').click()
await page.reload()
await page.locator('.trained').first().waitFor()
await page.locator('[data-shell=settings]').click()
await page.locator('[data-shell=backup]').click()
await page.locator('[data-shell=export]').click()
await page.waitForFunction(()=>window.backup?.state.cards.length===1)
assert.deepEqual(errors,[])
console.log('APK offline OK: Re:Zero, 50 frases, 559 palavras, 21 expressões, treino persistido, interfaces de voz e cópia simuladas.')
}finally{await browser.close()}
