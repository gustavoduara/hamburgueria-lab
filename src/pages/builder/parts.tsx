import type { ReactNode } from 'react'
import Icon from '../../components/Icon'
import { layerHeight, type Layer, type LayerKind } from '../../burger/layers'

// Camada de exemplo para desenhar a amostra de cada opção.
export function sample(kind: LayerKind, variant: string, color: string): Layer {
  return { id: `amostra-${kind}-${variant}`, kind, variant, color, name: '', height: layerHeight(kind, variant), step: 'pao' }
}

type OptionCardProps = {
  pressed: boolean
  blocked?: boolean // passou do limite: continua clicável para explicar o motivo
  onClick: () => void
  art: ReactNode
  name: string
  detail?: string
  price: string
  children?: ReactNode
  role?: 'radio'
}

export function OptionCard({ pressed, blocked, onClick, art, name, detail, price, children, role }: OptionCardProps) {
  return (
    <div className={['option', pressed && 'is-on', blocked && 'is-blocked'].filter(Boolean).join(' ')}>
      <button
        type="button"
        className="option-main"
        role={role}
        aria-pressed={role ? undefined : pressed}
        aria-checked={role ? pressed : undefined}
        aria-disabled={blocked || undefined}
        onClick={onClick}
      >
        <span className="option-art">{art}</span>
        <span className="option-text">
          <span className="option-name">{name}</span>
          {detail && <span className="option-detail">{detail}</span>}
          <span className="option-price">{price}</span>
        </span>
        <span className="option-check" aria-hidden="true">
          {pressed && <Icon name="check" size={16} strokeWidth={3} />}
        </span>
      </button>
      {children}
    </div>
  )
}

type StepperProps = {
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  label: string
  unit?: (value: number) => string
}

export function Stepper({ value, min, max, onChange, label, unit }: StepperProps) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Diminuir ${label}`}>
        <Icon name="minus" size={18} strokeWidth={2.6} />
      </button>
      <output aria-live="polite">{unit ? unit(value) : value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Aumentar ${label}`}>
        <Icon name="plus" size={18} strokeWidth={2.6} />
      </button>
    </div>
  )
}

type SegmentedProps<T extends string> = {
  label: string
  options: { id: T; name: string; description?: string }[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
}

export function Segmented<T extends string>({ label, options, value, onChange, disabled }: SegmentedProps<T>) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label} aria-disabled={disabled || undefined}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={option.id === value}
          disabled={disabled}
          onClick={() => onChange(option.id)}
        >
          <strong>{option.name}</strong>
          {option.description && <small>{option.description}</small>}
        </button>
      ))}
    </div>
  )
}

export function Counter({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <span className={value >= max ? 'counter is-full' : 'counter'}>
      {value} de {max} {label}
    </span>
  )
}
