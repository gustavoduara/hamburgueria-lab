import type { CSSProperties, ReactNode } from 'react'
import { buns, findBun, type BunId } from '../../data/ingredients'
import type { Layer, LayerKind } from '../../burger/layers'
import { palette } from '../../house'
import { randomFor } from '../../lib/random'

// Ilustração lateral do hambúrguer, desenhada por código a partir das mesmas camadas do 3D.
// Aparece nos cartões, na sacola, na animação do pedido e no lugar do 3D quando ele não abre.

const WIDTH = 260
const PX = 80 // pixels por unidade de altura do 3D
const INK = '#2a1d17'
const STROKE = 2.4

const minHeight: Partial<Record<LayerKind, number>> = {
  cheese: 6,
  sauce: 6,
  pickles: 8,
  jalapeno: 8,
  corn: 10,
  onion: 8,
}

const artHeight = (layer: Layer) => Math.max(minHeight[layer.kind] ?? 0, layer.height * PX)

type Box = { top: number; bottom: number; layer: Layer; rand: () => number }

const outline = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: 'round' as const }

function mix(hex: string, other: string, amount: number) {
  const a = parseInt(hex.slice(1), 16)
  const b = parseInt(other.slice(1), 16)
  const channel = (shift: number) =>
    Math.round(((a >> shift) & 255) * (1 - amount) + ((b >> shift) & 255) * amount)
  return `rgb(${channel(16)} ${channel(8)} ${channel(0)})`
}

// Borda irregular: liga os pontos com curvas suaves.
function wobblyEdge(x0: number, x1: number, y: number, amp: number, step: number, rand: () => number) {
  let d = ''
  const direction = x1 > x0 ? 1 : -1
  for (let x = x0 + step * direction; direction > 0 ? x < x1 : x > x1; x += step * direction) {
    const mid = x - (step / 2) * direction
    d += ` Q${mid} ${y + (rand() - 0.5) * 2 * amp} ${x} ${y + (rand() - 0.5) * amp}`
  }
  return `${d} L${x1} ${y}`
}

function BunBottom({ top, bottom, layer }: Box) {
  const [id, toast] = layer.variant.split(':')
  const bun = findBun(id as BunId) ?? buns[0]
  const crumb = toast === 'tostado' ? '#dca15a' : bun.crumb
  return (
    <g>
      <path
        d={`M32 ${top + 6} Q32 ${top} 40 ${top} H220 Q228 ${top} 228 ${top + 6} V${bottom - 12} Q228 ${bottom} 214 ${bottom} H46 Q32 ${bottom} 32 ${bottom - 12} Z`}
        fill={bun.crust}
        {...outline}
      />
      <path d={`M35 ${top + 2.5} H225 V${top + 8} Q130 ${top + 12} 35 ${top + 8} Z`} fill={crumb} />
      <path d={`M44 ${bottom - 7} Q130 ${bottom - 3} 216 ${bottom - 7}`} stroke="#fff" strokeOpacity={0.18} strokeWidth={3} fill="none" strokeLinecap="round" />
    </g>
  )
}

function BunTop({ top, bottom, layer, rand }: Box) {
  const bun = findBun(layer.variant as BunId) ?? buns[0]
  const gradient = `bun-${layer.id}-${bun.id}`
  const h = bottom - top
  const dome = `M28 ${bottom - 8} C28 ${top + 10} 72 ${top} 130 ${top} C188 ${top} 232 ${top + 10} 232 ${bottom - 8} Q232 ${bottom} 222 ${bottom} H38 Q28 ${bottom} 28 ${bottom - 8} Z`
  const seeds: ReactNode[] = []
  if (bun.seeds) {
    const count = bun.seeds === 'fuba' ? 46 : 18
    for (let i = 0; i < count; i++) {
      const x = 52 + rand() * 156
      // só na parte de cima da cúpula
      const edge = Math.abs(x - 130) / 102
      const y = top + 9 + rand() * h * (0.5 - edge * 0.32) + edge * edge * h * 0.35
      seeds.push(
        bun.seeds === 'fuba' ? (
          <circle key={i} cx={x} cy={y} r={0.9 + rand() * 0.8} fill="#f3dfae" opacity={0.85} />
        ) : (
          <ellipse key={i} cx={x} cy={y} rx={2.1} ry={3.6} transform={`rotate(${(rand() - 0.5) * 140} ${x} ${y})`} fill="#fff4dc" stroke="#d9c39a" strokeWidth={0.6} />
        ),
      )
    }
  }
  return (
    <g>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(bun.crust, '#ffffff', bun.id === 'carvao' ? 0.12 : 0.28)} />
          <stop offset="0.75" stopColor={bun.crust} />
          <stop offset="1" stopColor={mix(bun.crust, '#000000', 0.12)} />
        </linearGradient>
      </defs>
      <path d={dome} fill={`url(#${gradient})`} {...outline} />
      <path d={`M33 ${bottom - 5} Q130 ${bottom - 10} 227 ${bottom - 5} V${bottom - 2} H33 Z`} fill={bun.crumb} opacity={0.9} />
      <path d={`M62 ${top + h * 0.38} Q80 ${top + 9} 116 ${top + 6}`} stroke="#fff" strokeOpacity={0.45} strokeWidth={5} fill="none" strokeLinecap="round" />
      {seeds}
    </g>
  )
}

