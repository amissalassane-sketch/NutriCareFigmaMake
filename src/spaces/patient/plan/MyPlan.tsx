import ShoppingList from './ShoppingList'
import { ChevronRight, Hand, Moon, Sun, Sunrise, type LucideIcon } from 'lucide-react'
import MealImage from '../../../components/ui/MealImage'
import { useAppState, patientIdOf } from '../../../state/AppStateProvider'
import {
  demoNow,
  dinnerImage,
  mealMomentLabels,
  planMomentCards,
  portionGestures,
  shortDate,
  type MealMoment,
  type OtherMoment,
} from '../../../state/demoData'
import { BackButton } from '../meals/MealOptions'

const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const dayNames = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
const momentIcons: Record<MealMoment, LucideIcon> = {
  'petit-dejeuner': Sunrise,
  dejeuner: Sun,
  collation: Sun,
  diner: Moon,
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

function MealCard({
  moment,
  title,
  subtitle,
  image,
  onOpen,
}: {
  moment: MealMoment
  title: string
  subtitle: string
  image?: string
  onOpen: () => void
}) {
  const Icon = momentIcons[moment]
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 pr-5 text-left transition hover:ring-2 hover:ring-lemon"
      >
        <MealImage src={image} className="size-14 rounded-2xl" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[15px] text-muted">
            <Icon size={16} strokeWidth={2} aria-hidden />
            {mealMomentLabels[moment]}
          </span>
          <span className="mt-0.5 block text-[18px] font-bold leading-snug text-ink">{title}</span>
          <span className="mt-0.5 block text-[15px] text-muted">{subtitle}</span>
        </span>
        <ChevronRight size={24} strokeWidth={2} aria-hidden className="shrink-0 text-muted" />
      </button>
    </li>
  )
}

/** 12 · Mon plan : le plan du jour préparé par le nutritionniste. */
export default function MyPlan() {
  const { state, dispatch } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const plan = state.plans.find((p) => p.patientId === PATIENT_ID)!
  const todayIndex = (demoNow().getDay() + 6) % 7
  const dinnerCount = plan.dinnerOptions.length
  const others: OtherMoment[] = ['petit-dejeuner', 'dejeuner', 'collation']

  return (
    <div className="mt-2 flex flex-col">
      <p className="text-[16px] text-muted">
        Préparé par {state.nutritionist.name} · mis à jour le {shortDate(plan.updatedAt)}
      </p>

      <ul aria-label="Jours de la semaine" className="mt-5 grid grid-cols-7 gap-1.5 min-[380px]:gap-2 lg:max-w-[560px]">
        {days.map((d, i) => {
          const today = i === todayIndex
          return (
            <li
              key={d}
              aria-current={today ? 'date' : undefined}
              aria-label={today ? `${dayNames[i]}, aujourd'hui` : dayNames[i]}
              className={`flex h-12 items-center justify-center rounded-full text-[15px] ${
                today ? 'bg-lemon font-bold text-ink' : 'bg-white text-muted'
              }`}
            >
              {d}
            </li>
          )
        })}
      </ul>

      <div className="mt-4 grid gap-gutter grid-cols-1 lg:mt-6 lg:grid-cols-2">
        <ul aria-label="Repas du jour" className="flex flex-col gap-3">
          {others.map((m) => (
            <MealCard
              key={m}
              moment={m}
              title={planMomentCards[m].title}
              subtitle={plural(plan.otherMeals[m].length, 'option')}
              image={planMomentCards[m].image}
              onOpen={() => {
                dispatch({ type: 'openPlanMoment', moment: m })
                window.scrollTo({ top: 0 })
              }}
            />
          ))}
          <MealCard
            moment="diner"
            title={`${plural(dinnerCount, 'option')} prévue${dinnerCount > 1 ? 's' : ''}`}
            subtitle="À choisir ce soir"
            image={dinnerImage}
            onOpen={() => {
              dispatch({ type: 'openPatientPage', page: 'options', from: 'plan' })
              window.scrollTo({ top: 0 })
            }}
          />
        </ul>

        <section aria-labelledby="gestures-title" className="self-start rounded-3xl bg-lemon-soft p-6">
          <div className="flex items-center gap-3">
            <Hand size={24} strokeWidth={2} aria-hidden className="shrink-0 text-pine" />
            <h2 id="gestures-title" className="font-sans text-[18px] font-bold text-ink">
              Vos portions, en gestes simples
            </h2>
          </div>
          <p className="mt-3 text-[16px] text-ink">{portionGestures.map((g) => `${g.food} : ${g.amount}`).join(' · ')}</p>
        </section>
        <ShoppingList plan={plan} />
      </div>
    </div>
  )
}

/** Mon plan : liste simple des options d'un repas, sans filtres. */
export function PlanMomentOptions({ moment }: { moment: OtherMoment }) {
  const { state, dispatch } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const plan = state.plans.find((p) => p.patientId === PATIENT_ID)!
  const options = plan.otherMeals[moment]
  const Icon = momentIcons[moment]
  const many = options.length > 1

  return (
    <div className="mt-4 lg:mt-0">
      <BackButton onClick={() => dispatch({ type: 'openPlanMoment', moment: null })} />
      <p className="mt-5 flex items-center gap-2 text-[16px] text-muted">
        <Icon size={20} strokeWidth={2} aria-hidden />
        {mealMomentLabels[moment]}
      </p>
      <h1 className="mt-1 text-[34px] leading-[1.15] text-ink lg:text-[40px]">
        {plural(options.length, 'option')} dans votre plan
      </h1>
      <p className="mt-3 text-[17px] text-muted">
        Prévue{many ? 's' : ''} par {state.nutritionist.name}.{many ? ' Choisissez celle qui vous va.' : ''}
      </p>

      <ul className="mt-5 grid gap-gutter grid-cols-1 lg:grid-cols-2">
        {options.map((o) => (
          <li key={o.id} className="flex items-start gap-4 rounded-3xl bg-white p-4">
            <MealImage src={o.image} className="size-24 rounded-2xl sm:size-28" />
            <div className="min-w-0 flex-1 pt-1">
              <p className="font-title text-[20px] font-semibold leading-tight text-ink">{o.title}</p>
              <ul aria-label="Votre part" className="mt-3 flex flex-col gap-1.5">
                {o.portions.map((p) => (
                  <li key={p.food} className="flex items-baseline justify-between gap-3 text-[16px]">
                    <span className="font-bold text-ink">{p.food}</span>
                    <span className="text-right text-muted">{p.amount}</span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
