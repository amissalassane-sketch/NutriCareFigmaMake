import { useState } from 'react'
import { Check, Hand, Info, Pencil, Plus, Send, Trash2, X } from 'lucide-react'
import Dialog from '../../components/ui/Dialog'
import MealImage from '../../components/ui/MealImage'
import PrimaryButton from '../../components/ui/PrimaryButton'
import SecondaryButton from '../../components/ui/SecondaryButton'
import { useAppState } from '../../state/AppStateProvider'
import {
  dinnerImage,
  formatMinutes,
  formatPrice,
  fullPrice,
  isPossible,
  planOptions,
  toBuy,
  type MealMoment,
  type MealOption,
  type IngredientId,
} from '../../state/demoData'
import { APP_MODE } from '../../appMode'
import { firstName, getPatient, getPlan, planStatus } from '../../state/followUp'
import { BackLink, MobileAction, PageTitle, PillButton } from './ui'
import { isSliding, slide } from '../../components/ui/slide'

const tabs: { moment: MealMoment; label: string; tonight: string }[] = [
  { moment: 'petit-dejeuner', label: 'Matin', tonight: 'ce matin' },
  { moment: 'dejeuner', label: 'Midi', tonight: 'ce midi' },
  { moment: 'diner', label: 'Soir', tonight: 'ce soir' },
  { moment: 'collation', label: 'Collation', tonight: 'la collation' },
]

const asMeal = (o: Partial<MealOption> & { id: string; title: string }): MealOption => ({
  minutes: 0,
  forFamily: false,
  image: '',
  ingredients: [],
  portions: [],
  ...o,
})

