import { useMemo } from 'react'
import type { BurgerConfig } from '../burger/config'
import { layersOf } from '../burger/layers'
import type { ProductArtKind } from '../data/products'
import BurgerArt from './art/BurgerArt'
import ProductArt from './art/ProductArt'

type Props = { art: { kind: 'burger'; config: BurgerConfig } | { kind: 'product'; art: ProductArtKind }; className?: string }

// Miniatura de um item da sacola ou do pedido: burger desenhado ou acompanhamento.
export default function ItemArt({ art, className }: Props) {
  const config = art.kind === 'burger' ? art.config : null
  const layers = useMemo(() => (config ? layersOf(config, { withTop: true }) : []), [config])
  if (art.kind === 'product') return <ProductArt kind={art.art} className={className} />
  return <BurgerArt layers={layers} flag={art.config.flag} className={className} />
}
