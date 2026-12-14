// Os índices UTF-16 sempre apontam para o original, inclusive nas contrações.
export function tokens(en) {
  return [...en.matchAll(/\p{L}+(?:[’'-]\p{L}+)*|\d+%?/gu)]
}

// Só corrigimos letras visualmente semelhantes em palavras de alfabeto misto.
// Uma palavra inteira em cirílico (por exemplo, um nome) mantém sua grafia.
const lookalikes = {
  а: 'a',
  е: 'e',
  і: 'i',
  ј: 'j',
  о: 'o',
  р: 'p',
  с: 'c',
  ѕ: 's',
  х: 'x',
  у: 'y',
}

export function normalizeAnswer(text) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[‐‑]/g, '-')
    .replace(/\p{L}+/gu, (word) =>
      /\p{Script=Latin}/u.test(word)
        ? word.replace(/\p{Script=Cyrillic}/gu, (letter) => lookalikes[letter] ?? letter)
        : word,
    )
    .replace(/\s+/g, ' ')
    .trim()
}
