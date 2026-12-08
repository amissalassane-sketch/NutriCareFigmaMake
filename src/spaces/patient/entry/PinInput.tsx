import { useCallback, useEffect, useRef, useState } from 'react'
import { Delete } from 'lucide-react'

export const PIN_LENGTH = 4

/** Saisie du code PIN : pavé à l'écran et clavier physique, validation automatique au 4e chiffre. */
export function usePin(onComplete: (pin: string) => void, enabled = true) {
  const [pin, setPin] = useState('')
  const pinRef = useRef('')
  const done = useRef(onComplete)
  done.current = onComplete

  const set = (value: string) => {
    pinRef.current = value
    setPin(value)
  }
  const push = useCallback((d: string) => {
    if (pinRef.current.length >= PIN_LENGTH) return
    const next = pinRef.current + d
    set(next)
    // Petit délai pour laisser voir le 4e point se remplir.
    if (next.length === PIN_LENGTH) setTimeout(() => done.current(next), 180)
  }, [])
  const pop = useCallback(() => set(pinRef.current.slice(0, -1)), [])
  const reset = useCallback(() => set(''), [])

  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (/^[0-9]$/.test(e.key)) push(e.key)
      else if (e.key === 'Backspace') pop()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled, push, pop])

  return { pin, push, pop, reset }
}

/** Points sur téléphone, 4 cases sur ordinateur (saisie au clavier). */
export function PinDots({ length, error = false }: { length: number; error?: boolean }) {
  return (
    <div role="status" aria-label={`${length} chiffre${length > 1 ? 's' : ''} sur ${PIN_LENGTH}`}>
      <div className="flex justify-center gap-4 lg:hidden" aria-hidden>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span
            key={i}
            className={`size-[18px] rounded-full transition ${
              error ? 'bg-amber' : i < length ? 'bg-ink' : 'border-2 border-muted'
            }`}
          />
        ))}
      </div>
      <div className="hidden justify-center gap-3 lg:flex" aria-hidden>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span
            key={i}
            className={`flex size-16 items-center justify-center rounded-2xl border-2 bg-white transition ${
              error ? 'border-amber' : i === length ? 'border-forest' : 'border-transparent'
            }`}
          >
            {(error || i < length) && <span className={`size-3.5 rounded-full ${error ? 'bg-amber' : 'bg-ink'}`} />}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Grand pavé numérique (téléphone et tablette). Sur ordinateur, on tape au clavier. */
export function PinPad({
  onDigit,
  onDelete,
  disabled = false,
}: {
  onDigit: (d: string) => void
  onDelete: () => void
  disabled?: boolean
}) {
  const key =
    'flex h-[52px] items-center justify-center rounded-[26px] bg-white font-title text-[26px] font-semibold text-ink transition hover:bg-lemon-soft active:bg-lemon disabled:opacity-40'
  return (
    <div className="grid grid-cols-3 gap-3 lg:hidden">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button key={d} type="button" disabled={disabled} onClick={() => onDigit(d)} className={key}>
          {d}
        </button>
      ))}
      <span />
      <button type="button" disabled={disabled} onClick={() => onDigit('0')} className={key}>
        0
      </button>
      <button type="button" disabled={disabled} onClick={onDelete} aria-label="Effacer" className={key}>
        <Delete size={26} strokeWidth={2} aria-hidden />
      </button>
    </div>
  )
}

export function DesktopPinHint() {
  return <p className="mt-4 hidden text-center text-[15px] text-muted lg:block">Tapez les 4 chiffres au clavier.</p>
}
