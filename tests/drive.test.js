import test from 'node:test'
import assert from 'node:assert/strict'
import { connect, disconnect, upload, list, download, connected } from '../src/drive.js'
import { sha } from '../src/storage.js'

test('Drive com respostas simuladas valida permissões, envio, checksum e restauração', async (t) => {
  const api = 'https://www.googleapis.com'
  const file = '{"backup":"Lume"}',
    digest = await sha(file)
  let fail = false,
    revoked = false
  globalThis.google = {
    accounts: {
      oauth2: {
        initTokenClient(config) {
          assert.equal(config.scope, 'https://www.googleapis.com/auth/drive.file')
          return {
            requestAccessToken: () =>
              config.callback({ access_token: 'simulado', expires_in: 3600 }),
          }
        },
        revoke() {
          revoked = true
        },
      },
    },
  }
  t.after(() => {
    delete globalThis.google
  })
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(opts.headers.Authorization, 'Bearer simulado')
    const parsed = new URL(url)
    assert.equal(parsed.origin, api)
    if (opts.method === 'PUT') {
      assert.equal(opts.body, file)
      return Response.json({ id: '1', sha256Checksum: fail ? 'invalid' : digest })
    }
    if (opts.method === 'POST') {
      const body = JSON.parse(opts.body)
      if (parsed.pathname.startsWith('/upload/')) {
        assert.deepEqual(body.parents, ['folder'])
        return new Response(null, { headers: { Location: api + '/upload/session' } })
      }
      assert.equal(body.name, 'English App Backups')
      return Response.json({ id: 'folder' })
    }
    if (parsed.searchParams.get('alt') === 'media') return new Response(file)
    return Response.json({
      files: parsed.searchParams.get('q').includes('application/json') ? [{ id: '1' }] : [],
    })
  })
  await connect()
  assert.equal(await upload(file, 'lume.json'), '1')
  assert.equal(await download((await list())[0].id), file)
  fail = true
  await assert.rejects(upload(file, 'lume2.json'), /integridade/)
  disconnect()
  assert.equal(revoked, true)
  assert.ok(!connected())
  await assert.rejects(list(), /Conecte/)
})
