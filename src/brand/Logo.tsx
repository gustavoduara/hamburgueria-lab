import { useId } from 'react'
import { house } from '../house'
import { WORDMARK_STROKE, WORDMARK_VIEWBOX, wordmark, wordmarkSeed } from './logoPaths'
import { BUN_FROM, BUN_TO, MARK_SIZE, markOf } from './marks'

type MarkProps = { size?: number; className?: string; title?: string }

const mark = markOf(house.brand)

// Símbolo da casa dentro do selo.
export function LogoMark({ size = 48, className, title }: MarkProps) {
  const gradient = useId()
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${MARK_SIZE} ${MARK_SIZE}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="0" y1={BUN_FROM} x2="0" y2={BUN_TO}>
          <stop offset="0" stopColor={mark.bun[0]} />
          <stop offset="1" stopColor={mark.bun[1]} />
        </linearGradient>
      </defs>
      {mark.shapes.map((shape) => {
        const paint = shape.bun ? `url(#${gradient})` : undefined
        return shape.width ? (
          <path key={shape.d} d={shape.d} fill="none" stroke={paint ?? shape.stroke} strokeWidth={shape.width} strokeLinecap="round" opacity={shape.opacity} />
        ) : (
          <path key={shape.d} d={shape.d} fill={paint ?? shape.fill} opacity={shape.opacity} />
        )
      })}
    </svg>
  )
}

type WordmarkProps = { height?: number; className?: string; color?: string }

// Nome da casa: a Empilha tem um desenho em traço único, as outras usam a fonte do site.
// A cor segue o texto ao redor (currentColor).
export function Wordmark({ height = 28, className, color = 'currentColor' }: WordmarkProps) {
  if (house.brand.kind === 'texto') {
    return (
      <span className={['wordmark', className].filter(Boolean).join(' ')} style={{ fontSize: height * 0.86, color }} aria-hidden="true">
        {house.brand.text}
      </span>
    )
  }
  const { x, y, width, height: h } = WORDMARK_VIEWBOX
  return (
    <svg
      className={className}
      height={height}
      width={(height * width) / h}
      viewBox={`${x} ${y} ${width} ${h}`}
      aria-hidden="true"
    >
      <path
        d={wordmark}
        fill="none"
        stroke={color}
        strokeWidth={WORDMARK_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse
        cx={wordmarkSeed.cx}
        cy={wordmarkSeed.cy}
        rx={wordmarkSeed.rx}
        ry={wordmarkSeed.ry}
        transform={`rotate(${wordmarkSeed.rotate} ${wordmarkSeed.cx} ${wordmarkSeed.cy})`}
        fill={color}
      />
    </svg>
  )
}

// Símbolo + nome, usado no topo das páginas.
export function Logo({ markSize = 40, className }: { markSize?: number; className?: string }) {
  return (
    <span className={['logo', className].filter(Boolean).join(' ')}>
      <LogoMark size={markSize} />
      <Wordmark height={Math.round(markSize * 0.62)} />
      <span className="sr-only">{house.name}</span>
    </span>
  )
}