function Patty({ top, bottom, layer, rand }: Box) {
  const [meat] = layer.variant.split(':')
  const crumbly = meat === 'frango'
  const amp = crumbly ? 2.6 : 1.6
  const mid = (top + bottom) / 2
  const d =
    `M28 ${top + 3}` +
    wobblyEdge(28, 232, top + 2, amp, 12, rand) +
    ` Q240 ${top + 2} 238 ${mid} Q240 ${bottom - 1} 230 ${bottom - 2}` +
    wobblyEdge(230, 30, bottom - 2, amp, 12, rand) +
    ` Q20 ${bottom - 1} 22 ${mid} Q20 ${top + 3} 28 ${top + 3} Z`
  const specks: ReactNode[] = []
  const speck = meat === 'vegetal' ? '#7aa84a' : crumbly ? '#f2c477' : mix(layer.color, '#ffffff', 0.25)
  for (let i = 0; i < (crumbly ? 26 : 18); i++) {
    specks.push(
      <circle key={i} cx={34 + rand() * 192} cy={top + 5 + rand() * (bottom - top - 10)} r={0.8 + rand() * 1.4} fill={speck} opacity={0.8} />,
    )
  }
  return (
    <g>
      <path d={d} fill={layer.color} {...outline} />
      <path d={`M34 ${top + 6} Q130 ${top + 3} 226 ${top + 6}`} stroke={mix(layer.color, '#000000', 0.35)} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.7} />
      {specks}
    </g>
  )
}

// Faixa com pingos: serve para queijo derretido e molho escorrendo.
function drips(top: number, band: number, x0: number, x1: number, count: number, maxLen: number, rand: () => number) {
  const list = Array.from({ length: count }, (_, i) => {
    const slot = (x1 - x0 - 40) / count
    return { x: x0 + 20 + slot * (i + 0.2 + rand() * 0.6), w: 6 + rand() * 5, len: 5 + rand() * maxLen }
  }).sort((a, b) => b.x - a.x)
  let d = `M${x0} ${top} H${x1} V${top + band}`
  for (const drip of list) {
    const y = top + band + drip.len - drip.w / 2
    d += ` H${drip.x + drip.w / 2} V${y} A${drip.w / 2} ${drip.w / 2} 0 0 1 ${drip.x - drip.w / 2} ${y} V${top + band}`
  }
  return `${d} H${x0} Z`
}

function Cheese({ top, layer, rand }: Box) {
  return <path d={drips(top, 5, 22, 238, 4, 14, rand)} fill={layer.color} {...outline} strokeWidth={2} />
}

function Sauce({ top, layer, rand }: Box) {
  return (
    <path
      d={drips(top + 1, 3.5, 46, 214, 3, 9, rand)}
      fill={layer.color}
      stroke={mix(layer.color, '#000000', 0.35)}
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  )
}

function Lettuce({ top, bottom, layer, rand }: Box) {
  let d = `M14 ${top + 6}` + wobblyEdge(14, 246, top + 3, 3, 14, rand) + ` Q254 ${top + 6} 246 ${bottom}`
  for (let x = 246; x > 20; x -= 14) {
    const depth = 3 + rand() * 4
    d += ` Q${x - 7} ${bottom + depth} ${x - 14} ${bottom}`
  }
  d += ` Q6 ${top + 8} 14 ${top + 6} Z`
  return (
    <g>
      <path d={d} fill={layer.color} {...outline} strokeWidth={2} />
      <path d={`M30 ${(top + bottom) / 2}` + wobblyEdge(30, 230, (top + bottom) / 2, 1.5, 20, rand)} stroke="#a9db6a" strokeWidth={1.6} fill="none" />
    </g>
  )
}

function Tomato({ top, bottom, layer, rand }: Box) {
  const slices = [
    [36, 128],
    [132, 224],
  ]
  return (
    <g>
      {slices.map(([x0, x1], i) => {
        const lift = rand() * 2
        return (
          <g key={i}>
            <rect x={x0} y={top - lift} width={x1 - x0} height={bottom - top} rx={5} fill={layer.color} {...outline} strokeWidth={2} />
            <rect x={x0 + 5} y={top - lift + 3} width={x1 - x0 - 10} height={bottom - top - 6} rx={3} fill="#f6876a" />
            {[0.25, 0.5, 0.75].map((f) => (
              <ellipse key={f} cx={x0 + (x1 - x0) * f} cy={(top + bottom) / 2 - lift} rx={2.2} ry={1.4} fill="#f9d77e" />
            ))}
          </g>
        )
      })}
    </g>
  )
}

