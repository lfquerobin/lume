import { execFileSync } from 'node:child_process'
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  cpSync,
  readdirSync,
  copyFileSync,
} from 'node:fs'
import { resolve, join } from 'node:path'
import { randomBytes, createHash } from 'node:crypto'
import { validateBook } from '../src/catalog.js'
import { build } from 'vite'

const sdk = process.env.ANDROID_HOME
if (!sdk) throw Error('Configure ANDROID_HOME.')
const win = process.platform === 'win32'
const tools = join(sdk, 'build-tools', '36.0.0')
const platform = join(sdk, 'platforms', 'android-36', 'android.jar')
const exe = (name) => join(tools, name + (win ? '.exe' : ''))
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: 'inherit' })
const java = (...args) => run('java', ...args)
const dir = resolve('.lume/android', Date.now().toString())
const assets = join(dir, 'www'),
  res = join(dir, 'res'),
  dex = join(dir, 'dex'),
  classes = join(dir, 'classes')
for (const path of [assets, res, dex, classes, join(res, 'drawable-nodpi')])
  mkdirSync(path, { recursive: true })
const books = []
for (const path of readdirSync('content', { recursive: true }).sort()) {
  if (!path.endsWith('.json')) continue
  const book = JSON.parse(readFileSync(join('content', path), 'utf8').replace(/^\uFEFF/, ''))
  validateBook(book)
  if (books.some((b) => b.id === book.id)) throw Error('ID repetido')
  books.push(book)
}
if (!books.length) throw Error('Catálogo vazio')
console.log(
  'Materiais incorporados ao APK privado:',
  books.map((b) => b.title),
)
writeFileSync(join(assets, 'library.json'), JSON.stringify(books))
await build({
  mode: 'android',
  base: './',
  build: { assetsDir: '', outDir: join(dir, 'build'), copyPublicDir: false, target: 'chrome100' },
})
cpSync(join(dir, 'build'), assets, { recursive: true })
for (const file of ['icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'])
  copyFileSync(join('public', file), join(assets, file))
copyFileSync('public/icon-512.png', join(res, 'drawable-nodpi', 'lume.png'))
const html = join(assets, 'index.html')
writeFileSync(
  html,
  readFileSync(html, 'utf8').replace(
    '<head>',
    "<head><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'\">",
  ),
)
const resources = join(dir, 'resources.zip'),
  unsigned = join(dir, 'unsigned.apk'),
  aligned = join(dir, 'aligned.apk')
run(exe('aapt2'), 'compile', '--dir', res, '-o', resources)
run(
  exe('aapt2'),
  'link',
  '--manifest',
  'android/AndroidManifest.xml',
  '-I',
  platform,
  '-A',
  assets,
  '-o',
  unsigned,
  resources,
)
run(
  'javac',
  '-encoding',
  'UTF-8',
  '--release',
  '8',
  '-classpath',
  platform,
  '-d',
  classes,
  'android/MainActivity.java',
)
const files = readdirSync(classes, { recursive: true })
  .filter((f) => f.endsWith('.class'))
  .map((f) => join(classes, f))
java(
  '-cp',
  join(tools, 'lib', 'd8.jar'),
  'com.android.tools.r8.D8',
  '--release',
  '--min-api',
  '26',
  '--lib',
  platform,
  '--output',
  dex,
  ...files,
)
run('jar', 'uf', unsigned, '-C', dex, 'classes.dex')
run(exe('zipalign'), '-f', '4', unsigned, aligned)
const signing = join(process.env.USERPROFILE || process.env.HOME, '.android', 'lume-signing')
const ks = join(signing, 'lume.p12'),
  pw = join(signing, 'password')
if (!existsSync(ks)) {
  mkdirSync(signing, { recursive: true, mode: 0o700 })
  if (!existsSync(pw))
    writeFileSync(pw, randomBytes(36).toString('hex'), { flag: 'wx', mode: 0o600 })
  run(
    'keytool',
    '-genkeypair',
    '-keystore',
    ks,
    '-storetype',
    'PKCS12',
    '-storepass:file',
    pw,
    '-alias',
    'lume',
    '-keyalg',
    'RSA',
    '-keysize',
    '3072',
    '-validity',
    '12000',
    '-dname',
    'CN=Lume Android',
  )
}
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
if (!readFileSync('android/AndroidManifest.xml', 'utf8').includes(`android:versionName="${version}"`))
  throw Error('Versão do manifesto diferente da versão do pacote')
const out = resolve(`Lume-${version}.apk`)
const signer = (...args) => java('-jar', join(tools, 'lib', 'apksigner.jar'), ...args)
signer(
  'sign',
  '--ks',
  ks,
  '--ks-pass',
  'file:' + pw,
  '--ks-key-alias',
  'lume',
  '--v4-signing-enabled',
  'false',
  '--out',
  out,
  aligned,
)
signer('verify', '--verbose', '--print-certs', out)
run(exe('zipalign'), '-c', '4', out)
const entries = execFileSync('jar', ['tf', out], { encoding: 'utf8' }).split(/\r?\n/)
if (
  entries.some((p) => p.includes('\\')) ||
  !entries.includes('assets/library.json') ||
  !['js', 'css'].every((ext) =>
    entries.some((p) => p.startsWith('assets/index-') && p.endsWith('.' + ext)),
  )
)
  throw Error('Caminhos inválidos no APK')
console.log(out, createHash('sha256').update(readFileSync(out)).digest('hex'))
