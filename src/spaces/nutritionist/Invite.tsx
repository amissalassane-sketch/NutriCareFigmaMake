import { useState } from 'react'
import { Check, Copy, Send, UserPlus } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import PrimaryButton from '../../components/ui/PrimaryButton'
import { useAppState } from '../../state/AppStateProvider'
import { APP_MODE } from '../../appMode'
import { PHONE_HINT, normPhone, writeNow } from '../../services/session'
import type { Patient } from '../../state/demoData'
import { firstName, inviteLink, newUniqueInviteCode, waLink } from '../../state/followUp'
import { CodeBoxes } from './Patients'
import { BackLink, Field, Note, PageTitle, PillButton } from './ui'

const goals = ['Mieux manger', 'Perte de poids', 'Prise de poids', 'Diabète', 'Hypertension']

/**
 * N3 · Inscrire et inviter un patient.
 * Le patient est d'abord enregistré sur le serveur : le code envoyé existe donc forcément
 * quand le patient l'ouvre, même si le téléphone du nutritionniste passe tout de suite à WhatsApp.
 */
export default function Invite() {
  const { state, dispatch } = useAppState()
  const [givenName, setGivenName] = useState('')
  const [lastInitial, setLastInitial] = useState('')
  const [phone, setPhone] = useState('+229 01 ')
  const [goal, setGoal] = useState(goals[0])
  // Rendez-vous proposé dans une semaine (date figée dans la démo).
  const [date, setDate] = useState(() => (APP_MODE === 'demo' ? '2026-11-12' : new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)))
  const [code, setCode] = useState(() => newUniqueInviteCode(state.patients.map((patient) => patient.inviteCode)))
  const [addedId, setAddedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const doctor = state.nutritionist.name
  const profileMissing = APP_MODE !== 'demo' && !doctor.trim()
  const name = `${givenName.trim()}${lastInitial.trim() ? ` ${lastInitial.trim()[0].toUpperCase()}.` : ''}`
  const back = () => dispatch({ type: 'nutritionistGo', page: 'list' })
  const cleanPhone = normPhone(phone)
  const valid = givenName.trim().length > 1 && lastInitial.trim().length > 0 && !!cleanPhone && !profileMissing
  const link = `https://${inviteLink(code)}`
  const message = `Bonjour ${firstName(name.trim()) || '...'}, c'est ${doctor || 'votre nutritionniste'}. Je vous invite sur NutriCare pour vous accompagner entre nos rendez-vous. Votre code : ${code}. ${link}`

  const save = async () => {
    if (addedId || busy || !valid || !cleanPhone) return
    setBusy(true)
    setError(null)
    const at = new Date(`${date}T10:00`)
    const build = (c: string): Patient => ({
      id: `p-${c.toLowerCase()}`,
      name: name.trim(),
      goal,
      phone: cleanPhone,
      inviteCode: c,
      followedSince: new Date().toISOString().slice(0, 10),
      nextAppointment: at.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }),
      nextAppointmentTime: '10 h',
      appointmentAt: at.toISOString(),
      status: 'invite',
    })
    let patient = build(code)
    try {
      if (APP_MODE === 'pro') {
        try {
          await writeNow([{ c: 'patients', k: patient.id, v: patient }])
        } catch (e) {
          // Code déjà pris par un patient d'un autre cabinet : on en tire un autre, une fois.
          if (!(e instanceof Error) || !/déjà utilisé/.test(e.message)) throw e
          const next = newUniqueInviteCode([...state.patients.map((p) => p.inviteCode), code])
          patient = build(next)
          await writeNow([{ c: 'patients', k: patient.id, v: patient }])
          setCode(next)
        }
      }
      dispatch({ type: 'addPatient', patient })
      setAddedId(patient.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inattendue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <BackLink label="Mes patients" onClick={back} />
      <PageTitle title="Inscrire un patient" />
      {profileMissing && (
        <p role="alert" className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-peach p-4 text-ink">
          Complétez d'abord votre fiche : votre patient doit voir votre vrai nom et votre numéro.
          <PillButton onClick={() => dispatch({ type: 'setNutritionistTab', tab: 'profil' })}>Compléter ma fiche</PillButton>
        </p>
      )}
      <div className="grid gap-gutter grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <section className="flex flex-col gap-5 rounded-3xl bg-canvas p-5 md:p-6">
          <div className="grid gap-gutter grid-cols-1 sm:grid-cols-2">
            <Field label="Prénom" name="given-name" autoComplete="off" value={givenName} onChange={(e) => setGivenName(e.target.value)} placeholder="Ex. Awa" disabled={!!addedId} />
            <Field label="Initiale du nom" name="last-initial" autoComplete="off" value={lastInitial} onChange={(e) => setLastInitial(e.target.value.replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 1))} placeholder="Ex. S" disabled={!!addedId} />
          </div>
          <Field
            label="Numéro WhatsApp du patient"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={!!addedId}
            hint={phone.replace(/\D/g, '').length > 6 && !cleanPhone ? `Numéro incomplet ou invalide. ${PHONE_HINT}` : PHONE_HINT}
          />
          <label className="flex flex-col gap-2">
            <span className="text-[15px] font-bold text-muted">Objectif</span>
            <select value={goal} onChange={(e) => setGoal(e.target.value)} disabled={!!addedId} className="h-14 rounded-2xl bg-white px-4 text-[16px] text-ink outline-none focus:ring-2 focus:ring-forest">
              {goals.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <Field label="Prochain rendez-vous" name="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={!!addedId} />
          <Note>Vous créerez son plan juste après. Pour protéger votre patient, préférez un objectif simple à un diagnostic.</Note>
        </section>

        <section aria-labelledby="invite-ready" className="flex flex-col gap-4 rounded-3xl bg-lemon p-5 md:p-6">
          <div className="flex items-center justify-between">
            <h2 id="invite-ready" className="text-[20px] text-ink">
              {addedId ? 'Invitation prête' : 'Invitation'}
            </h2>
            {APP_MODE === 'demo' && <Badge variant="demo" label="Démo" />}
          </div>
          <div>
            <p className="text-[14px] text-ink/80">Code d'invitation</p>
            <CodeBoxes code={code} />
          </div>
          <div className="rounded-2xl bg-white p-4 text-[15px] text-ink">
            <p>{message.replace(` ${link}`, '')}</p>
            <p className="mt-2 break-all font-bold text-pine">{link}</p>
            <p className="mt-1 text-[13px] text-muted">Le code reste valable tant que le suivi est en cours.</p>
          </div>
          {error && (
            <p role="alert" className="rounded-2xl bg-peach p-4 text-[15px] text-clay">
              {error}
            </p>
          )}
          {!addedId ? (
            <PrimaryButton icon={UserPlus} label={busy ? 'Enregistrement…' : 'Enregistrer le patient'} disabled={!valid || busy} onClick={() => void save()} />
          ) : (
            <>
              <p role="status" className="flex items-center gap-2 text-[15px] font-bold text-pine">
                <Check size={20} aria-hidden /> {name} est enregistré : son code fonctionne.
              </p>
              {/* Un vrai lien : WhatsApp s'ouvre même sur téléphone, sans fenêtre bloquée. */}
              <a
                href={waLink(cleanPhone ?? phone, message)}
                target="_blank"
                rel="noopener"
                className="flex h-14 items-center gap-3 rounded-full bg-forest pl-1.5 pr-6 text-[17px] font-bold text-white transition hover:bg-[#0f3326]"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lemon text-ink">
                  <Send size={24} strokeWidth={2} aria-hidden />
                </span>
                <span className="flex-1 truncate text-center">Envoyer sur WhatsApp</span>
                <span className="size-5 shrink-0" aria-hidden />
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(message).catch(() => {})
                  setCopied(true)
                }}
                className="flex h-10 items-center justify-center gap-2 font-bold text-ink"
              >
                <Copy size={20} aria-hidden /> {copied ? 'Message copié' : 'Copier le message'}
              </button>
              <PillButton variant="light" onClick={() => dispatch({ type: 'nutritionistGo', page: 'plan', patientId: addedId })}>
                Créer son plan
              </PillButton>
            </>
          )}
        </section>
      </div>
    </>
  )
}
