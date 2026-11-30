import { useId } from 'react'
import {
  MARK_SIZE,
  WORDMARK_STROKE,
  WORDMARK_VIEWBOX,
  mark,
  markColors as c,
  wordmark,
  wordmarkSeed,
} from './logoPaths'

type MarkProps = { size?: number; className?: string; title?: string }

// Símbolo da marca: o "e" de hambúrguer dentro do selo escuro.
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
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.bunLight} />
          <stop offset="1" stopColor={c.bunDark} />
        </linearGradient>
      </defs>
      <circle {...mark.badge} fill={c.badge} />
      <g fill="none" strokeLinecap="round" strokeWidth={mark.bunStroke}>
        <path d={mark.bunBottom} stroke={`url(#${gradient})`} />
        <path d={mark.bunTop} stroke={`url(#${gradient})`} />
        <path d={mark.shine} stroke={c.shine} strokeWidth={3.4} opacity={0.85} />
      </g>
      {mark.seeds.map((seed) => (
        <ellipse
          key={`${seed.x}-${seed.y}`}
          cx={seed.x}
          cy={seed.y}
          rx={mark.seedRx}
          ry={mark.seedRy}
          transform={`rotate(${seed.r} ${seed.x} ${seed.y})`}
          fill={c.seed}
        />
      ))}
      <path d={mark.cheese} fill={c.cheese} />
      <path d={mark.patty} fill={c.patty} />
      <g stroke={c.grill} strokeWidth={2.6} strokeLinecap="round">
        {mark.grill.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  )
}

type WordmarkProps = { height?: number; className?: string; color?: string }

// Nome "empilha" em traço único. A cor segue o texto ao redor (currentColor).
export function Wordmark({ height = 28, className, color = 'currentColor' }: WordmarkProps) {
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
      <span className="sr-only">Empilha</span>
    </span>
  )
}
