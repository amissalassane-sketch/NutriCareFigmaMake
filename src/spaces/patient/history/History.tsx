import { useState } from 'react'
import { EyeOff } from 'lucide-react'
import Badge from '../../../components/ui/Badge'
import MealImage from '../../../components/ui/MealImage'
import { useAppState, patientIdOf } from '../../../state/AppStateProvider'
import {
  changeKinds,
  dayLabel,
  demoNow,
  findPlanOption,
  mealMomentLabels,
  mealMoments,
  skipReasons,
  weekStart,
  type ConfirmedMeal,
  type MealStatus,
} from '../../../state/demoData'

type Week = 'this' | 'last'

const weeks: { value: Week; label: string }[] = [
  { value: 'this', label: 'Cette semaine' },
  { value: 'last', label: 'Semaine dernière' },
]

const totals: { status: MealStatus; label: string }[] = [
  { status: 'suivi', label: 'Suivis' },
  { status: 'change', label: 'Changés' },
  { status: 'saute', label: 'Sautés' },
]

/** Détail du changement ou raison du repas sauté ; rien pour un repas suivi. */
function detail(meal: ConfirmedMeal) {
  if (meal.status === 'change') {
    const what = (meal.changes ?? []).map((c) => changeKinds[c]).join(', ')
    return [what, meal.changeNote].filter(Boolean).join(' · ') || 'Changé'
  }
  if (meal.status === 'saute') return meal.skipReason ? skipReasons[meal.skipReason] : 'Pas pris'
  return null
}

/** 13 · Historique : totaux de la semaine et repas passés groupés par jour. */
export default function History() {
  const { state } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const [week, setWeek] = useState<Week>('this')
  const plan = state.plans.find((p) => p.patientId === PATIENT_ID)!
  const doctor = state.nutritionist.name

  const start = weekStart(demoNow())
  if (week === 'last') start.setDate(start.getDate() - 7)
  const end = new Date(start)
  end.setDate(start.getDate() + 7)

  const meals = state.confirmedMeals
    .filter((m) => m.patientId === PATIENT_ID)
    .filter((m) => {
      const d = new Date(m.date)
      return d >= start && d < end
    })
    // Le plus récent d'abord : par jour, puis par moment du repas, puis par heure.
    .sort((a, b) => {
      const day = new Date(b.date).setHours(0, 0, 0, 0) - new Date(a.date).setHours(0, 0, 0, 0)
      if (day) return day
      const moment = mealMoments.indexOf(b.moment) - mealMoments.indexOf(a.moment)
      return moment || b.date.localeCompare(a.date)
    })

  const groups: { label: string; meals: ConfirmedMeal[] }[] = []
  for (const m of meals) {
    const label = dayLabel(m.date)
    const last = groups[groups.length - 1]
    if (last?.label === label) last.meals.push(m)
    else groups.push({ label, meals: [m] })
  }

  return (
    <div className="mt-3 flex flex-col">
      <div role="radiogroup" aria-label="Semaine" className="flex flex-wrap gap-2">
        {weeks.map((w) => {
          const active = week === w.value
          return (
            <button
              key={w.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setWeek(w.value)}
              className={`h-11 whitespace-nowrap rounded-full px-4 font-title text-[17px] font-semibold text-ink transition ${
                active ? 'bg-lemon' : 'bg-white hover:bg-lemon-soft'
              }`}
            >
              {w.label}
            </button>
          )
        })}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-8">
        <ul aria-label="Totaux de la semaine" className="grid grid-cols-3 self-start rounded-3xl bg-lemon px-4 py-4 text-ink">
          {totals.map((t) => (
            <li key={t.status} className="flex flex-col items-center gap-1 text-center">
              <span className="font-title text-[24px] font-semibold leading-none">
                {meals.filter((m) => m.status === t.status).length}
              </span>
              <span className="text-[16px]">{t.label}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-5">
          {groups.length === 0 && (
            <p className="rounded-3xl bg-white p-6 text-[17px] text-muted">Aucun repas enregistré cette semaine-là.</p>
          )}
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label}>
              <h2 className="font-sans text-[17px] font-bold text-muted">{g.label}</h2>
              <ul className="mt-3 flex flex-col gap-3">
                {g.meals.map((m) => {
                  const option = findPlanOption(plan, m.moment, m.optionId)
                  const note = detail(m)
                  return (
                    <li key={m.id} className="flex items-center gap-3 rounded-3xl bg-white py-4 pl-3 pr-3">
                      <MealImage src={option?.image} className="size-11 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] text-muted">{mealMomentLabels[m.moment]}</p>
                        <p className="text-[17px] font-bold leading-snug text-ink">{m.optionTitle}</p>
                        {note && <p className="mt-1 text-[15px] text-clay">{note}</p>}
                        {!m.shared && (
                          <p className="mt-1 flex items-center gap-2 text-[14px] text-muted">
                            <EyeOff size={16} strokeWidth={2} aria-hidden />
                            Non partagé avec {doctor}
                          </p>
                        )}
                      </div>
                      <Badge variant={m.status} />
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
