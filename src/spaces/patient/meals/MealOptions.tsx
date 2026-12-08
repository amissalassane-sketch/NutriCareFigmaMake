import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, CircleCheck, Info, SlidersHorizontal } from 'lucide-react'
import PrimaryButton from '../../../components/ui/PrimaryButton'
import SecondaryButton from '../../../components/ui/SecondaryButton'
import { useAppState, patientIdOf, DEFAULT_FILTERS } from '../../../state/AppStateProvider'
import {
  budgetChoices,
  closestOption,
  formatMinutes,
  formatPrice,
  gridFoods,
  isPossible,
  missingIngredients,
  overBudget,
  overTime,
  toBuy,
  type Filters,
  type MealOption,
} from '../../../state/demoData'
import { FiltersForm, FiltersSheet } from './FiltersForm'


const budgetLabel = (budget: number) => budgetChoices.find((b) => b.value === budget)?.label ?? formatPrice(budget)
const haveSummary = (f: Filters) => {
  const labels = gridFoods.filter((g) => f.have.includes(g.id)).map((g) => g.short)
  if (labels.length === 0) return 'Rien chez moi'
  const text = labels.join(', ')
  return text[0].toUpperCase() + text.slice(1)
}
const listFr = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} et ${items[items.length - 1]}`

export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Retour"
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-ink transition hover:bg-lemon-soft"
    >
      <ArrowLeft size={24} strokeWidth={2} aria-hidden />
    </button>
  )
}

function InPlan() {
  return (
    <span className="flex items-center gap-2 text-[16px] font-bold text-pine">
      <CircleCheck size={20} strokeWidth={2} aria-hidden />
      Dans votre plan
    </span>
  )
}

function OptionCard({ option, filters, onOpen }: { option: MealOption; filters: Filters; onOpen: () => void }) {
  const amount = toBuy(option, filters)
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left transition hover:ring-2 hover:ring-lemon"
      >
        <img src={option.image} alt="" className="size-28 shrink-0 rounded-2xl object-cover sm:size-32" />
        <span className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <span className="font-title text-[20px] font-semibold leading-tight text-ink">{option.title}</span>
          <span className="rounded-full bg-lemon px-3 py-1.5 font-title text-[16px] font-semibold text-ink">
            {amount === 0 ? 'Rien à acheter' : `≈ ${formatPrice(amount)} à acheter`}
          </span>
          <span className="text-[15px] text-muted">
            {option.minutes} min{option.forFamily ? ' · pour toute la famille' : ''}
          </span>
          <InPlan />
        </span>
      </button>
    </li>
  )
}

/** Raisons pour lesquelles une option est masquée, avec le montant. */
function hiddenNote(option: MealOption, filters: Filters) {
  const reasons: string[] = []
  if (overBudget(option, filters))
    reasons.push(`il faudrait acheter environ ${formatPrice(toBuy(option, filters))}, au-dessus de votre budget`)
  if (overTime(option, filters))
    reasons.push(`elle prend ${option.minutes} min, plus que vos ${formatMinutes(filters.minutes)}`)
  return `« ${option.title} » est masquée : ${listFr(reasons)}.`
}

function FiltersSummary({ filters, onEdit }: { filters: Filters; onEdit: () => void }) {
  return (
    <section aria-label="Vos filtres" className="rounded-3xl bg-white p-4 lg:hidden">
      <div className="flex items-center gap-3">
        <SlidersHorizontal size={24} strokeWidth={2} aria-hidden className="shrink-0 text-ink" />
        <p className="min-w-0 flex-1 text-[15px] text-muted">Vos filtres, gardés depuis la dernière fois</p>
        <button
          type="button"
          onClick={onEdit}
          className="h-11 shrink-0 rounded-full bg-lemon-soft px-4 font-title text-[18px] font-semibold text-pine hover:bg-lemon"
        >
          Modifier
        </button>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {[haveSummary(filters), budgetLabel(filters.budget), formatMinutes(filters.minutes)].map((t) => (
          <li key={t} className="rounded-full bg-lemon px-4 py-2 font-title text-[16px] font-semibold text-ink">
            {t}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** 5b · Option de repli : aucune option possible, on montre la plus proche. */
function Fallback({
  option,
  filters,
  doctor,
  onOpen,
  onEdit,
}: {
  option: MealOption
  filters: Filters
  doctor: string
  onOpen: () => void
  onEdit: () => void
}) {
  const missing = missingIngredients(option, filters)
  const total = toBuy(option, filters)
  const byPrice = overBudget(option, filters)
  const byTime = overTime(option, filters)
  const have = gridFoods.filter((g) => filters.have.includes(g.id)).map((g) => g.short)
  const context = [
    have.length ? `Avec ce que vous avez (${listFr(have)})` : 'Sans aliment chez vous',
    filters.budget ? `et ${budgetLabel(filters.budget)}` : 'et sans budget',
    filters.minutes !== null ? `en ${formatMinutes(filters.minutes)}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <h1 className="text-[34px] leading-[1.15] text-ink lg:text-[40px]">Aucune option complète ce soir</h1>
      <p className="mt-3 text-[17px] text-muted">
        {context}, aucune option du plan n'est complète. Voici la plus proche.
      </p>

      <div className="mt-5 flex items-center gap-4 rounded-3xl bg-white p-4">
        <img src={option.image} alt="" className="size-28 shrink-0 rounded-2xl object-cover" />
        <div className="flex min-w-0 flex-col items-start gap-2">
          <p className="font-title text-[20px] font-semibold leading-tight text-ink">{option.title}</p>
          <InPlan />
        </div>
      </div>

      <section aria-labelledby="missing-title" className="mt-3 rounded-3xl bg-peach p-6">
        <h2 id="missing-title" className="font-sans text-[17px] font-bold text-clay">
          Il vous manque
        </h2>
        <ul className="mt-3 flex flex-col gap-2 text-[17px] text-ink">
          {missing.map((i) => (
            <li key={i.id} className="flex items-baseline justify-between gap-4">
              <span>{i.label}</span>
              <span className="whitespace-nowrap font-bold">{formatPrice(i.price)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between gap-4 border-t border-clay/20 pt-3">
          <span className="text-[17px] font-bold text-ink">Total à acheter</span>
          <span className="rounded-full bg-white px-4 py-2 font-title text-[18px] font-semibold text-ink">
            ≈ {formatPrice(total)}
          </span>
        </div>
        <p className="mt-3 text-[16px] text-ink">
          {[
            byPrice && filters.budget > 0 ? `${formatPrice(total - filters.budget)} de plus que votre budget.` : '',
            byPrice && filters.budget === 0 ? 'Vous avez choisi de ne rien acheter.' : '',
            byTime ? `Ce repas prend ${option.minutes} min, plus que vos ${formatMinutes(filters.minutes)}.` : '',
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
      </section>

      <div role="status" className="mt-3 flex gap-3 rounded-2xl bg-lemon-soft p-4 text-[16px] text-ink">
        <Info size={24} strokeWidth={2} aria-hidden className="shrink-0 text-pine" />
        <p>
          {doctor} est prévenu : aucune option complète ce soir avec votre {byPrice ? 'budget' : 'temps'}.
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-3">
        <PrimaryButton icon={ArrowRight} label="Voir le repas" onClick={onOpen} />
        <SecondaryButton label="Modifier mes filtres" className="text-ink lg:hidden" onClick={onEdit} />
      </div>
    </>
  )
}

/** 5 · Options du repas, avec le panneau 3·4 et le repli 5b. */
export default function MealOptions() {
  const { state, dispatch } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const [sheetOpen, setSheetOpen] = useState(false)
  const plan = state.plans.find((p) => p.patientId === PATIENT_ID)!
  const filters = (state.filters[PATIENT_ID] ?? DEFAULT_FILTERS)
  const doctor = state.nutritionist.name
  const options = plan.dinnerOptions
  const possible = options.filter((o) => isPossible(o, filters)).sort((a, b) => toBuy(a, filters) - toBuy(b, filters))
  const hidden = options.filter((o) => !isPossible(o, filters))
  const fallback = possible.length === 0 ? closestOption(options, filters) : undefined

  // Retour vers l'onglet d'origine : Accueil, ou Mon plan si le dîner y a été ouvert.
  const back = () =>
    state.ui.pageFrom === 'plan'
      ? dispatch({ type: 'setPatientTab', tab: 'plan' })
      : dispatch({ type: 'openPatientPage', page: 'home' })
  const open = (o: MealOption) => dispatch({ type: 'openPatientPage', page: 'detail', optionId: o.id })
  const closeSheet = useCallback(() => setSheetOpen(false), [])
  const apply = (next: Filters) => {
    dispatch({ type: 'setFilters', patientId: PATIENT_ID, filters: next })
    setSheetOpen(false)
    window.scrollTo({ top: 0 })
  }

  // 5b : on prévient le nutritionniste par une difficulté (une seule par jour et par jeu de filtres).
  useEffect(() => {
    if (!fallback) return
    const missing = toBuy(fallback, filters)
    const byPrice = overBudget(fallback, filters)
    dispatch({
      type: 'addDifficulty',
      patientId: PATIENT_ID,
      kind: byPrice ? 'prix' : 'temps',
      amount: byPrice ? missing : undefined,
      text: byPrice
        ? `Aucune option complète : il manque ${formatPrice(missing)} pour « ${fallback.title} », budget ${budgetLabel(filters.budget)}.`
        : `Aucune option dans le temps : « ${fallback.title} » prend ${fallback.minutes} min, temps ${formatMinutes(filters.minutes)}.`,
      key: `${byPrice ? 'prix' : 'temps'}:${JSON.stringify(filters)}`,
    })
  }, [fallback, filters, dispatch])

  return (
    <div className="mt-4 lg:mt-0">
      <BackButton onClick={back} />
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-8">
        {/* Ordinateur : les filtres restent visibles à gauche */}
        <aside aria-label="Vos filtres" className="hidden self-start rounded-3xl bg-white p-6 lg:sticky lg:top-28 lg:block">
          <h2 className="text-[22px] text-ink">Ce que j'ai, mon budget, mon temps</h2>
          <p className="mt-1 text-[15px] text-muted">Gardés depuis la dernière fois.</p>
          <div className="mt-5">
            <FiltersForm initial={filters} onApply={apply} />
          </div>
        </aside>

        <div className="min-w-0">
          {fallback ? (
            <Fallback
              option={fallback}
              filters={filters}
              doctor={doctor}
              onOpen={() => open(fallback)}
              onEdit={() => setSheetOpen(true)}
            />
          ) : (
            <>
              <h1 className="text-[34px] leading-[1.15] text-ink lg:text-[40px]">
                Votre dîner : {possible.length} option{possible.length > 1 ? 's' : ''}
              </h1>
              <p className="mt-3 text-[17px] text-muted">
                Parmi les {options.length} repas prévus par {doctor}, voici {possible.length > 1 ? 'ceux' : 'celui'}{' '}
                possible{possible.length > 1 ? 's' : ''} ce soir.
              </p>
              <div className="mt-5 flex flex-col gap-3">
                <FiltersSummary filters={filters} onEdit={() => setSheetOpen(true)} />
                <ul aria-label="Options possibles" className="flex flex-col gap-3">
                  {possible.map((o) => (
                    <OptionCard key={o.id} option={o} filters={filters} onOpen={() => open(o)} />
                  ))}
                </ul>
                {hidden.map((o) => (
                  <p key={o.id} className="flex gap-3 rounded-2xl bg-lemon-soft p-4 text-[16px] text-ink">
                    <Info size={24} strokeWidth={2} aria-hidden className="shrink-0 text-pine" />
                    <span>{hiddenNote(o, filters)}</span>
                  </p>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <FiltersSheet open={sheetOpen} initial={filters} onClose={closeSheet} onApply={apply} />
    </div>
  )
}
