import { useState, type ReactNode } from 'react'
import { Check, CookingPot, Fish, Hand, House, Info, Salad, Send, Wheat, type LucideIcon } from 'lucide-react'
import Badge from '../../../components/ui/Badge'
import PrimaryButton from '../../../components/ui/PrimaryButton'
import SecondaryButton from '../../../components/ui/SecondaryButton'
import { useAppState, patientIdOf, DEFAULT_FILTERS } from '../../../state/AppStateProvider'
import {
  changeKinds,
  formatPrice,
  mealMomentLabels,
  missingIngredients,
  skipReasons,
  toBuy,
  type ChangeKind,
  type ConfirmedMeal,
  type MealOption,
  type MealStatus,
  type Portion,
  type SkipReason,
} from '../../../state/demoData'
import { BackButton } from './MealOptions'


/** Option choisie sur l'écran 5. */
function useSelectedOption() {
  const { state } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const plan = state.plans.find((p) => p.patientId === PATIENT_ID)!
  return plan.dinnerOptions.find((o) => o.id === state.ui.selectedOptionId)
}

type MealExtra = Pick<ConfirmedMeal, 'changes' | 'changeNote' | 'skipReason' | 'reason'>

/** Enregistre le dîner avec ce qu'il restait à acheter, puis ouvre 6c. */
function useRecordMeal() {
  const { state, dispatch } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const filters = (state.filters[PATIENT_ID] ?? DEFAULT_FILTERS)
  return (option: MealOption, status: MealStatus, extra: MealExtra = {}) => {
    const reason =
      status === 'suivi'
        ? undefined
        : extra.reason ??
          (extra.skipReason === 'pas-le-temps'
            ? 'temps'
            : extra.skipReason === 'pas-les-aliments'
              ? 'ingredient_manquant'
              : extra.skipReason === 'famille-autre'
                ? 'repas_familial'
                : extra.skipReason === 'pas-faim'
                  ? 'envie'
                  : 'autre')
    dispatch({
      type: 'recordMeal',
      meal: {
        patientId: PATIENT_ID,
        moment: 'diner',
        optionId: option.id,
        optionTitle: option.title,
        status,
        toBuy: toBuy(option, filters),
        missing: missingIngredients(option, filters).map(({ label, price }) => ({ label, price })),
        reason,
        ...extra,
      },
    })
    window.scrollTo({ top: 0 })
  }
}

export function InfoNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-3 rounded-3xl bg-lemon-soft p-5 text-[16px] text-ink">
      <Info size={24} strokeWidth={2} aria-hidden className="shrink-0 text-pine" />
      <span>{children}</span>
    </p>
  )
}

