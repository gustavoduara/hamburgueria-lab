import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { CircleGeometry, CylinderGeometry, DoubleSide, MeshStandardMaterial, type Group, type Mesh } from 'three'
import { drawMark, drawWordmark } from '../../brand/drawLogo'
import { palette } from '../../house'
import type { WrapId } from '../../data/ingredients'
import { seededRandom } from '../../lib/random'
import { useActivity } from '../activity'
import { BOARD_TOP } from '../constants'
import { makeTexture } from '../textures'
import { clamp, easeInOutCubic, easeOutBack, easeOutCubic, now } from '../time'
import type { ViewState } from '../view'
import { WRAP_SECONDS } from '../../stage/timing'

export const WRAP_TIME = WRAP_SECONDS
const SEGMENTS = 72

// Papel do embrulho com a marca carimbada: kraft com fibras ou xadrez de lanchonete.
function paperTexture(style: WrapId) {
  return makeTexture(`papel-${style}`, 1024, 512, (ctx, w, h) => {
    const rand = seededRandom(style === 'kraft' ? 71 : 72)
    if (style === 'kraft') {
      ctx.fillStyle = '#c69a63'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 2600; i++) {
        ctx.strokeStyle = `rgba(${rand() > 0.5 ? '120, 82, 40' : '235, 205, 160'}, ${0.08 + rand() * 0.14})`
        ctx.lineWidth = 0.6 + rand()
        const x = rand() * w
        const y = rand() * h
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + (rand() - 0.5) * 30, y + (rand() - 0.5) * 8)
        ctx.stroke()
      }
    } else {
      const size = 32
      for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
          const red = (x / size + y / size) % 2 === 0
          ctx.fillStyle = red ? '#c4321a' : '#fbf3e4'
          ctx.fillRect(x, y, size, size)
        }
      }
      ctx.fillStyle = 'rgba(196, 50, 26, 0.35)'
      for (let y = 0; y < h; y += size) ctx.fillRect(0, y + size / 2 - 3, w, 6)
      for (let x = 0; x < w; x += size) ctx.fillRect(x + size / 2 - 3, 0, 6, h)
    }
    // carimbos da marca, em fileiras desencontradas
    ctx.globalAlpha = style === 'kraft' ? 0.5 : 0.92
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * 256 + (row % 2) * 128 + 30
        const y = 60 + row * 160
        if (style === 'xadrez') {
          ctx.fillStyle = '#fbf3e4'
          ctx.beginPath()
          ctx.roundRect(x - 12, y - 10, 238, 76, 30)
          ctx.fill()
        }
        drawMark(ctx, x, y - 4, 64)
        drawWordmark(ctx, x + 70, y + 8, 44, palette.ink, 142)
      }
    }
    ctx.globalAlpha = 1
  })
}

const stickerTexture = () =>
  makeTexture('selo', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = palette.mustard
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = palette.ink
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, w / 2 - 8, 0, Math.PI * 2)
    ctx.stroke()
    drawMark(ctx, 38, 38, 180)
  })

// Cilindro aberto com a borda de cima amassada. A ordem dos triângulos vai dando a volta,
// então mostrar só uma parte deles faz o papel "fechar" em volta do burger.
function paperGeometry() {
  const geometry = new CylinderGeometry(1, 1, 1, SEGMENTS, 1, true)
  geometry.translate(0, 0.5, 0)
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 0.5) continue
    const angle = Math.atan2(position.getX(i), position.getZ(i))
    position.setY(i, 1 + 0.03 * Math.sin(angle * 26) + 0.02 * Math.sin(angle * 7))
  }
  geometry.computeVertexNormals()
  return geometry
}

type Props = { wrapped: boolean; style: WrapId; height: number; view: ViewState; instant: boolean }

// Embrulho que sobe por baixo do burger, dá a volta e ganha o selo da casa na frente.
export default function Wrap({ wrapped, style, height, view, instant }: Props) {
  const activity = useActivity()
  const group = useRef<Group>(null)
  const paper = useRef<Mesh>(null)
  const sticker = useRef<Mesh>(null)
  const geometry = useMemo(paperGeometry, [])
  const stickerGeometry = useMemo(() => new CircleGeometry(0.27, 32), [])
  const material = useMemo(
    () => new MeshStandardMaterial({ map: paperTexture(style), side: DoubleSide, roughness: 0.86 }),
    [style],
  )
  const stickerMaterial = useMemo(() => new MeshStandardMaterial({ map: stickerTexture(), roughness: 0.6 }), [])
  // começa quando "wrapped" liga; trocar o papel embrulha de novo para mostrar o novo
  const [start, setStart] = useState<number | null>(null)
  const [state, setState] = useState({ wrapped, style })
  if (state.wrapped !== wrapped || state.style !== style) {
    setState({ wrapped, style })
    setStart(wrapped ? (instant ? -Infinity : now()) : null)
  }
  // o selo fica virado para quem está olhando na hora de embrulhar
  const facing = useMemo(() => (start === null ? 0 : -view.yaw), [start, view])

  useEffect(
    () => () => {
      geometry.dispose()
      stickerGeometry.dispose()
      stickerMaterial.dispose()
    },
    [geometry, stickerGeometry, stickerMaterial],
  )
  useEffect(() => () => material.dispose(), [material])

  useFrame(() => {
    const node = group.current
    if (!node || !paper.current || !sticker.current) return
    if (start === null) {
      node.visible = false
      return
    }
    const p = clamp((now() - start) / WRAP_TIME)
    if (p < 1) activity.wake(0.3)
    node.visible = true
    const around = easeInOutCubic(clamp(p / 0.75))
    const rise = easeOutCubic(clamp(p / 0.6))
    const tighten = easeOutCubic(clamp((p - 0.35) / 0.65))
    const radius = 1.45 - 0.2 * tighten
    paper.current.scale.set(radius, height * (0.22 + 0.48 * rise), radius)
    geometry.setDrawRange(0, Math.max(6, Math.round(around * SEGMENTS) * 6))
    const pop = easeOutBack(clamp((p - 0.78) / 0.22), 2)
    sticker.current.scale.setScalar(Math.max(0.0001, pop))
    sticker.current.position.set(0, height * 0.42, radius + 0.015)
  })

  return (
    <group ref={group} position-y={BOARD_TOP} rotation-y={facing} visible={false}>
      {/* começa a dar a volta por trás e fecha na frente */}
      <mesh ref={paper} geometry={geometry} material={material} rotation-y={Math.PI} dispose={null} />
      <mesh ref={sticker} geometry={stickerGeometry} material={stickerMaterial} dispose={null} />
    </group>
  )
}
