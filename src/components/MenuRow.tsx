import type { ReactNode } from 'react'
import { Link } from 'wouter'

type Props = {
  href: string
  name: string
  description: string
  price: string
  art: ReactNode
  tags?: string[]
}

// Item do cardápio no formato de app de entrega: texto à esquerda, foto (aqui, desenho) à direita.
export default function MenuRow({ href, name, description, price, art, tags }: Props) {
  return (
    <li>
      <Link href={href} className="menu-row">
        <span className="menu-row-text">
          {tags && tags.length > 0 && (
            <span className="menu-row-tags">
              {tags.map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                </span>
              ))}
            </span>
          )}
          <strong>{name}</strong>
          <span className="menu-row-desc">{description}</span>
          <span className="menu-row-price">{price}</span>
        </span>
        <span className="menu-row-art">{art}</span>
      </Link>
    </li>
  )
}