function Capsules({ top, bottom, fill, inner, ranges, rand }: { top: number; bottom: number; fill: string; inner: string; ranges: number[][]; rand: () => number }) {
  return (
    <g>
      {ranges.map(([x0, x1], i) => {
        const y = top + rand() * 2
        const h = bottom - top - 1
        return (
          <g key={i}>
            <rect x={x0} y={y} width={x1 - x0} height={h} rx={h / 2} fill={fill} {...outline} strokeWidth={1.8} />
            <path d={`M${x0 + h / 2 + 2} ${y + h / 2} H${x1 - h / 2 - 2}`} stroke={inner} strokeWidth={1.6} strokeLinecap="round" />
          </g>
        )
      })}
    </g>
  )
}

function Bacon({ top, bottom, layer }: Box) {
  const h = bottom - top
  const wave = (y: number, back = false) => {
    let d = ''
    const xs = back ? [230, 190, 150, 110, 70, 30] : [30, 70, 110, 150, 190, 230]
    xs.forEach((x, i) => {
      if (i === 0) {
        d += back ? ` L${x} ${y}` : `M${x} ${y}`
        return
      }
      const prev = xs[i - 1]
      const up = (back ? xs.length - i : i) % 2 === 0 ? -3.5 : 3.5
      d += ` Q${(prev + x) / 2} ${y + up} ${x} ${y}`
    })
    return d
  }
  return (
    <g>
      <path d={`${wave(top + 2)}${wave(bottom - 1, true)} Z`} fill={layer.color} {...outline} strokeWidth={2} />
      <path d={wave(top + h / 2)} stroke="#f2c0a2" strokeWidth={2.2} fill="none" strokeLinecap="round" />
    </g>
  )
}

function Egg({ top, bottom, rand }: Box) {
  const d = `M40 ${bottom - 2}` + wobblyEdge(40, 220, top + 5, 2.5, 18, rand) + ` Q228 ${bottom - 2} 220 ${bottom} H40 Q32 ${bottom - 2} 40 ${bottom - 2} Z`
  return (
    <g>
      <path d={d} fill="#fffaf0" {...outline} strokeWidth={2} />
      <path d={`M104 ${top + 6} Q130 ${top - 10} 156 ${top + 6} Z`} fill="#ffb81c" {...outline} strokeWidth={2} />
      <ellipse cx={122} cy={top + 1} rx={5} ry={2} fill="#fff" opacity={0.7} />
    </g>
  )
}

function Rings({ top, bottom, layer, rand }: Box) {
  return (
    <g>
      {[
        [34, 112],
        [148, 226],
        [90, 170],
      ].map(([x0, x1], i) => {
        const y = top + rand() * 2
        const h = bottom - top - 1
        return (
          <g key={i}>
            <rect x={x0} y={y} width={x1 - x0} height={h} rx={h / 2} fill={layer.color} {...outline} strokeWidth={2} />
            {Array.from({ length: 6 }, (_, k) => (
              <circle key={k} cx={x0 + 8 + rand() * (x1 - x0 - 16)} cy={y + 3 + rand() * (h - 6)} r={1.1} fill="#f6c873" />
            ))}
          </g>
        )
      })}
    </g>
  )
}

function Pickles({ top, bottom, layer }: Box) {
  const cy = (top + bottom) / 2
  return (
    <g>
      {[62, 104, 152, 196].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={cy} rx={17} ry={(bottom - top) / 2} fill={layer.color} {...outline} strokeWidth={1.8} />
          <path d={`M${x - 10} ${cy} H${x + 10}`} stroke="#d6e59a" strokeWidth={1.4} strokeDasharray="2 3" />
        </g>
      ))}
    </g>
  )
}

function Jalapeno({ top, bottom, layer }: Box) {
  const cy = (top + bottom) / 2
  return (
    <g>
      {[54, 92, 130, 168, 206].map((x) => (
        <g key={x}>
          <rect x={x - 14} y={top + 0.5} width={28} height={bottom - top - 1} rx={3.5} fill={layer.color} {...outline} strokeWidth={1.8} />
          <path d={`M${x - 7} ${cy} H${x + 7}`} stroke="#e8f0c2" strokeWidth={1.6} strokeDasharray="1.5 2.5" />
        </g>
      ))}
    </g>
  )
}

