import { icon, esc } from './ui.js'
const synth = window.speechSynthesis
let playing
export function sound(term, en) {
  if (!term) return ''
  return `<div class="sounds" data-term="${esc(term)}" data-sentence="${esc(en ?? '')}"><button type="button" class="active" data-speech="word">${icon('sound')}Ouvir</button><button type="button" class="outline" data-speech="slow" aria-label="Ouvir devagar">0,75×</button>${en ? '<button type="button" class="outline" data-speech="sentence" aria-label="Ouvir frase em inglês">Frase</button>' : ''}<small role="status"></small></div>`
}
export function stopAudio() {
  if (!playing) return
  playing.finish(false)
  if (window.LumeAndroid) window.LumeAndroid.silence()
  else synth.cancel()
}
function play(el) {
  let repeat = playing?.el === el
  stopAudio()
  const group = el.closest('.sounds'),
    status = group.querySelector('small')
  status.textContent = ''
  if (repeat) return
  if (window.LumeAndroid) {
    const text = el.dataset.speech === 'sentence' ? group.dataset.sentence : group.dataset.term
    const id = crypto.randomUUID()
    const finish = (error) => {
      if (playing?.id !== id) return
      playing = null
      el.classList.remove('speaking')
      status.textContent = error ? 'Verifique se há uma voz em inglês instalada no Android.' : ''
    }
    playing = { el, id, finish }
    window.lumeSpoken = (key, error) => {
      if (key === id) finish(error)
    }
    el.classList.add('speaking')
    status.textContent = 'Reproduzindo · Toque para parar'
    window.LumeAndroid.say(id, text.replaceAll('―', ' '), el.dataset.speech === 'slow')
    return
  }
  if (!synth || !window.SpeechSynthesisUtterance) {
    status.textContent = 'Este navegador não oferece leitura em voz alta.'
    return
  }
  let voices = synth.getVoices().filter((v) => v.localService && /^en([-_]|$)/i.test(v.lang))
  let voice = voices.find((v) => /^en[-_]US$/i.test(v.lang)) || voices[0]
  if (!voice) {
    status.textContent =
      'Nenhuma voz local em inglês disponível. Instale uma voz em inglês no aparelho e tente novamente.'
    return
  }
  let text = el.dataset.speech === 'sentence' ? group.dataset.sentence : group.dataset.term
  let u = new SpeechSynthesisUtterance(text.replaceAll('’', "'").replaceAll('―', ' '))
  u.voice = voice
  u.lang = voice.lang
  u.rate = el.dataset.speech === 'slow' ? 0.75 : 1
  function finish(error) {
    if (playing?.u !== u) return
    playing = null
    el.classList.remove('speaking')
    status.textContent = error
      ? 'Não foi possível reproduzir. Confira a voz em inglês do aparelho.'
      : ''
  }
  playing = { u, el, finish }
  el.classList.add('speaking')
  status.textContent = 'Reproduzindo · ' + voice.lang + ' · Toque para parar'
  u.onend = () => finish(false)
  u.onerror = () => finish(true)
  try {
    synth.speak(u)
  } catch {
    finish(true)
  }
}
synth?.getVoices()
document.addEventListener(
  'click',
  (e) => {
    const el = e.target.closest('[data-speech]')
    if (el) play(el)
    else if (e.target.closest('button')) stopAudio()
  },
  true,
)
window.addEventListener('pagehide', stopAudio)
document.addEventListener('close', stopAudio, true)
