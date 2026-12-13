const paths = {
  sound: 'M3 9h4l5 -5v16l-5 -5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  logo: 'M2 4q6 -1 10 4 4 -5 10 -4v15q-6 -1 -10 3 -4 -4 -10 -3zM12 8v14M7 2l5 3 5 -3',
  book: 'M12 6Q8 3 2 4v15q6 -1 10 2 4 -3 10 -2V4q-6 -1 -10 2v15',
  library: 'M4 4v16M8 4v16m4 -15v15M15 4l5 15',
  cards: 'M6 7h15v14H6zM3 17L2 3l14 -1',
  bookmark: 'M6 3h12v18l-6 -4 -6 4z',
  chart: 'M4 20v-7M11 20V4M18 20V9',
  settings: 'M3 6h5m4 0h9M8 3h4v6H8zM3 17h10m4 0h4M13 14h4v6h-4z',
  next: 'M9 6l6 6 -6 6',
  back: 'M15 6l-6 6 6 6',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0 -18M12 7v5l3 2',
  lang: 'M2 5h12M8 2v3M12 5q-1 9 -10 12M5 9q2 4 6 6M12 21l5 -12 5 12m-8 -5h6',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M6 18L18 6',
  ok: 'M4 13l5 5L20 6',
  folder: 'M2 5h7l3 3h10v12H2z',
  cloud: 'M5 18a4 4 0 0 1 0 -8A7 7 0 0 1 18 9a4.5 4.5 0 0 1 0 9z',
  dictionary: 'M5 19V5q0 -2 3 -2h12v18H8q-5 0 -2 -4h14M9 8h7m-7 4h5',
  moon: 'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z',
}
export const icon = (n) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[n]}"/></svg>`,
  btn = (a, t, c = '', i = '', label = '') =>
    `<button data-shell="${a}" class="${c}" ${label ? `aria-label="${label}" title="${label}"` : ''}>${i ? icon(i) : ''}${t}</button>`,
  ib = (a, i, l) => btn(a, '', 'icon', i, l),
  esc = (t) =>
    String(t)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
