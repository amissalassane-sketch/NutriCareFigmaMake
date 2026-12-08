import { useState } from 'react'
import { Frown, House, Meh, Send, Smile, type LucideIcon } from 'lucide-react'
import PrimaryButton from '../../../components/ui/PrimaryButton'
import { useAppState, patientIdOf } from '../../../state/AppStateProvider'
import { weeklyDifficulties, weeklyFeelings, type WeeklyDifficulty, type WeeklyFeeling } from '../../../state/demoData'
import { ChoiceChip, FormPage, SentScreen } from '../meals/MealFlow'

const feelingIcons: Record<WeeklyFeeling, LucideIcon> = { difficile: Frown, moyenne: Meh, bien: Smile }

/** Poids saisi : vide (facultatif) ou un nombre plausible en kg. */
const parseWeight = (raw: string) => {
  const t = raw.trim().replace(',', '.')
  if (!t) return { ok: true, value: null }
  const n = Number(t)
  return n >= 20 && n <= 300 ? { ok: true, value: Math.round(n * 10) / 10 } : { ok: false, value: null }
}

/** 8 · Point de la semaine. */
export default function WeeklyCheck() {
  const { state, dispatch } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const [feeling, setFeeling] = useState<WeeklyFeeling | null>(null)
  const [difficulty, setDifficulty] = useState<WeeklyDifficulty | null>(null)
  const [weight, setWeight] = useState('')
  const [sent, setSent] = useState(false)
  const doctor = state.nutritionist.name
  const patient = state.patients.find((p) => p.id === PATIENT_ID)!
  const parsed = parseWeight(weight)
  const home = () => dispatch({ type: 'openPatientPage', page: 'home' })

  if (sent)
    return (
      <SentScreen
        subtitle={`Il le lira avant votre rendez-vous du ${patient.nextAppointment}.`}
        actions={<PrimaryButton icon={House} label="Retour à l'accueil" onClick={home} />}
      />
    )

  const send = () => {
    if (!feeling || !parsed.ok) return
    dispatch({ type: 'addWeeklyCheck', check: { patientId: PATIENT_ID, feeling, difficulty, weight: parsed.value } })
    setSent(true)
    window.scrollTo({ top: 0 })
  }

  return (
    <FormPage
      title="Votre point de la semaine"
      subtitle={`${doctor} le lira avant votre prochain rendez-vous.`}
      onBack={home}
      action={<PrimaryButton icon={Send} label={`Envoyer à ${doctor}`} disabled={!feeling || !parsed.ok} onClick={send} />}
    >
      <section aria-labelledby="feeling-title" className="flex flex-col gap-3">
        <h2 id="feeling-title" className="font-sans text-[17px] font-bold text-ink">
          Comment s'est passée la semaine ?
        </h2>
        <div className="grid gap-gutter grid-cols-3">
          {(Object.keys(weeklyFeelings) as WeeklyFeeling[]).map((k) => {
            const Icon = feelingIcons[k]
            const active = feeling === k
            return (
              <button
                key={k}
                type="button"
                aria-pressed={active}
                onClick={() => setFeeling(k)}
                className={`flex h-[88px] flex-col items-center justify-center gap-1 rounded-3xl font-title text-[17px] font-semibold text-ink transition ${
                  active ? 'bg-lemon' : 'bg-white hover:bg-lemon-soft'
                }`}
              >
                <Icon size={24} strokeWidth={2} aria-hidden />
                {weeklyFeelings[k]}
              </button>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="difficulty-title" className="flex flex-col gap-3">
        <h2 id="difficulty-title" className="font-sans text-[17px] font-bold text-ink">
          Ce qui a été le plus difficile
        </h2>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(weeklyDifficulties) as WeeklyDifficulty[]).map((k) => (
            <ChoiceChip
              key={k}
              label={weeklyDifficulties[k]}
              active={difficulty === k}
              onClick={() => setDifficulty((d) => (d === k ? null : k))}
            />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <label htmlFor="weight" className="font-sans text-[17px] font-bold text-ink">
          Poids (facultatif)
        </label>
        <div className="flex h-14 items-center rounded-3xl bg-white px-5 focus-within:ring-2 focus-within:ring-lemon">
          <input
            id="weight"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="Ex. : 72"
            aria-invalid={!parsed.ok}
            aria-describedby={!parsed.ok ? 'weight-error' : undefined}
            className="min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-muted"
          />
          <span className="font-bold text-muted">kg</span>
        </div>
        {!parsed.ok && (
          <p id="weight-error" className="text-[15px] text-clay">
            Écrivez un poids en kg, par exemple 72.
          </p>
        )}
      </section>
    </FormPage>
  )
}
