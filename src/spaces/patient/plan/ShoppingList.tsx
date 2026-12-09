import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronDown, MessageCircle, ShoppingBasket } from 'lucide-react'
import { patientIdOf, useAppState } from '../../../state/AppStateProvider'
import { hasIngredient, type Ingredient, type Plan } from '../../../state/demoData'

const fcfa = (n: number) => `${n.toLocaleString('fr-FR').replace(/ | /g, ' ')} FCFA`

/**
 * Liste de courses du marché, faite à partir du plan (déjeuners et dîners prévus).
 * Ce que le patient a déjà à la maison (ses filtres) est coché d'avance.
 * Les cases cochées restent sur le téléphone ; la liste part sur WhatsApp en un geste.
 */
export default function ShoppingList({ plan }: { plan: Plan }) {
  const { state } = useAppState()
  const patientId = patientIdOf(state)
  const filters = state.filters[patientId]
  const storageKey = `nutricare-courses-${patientId}-${plan.updatedAt}`

  const items = useMemo(() => {
    const byId = new Map<string, Ingredient & { meals: number }>()
    for (const option of [...plan.otherMeals.dejeuner, ...plan.dinnerOptions]) {
      for (const i of option.ingredients) {
        const prev = byId.get(i.id)
        byId.set(i.id, { ...i, price: Math.max(prev?.price ?? 0, i.price), meals: (prev?.meals ?? 0) + 1 })
      }
    }
    return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label, 'fr'))
  }, [plan])

  const [done, setDone] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) return new Set(JSON.parse(saved) as string[])
    } catch {
      /* stockage indisponible : on part de ce qui est déjà à la maison */
    }
    return new Set(filters ? items.filter((i) => hasIngredient(i, filters)).map((i) => i.id) : [])
  })
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...done]))
    } catch {
      /* rien à faire */
    }
  }, [done, storageKey])

  if (!items.length) return null
  const left = items.filter((i) => !done.has(i.id))
  const total = left.reduce((n, i) => n + i.price, 0)
  const toggle = (id: string) => {
    const next = new Set(done)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setDone(next)
  }
  const text = ['Ma liste de courses NutriCare :', ...left.map((i) => `• ${i.label} (${fcfa(i.price)})`), '', `Total estimé : ${fcfa(total)}`].join('\n')

  return (
    <details className="group self-start rounded-3xl bg-white p-5 open:pb-6 md:p-6">
      <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lemon text-ink">
          <ShoppingBasket size={22} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-sans text-[18px] font-bold text-ink">Ma liste de courses</span>
          <span className="block text-[15px] text-muted">
            {left.length ? `${left.length} à acheter · environ ${fcfa(total)}` : 'Tout est acheté'}
          </span>
        </span>
        <ChevronDown size={22} aria-hidden className="shrink-0 text-muted transition group-open:rotate-180" />
      </summary>

      <ul className="mt-4 flex flex-col">
        {items.map((i) => {
          const on = done.has(i.id)
          return (
            <li key={i.id} className="border-b border-line last:border-0">
              <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(i.id)} className="flex min-h-12 w-full items-center gap-3 py-2 text-left">
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-md border-2 ${on ? 'border-forest bg-forest text-white' : 'border-line bg-white'}`}>
                  {on && <Check size={16} strokeWidth={3} aria-hidden />}
                </span>
                <span className={`min-w-0 flex-1 text-[16px] ${on ? 'text-muted line-through' : 'text-ink'}`}>{i.label}</span>
                <span className={`shrink-0 text-[15px] tabular-nums ${on ? 'text-muted' : 'font-bold text-ink'}`}>{fcfa(i.price)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-[14px] text-muted">Prix indicatifs du marché. Ce que vous avez déjà à la maison est coché.</p>
      {left.length > 0 && (
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener"
          className="mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-forest font-bold text-white"
        >
          <MessageCircle size={20} aria-hidden /> Envoyer la liste sur WhatsApp
        </a>
      )}
    </details>
  )
}
