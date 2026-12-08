import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Check, Database, RotateCcw } from 'lucide-react'
import { useAppState, type View } from '../state/AppStateProvider'

const options: { view: View; label: string }[] = [
  { view: 'nutritionist', label: 'Dr Tokpo' },
  { view: 'patient', label: 'Awa' },
]

type Position = { x: number; y: number }
type Edge = 'left' | 'right' | 'top' | 'bottom'
type SavedPosition = { edge: Edge; ratio: number }
type SavedPositions = { mobile?: SavedPosition; desktop?: SavedPosition }
type DragStart = {
  pointerX: number
  pointerY: number
  offsetX: number
  offsetY: number
  moved: boolean
}

const POSITION_KEY = 'nutricare-demo-button-position-v1'
const DRAG_THRESHOLD = 6

function isMobile() {
  return window.innerWidth < 768
}

function getBounds(width: number, height: number) {
  const mobile = isMobile()
  const side = mobile ? 16 : 24
  const top = mobile ? 54 : 24
  // Sur téléphone, cette réserve garde le bouton au-dessus des onglets et de la zone sûre basse.
  const bottom = mobile ? 130 : 24
  return {
    minX: side,
    maxX: Math.max(side, window.innerWidth - width - side),
    minY: top,
    maxY: Math.max(top, window.innerHeight - height - bottom),
  }
}

function readSavedPositions(): SavedPositions {
  try {
    return JSON.parse(window.localStorage.getItem(POSITION_KEY) ?? '{}') as SavedPositions
  } catch {
    return {}
  }
}