/** Puce de choix, grande et facile à toucher. */
export function ChoiceChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-12 rounded-full px-5 py-2 text-left font-title text-[17px] font-semibold text-ink transition ${
        active ? 'bg-lemon' : 'bg-white hover:bg-lemon-soft'
      }`}
    >
      {label}
    </button>
  )
}

export function SectionLabel({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="font-sans text-[17px] font-bold text-muted">
      {children}
    </h2>
  )
}

/** Carte compacte du repas : photo, moment, nom, statut éventuel. */
function MealSummary({ title, image, status }: { title: string; image?: string; status?: MealStatus }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-white p-4">
      {image && <img src={image} alt="" className="size-14 shrink-0 rounded-2xl object-cover" />}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] text-muted">{mealMomentLabels.diner}</p>
        <p className="text-[18px] font-bold leading-snug text-ink">{title}</p>
      </div>
      {status && <Badge variant={status} />}
    </div>
  )
}

const portionIcons: Record<string, LucideIcon> = {
  poisson: Fish,
  salade: Salad,
  plantain: Wheat,
  akassa: Wheat,
  sauce: CookingPot,
}

function PortionRow({ portion }: { portion: Portion }) {
  const Icon = portionIcons[portion.food.toLowerCase()] ?? Hand
  return (
    <li className="flex items-center gap-4 border-b border-line py-3 last:border-0">
      {portion.image ? (
        <img src={portion.image} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
      ) : (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-lemon-soft text-pine">
          <Icon size={20} strokeWidth={2} aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1 text-[17px] font-bold text-ink">{portion.food}</span>
      <span className="text-right text-[16px] text-muted">{portion.amount}</span>
    </li>
  )
}

/** Mise en page des écrans de saisie : contenu en haut, action en bas. */
export function FormPage({
  title,
  subtitle,
  onBack,
  children,
  action,
  aside,
}: {
  title: string
  subtitle?: string
  onBack: () => void
  children: ReactNode
  action: ReactNode
  aside?: ReactNode
}) {
  return (
    <div className="mt-4 flex flex-1 flex-col lg:mt-0 lg:max-w-[640px]">
      <div className="flex items-center justify-between gap-4">
        <BackButton onClick={onBack} />
        {aside}
      </div>
      <h1 className="mt-5 text-[34px] leading-[1.15] text-ink lg:text-[40px]">{title}</h1>
      {subtitle && <p className="mt-2 text-[17px] text-muted">{subtitle}</p>}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
      <div className="mt-auto flex flex-col gap-3 pt-8 lg:mt-8 lg:max-w-[360px]">{action}</div>
    </div>
  )
}

function BackOnly({ onBack }: { onBack: () => void }) {
  return (
    <div className="mt-4">
      <BackButton onClick={onBack} />
    </div>
  )
}

/** 6 · Détail et confirmation. */
export function OptionDetail() {
  const { state, dispatch } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const option = useSelectedOption()
  const record = useRecordMeal()
  const filters = (state.filters[PATIENT_ID] ?? DEFAULT_FILTERS)
  const back = () => dispatch({ type: 'openPatientPage', page: 'options' })
  if (!option) return <BackOnly onBack={back} />

  const amount = toBuy(option, filters)
  const missing = missingIngredients(option, filters)
  const go = (page: 'changed' | 'skipped') => {
    dispatch({ type: 'openPatientPage', page })
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
      <div className="relative -mx-6 -mt-4 flex h-[240px] items-center justify-center overflow-hidden bg-lemon lg:mx-0 lg:mt-0 lg:h-[480px] lg:rounded-[32px]">
        <div className="absolute left-6 top-4 z-10">
          <BackButton onClick={back} />
        </div>
        <img src={option.image} alt={option.title} className="size-[216px] rounded-full object-cover lg:size-[400px]" />
      </div>

      <div className="flex flex-1 flex-col lg:min-h-[480px]">
        <h1 className="mt-6 text-[34px] leading-[1.15] text-ink lg:mt-0 lg:text-[40px]">{option.title}</h1>
        <ul className="mt-4 flex flex-wrap gap-2">
          <li className="rounded-full bg-lemon px-4 py-2 font-title text-[17px] font-semibold text-ink">
            {amount === 0 ? 'Rien à acheter' : `≈ ${formatPrice(amount)} à acheter`}
          </li>
          <li className="rounded-full bg-white px-4 py-2 font-title text-[17px] font-semibold text-ink">
            {option.minutes} min
          </li>
        </ul>
        {missing.length > 0 && (
          <p className="mt-3 text-[16px] text-muted">
            À acheter : {missing.map((i) => i.label.toLowerCase()).join(', ')}.
          </p>
        )}

        <section aria-labelledby="part-title" className="mt-6">
          <SectionLabel id="part-title">Votre part, fixée par {state.nutritionist.name}</SectionLabel>
          <ul className="mt-2">
            {option.portions.map((p) => (
              <PortionRow key={p.food} portion={p} />
            ))}
          </ul>
        </section>

        <div className="mt-auto flex flex-col gap-3 pt-8">
          <PrimaryButton icon={Check} label="Je l'ai préparé" onClick={() => record(option, 'suivi')} />
          <SecondaryButton label="J'ai changé quelque chose" className="text-ink" onClick={() => go('changed')} />
          <button
            type="button"
            onClick={() => go('skipped')}
            className="h-12 rounded-full font-title text-[17px] font-semibold text-muted hover:text-ink"
          >
            Je n'ai pas pris ce repas
          </button>
        </div>
      </div>
    </div>
  )
}

/** 6b · Ce qui a changé. */
export function MealChanged() {
  const { state, dispatch } = useAppState()
  const option = useSelectedOption()
  const record = useRecordMeal()
  const [changes, setChanges] = useState<ChangeKind[]>([])
  const [note, setNote] = useState('')
  const back = () => dispatch({ type: 'openPatientPage', page: 'detail' })
  if (!option) return <BackOnly onBack={back} />

  const toggle = (k: ChangeKind) => setChanges((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]))
  return (
    <FormPage
      title="Qu'est-ce qui a changé ?"
      onBack={back}
      action={
        <PrimaryButton
          icon={Send}
          label="Envoyer"
          disabled={changes.length === 0}
          onClick={() => record(option, 'change', { changes, changeNote: note.trim() || undefined })}
        />
      }
    >
      <MealSummary title={option.title} image={option.image} />
      <section aria-labelledby="changes-title" className="flex flex-col gap-3">
        <SectionLabel id="changes-title">Touchez ce qui correspond</SectionLabel>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(changeKinds) as ChangeKind[]).map((k) => (
            <ChoiceChip key={k} label={changeKinds[k]} active={changes.includes(k)} onClick={() => toggle(k)} />
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <label htmlFor="change-note" className="font-sans text-[17px] font-bold text-muted">
          Précisez si vous voulez
        </label>
        <textarea
          id="change-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ex. : j'ai remplacé les haricots par du niébé."
          className="resize-none rounded-3xl bg-white p-5 text-[17px] text-ink outline-none placeholder:text-muted focus:ring-2 focus:ring-lemon"
        />
      </section>
      <InfoNote>{state.nutritionist.name} verra ce changement dans votre fiche.</InfoNote>
    </FormPage>
  )
}

/** 6d · Repas pas pris. */
export function MealSkipped() {
  const { state, dispatch } = useAppState()
  const option = useSelectedOption()
  const record = useRecordMeal()
  const [reason, setReason] = useState<SkipReason | null>(null)
  const back = () => dispatch({ type: 'openPatientPage', page: 'detail' })
  if (!option) return <BackOnly onBack={back} />

  return (
    <FormPage
      title="Qu'est-ce qui vous a empêché ?"
      onBack={back}
      action={
        <PrimaryButton
          icon={Send}
          label="Envoyer"
          disabled={!reason}
          onClick={() => reason && record(option, 'saute', { skipReason: reason })}
        />
      }
    >
      <MealSummary title={option.title} image={option.image} />
      <section aria-labelledby="reason-title" className="flex flex-col gap-3">
        <SectionLabel id="reason-title">Touchez ce qui correspond</SectionLabel>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(skipReasons) as SkipReason[]).map((k) => (
            <ChoiceChip key={k} label={skipReasons[k]} active={reason === k} onClick={() => setReason(k)} />
          ))}
        </div>
      </section>
      <InfoNote>Ce n'est pas grave. {state.nutritionist.name} s'en sert pour adapter votre plan.</InfoNote>
    </FormPage>
  )
}

/** Confirmation d'envoi, partagée par 6c et le point de la semaine. */
export function SentScreen({ subtitle, children, actions }: { subtitle: string; children?: ReactNode; actions: ReactNode }) {
  const { state } = useAppState()
  return (
    <div className="flex flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-[560px]">
      <div role="status" className="my-auto flex flex-col items-center pt-10 text-center">
        <span className="flex size-[120px] items-center justify-center rounded-full bg-lemon text-forest">
          <Check size={48} strokeWidth={2.5} aria-hidden />
        </span>
        <h1 className="mt-6 text-[32px] leading-[1.15] text-ink">C'est envoyé à {state.nutritionist.name}</h1>
        <p className="mt-3 text-[17px] text-muted">{subtitle}</p>
        {children && <div className="mt-6 w-full text-left">{children}</div>}
      </div>
      <div className="flex flex-col gap-3 pt-8">{actions}</div>
    </div>
  )
}

/** 6c · Repas enregistré. */
export function MealSaved() {
  const { state, dispatch } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const meal = state.confirmedMeals.find((m) => m.id === state.ui.lastMealId)
  const plan = state.plans.find((p) => p.patientId === PATIENT_ID)!
  const option = meal && plan.dinnerOptions.find((o) => o.id === meal.optionId)
  const patient = state.patients.find((p) => p.id === PATIENT_ID)!
  return (
    <SentScreen
      subtitle={`Il le verra dans votre fiche avant votre rendez-vous du ${patient.nextAppointment}.`}
      actions={
        <>
          <PrimaryButton
            icon={House}
            label="Retour à l'accueil"
            onClick={() => dispatch({ type: 'openPatientPage', page: 'home' })}
          />
          <SecondaryButton
            label="Voir mon historique"
            className="text-ink"
            onClick={() => dispatch({ type: 'setPatientTab', tab: 'historique' })}
          />
        </>
      }
    >
      {meal && <MealSummary title={meal.optionTitle} image={option?.image} status={meal.status} />}
    </SentScreen>
  )
}
