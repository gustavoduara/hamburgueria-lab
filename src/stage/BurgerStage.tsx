import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { holdLoading, useLoaderVisible } from '../state/loader'
import { chooseMode, reportSlow, reportVerySlow, reviveAnimations, useQuality } from './quality'
import Icon from '../components/Icon'
import type { Layer } from '../burger/layers'
import type { WrapId } from '../data/ingredients'
import BurgerArt from '../components/art/BurgerArt'
import { supportsWebGL } from './webgl'
import { loadStage } from './loadStage'
import './stage.css'

// O 3D (three.js + react-three-fiber) fica num arquivo à parte, baixado só aqui.
let LazyStage = lazy(loadStage)

class StageBoundary extends Component<{ onError: () => void; children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.broken ? null : this.props.children
  }
}

type Props = {
  layers: Layer[]
  label: string
  flag?: boolean
  griddleOn?: boolean
  wrapped?: boolean
  wrapStyle?: WrapId
  onToggleWrap?: () => void // mostra o botão "Ver embrulhado"
}

// Palco do hambúrguer: 3D quando o aparelho permite; senão, a ilustração com o mesmo
// burger, e o pedido continua funcionando normalmente.
export default function BurgerStage({ layers, label, flag, griddleOn, wrapped, wrapStyle, onToggleWrap }: Props) {
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [ready, setReady] = useState(false)
  const [exploded, setExploded] = useState(false)
  const supported = supportsWebGL()

  // Mudou o burger: junta as camadas de novo para a novidade cair no lugar certo.
  const signature = layers.map((layer) => `${layer.id}:${layer.variant}`).join('|')
  const [seen, setSeen] = useState(signature)
  if (seen !== signature) {
    setSeen(signature)
    setExploded(false)
  }
  const toggle = () => setExploded((value) => !value)

  // A tela de carregamento espera o 3D desenhar o primeiro quadro; e o 3D só começa a
  // montar depois que ela some, para nenhum ingrediente cair escondido atrás dela.
  const loading = useLoaderVisible()
  const quality = useQuality()
  useEffect(() => {
    if (ready || failed || !supported) return
    return holdLoading()
  }, [ready, failed, supported])

  const art = <BurgerArt layers={layers} flag={flag} className="stage-art" title={label} />

  if (!supported || failed) {
    return (
      <div className="stage-fallback">
        {art}
        <p className="stage-note" role="status">
          O 3D não abriu neste aparelho, mas dá para montar e pedir normalmente.
          {supported && (
            <button
              type="button"
              className="btn ghost small"
              onClick={() => {
                // se o arquivo do 3D falhou ao baixar, tenta buscar de novo
                LazyStage = lazy(loadStage)
                setReady(false)
                setFailed(false)
                setAttempt((value) => value + 1)
              }}
            >
              Tentar de novo
            </button>
          )}
        </p>
      </div>
    )
  }

  return (
    <>
      {/* a ilustração segura o lugar enquanto o 3D chega */}
      {!ready && <div className="stage-fallback is-loading">{art}</div>}
      <StageBoundary key={attempt} onError={() => setFailed(true)}>
        <Suspense fallback={null}>
          <LazyStage
            layers={layers}
            label={label}
            griddleOn={griddleOn}
            wrapped={wrapped}
            wrapStyle={wrapStyle}
            exploded={exploded}
            hold={loading}
            mode={quality.mode}
            still={quality.still}
            onSlow={reportSlow}
            onVerySlow={reportVerySlow}
            onToggleExplode={toggle}
            onFail={() => setFailed(true)}
            onReady={() => setReady(true)}
          />
        </Suspense>
      </StageBoundary>
      {ready && (
        <button
          type="button"
          className="stage-quality"
          aria-pressed={quality.mode === 'leve'}
          onClick={() => chooseMode(quality.mode === 'leve' ? 'completo' : 'leve')}
          title="Modo leve: menos detalhes no 3D, para celulares mais simples"
        >
          <Icon name="flame" size={15} />
          {quality.mode === 'leve' ? 'Leve' : 'Completo'}
          {quality.auto && <span className="sr-only"> (escolhido automaticamente)</span>}
        </button>
      )}
      {ready && quality.still && (
        <p className="stage-still" role="status">
          Animações pausadas porque o 3D ficou lento neste aparelho.
          <button type="button" className="btn small mustard" onClick={reviveAnimations}>
            Religar animações
          </button>
        </p>
      )}
      {ready && layers.length > 1 && (
        <>
          <button type="button" className="stage-explode" aria-pressed={exploded} onClick={toggle}>
            <Icon name="layers" size={18} />
            {exploded ? 'Juntar' : 'Separar'}
          </button>
          {!exploded && !quality.still && (
            <p className="stage-hint" aria-hidden="true">
              <Icon name="rotate" size={15} />
              Toque para separar · arraste para girar
            </p>
          )}
          {onToggleWrap && !exploded && !quality.still && (
            <button type="button" className="stage-action" aria-pressed={!!wrapped} onClick={onToggleWrap}>
              {wrapped ? 'Desembrulhar' : 'Ver embrulhado'}
            </button>
          )}
        </>
      )}
    </>
  )
}
