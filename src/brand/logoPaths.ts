// Logo da Empilha, desenhada para este projeto.
// O símbolo é um "e" minúsculo que também é um hambúrguer: o arco de cima é o pão com
// gergelim, o traço do meio é a carne com queijo escorrendo e o arco de baixo é o pão de baixo.
// Os mesmos traços servem para o SVG das páginas e para as texturas desenhadas no 3D.

export const MARK_SIZE = 120

export const markColors = {
  badge: '#2a1d17',
  bunLight: '#f8bd52',
  bunDark: '#d9801f',
  shine: '#ffe3a1',
  seed: '#fff4dc',
  patty: '#7a4227',
  grill: '#3a1d12',
  cheese: '#ffd23f',
}

export const mark = {
  badge: { cx: 60, cy: 60, r: 57 },
  // arcos do "e", desenhados com traço grosso e ponta redonda
  bunTop: 'M30 62 A30 30 0 0 1 90 62',
  bunBottom: 'M30 62 A30 30 0 0 0 79.28 84.98',
  bunStroke: 20,
  shine: 'M36.9 41.6 A34 34 0 0 1 48.4 30',
  cheese:
    'M30 66 H84 V71 Q84 74 80 74 H74 Q71 74 71 77 V79 Q71 82 68 82 Q65 82 65 79 V77 Q65 74 62 74 H46 Q43 74 43 77 V84 Q43 87 40 87 Q37 87 37 84 V77 Q37 74 34 74 H33 Q30 74 30 71 Z',
  patty: 'M27 55 H93 A7 7 0 0 1 93 69 H27 A7 7 0 0 1 27 55 Z',
  grill: ['M37 58.5 L43 65.5', 'M57 58.5 L63 65.5', 'M77 58.5 L83 65.5'],
  seeds: [
    { x: 30.1, y: 48.1, r: 20 },
    { x: 41.9, y: 41.9, r: -35 },
    { x: 48.4, y: 30, r: 70 },
    { x: 62.4, y: 35.1, r: 10 },
    { x: 76, y: 32, r: -50 },
    { x: 80.7, y: 44.6, r: 35 },
    { x: 91.4, y: 51.8, r: -15 },
  ],
  seedRx: 2.3,
  seedRy: 3.8,
}

// Nome escrito à mão em traço único e grosso; o pingo do "i" é uma semente de gergelim.
export const WORDMARK_VIEWBOX = { x: 0, y: -4, width: 356, height: 96 }
export const WORDMARK_STROKE = 12
export const wordmark =
  'M8 43 H46 A19 19 0 1 0 40.43 56.43 ' + // e
  'M70 62 V39 A15 15 0 0 1 100 39 V62 M100 39 A15 15 0 0 1 130 39 V62 ' + // m
  'M154 24 V82 M154 43 A19 19 0 1 1 192 43 A19 19 0 1 1 154 43 ' + // p
  'M214 26 V62 ' + // i
  'M236 4 V62 ' + // l
  'M258 4 V62 M258 39 A15 15 0 0 1 288 39 V62 ' + // h
  'M348 24 V62 M310 43 A19 19 0 1 1 348 43 A19 19 0 1 1 310 43' // a
export const wordmarkSeed = { cx: 214, cy: 7, rx: 5.6, ry: 8.4, rotate: -24 }
