import { useState } from 'react'
import { Copy, MessageCircle } from 'lucide-react'
import Badge from '../../../components/ui/Badge'
import PrimaryButton from '../../../components/ui/PrimaryButton'
import SecondaryButton from '../../../components/ui/SecondaryButton'
import { useAppState, patientIdOf, DEFAULT_FILTERS } from '../../../state/AppStateProvider'
import {
  formatPrice,
  initials,
  isPossible,
  missingIngredients,
  todayFixedMeals,
  todaysMeal,
  toBuy,
  type MealOption,
} from '../../../state/demoData'
import { APP_MODE } from '../../../appMode'
import { FormPage } from '../meals/MealFlow'

const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

/** Lien WhatsApp avec le message prérempli. */
export const whatsappLink = (phone: string, text: string) =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

/** 7 · Partager le plan du jour à la personne qui cuisine. */
export default function SharePlan() {
  const { state, dispatch } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const cook = state.cooks[PATIENT_ID]
  const plan = state.plans.find((p) => p.patientId === PATIENT_ID)!
  const filters = (state.filters[PATIENT_ID] ?? DEFAULT_FILTERS)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(cook)
  const [copied, setCopied] = useState(false)

  // Option choisie : le dîner déjà enregistré, sinon celle ouverte en dernier, sinon la première possible.
  const recorded = todaysMeal(state.confirmedMeals, PATIENT_ID)
  const byId = (id?: string | null) => plan.dinnerOptions.find((o) => o.id === id)
  const option: MealOption | undefined =
    (recorded?.status !== 'saute' ? byId(recorded?.optionId) : undefined) ??
    byId(state.ui.selectedOptionId) ??
    plan.dinnerOptions.find((o) => isPossible(o, filters)) ??
    plan.dinnerOptions[0]
  const missing = option ? missingIngredients(option, filters) : []
  const amount = option ? toBuy(option, filters) : 0

  const greeting = `Bonjour ${cook.name}, voici mon plan pour aujourd'hui :`
  const fixedLines = todayFixedMeals.map((m) => `${m.short} : ${lower(m.title)}.`)
  const dinnerLine = option ? `Soir : ${lower(option.title)}.` : 'Soir : à choisir.'
  const partLine = option?.portions.length
    ? `Ma part : ${option.portions.map((p) => `${lower(p.food)} ${p.amount}`).join(', ')}.`
    : ''
  const buyLine = missing.length
    ? `À acheter : ${missing.map((i) => lower(i.label)).join(', ')} (≈ ${formatPrice(amount)}).`
    : option
      ? 'Rien à acheter.'
      : ''
  const footer = 'Envoyé depuis NutriCare'
  const message = [greeting, '', ...fixedLines, [dinnerLine, partLine].filter(Boolean).join(' '), buyLine, '', footer]
    .filter((l, i, all) => l !== '' || all[i - 1] !== '')
    .join('\n')
    // Espaces insécables du prix : WhatsApp les affiche mal, on les remplace.
    .replace(/\u00a0/g, ' ')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message)
    } catch {
      const area = document.createElement('textarea')
      area.value = message
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2500)
  }

  const saveCook = () => {
    if (!draft.name.trim() || draft.phone.replace(/\D/g, '').length < 8) return
    dispatch({ type: 'setCook', patientId: PATIENT_ID, cook: { ...draft, name: draft.name.trim() } })
    setEditing(false)
  }

  return (
    <FormPage
      title="Partager le plan du jour"
      subtitle="La personne qui cuisine reçoit les repas et les options prévues."
      onBack={() => dispatch({ type: 'openPatientPage', page: 'home' })}
      aside={APP_MODE === 'demo' ? <Badge variant="demo" label="Contenu démo" /> : undefined}
      action={
        <>
          <PrimaryButton
            icon={MessageCircle}
            label="Envoyer sur WhatsApp"
            onClick={() => window.open(whatsappLink(cook.phone, message), '_blank', 'noopener,noreferrer')}
          />
          <SecondaryButton icon={copied ? undefined : Copy} label={copied ? 'Message copié' : 'Copier le message'} className="text-ink" onClick={copy} />
          <p role="status" className="sr-only">
            {copied ? 'Message copié' : ''}
          </p>
        </>
      }
    >
      <div className="rounded-3xl bg-white p-4">
        {editing ? (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-[15px] font-bold text-muted">
              Nom
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="h-12 rounded-2xl bg-canvas px-4 text-[17px] font-normal text-ink outline-none focus:ring-2 focus:ring-lemon"
              />
            </label>
            <label className="flex flex-col gap-1 text-[15px] font-bold text-muted">
              Numéro WhatsApp
              <input
                type="tel"
                inputMode="tel"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="h-12 rounded-2xl bg-canvas px-4 text-[17px] font-normal text-ink outline-none focus:ring-2 focus:ring-lemon"
              />
            </label>
            <div className="grid gap-gutter grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(cook)
                  setEditing(false)
                }}
                className="h-12 rounded-full bg-canvas font-bold text-ink"
              >
                Annuler
              </button>
              <button type="button" onClick={saveCook} className="h-12 rounded-full bg-lemon font-bold text-ink">
                Enregistrer
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-peach text-[18px] font-bold text-clay">
              {initials(cook.name).slice(0, 2)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[18px] font-bold text-ink">{cook.name}</p>
              <p className="text-[15px] text-muted">{cook.role} · WhatsApp</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraft(cook)
                setEditing(true)
              }}
              className="h-11 shrink-0 rounded-full px-2 font-title text-[18px] font-semibold text-pine hover:text-forest"
            >
              Changer
            </button>
          </div>
        )}
      </div>

      <section aria-label="Aperçu du message" className="flex flex-col gap-4 rounded-[32px] bg-lemon-soft p-6 text-[17px] text-ink">
        <p>{greeting}</p>
        <ul className="flex flex-col gap-1">
          {fixedLines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <div className="flex gap-4">
          {option && <img src={option.image} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />}
          <p>
            {dinnerLine} {partLine}
          </p>
        </div>
        {buyLine && <p className="text-muted">{buyLine}</p>}
        <p className="text-[15px] text-muted">{footer}</p>
      </section>
    </FormPage>
  )
}