/** Contrôle flottant réservé au prototype. L'état partagé reste intact au changement de vue. */
export default function DemoSwitcher() {
  const { state, dispatch } = useAppState()
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<Position | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const positionRef = useRef<Position | null>(null)
  const dragStart = useRef<DragStart | null>(null)
  const plan = state.plans.find((p) => p.patientId === 'awa')
  const canPublish = !plan?.published || !plan.dinnerOptions.some((o) => o.id === state.prefilledDinnerOption.id)

  const placeFromStorage = () => {
    const button = buttonRef.current
    if (!button) return
    const bounds = getBounds(button.offsetWidth, button.offsetHeight)
    const mode = isMobile() ? 'mobile' : 'desktop'
    const saved = readSavedPositions()[mode]
    const edge = saved?.edge ?? (mode === 'mobile' ? 'left' : 'right')
    const ratio = Math.min(1, Math.max(0, saved?.ratio ?? 1))
    const x = bounds.minX + (bounds.maxX - bounds.minX) * ratio
    const y = bounds.minY + (bounds.maxY - bounds.minY) * ratio
    const next = {
      x: edge === 'left' ? bounds.minX : edge === 'right' ? bounds.maxX : x,
      y: edge === 'top' ? bounds.minY : edge === 'bottom' ? bounds.maxY : y,
    }
    positionRef.current = next
    setPosition(next)
  }

  useLayoutEffect(() => {
    placeFromStorage()
    const onResize = () => placeFromStorage()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const updatePosition = (next: Position) => {
    positionRef.current = next
    setPosition(next)
  }

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const start = dragStart.current
    const button = buttonRef.current
    if (!start || !button) return
    const distance = Math.hypot(event.clientX - start.pointerX, event.clientY - start.pointerY)
    if (!start.moved && distance < DRAG_THRESHOLD) return
    start.moved = true
    setOpen(false)
    const bounds = getBounds(button.offsetWidth, button.offsetHeight)
    updatePosition({
      x: Math.min(bounds.maxX, Math.max(bounds.minX, event.clientX - start.offsetX)),
      y: Math.min(bounds.maxY, Math.max(bounds.minY, event.clientY - start.offsetY)),
    })
  }

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const start = dragStart.current
    const button = buttonRef.current
    dragStart.current = null
    if (!start || !button) return
    if (!start.moved) {
      setOpen((value) => !value)
      return
    }
    const bounds = getBounds(button.offsetWidth, button.offsetHeight)
    const current = positionRef.current ?? { x: bounds.minX, y: bounds.maxY }
    const distances: Record<Edge, number> = {
      left: current.x - bounds.minX,
      right: bounds.maxX - current.x,
      top: current.y - bounds.minY,
      bottom: bounds.maxY - current.y,
    }
    const edge = (Object.keys(distances) as Edge[]).reduce((closest, candidate) =>
      distances[candidate] < distances[closest] ? candidate : closest,
    )
    const snapped = {
      x: edge === 'left' ? bounds.minX : edge === 'right' ? bounds.maxX : current.x,
      y: edge === 'top' ? bounds.minY : edge === 'bottom' ? bounds.maxY : current.y,
    }
    updatePosition(snapped)
    const vertical = edge === 'left' || edge === 'right'
    const range = vertical ? bounds.maxY - bounds.minY : bounds.maxX - bounds.minX
    const offset = vertical ? snapped.y - bounds.minY : snapped.x - bounds.minX
    const mode = isMobile() ? 'mobile' : 'desktop'
    try {
      window.localStorage.setItem(
        POSITION_KEY,
        JSON.stringify({
          ...readSavedPositions(),
          [mode]: { edge, ratio: range > 0 ? offset / range : 0 },
        }),
      )
    } catch {
      // La position reste utilisable pendant la session si le stockage est indisponible.
    }
    event.currentTarget.releasePointerCapture(event.pointerId)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setOpen((value) => !value)
    }
  }

  const opensUp = position ? position.y > window.innerHeight / 2 : true
  const alignsRight = position ? position.x > window.innerWidth / 2 : false

  return (
    <>
      {open && <button type="button" aria-label="Fermer le panneau de démo" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />}
      <div className="fixed z-50" style={position ? { left: position.x, top: position.y } : { visibility: 'hidden' }}>
        {open && (
          <div
            role="dialog"
            aria-label="Données de démonstration"
            className={`absolute w-72 rounded-3xl border border-line bg-white p-4 shadow-xl ${
              opensUp ? 'bottom-full mb-3' : 'top-full mt-3'
            } ${alignsRight ? 'right-0' : 'left-0'}`}
          >
            <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted">Vue de la démo</p>
            <div role="radiogroup" aria-label="Vue de démo" className="mt-3 grid grid-cols-2 gap-2">
              {options.map((o) => {
                const active = state.ui.view === o.view
                return (
                  <button
                    key={o.view}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => dispatch({ type: 'setView', view: o.view })}
                    className={`flex h-11 items-center justify-center gap-2 rounded-2xl px-3 text-[15px] transition ${
                      active ? 'bg-lemon font-bold text-ink' : 'bg-canvas text-muted hover:text-ink'
                    }`}
                  >
                    {active && <Check size={17} strokeWidth={2} aria-hidden />}
                    {o.label}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <button
                type="button"
                disabled={!canPublish}
                onClick={() => {
                  dispatch({ type: 'publishDemoPlan' })
                  setOpen(false)
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-bold text-ink transition hover:bg-lemon-soft disabled:cursor-not-allowed disabled:text-muted disabled:opacity-60"
              >
                <Check size={19} strokeWidth={2} aria-hidden />
                {canPublish ? 'Publier le plan de démo' : 'Plan de démo publié'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Réinitialiser la démo ? Tous les changements seront effacés.')) {
                    dispatch({ type: 'resetDemo' })
                    setOpen(false)
                  }
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] text-muted transition hover:bg-canvas hover:text-ink"
              >
                <RotateCcw size={19} strokeWidth={2} aria-hidden />
                Réinitialiser la démo
              </button>
            </div>
          </div>
        )}
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragStart.current = null
            placeFromStorage()
          }}
          onKeyDown={handleKeyDown}
          className="flex h-10 touch-none select-none items-center gap-2 rounded-full border border-line bg-white px-3 text-pine shadow-md transition hover:bg-lemon-soft active:cursor-grabbing"
        >
          <Database size={16} strokeWidth={2} aria-hidden />
          <span className="text-[11px] font-bold uppercase tracking-[0.08em]">Données démo</span>
        </button>
      </div>
    </>
  )
}
