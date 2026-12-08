import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Drumstick, Fish, Wheat, X, type LucideIcon } from 'lucide-react'
import Chip from '../../../components/ui/Chip'
import PrimaryButton from '../../../components/ui/PrimaryButton'
import { budgetChoices, gridFoods, timeChoices, type Filters, type GridFood } from '../../../state/demoData'

// Icône de secours quand la photo de l'aliment n'est pas encore dans le projet.
const fallbackIcons: Partial<Record<GridFood, LucideIcon>> = { poisson: Fish, poulet: Drumstick, manioc: Wheat }

/** 3·4 · Ce que j'ai, mon budget, mon temps. */
export function FiltersForm({ initial, onApply }: { initial: Filters; onApply: (filters: Filters) => void }) {
  const [draft, setDraft] = useState(initial)
  useEffect(() => setDraft(initial), [initial])

  const toggle = (id: GridFood) =>
    setDraft((d) => ({ ...d, have: d.have.includes(id) ? d.have.filter((f) => f !== id) : [...d.have, id] }))

  return (
    <div className="flex flex-col">
      <h3 className="font-sans text-[17px] font-bold text-muted">Ce que vous avez déjà</h3>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {gridFoods.map((f) => {
          const on = draft.have.includes(f.id)
          const Icon = fallbackIcons[f.id] ?? Wheat
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(f.id)}
              className={`flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border-2 p-1.5 pb-2 transition ${
                on ? 'border-pine bg-lemon-soft' : 'border-white bg-white hover:border-line'
              }`}
            >
              {f.image ? (
                <img src={f.image} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
              ) : (
                <span className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-mist text-pine">
                  <Icon size={24} strokeWidth={2} aria-hidden />
                </span>
              )}
              <span className="max-w-full whitespace-nowrap text-center text-[13px] font-bold leading-tight tracking-tight text-ink min-[400px]:text-[14px]">{f.label}</span>
            </button>
          )
        })}
      </div>

      <h3 className="mt-5 font-sans text-[17px] font-bold text-muted">Budget pour ce repas</h3>
      <div role="radiogroup" aria-label="Budget pour ce repas" className="mt-3 grid grid-cols-4 gap-2">
        {budgetChoices.map((b) => (
          <Chip
            key={b.value}
            role="radio"
            aria-pressed={undefined}
            aria-checked={draft.budget === b.value}
            active={draft.budget === b.value}
            label={b.label}
            onClick={() => setDraft((d) => ({ ...d, budget: b.value }))}
            className="h-12 w-full justify-center whitespace-nowrap px-2"
          />
        ))}
      </div>

      <h3 className="mt-5 font-sans text-[17px] font-bold text-muted">Temps pour cuisiner</h3>
      <div role="radiogroup" aria-label="Temps pour cuisiner" className="mt-3 grid grid-cols-4 gap-2">
        {timeChoices.map((t) => (
          <Chip
            key={t.label}
            role="radio"
            aria-pressed={undefined}
            aria-checked={draft.minutes === t.value}
            active={draft.minutes === t.value}
            label={t.label}
            onClick={() => setDraft((d) => ({ ...d, minutes: t.value }))}
            className="h-12 w-full justify-center whitespace-nowrap px-2"
          />
        ))}
      </div>

      <PrimaryButton icon={ArrowRight} label="Voir mes options" className="mt-6" onClick={() => onApply(draft)} />
    </div>
  )
}

/** Panneau qui monte du bas (téléphone et tablette). */
export function FiltersSheet({
  open,
  initial,
  onClose,
  onApply,
}: {
  open: boolean
  initial: Filters
  onClose: () => void
  onApply: (filters: Filters) => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="filters-title"
        className="sheet-up pb-safe absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-[32px] bg-canvas px-5 pt-3"
      >
        <span className="mx-auto block h-1.5 w-12 rounded-full bg-line" aria-hidden />
        <div className="mt-3 flex items-center justify-between gap-4">
          <h2 id="filters-title" className="text-[24px] leading-tight text-ink">
            Ce que j'ai, mon budget, mon temps
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-ink hover:bg-lemon-soft"
          >
            <X size={24} strokeWidth={2} aria-hidden />
          </button>
        </div>
        <div className="mt-4 pb-4">
          <FiltersForm initial={initial} onApply={onApply} />
        </div>
      </div>
    </div>
  )
}
