import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useLocation, useParams } from 'wouter'
import { findReadyBurger } from '../data/readyBurgers'
import { steps, type StepId } from '../data/ingredients'
import { builderReducer } from '../burger/builderReducer'
import { emptyBurger, missingSteps, sanitizeBurger, type BurgerConfig } from '../burger/config'
import { addBurger } from '../state/bag'
import { showToast } from '../state/toast'
import { loadingThen } from '../state/loader'
import { waitForStage } from '../stage/stageClock'
import { WRAP_SECONDS } from '../stage/timing'
import { supportsWebGL } from '../stage/webgl'
import { prefersReducedMotion } from '../lib/motionPreference'
import { layersOf } from '../burger/layers'
import { burgerPrice, priceChanges, priceOf } from '../burger/pricing'
import Icon from '../components/Icon'
import BurgerStage from '../stage/BurgerStage'
import PriceTicker from '../components/PriceTicker'
import { changePrice, money } from '../lib/money'
import { capital, dish, storageKey } from '../house'
import { readJSON, removeKey, writeJSON } from '../lib/storage'
import { useReducedMotion } from '../lib/motionPreference'
import StepPanel from './builder/StepPanels'
import '../styles/builder.css'

const DRAFT_KEY = storageKey('montador')

type Draft = { config: BurgerConfig; step: StepId; base?: string }

// O burger em montagem fica guardado só nesta aba, para não se perder ao trocar de página.
// Vindo de "Personalizar", começa com a receita do burger da casa.
function loadDraft(baseId?: string): Draft {
  const preset = findReadyBurger(baseId)
  if (preset) return { config: preset.config, step: 'pao', base: preset.id }
  const saved = readJSON<{ config?: unknown; step?: unknown; base?: unknown }>('session', DRAFT_KEY)
  const config = sanitizeBurger(saved?.config) ?? emptyBurger
  const step = steps.find((item) => item.id === saved?.step)?.id ?? 'pao'
  const base = findReadyBurger(typeof saved?.base === 'string' ? saved.base : undefined)?.id
  return { config, step, base }
}

function isStepDone(step: StepId, config: BurgerConfig) {
  switch (step) {
    case 'pao':
      return !!config.bun
    case 'carne':
      return !!config.meat
    case 'queijo':
      return config.cheeses.length > 0
    case 'extras':
      return config.toppings.length > 0
    case 'molhos':
      return config.sauces.length > 0
    case 'final':
      return false
  }
}

