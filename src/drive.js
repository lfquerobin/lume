import { sha } from './storage.js'
const clientId = import.meta.env?.VITE_GOOGLE_CLIENT_ID
export const configured = !!clientId
const base = 'https://www.googleapis.com/drive/v3/files'
let credential, loading
export const connected = () => credential?.expires > Date.now() + 15000
export function prepare() {
  if (!configured) throw Error('O cliente Google ainda não foi configurado.')
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (!loading)
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.onload = resolve
      script.onerror = () => {
        loading = null
        reject(Error('Não foi possível carregar o Google. Confira sua conexão.'))
      }
      document.head.append(script)
    })
  return loading
}
export function connect() {
  return new Promise((resolve, reject) => {
    const fail = () =>
      reject(
        Error('Conexão cancelada ou bloqueada. Autorize a janela de login para tentar novamente.'),
      )
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/drive.file',
      include_granted_scopes: false,
      error_callback: fail,
      callback: (response) => {
        if (response.error || !response.access_token) return fail()
        credential = {
          token: response.access_token,
          expires: Date.now() + Number(response.expires_in) * 1000,
        }
        resolve()
      },
    })
    client.requestAccessToken({ prompt: 'select_account' })
  })
}
export function disconnect() {
  const old = credential
  credential = null
  if (old) google.accounts.oauth2.revoke(old.token, () => {})
}
async function request(url, init = {}) {
  if (!connected()) throw Error('Conecte sua conta Google novamente.')
  const r = await fetch(url, {
    ...init,
    headers: { Authorization: 'Bearer ' + credential.token, ...init.headers },
  })
  if (r.status === 401) credential = null
  if (!r.ok)
    throw Error(
      r.status === 401
        ? 'Autorização expirada. Reconecte o Drive.'
        : 'O Drive não concluiu a operação. Verifique sua conexão, espaço e permissões.',
    )
  return r
}
const folderType = 'application/vnd.google-apps.folder'
const tag = "appProperties has { key='lume' and value='backup-v1' }"
async function query(filter) {
  const files = []
  let pageToken = ''
  do {
    const params = new URLSearchParams({
      q: 'trashed=false and ' + tag + ' and ' + filter,
      spaces: 'drive',
      fields: 'nextPageToken,files(id,name,createdTime,size)',
      orderBy: 'createdTime desc',
      pageSize: '100',
    })
    if (pageToken) params.set('pageToken', pageToken)
    const page = await (await request(base + '?' + params)).json()
    files.push(...page.files)
    pageToken = page.nextPageToken
  } while (pageToken)
  return files
}
export const list = () => query("mimeType='application/json'")
export async function download(id) {
  return (await request(base + '/' + encodeURIComponent(id) + '?alt=media')).text()
}
export async function upload(text, name) {
  const props = { lume: 'backup-v1' }
  let [folder] = await query("mimeType='" + folderType + "'")
  if (!folder)
    folder = await (
      await request(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'English App Backups',
          mimeType: folderType,
          appProperties: props,
        }),
      })
    ).json()
  const session = await request(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,sha256Checksum',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Upload-Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        mimeType: 'application/json',
        parents: [folder.id],
        appProperties: props,
      }),
    },
  )
  const url = session.headers.get('Location')
  if (!url || new URL(url).origin !== 'https://www.googleapis.com')
    throw Error('Sessão de envio indisponível.')
  const file = await (
    await request(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: text,
    })
  ).json()
  if (!file.id || file.sha256Checksum !== (await sha(text)))
    throw Error('Não foi possível confirmar a integridade da cópia no Drive.')
  return file.id
}
