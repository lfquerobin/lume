import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('os dois botões de download apontam para o APK da última versão registrada', () => {
  const release = read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+)\b/m)
  assert.ok(release, 'Falta a versão publicada no histórico')
  const version = release[1]
  const file = `Lume-${version}.apk`
  const url = `https://github.com/lfquerobin/lume/releases/download/v${version}/${file}`
  for (const path of ['README.md', 'android/README.md']) {
    const button = read(path).match(/\[Baixar ([^\]]+)\]\(([^)]+)\)/)
    assert.ok(button, `Falta o botão de download em ${path}`)
    assert.equal(button[1], path === 'README.md' ? `APK ${version} para Android` : file, path)
    assert.equal(button[2], url, path)
  }
})