/** 11 · Création du plan. */
export default function PlanEditor() {
  const { state, dispatch } = useAppState()
  const patientId = state.ui.nutritionistPatientId
  const patient = getPatient(state, patientId)
  const plan = getPlan(state, patientId)
  const [moment, setMoment] = useState<MealMoment>('diner')
  const [editing, setEditing] = useState<MealOption | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  if (!patient || !plan) return <p className="text-muted">Plan introuvable.</p>

  const options = planOptions(plan, moment).map(asMeal)
  const tab = tabs.find((t) => t.moment === moment)!
  const fromFile = state.ui.nutritionistTab === 'patients'
  const back = () => dispatch({ type: 'nutritionistGo', page: fromFile ? 'patient' : 'list' })
  const prefilled = state.prefilledDinnerOption

  const openNew = () => {
    // Démo seulement : le soir, l'option 1 des données de démo est proposée préremplie.
    if (APP_MODE === 'demo' && moment === 'diner' && !plan.dinnerOptions.some((o) => o.id === prefilled.id)) return setEditing(prefilled)
    setEditing(asMeal({ id: `opt-${Date.now().toString(36)}`, title: '', image: moment === 'diner' || moment === 'dejeuner' ? dinnerImage : '' }))
  }
  const publish = () => {
    dispatch({ type: 'publishPlan', patientId })
    setToast(`Plan publié. ${firstName(patient.name)} le voit maintenant.`)
  }

  // Aperçu : pour le dîner, avec les filtres de la patiente ; sinon toutes les options.
  const filters = state.filters[patientId]
  const visible = moment === 'diner' && filters ? options.filter((o) => isPossible(o, filters)) : options

  return (
    <>
      <BackLink label={fromFile ? `Fiche de ${patient.name}` : 'Plans'} onClick={back} />
      <PageTitle title={`Plan de ${patient.name}`} subtitle={`Vous choisissez les repas et les options. ${patient.status === 'invite' ? 'Le patient' : 'La patiente'} choisit parmi elles.`}>
        <span className="text-[14px] text-muted">Statut : {planStatus(plan)}</span>
        <PillButton variant="light" onClick={() => { dispatch({ type: 'saveDraft', patientId }); setToast('Brouillon enregistré.') }}>
          Enregistrer le brouillon
        </PillButton>
        <span className="hidden md:block">
          <button type="button" onClick={(e) => !isSliding(e.currentTarget) && slide(e.currentTarget, publish)} className="slide-btn flex h-12 items-center gap-3 rounded-full bg-forest pl-1.5 pr-5 font-bold text-white hover:bg-[#0f3326] [--dot:36px] [--slide-extra:14px] [--slide-label:-34px]">
            <span className="slide-dot flex size-9 items-center justify-center rounded-full bg-lemon text-ink">
              <Send size={18} aria-hidden />
            </span>
            <span className="slide-label">Publier le plan</span>
          </button>
        </span>
      </PageTitle>

      {toast && (
        <p role="status" className="flex items-center gap-3 rounded-2xl bg-lemon-soft p-4 text-ink">
          <Check size={20} aria-hidden className="text-pine" /> <span className="flex-1">{toast}</span>
          <button type="button" aria-label="Fermer" onClick={() => setToast(null)}>
            <X size={20} aria-hidden />
          </button>
        </p>
      )}

      <div className="grid gap-gutter grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex flex-col gap-5">
          <section className="rounded-3xl bg-canvas p-5 md:p-6">
            <label htmlFor="goal" className="text-[18px] font-bold text-ink">
              Objectif
            </label>
            <input id="goal" value={plan.goalText} onChange={(e) => dispatch({ type: 'setPlanGoal', patientId, goal: e.target.value })} className="mt-3 h-14 w-full rounded-2xl bg-white px-4 text-[16px] text-ink outline-none focus:ring-2 focus:ring-forest" />
          </section>

          <section className="rounded-3xl bg-canvas p-5 md:p-6">
            <h2 className="font-sans text-[18px] font-bold text-ink">Repas et options</h2>
            <div role="tablist" aria-label="Repas" className="mt-4 flex gap-2 overflow-x-auto">
              {tabs.map((t) => (
                <button
                  key={t.moment}
                  role="tab"
                  type="button"
                  aria-selected={moment === t.moment}
                  onClick={() => setMoment(t.moment)}
                  className={`h-11 shrink-0 rounded-full px-5 text-[15px] ${moment === t.moment ? 'bg-lemon font-bold text-ink' : 'bg-white text-ink'}`}
                >
                  {t.label} <span className="text-muted">({planOptions(plan, t.moment).length})</span>
                </button>
              ))}
            </div>
            <ul className="mt-4 flex flex-col gap-2">
              {options.length === 0 && <li className="rounded-2xl bg-white p-4 text-muted">Aucune option pour ce repas.</li>}
              {options.map((o, i) => (
                <li key={o.id} className="flex items-center gap-3 rounded-2xl bg-white p-3">
                  <MealImage src={o.image} className="size-12 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-ink">
                      <span className="font-normal text-muted">Option {i + 1} · </span>
                      {o.title}
                    </p>
                    <p className="text-[14px] text-muted">
                      {o.minutes > 0 && formatMinutes(o.minutes)}
                      {o.forFamily && ' · pour toute la famille'}
                    </p>
                  </div>
                  {o.ingredients.length > 0 && <span className="shrink-0 rounded-full bg-canvas px-3 py-1 text-[14px] font-bold text-ink">{formatPrice(fullPrice(o))}</span>}
                  <button type="button" aria-label={`Modifier ${o.title}`} onClick={() => setEditing(o)} className="flex size-10 items-center justify-center rounded-full hover:bg-canvas">
                    <Pencil size={18} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={openNew} className="mt-3 flex h-11 items-center gap-2 font-bold text-pine">
              <Plus size={20} aria-hidden /> Ajouter une option
            </button>
          </section>

          <section className="rounded-3xl bg-canvas p-5 md:p-6">
            <h2 className="font-sans text-[18px] font-bold text-ink">Portions, en gestes simples</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {[...new Map(options.flatMap((o) => o.portions).map((p) => [p.food, p])).values()].map((p) => (
                <li key={p.food} className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] text-ink">
                  <Hand size={16} aria-hidden className="text-pine" /> {p.food} : {p.amount}
                </li>
              ))}
              {options.length === 0 && <li className="text-muted">Les portions de chaque option s'affichent ici.</li>}
            </ul>
          </section>
        </div>

        <aside aria-label="Ce que voit la patiente" className="flex flex-col gap-3 lg:sticky lg:top-6">
          <p className="text-[14px] font-bold text-muted">Ce que voit {patient.status === 'invite' ? 'le patient' : 'la patiente'}</p>
          <div className="rounded-3xl border-[3px] border-ink bg-canvas p-4">
            {!plan.published && <p className="mb-3 rounded-xl bg-peach px-3 py-2 text-[13px] text-clay">Pas encore publié : {firstName(patient.name)} voit « Plan en préparation ».</p>}
            <p className="font-bold text-ink">
              {visible.length} option{visible.length > 1 ? 's' : ''} pour {tab.tonight}
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {visible.map((o, i) => (
                <li key={o.id} className="overflow-hidden rounded-2xl bg-white">
                  {i === 0 ? <MealImage src={o.image} className="h-28 w-full" /> : null}
                  <div className="flex items-center gap-3 p-3">
                    {i > 0 && <MealImage src={o.image} className="size-11 rounded-lg" />}
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-bold text-ink">{o.title}</p>
                      {o.ingredients.length > 0 && (
                        <span className="mt-1 inline-block rounded-full bg-lemon px-2.5 py-0.5 text-[13px] font-bold text-ink">
                          ≈ {formatPrice(filters ? toBuy(o, filters) : fullPrice(o))}
                          {filters ? ' à acheter' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          {moment === 'diner' && filters && options.length > visible.length && (
            <p className="flex gap-2 text-[13px] text-muted">
              <Info size={16} aria-hidden className="mt-0.5 shrink-0" />
              {options.length - visible.length} option masquée avec ses filtres du moment (budget ou temps).
            </p>
          )}
        </aside>
      </div>

      <div className="h-24 md:hidden" aria-hidden />
      <div className="md:hidden">
        <MobileAction>
          <PrimaryButton icon={Send} label="Publier le plan" onClick={publish} />
        </MobileAction>
      </div>

      {editing && (
        <OptionForm
          option={editing}
          isNew={!options.some((o) => o.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={(o) => {
            dispatch({ type: 'savePlanOption', patientId, moment, option: o })
            setEditing(null)
          }}
          onRemove={() => {
            dispatch({ type: 'removePlanOption', patientId, moment, optionId: editing.id })
            setEditing(null)
          }}
        />
      )}
    </>
  )
}

type Row = { label: string; price: string }

/** Ingrédient saisi : relié à la grille du patient quand le nom est connu, sinon toujours à acheter. */
const knownIngredients: Record<string, IngredientId> = {
  riz: 'riz',
  haricots: 'haricots',
  'légumes feuilles': 'legumes-feuilles',
  poisson: 'poisson',
  tomate: 'tomate',
  'tomate et oignon': 'tomate-oignon',
  plantain: 'plantain',
  akassa: 'akassa',
  niébé: 'niebe',
  'poisson fumé': 'poisson-fume',
}

/** Ajouter ou modifier une option : nom, ingrédients et prix, temps, famille, portions. */
function OptionForm({ option, isNew, onClose, onSave, onRemove }: { option: MealOption; isNew: boolean; onClose: () => void; onSave: (o: MealOption) => void; onRemove: () => void }) {
  const [title, setTitle] = useState(option.title)
  const [minutes, setMinutes] = useState(String(option.minutes || ''))
  const [forFamily, setForFamily] = useState(option.forFamily)
  const [ingredients, setIngredients] = useState<Row[]>(option.ingredients.map((i) => ({ label: i.label, price: String(i.price) })))
  const [portions, setPortions] = useState<Row[]>(option.portions.map((p) => ({ label: p.food, price: p.amount })))
  const total = ingredients.reduce((s, i) => s + (Number(i.price) || 0), 0)
  const input = 'h-12 min-w-0 rounded-xl bg-white px-3 text-[16px] text-ink outline-none focus:ring-2 focus:ring-forest'

  const save = () => {
    onSave({
      ...option,
      title: title.trim(),
      minutes: Number(minutes) || 0,
      forFamily,
      ingredients: ingredients
        .filter((i) => i.label.trim())
        .map((i) => ({ id: knownIngredients[i.label.trim().toLowerCase()] ?? 'huile-oignon', label: i.label.trim(), price: Number(i.price) || 0 })),
      portions: portions.filter((p) => p.label.trim()).map((p) => ({ food: p.label.trim(), amount: p.price.trim() })),
    })
  }

  const rows = (list: Row[], set: (r: Row[]) => void, a: string, b: string, numeric: boolean) => (
    <div className="flex flex-col gap-2">
      {list.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_110px_40px] gap-2">
          <input aria-label={a} value={r.label} onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className={input} />
          <input aria-label={b} inputMode={numeric ? 'numeric' : undefined} value={r.price} onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} className={input} />
          <button type="button" aria-label="Retirer" onClick={() => set(list.filter((_, j) => j !== i))} className="flex items-center justify-center text-muted">
            <X size={18} aria-hidden />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => set([...list, { label: '', price: '' }])} className="flex h-10 items-center gap-2 self-start font-bold text-pine">
        <Plus size={18} aria-hidden /> Ajouter
      </button>
    </div>
  )

  return (
    <Dialog
      open
      title={isNew ? 'Ajouter une option' : "Modifier l'option"}
      onClose={onClose}
      actions={
        <>
          <PrimaryButton icon={Check} label={isNew ? "Ajouter l'option" : 'Enregistrer'} disabled={!title.trim()} onClick={save} />
          {!isNew && <SecondaryButton icon={Trash2} label="Retirer du plan" className="text-ink" onClick={onRemove} />}
        </>
      }
    >
      <div className="flex max-h-[55dvh] flex-col gap-4 overflow-y-auto pr-1 text-ink">
        <label className="flex flex-col gap-1.5">
          <span className="text-[14px] font-bold text-muted">Nom du plat</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
        </label>
        <div className="grid gap-gutter grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-[14px] font-bold text-muted">Temps (min)</span>
            <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ''))} className={input} />
          </label>
          <label className="flex items-center gap-2 self-end pb-3 text-[15px]">
            <input type="checkbox" checked={forFamily} onChange={(e) => setForFamily(e.target.checked)} className="size-5 accent-[#1f5e46]" />
            Pour toute la famille
          </label>
        </div>
        <div>
          <p className="mb-2 text-[14px] font-bold text-muted">Ingrédients et prix au marché (F)</p>
          {rows(ingredients, setIngredients, 'Ingrédient', 'Prix en F', true)}
          <p className="mt-2 font-bold">Plat complet : {formatPrice(total)}</p>
        </div>
        <div>
          <p className="mb-2 text-[14px] font-bold text-muted">Portions en gestes</p>
          {rows(portions, setPortions, 'Aliment', 'Geste', false)}
        </div>
      </div>
    </Dialog>
  )
}
