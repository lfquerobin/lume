// Only equivalences reviewed in context. Never infer identity from a lemma alone.
const aliases = new Map([
  ['felt', 'feel'],
  ['making', 'made'],
  ['vomiting', 'vomited'],
  ['torn', 'tear'],
  ['moved', 'move'],
  ['disappearing', 'disappeared'],
  ['faded', 'fading'],
  ['faded-away', 'fading-away'],
  ['used-p021', 'used'],
  ['girls', 'girl'],
  ['looking', 'look'],
  ['there-p026', 'there-p014'],
  ['this-p019', 'this'],
  ['this-p020', 'this'],
  ['this-p029', 'this-p023'],
  ['that-p030', 'that-p012'],
  ['that-p035', 'that-p012'],
  ['that-p050', 'that-p027'],
])

export const canonicalSense = (id) => aliases.get(id) ?? id

// An existing source stays with its own card. If both aliases have history,
// exact IDs take priority for new examples and each schedule remains independent.
export function cardForExample(cards, example) {
  const key = canonicalSense(example.senseId)
  let match
  for (const card of cards) {
    if (canonicalSense(card.senseId) !== key) continue
    if (hasSource(card, example)) return card
    if (!match || card.senseId === example.senseId) match = card
  }
  return match
}

export const hasSource = (card, example) =>
  card.examples.some((e) => e.bookId === example.bookId && e.sentenceId === example.sentenceId)
