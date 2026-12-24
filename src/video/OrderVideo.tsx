import type { CSSProperties } from 'react'
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { LogoMark, Wordmark } from '../brand/Logo'
import type { Layer } from '../burger/layers'
import { house, palette } from '../house'
import BurgerArt from '../components/art/BurgerArt'
import ProductArt from '../components/art/ProductArt'
import type { ProductArtKind } from '../data/products'

// Animação do pedido (Remotion): o burger cai no balcão, é embrulhado, pula para dentro da
// sacola de papel junto com os acompanhamentos, a sacola fecha e ganha o selo do pedido.
export const FPS = 30
export const DURATION = 186
export const SIZE = 720

export type VideoItem = { kind: 'burger'; layers: Layer[]; flag: boolean } | { kind: 'product'; art: ProductArtKind }
export type OrderVideoProps = { number: string; items: VideoItem[] }

const INK = '#2a1d17'
// nome comprido encolhe para caber na sacola
const BAG_NAME = house.brand.kind === 'texto' ? Math.min(40, 370 / house.brand.text.length) : 40
const COUNTER = 604 // altura do balcão
const BAG = { left: 330, width: 300, top: 306, bottom: COUNTER }
const BAG_MOUTH = { x: BAG.left + BAG.width / 2, y: BAG.top + 30 }

const clampOpts = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// Pulo em arco de um ponto até a boca da sacola, e depois para dentro dela.
function hop(frame: number, start: number, from: { x: number; y: number }, duration = 26) {
  const t = interpolate(frame, [start, start + duration], [0, 1], { ...clampOpts, easing: Easing.inOut(Easing.cubic) })
  const x = from.x + (BAG_MOUTH.x - from.x) * t
  const y = from.y + (BAG_MOUTH.y + 120 - from.y) * t - Math.sin(Math.PI * Math.min(1, t * 1.15)) * 190
  const spin = interpolate(t, [0, 1], [0, 16])
  return { x, y, t, spin }
}

function Burger({ item, frame }: { item: Extract<VideoItem, { kind: 'burger' }>; frame: number }) {
  const { fps } = useVideoConfig()
  // cai no balcão com um quique
  const land = spring({ frame: frame - 14, fps, config: { damping: 9, stiffness: 120, mass: 0.8 } })
  const fallY = interpolate(land, [0, 1], [-420, 0])
  const squash = interpolate(frame, [26, 30, 36, 42], [1, 0.86, 1.05, 1], clampOpts)
  // embrulho subindo pelo burger
  const wrap = interpolate(frame, [48, 70], [0, 1], { ...clampOpts, easing: Easing.out(Easing.cubic) })
  const seal = spring({ frame: frame - 66, fps, config: { damping: 10 } })
  // pula para a sacola
  const jump = hop(frame, 80, { x: 170, y: COUNTER - 120 })
  const inside = jump.t >= 1

  const width = 230
  const style: CSSProperties = {
    position: 'absolute',
    left: jump.x - width / 2,
    top: jump.y - 120 + (frame < 80 ? fallY : 0),
    width,
    transform: `rotate(${jump.spin}deg) scale(${1 + (1 - squash) * 0.5}, ${squash})`,
    zIndex: 2,
    transformOrigin: '50% 100%',
    opacity: inside ? 0 : 1,
  }
  return (
    <div style={style}>
      <BurgerArt layers={item.layers} flag={item.flag} />
      {/* papel kraft com a borda amassada e o selo da casa */}
      <svg viewBox="0 0 230 200" style={{ position: 'absolute', left: 0, bottom: 0, width: '100%' }}>
        <clipPath id="embrulho">
          <rect x="0" y={200 - 150 * wrap} width="230" height={150 * wrap} />
        </clipPath>
        <g clipPath="url(#embrulho)">
          <path
            d="M14 70 L28 58 L42 70 L56 58 L70 70 L84 58 L98 70 L112 58 L126 70 L140 58 L154 70 L168 58 L182 70 L196 58 L216 70 L210 192 Q208 198 200 198 L30 198 Q22 198 20 192 Z"
            fill="#c99d63"
            stroke={INK}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path d="M40 120 H190" stroke="#a87c48" strokeWidth={2} strokeDasharray="6 6" />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: '50%', bottom: 46, transform: `translateX(-50%) scale(${seal})` }}>
        <LogoMark size={58} />
      </div>
    </div>
  )
}

function Product({ art, frame, start, from }: { art: ProductArtKind; frame: number; start: number; from: { x: number; y: number } }) {
  const enter = interpolate(frame, [start - 14, start], [0, 1], clampOpts)
  const jump = hop(frame, start, from, 22)
  const size = 140
  return (
    <div
      style={{
        position: 'absolute',
        left: jump.x - size / 2,
        top: jump.y - size + 30,
        width: size,
        transform: `rotate(${jump.spin * 1.4}deg) scale(${enter})`,
        opacity: jump.t >= 1 ? 0 : 1,
        zIndex: 2,
      }}
    >
      <ProductArt kind={art} />
    </div>
  )
}