function Corn({ top, bottom, rand }: Box) {
  const h = bottom - top
  return (
    <g>
      {Array.from({ length: 22 }, (_, i) => {
        const x = 34 + i * 9.1 + rand() * 3
        const y = top + h * (0.3 + rand() * 0.45)
        return rand() < 0.62 ? (
          <rect key={i} x={x - 4.5} y={y - 4} width={9} height={8} rx={3} fill="#f6c62f" {...outline} strokeWidth={1.4} />
        ) : (
          <circle key={i} cx={x} cy={y} r={4.4} fill="#7fb03c" {...outline} strokeWidth={1.4} />
        )
      })}
    </g>
  )
}

function Onion(box: Box) {
  return (
    <Capsules
      top={box.top}
      bottom={box.bottom}
      fill="#b35da0"
      inner="#f5e3ef"
      ranges={[
        [38, 112],
        [96, 168],
        [150, 222],
      ]}
      rand={box.rand}
    />
  )
}

const drawers: Record<LayerKind, (box: Box) => ReactNode> = {
  'bun-bottom': BunBottom,
  'bun-top': BunTop,
  patty: Patty,
  cheese: Cheese,
  sauce: Sauce,
  lettuce: Lettuce,
  tomato: Tomato,
  onion: Onion,
  pickles: Pickles,
  bacon: Bacon,
  egg: Egg,
  rings: Rings,
  jalapeno: Jalapeno,
  corn: Corn,
}

type Props = {
  layers: Layer[]
  flag?: boolean
  className?: string
  title?: string
  stagger?: boolean // cada camada ganha a variável --i, para animar a montagem com CSS
}

export default function BurgerArt({ layers, flag = false, className, title, stagger = false }: Props) {
  const total = layers.reduce((sum, layer) => sum + artHeight(layer), 0)
  const hasTop = layers.at(-1)?.kind === 'bun-top'
  const headroom = flag && hasTop ? 46 : 14
  const height = total + headroom + 16
  let cursor = height - 12
  const boxes = layers.map((layer) => {
    const bottom = cursor
    const top = bottom - artHeight(layer)
    // as camadas se encaixam um pouco umas nas outras, como num lanche de verdade
    cursor = top + (layer.kind === 'bun-bottom' ? 0 : 1.5)
    return { top, bottom, layer, rand: randomFor(layer.id + layer.variant) }
  })
  const topY = boxes.at(-1)?.top ?? height - 12

  return (
    <svg
      className={className}
      viewBox={`0 0 ${WIDTH} ${height}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <ellipse cx={130} cy={height - 9} rx={108} ry={7} fill={INK} opacity={0.14} />
      {boxes.map((box, i) => (
        <g key={box.layer.id} className={stagger ? 'art-layer' : undefined} style={stagger ? ({ '--i': i } as CSSProperties) : undefined}>
          {drawers[box.layer.kind](box)}
        </g>
      ))}
      {flag && hasTop && (
        <g className={stagger ? 'art-layer' : undefined} style={stagger ? ({ '--i': boxes.length } as CSSProperties) : undefined}>
          <path d={`M150 ${topY + 12} V${topY - 36}`} stroke="#c99a5f" strokeWidth={3} strokeLinecap="round" />
          <path d={`M150 ${topY - 36} L188 ${topY - 28} L150 ${topY - 20} Z`} fill={palette.ketchup} {...outline} strokeWidth={2} />
          <circle cx={162} cy={topY - 28} r={3} fill={palette.mustard} />
        </g>
      )}
      {!layers.length && (
        <g>
          <ellipse cx={130} cy={height - 20} rx={96} ry={10} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="6 6" opacity={0.4} />
        </g>
      )}
    </svg>
  )
}

// Uma camada sozinha, para as amostras das opções do montador. Camadas finas ficam
// mais altas aqui, senão viram só um risco no cartão.
export function LayerArt({ layer, className }: { layer: Layer; className?: string }) {
  const RATIO = 1.45 // largura / altura do quadro da amostra
  const whole = layer.kind === 'bun-top' || layer.kind === 'bun-bottom'
  // Pães aparecem inteiros; o resto mostra o miolo da camada, mais alta que o normal.
  const [x0, width] = whole ? [20, 220] : [50, 160]
  const viewHeight = width / RATIO
  const h = whole ? artHeight(layer) : Math.min(64, Math.max(20, artHeight(layer) * 2.4))
  const lift = layer.kind === 'cheese' || layer.kind === 'sauce' ? 12 : 0
  const top = (viewHeight - h) / 2 - lift
  const box = { top, bottom: top + h, layer, rand: randomFor(layer.id + layer.variant) }
  return (
    <svg className={className} viewBox={`${x0} 0 ${width} ${viewHeight}`} aria-hidden="true">
      {drawers[layer.kind](box)}
    </svg>
  )
}
