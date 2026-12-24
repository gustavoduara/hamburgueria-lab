// Nome da Empilha, desenhado para este projeto. O símbolo dela está em marks.ts.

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
