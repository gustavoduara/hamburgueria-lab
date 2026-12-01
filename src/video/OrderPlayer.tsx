import { useMemo, useRef } from 'react'
import { Player, type PlayerRef } from '@remotion/player'
import { layersOf } from '../burger/layers'
import Icon from '../components/Icon'
import { useReducedMotion } from '../lib/motionPreference'
import type { Order } from '../state/order'
import OrderVideo, { DURATION, FPS, SIZE, type OrderVideoProps, type VideoItem } from './OrderVideo'

// Toca a animação do pedido (Remotion) dentro da página. Com "menos movimento" ligado,
// mostra o último quadro parado e deixa a pessoa tocar se quiser.
export default function OrderPlayer({ order }: { order: Order }) {
  const reduced = useReducedMotion()
  const player = useRef<PlayerRef>(null)
  const inputProps = useMemo<OrderVideoProps>(() => {
    const items: VideoItem[] = order.lines.map((line) =>
      line.art.kind === 'burger'
        ? { kind: 'burger', layers: layersOf(line.art.config, { withTop: true }), flag: line.art.config.flag }
        : { kind: 'product', art: line.art.art },
    )
    // o primeiro burger do pedido é o que vai para a sacola na animação
    items.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'burger' ? -1 : 1))
    return { number: order.number, items }
  }, [order])

  return (
    <div className="order-player">
      <div className="order-frame">
        <Player
          ref={player}
          component={OrderVideo}
          inputProps={inputProps}
          durationInFrames={DURATION}
          fps={FPS}
          compositionWidth={SIZE}
          compositionHeight={SIZE}
          autoPlay={!reduced}
          initialFrame={reduced ? DURATION - 1 : 0}
          loop={false}
          controls={false}
          clickToPlay={false}
          moveToBeginningWhenEnded={false}
          acknowledgeRemotionLicense
          // a animação não tem som: sem elementos de áudio reservados
          numberOfSharedAudioTags={0}
          style={{ width: '100%', aspectRatio: '1 / 1' }}
        />
      </div>
      <button
        type="button"
        className="btn ghost small"
        onClick={() => {
          player.current?.seekTo(0)
          player.current?.play()
        }}
      >
        <Icon name="rotate" size={18} /> Ver a animação de novo
      </button>
    </div>
  )
}