// Movimento da sacola: sobe ao abrir, fecha a aba no fim e dá um pulinho de alegria.
function bagMotion(frame: number, fps: number) {
  const rise = spring({ frame, fps, config: { damping: 13, stiffness: 90 } })
  const y = interpolate(rise, [0, 1], [460, 0])
  // depois que tudo entrou, a aba de cima dobra e fecha a sacola
  const fold = interpolate(frame, [128, 142], [0, 1], { ...clampOpts, easing: Easing.out(Easing.back(1.6)) })
  const happy = interpolate(frame, [150, 156, 162, 168], [0, -14, 0, -5], clampOpts)
  return { y: y + happy, fold }
}

export default function OrderVideo({ number, items }: OrderVideoProps) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const bag = bagMotion(frame, fps)
  const burger = items.find((item) => item.kind === 'burger') as Extract<VideoItem, { kind: 'burger' }> | undefined
  const extras = items.filter((item) => item.kind === 'product').slice(0, 3) as Extract<VideoItem, { kind: 'product' }>[]
  const stamp = spring({ frame: frame - 146, fps, config: { damping: 9, stiffness: 140 } })
  const title = spring({ frame: frame - 140, fps, config: { damping: 14 } })
  const check = interpolate(frame, [150, 168], [70, 0], clampOpts)
  const bagStyle = (layer: number): CSSProperties => ({
    position: 'absolute',
    left: BAG.left,
    top: BAG.top + bag.y,
    width: BAG.width,
    height: BAG.bottom - BAG.top,
    zIndex: layer,
  })

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle, rgb(42 29 23 / 0.1) 1.6px, transparent 2px) 0 0 / 18px 18px, ${palette.paper}`,
        fontFamily: "'Bricolage Grotesque Variable', system-ui, sans-serif",
        color: INK,
        overflow: 'hidden',
      }}
    >
      {/* balcão de madeira */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: COUNTER, bottom: 0, background: '#c08a52', borderTop: `5px solid ${INK}` }}>
        <div style={{ height: 14, background: 'repeating-linear-gradient(90deg, #b07a45 0 60px, #c99a63 60px 120px)' }} />
      </div>

      {/* título que aparece no fim */}
      <div
        style={{
          position: 'absolute',
          top: 54,
          left: 0,
          right: 0,
          textAlign: 'center',
          opacity: title,
          transform: `translateY(${(1 - title) * -30}px)`,
        }}
      >
        <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: '0.08em', color: palette.ketchup }}>PEDIDO Nº {number}</div>
        <div style={{ fontSize: 56, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>Tá na sacola!</div>
      </div>

      {/* fundo da sacola (aparece pela boca aberta) */}
      <div style={bagStyle(1)}>
        <svg viewBox="0 0 300 298" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <path d="M18 30 L282 30 L270 40 L30 40 Z" fill="#8f6a3c" />
        </svg>
      </div>

      {burger && <Burger item={burger} frame={frame} />}
      {extras.map((item, k) => (
        <Product key={k} art={item.art} frame={frame} start={104 + k * 10} from={{ x: 120 + k * 40, y: COUNTER - 30 }} />
      ))}

      {/* frente da sacola, com a marca */}
      <div style={bagStyle(3)}>
        <svg viewBox="0 0 300 298" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <path d="M100 32 Q100 -46 150 -46 Q200 -46 200 32" fill="none" stroke="#7a5a33" strokeWidth={9} strokeLinecap="round" />
          <path d="M18 36 L282 36 L272 288 Q271 296 262 296 L38 296 Q29 296 28 288 Z" fill="#c99d63" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M18 36 L282 36 L280 60 L20 60 Z" fill="#b58a52" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </svg>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 96, display: 'grid', justifyItems: 'center', gap: 10 }}>
          <LogoMark size={92} />
          <Wordmark height={BAG_NAME} color={INK} />
        </div>
      </div>

      {/* aba que fecha a sacola */}
      <div
        style={{
          position: 'absolute',
          left: BAG.left + 12,
          top: BAG.top + bag.y + 36,
          width: BAG.width - 24,
          height: 64,
          zIndex: 4,
          background: '#b58a52',
          border: `5px solid ${INK}`,
          borderRadius: '0 0 18px 18px',
          transformOrigin: '50% 0%',
          transform: `perspective(700px) rotateX(${(1 - bag.fold) * 92}deg)`,
          opacity: bag.fold > 0 ? 1 : 0,
        }}
      />

      {/* selo com o número do pedido */}
      <div
        style={{
          position: 'absolute',
          left: BAG.left + BAG.width - 110,
          top: BAG.top + bag.y + 200,
          zIndex: 5,
          width: 150,
          height: 150,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          background: palette.mustard,
          border: `5px solid ${INK}`,
          boxShadow: `5px 5px 0 ${INK}`,
          transform: `scale(${stamp}) rotate(${(1 - stamp) * -40 - 8}deg)`,
          textAlign: 'center',
          lineHeight: 1,
        }}
      >
        <div style={{ display: 'grid', justifyItems: 'center', gap: 6 }}>
          <svg viewBox="0 0 60 44" width={50} height={36}>
            <path d="M6 22 L24 38 L54 6" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={70} strokeDashoffset={check} />
          </svg>
          <div style={{ fontSize: 26, fontWeight: 800 }}>nº {number}</div>
        </div>
      </div>
    </AbsoluteFill>
  )
}
