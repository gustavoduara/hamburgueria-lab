import type { ReactNode } from 'react'
import type { ProductArtKind } from '../../data/products'

// Desenhos dos acompanhamentos e bebidas, feitos por código no mesmo traço da marca.
const INK = '#2a1d17'
const line = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

function Stick({ x, y, h, r = 0, color = '#f2b84b' }: { x: number; y: number; h: number; r?: number; color?: string }) {
  return <rect x={x} y={y} width={9} height={h} rx={3} fill={color} transform={`rotate(${r} ${x + 4.5} ${y + h})`} {...line} strokeWidth={2} />
}

function Box({ color = '#c4321a' }: { color?: string }) {
  return (
    <g>
      <path d="M30 56 L90 56 L84 104 Q83 108 79 108 L41 108 Q37 108 36 104 Z" fill={color} {...line} />
      <path d="M38 72 H82" stroke="#ffbe2e" strokeWidth={7} />
      <circle cx={60} cy={88} r={8} fill="#ffbe2e" stroke={INK} strokeWidth={2} />
    </g>
  )
}

const drawings: Record<ProductArtKind, ReactNode> = {
  fries: (
    <g>
      {[
        [36, 22, 44, -12],
        [46, 14, 50, -5],
        [56, 18, 46, 3],
        [65, 12, 52, 8],
        [74, 22, 42, 14],
        [51, 26, 40, -2],
        [61, 28, 36, 6],
      ].map(([x, y, h, r]) => (
        <Stick key={`${x}-${y}`} x={x} y={y} h={h} r={r} />
      ))}
      <Box />
    </g>
  ),
  wedges: (
    <g>
      <path d="M18 70 L102 70 L92 100 Q90 104 86 104 L34 104 Q30 104 28 100 Z" fill="#c99d63" {...line} />
      {[
        [34, 50, -20],
        [52, 44, 8],
        [70, 50, 28],
        [44, 58, 40],
        [62, 58, -30],
      ].map(([x, y, r]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x} ${y + 16} Q${x + 2} ${y} ${x + 18} ${y + 4} Q${x + 14} ${y + 16} ${x} ${y + 16} Z`}
          fill="#f0b95a"
          {...line}
          strokeWidth={2}
          transform={`rotate(${r} ${x + 9} ${y + 8})`}
        />
      ))}
      <path d="M26 82 H94" stroke="#a87c48" strokeWidth={2} strokeDasharray="4 5" />
    </g>
  ),
  rings: (
    <g>
      <path d="M16 92 Q60 108 104 92 L100 100 Q60 116 20 100 Z" fill="#fbf3e4" {...line} />
      {[
        [40, 74],
        [80, 74],
        [60, 58],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <ellipse cx={cx} cy={cy} rx={22} ry={13} fill="#d58f2c" {...line} />
          <ellipse cx={cx} cy={cy - 1} rx={11} ry={5.5} fill="#fbf3e4" {...line} strokeWidth={2} />
          <circle cx={cx - 12} cy={cy + 4} r={1.6} fill="#f6c873" />
          <circle cx={cx + 14} cy={cy + 2} r={1.6} fill="#f6c873" />
        </g>
      ))}
    </g>
  ),
  cassava: (
    <g>
      {[
        [32, 30, -18],
        [46, 22, -6],
        [58, 26, 6],
        [70, 20, 14],
        [80, 32, 24],
      ].map(([x, y, r]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={13} height={46} rx={5} fill="#f6e6b8" transform={`rotate(${r} ${x + 6} ${y + 46})`} {...line} strokeWidth={2} />
      ))}
      <path d="M24 66 L96 66 L88 104 Q87 108 83 108 L37 108 Q33 108 32 104 Z" fill="#2a1d17" {...line} />
      <path d="M30 76 H90" stroke="#c4321a" strokeWidth={6} />
      {[40, 52, 66, 78].map((x) => (
        <circle key={x} cx={x} cy={60} r={2.2} fill="#ffd23f" />
      ))}
    </g>
  ),
  nuggets: (
    <g>
      <path d="M16 70 H104 L98 104 Q96 108 92 108 H28 Q24 108 22 104 Z" fill="#fbf3e4" {...line} />
      {[
        [36, 62, 14, 10],
        [58, 56, 15, 11],
        [80, 62, 14, 10],
        [48, 74, 13, 9],
        [70, 74, 13, 9],
      ].map(([cx, cy, rx, ry]) => (
        <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill="#d69538" {...line} strokeWidth={2.2} />
      ))}
      <path d="M86 40 H106 L104 56 Q104 58 102 58 H90 Q88 58 88 56 Z" fill="#c4231a" {...line} strokeWidth={2.2} />
    </g>
  ),
  can: (
    <g>
      <rect x={38} y={20} width={44} height={86} rx={9} fill="#c4321a" {...line} />
      <ellipse cx={60} cy={22} rx={22} ry={6} fill="#d9dcdf" {...line} strokeWidth={2.2} />
      <path d="M38 46 H82 M38 82 H82" stroke="#ffbe2e" strokeWidth={6} />
      <circle cx={60} cy={64} r={12} fill="#fbf3e4" stroke={INK} strokeWidth={2.2} />
      <path d="M54 64 Q60 56 66 64" stroke={INK} strokeWidth={2.4} fill="none" />
    </g>
  ),
  lemonade: (
    <g>
      <path d="M74 10 L66 52" stroke="#c4321a" strokeWidth={5} strokeLinecap="round" />
      <path d="M34 30 H86 L80 104 Q79 108 75 108 H45 Q41 108 40 104 Z" fill="#fff4dc" {...line} />
      <path d="M37 50 H83 L79 102 Q78 105 75 105 H45 Q42 105 41 102 Z" fill="#e6ec8a" />
      <circle cx={46} cy={36} r={13} fill="#c9df5a" {...line} strokeWidth={2.2} />
      <path d="M46 25 V47 M35 36 H57" stroke="#f3f7c9" strokeWidth={2} />
      <rect x={52} y={64} width={10} height={10} rx={2} fill="#ffffff" opacity={0.8} />
      <rect x={64} y={78} width={9} height={9} rx={2} fill="#ffffff" opacity={0.8} />
    </g>
  ),
  tea: (
    <g>
      <path d="M72 8 L64 52" stroke="#2a1d17" strokeWidth={5} strokeLinecap="round" />
      <path d="M34 30 H86 L80 104 Q79 108 75 108 H45 Q41 108 40 104 Z" fill="#fff4dc" {...line} />
      <path d="M37 46 H83 L79 102 Q78 105 75 105 H45 Q42 105 41 102 Z" fill="#d9822b" />
      <path d="M44 38 Q52 26 62 36 Q54 46 44 38 Z" fill="#f7a35c" {...line} strokeWidth={2} />
      <rect x={56} y={62} width={10} height={10} rx={2} fill="#fff1dc" opacity={0.7} />
    </g>
  ),
  water: (
    <g>
      <path d="M50 12 H70 V24 Q86 34 86 52 V102 Q86 108 80 108 H40 Q34 108 34 102 V52 Q34 34 50 24 Z" fill="#cfe9f2" {...line} />
      <rect x={48} y={6} width={24} height={10} rx={3} fill="#4f8fb0" {...line} strokeWidth={2.2} />
      <rect x={34} y={58} width={52} height={24} fill="#4f8fb0" />
      <path d="M44 70 Q52 64 60 70 Q68 76 76 70" stroke="#fbf3e4" strokeWidth={3} fill="none" />
    </g>
  ),
  shake: (
    <g>
      <path d="M70 4 L62 40" stroke="#c4321a" strokeWidth={5} strokeLinecap="round" />
      <path d="M32 40 Q34 22 60 24 Q86 22 88 40 Z" fill="#fffaf1" {...line} />
      <circle cx={60} cy={20} r={6} fill="#c4231a" {...line} strokeWidth={2} />
      <path d="M34 40 H86 L78 104 Q77 108 73 108 H47 Q43 108 42 104 Z" fill="#d9a066" {...line} />
      <path d="M40 58 Q60 64 80 58" stroke="#9a5a26" strokeWidth={3} fill="none" />
    </g>
  ),
  brownie: (
    <g>
      <ellipse cx={60} cy={96} rx={46} ry={12} fill="#fbf3e4" {...line} />
      <path d="M28 66 L74 58 L92 70 L92 90 L46 98 L28 86 Z" fill="#4a2618" {...line} />
      <path d="M28 66 L46 78 L92 70 M46 78 V98" stroke={INK} strokeWidth={2.2} fill="none" />
      <circle cx={62} cy={52} r={16} fill="#fff4dc" {...line} />
      <path d="M50 60 Q56 68 62 62 Q68 70 74 60" fill="#fff4dc" stroke={INK} strokeWidth={2} />
    </g>
  ),
}

export default function ProductArt({ kind, className }: { kind: ProductArtKind; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
      {drawings[kind]}
    </svg>
  )
}