export default function BuilderPage() {
  const params = useParams<{ base?: string }>()
  const [, navigate] = useLocation()
  const [initial] = useState(() => loadDraft(params.base))
  const [config, dispatch] = useReducer(builderReducer, initial.config)
  const [step, setStep] = useState<StepId>(initial.step)
  const [base, setBase] = useState(initial.base)
  const preset = findReadyBurger(base)
  const [notice, setNotice] = useState('')
  // na finalização dá para ver como fica embrulhado antes de pedir
  const [previewWrap, setPreviewWrap] = useState(false)
  // depois de clicar em adicionar: o pão já fechou, agora o burger é embrulhado
  const [closing, setClosing] = useState<null | 'finalizar' | 'continuar'>(null)
  const reduced = useReducedMotion()
  const stepHead = useRef<HTMLDivElement>(null)

  const index = steps.findIndex((item) => item.id === step)
  const info = steps[index]
  const next = steps[index + 1]
  // burger com preço de cardápio: cada etapa mostra só a diferença do que foi trocado
  const listed = preset?.price !== undefined ? preset : undefined
  const total = burgerPrice(config, listed)
  const stepPrice = listed ? changePrice(priceChanges(config, listed)[step]) : money(priceOf(config)[step])
  const layers = useMemo(() => layersOf(config, { withTop: step === 'final' }), [config, step])
  const missing = missingSteps(config)
  const blocked = info.required && missing.includes(step)

  useEffect(() => writeJSON('session', DRAFT_KEY, { config, step, base }), [config, step, base])

  // A receita já foi copiada para o rascunho: o endereço volta a ser /montar, assim
  // recarregar a página não apaga o que a pessoa mudou.
  useEffect(() => {
    if (params.base) navigate('/montar', { replace: true })
  }, [params.base, navigate])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3400)
    return () => clearTimeout(timer)
  }, [notice])

  function go(target: StepId) {
    setStep(target)
    setNotice('')
    setPreviewWrap(false)
    requestAnimationFrame(() =>
      stepHead.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }),
    )
  }

  function add(then: 'finalizar' | 'continuar') {
    if (missing.length) {
      setNotice(missing[0] === 'pao' ? 'Falta escolher o pão.' : 'Falta escolher a carne.')
      go(missing[0])
      return
    }
    setClosing(then)
  }

  // Espera o embrulho (e qualquer ingrediente ainda caindo) antes de abrir a tela de
  // carregamento, colocar na sacola e sair da página.
  useEffect(() => {
    if (!closing) return
    let cancelled = false
    const wrap = supportsWebGL() && !prefersReducedMotion() ? WRAP_SECONDS * 1000 + 350 : 150
    const timer = setTimeout(async () => {
      await waitForStage()
      if (cancelled) return
      loadingThen('Colocando na sacola...', 800, () => {
        addBurger(config, 1, base)
        removeKey('session', DRAFT_KEY)
        if (closing === 'finalizar') navigate('/finalizar')
        else {
          navigate('/')
          showToast(`${capital(dish)} na sacola!`, { href: '/sacola', label: 'Ver sacola' })
        }
      })
    }, wrap)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [closing]) // config e base não mudam enquanto embrulha: os botões ficam travados

  function goNext() {
    if (blocked) {
      setNotice(step === 'pao' ? 'Escolha um pão para continuar.' : 'Escolha o tipo de carne para continuar.')
      return
    }
    if (next) go(next.id)
  }

  const description = layers.length
    ? `Prévia do hambúrguer com ${layers.map((layer) => layer.name).join(', ')}`
    : 'Prévia vazia: escolha um pão para começar'

  return (
    <div className="builder wrap">
      <section className="builder-stage" aria-label="Prévia do seu hambúrguer">
        <div className="stage-frame">
          <BurgerStage
            layers={layers}
            flag={config.flag}
            label={description}
            griddleOn={step === 'carne' || step === 'queijo'}
            wrapped={!!closing || (step === 'final' && previewWrap)}
            wrapStyle={config.wrap}
            onToggleWrap={step === 'final' && !closing ? () => setPreviewWrap((on) => !on) : undefined}
          />
          {!layers.length && <p className="stage-empty">Escolha um pão para começar a empilhar</p>}
        </div>
      </section>

      <section className="builder-panel">
        <header className="builder-head">
          <div>
            <h1>{preset ? 'Personalize' : 'Monte o seu'}</h1>
            {preset && <p className="hint">Partindo do {preset.name}. Mude o que quiser.</p>}
          </div>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => {
              dispatch({ type: 'reset' })
              setBase(undefined)
              go('pao')
            }}
          >
            Recomeçar
          </button>
        </header>

        <nav className="step-tabs" aria-label="Etapas do montador">
          {steps.map((item, i) => {
            const done = isStepDone(item.id, config)
            return (
              <button
                key={item.id}
                type="button"
                className={done ? 'is-done' : undefined}
                aria-current={item.id === step ? 'step' : undefined}
                onClick={() => go(item.id)}
              >
                <span className="step-num">{done ? <Icon name="check" size={15} strokeWidth={3} /> : i + 1}</span>
                {item.short}
              </button>
            )
          })}
        </nav>

        <div className="step-head" ref={stepHead}>
          <div>
            <span className="eyebrow">
              Etapa {index + 1} de {steps.length}
            </span>
            <h2>{info.title}</h2>
            <p className="hint">{info.rule}</p>
          </div>
          <span className="step-price" aria-label={`Nesta etapa: ${stepPrice}`}>
            {stepPrice}
          </span>
        </div>

        <p className="notice" role="status" aria-live="polite">
          {notice}
        </p>

        <StepPanel step={step} base={preset} config={config} dispatch={dispatch} notify={setNotice} />
      </section>

      <div className={next ? 'builder-bar' : 'builder-bar is-last'}>
        <div className="bar-total">
          <small>Total</small>
          <PriceTicker cents={total} className="bar-price" />
          <span className="sr-only" aria-live="polite">
            Total: {money(total)}
          </span>
        </div>
        <div className="bar-actions">
          {index > 0 && (
            <button
              type="button"
              className="btn ghost square"
              onClick={() => go(steps[index - 1].id)}
              aria-label="Voltar para a etapa anterior"
            >
              <Icon name="back" />
            </button>
          )}
          {next && (
            <button type="button" className="btn" aria-disabled={blocked || undefined} onClick={goNext}>
              Próximo: {next.short}
              <Icon name="next" size={18} />
            </button>
          )}
        </div>
        {!next && (
          <div className="bar-add">
            <button type="button" className="btn" disabled={!!closing} onClick={() => add('finalizar')}>
              Adicionar e finalizar
            </button>
            <button type="button" className="btn ghost" disabled={!!closing} onClick={() => add('continuar')}>
              Adicionar e continuar pedindo
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
