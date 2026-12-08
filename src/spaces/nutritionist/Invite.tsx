import { useState } from 'react'
import { Check, Copy, Send } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import PrimaryButton from '../../components/ui/PrimaryButton'
import { useAppState } from '../../state/AppStateProvider'
import { APP_MODE } from '../../appMode'
import { firstName, inviteLink, newUniqueInviteCode, waLink } from '../../state/followUp'
import { CodeBoxes } from './Patients'
import { BackLink, Field, Note, PageTitle, PillButton } from './ui'

const goals = ['Mieux manger', 'Perte de poids', 'Prise de poids', 'Diabète', 'Hypertension']

/** N3 · Inscrire et inviter un patient. */
export default function Invite() {
  const { state, dispatch } = useAppState()
  const [givenName, setGivenName] = useState('')
  const [lastInitial, setLastInitial] = useState('')
  const [phone, setPhone] = useState('+229 ')
  const [goal, setGoal] = useState(goals[0])
  // Rendez-vous proposé dans une semaine (date figée dans la démo).
  const [date, setDate] = useState(() => (APP_MODE === 'demo' ? '2026-11-12' : new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)))
  const [code] = useState(() => newUniqueInviteCode(state.patients.map((patient) => patient.inviteCode)))
  const [addedId, setAddedId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const name = `${givenName.trim()}${lastInitial.trim() ? ` ${lastInitial.trim()[0].toUpperCase()}.` : ''}`
  const back = () => dispatch({ type: 'nutritionistGo', page: 'list' })
  const valid = givenName.trim().length > 1 && lastInitial.trim().length > 0 && phone.replace(/\D/g, '').length >= 10
  const message = `Bonjour ${firstName(name.trim()) || '...'}, c'est ${state.nutritionist.name}. Je vous invite sur NutriCare pour vous accompagner entre nos rendez-vous. ${inviteLink(code)}`

  const add = () => {
    if (addedId) return addedId
    const id = `p-${code.toLowerCase()}`
    const at = new Date(`${date}T10:00`)
    dispatch({
      type: 'addPatient',
      patient: {
        id,
        name: name.trim(),
        goal,
        phone: phone.trim(),
        inviteCode: code,
        followedSince: new Date().toISOString().slice(0, 10),
        nextAppointment: at.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }),
        nextAppointmentTime: '10 h',
        appointmentAt: at.toISOString(),
        status: 'invite',
      },
    })
    setAddedId(id)
    return id
  }

  return (
    <>
      <BackLink label="Mes patients" onClick={back} />
      <PageTitle title="Inscrire un patient" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <section className="flex flex-col gap-5 rounded-3xl bg-canvas p-5 md:p-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Prénom" name="given-name" value={givenName} onChange={(e) => setGivenName(e.target.value)} placeholder="Ex. Awa" disabled={!!addedId} />
            <Field label="Initiale du nom" name="last-initial" value={lastInitial} onChange={(e) => setLastInitial(e.target.value.replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 1))} placeholder="Ex. S" disabled={!!addedId} />
            <Field label="Numéro WhatsApp" name="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={!!addedId} />
          </div>
          <label className="flex flex-col gap-2">
            <span className="text-[15px] font-bold text-muted">Objectif</span>
            <select value={goal} onChange={(e) => setGoal(e.target.value)} disabled={!!addedId} className="h-14 rounded-2xl bg-white px-4 text-[16px] text-ink outline-none focus:ring-2 focus:ring-forest">
              {goals.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <Field label="Prochain rendez-vous" name="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={!!addedId} />
          <Note>Vous créerez son plan juste après l'envoi de l'invitation.</Note>
        </section>

        <section aria-labelledby="invite-ready" className="flex flex-col gap-4 rounded-3xl bg-lemon p-5 md:p-6">
          <div className="flex items-center justify-between">
            <h2 id="invite-ready" className="text-[20px] text-ink">
              Invitation prête
            </h2>
            {APP_MODE === 'demo' && <Badge variant="demo" label="Démo" />}
          </div>
          <div>
            <p className="text-[14px] text-ink/80">Code d'invitation</p>
            <CodeBoxes code={code} />
          </div>
          <div className="rounded-2xl bg-white p-4 text-[15px] text-ink">
            <p>{message.replace(` ${inviteLink(code)}`, '')}</p>
            <p className="mt-2 font-bold text-pine">{inviteLink(code)}</p>
            <p className="mt-1 text-[13px] text-muted">Valable 7 jours</p>
          </div>
          {addedId && (
            <p role="status" className="flex items-center gap-2 text-[15px] font-bold text-pine">
              <Check size={20} aria-hidden /> {name} apparaît dans Mes patients, statut Invité.
            </p>
          )}
          <PrimaryButton
            icon={Send}
            label="Envoyer sur WhatsApp"
            disabled={!valid}
            onClick={() => {
              add()
              window.open(waLink(phone, message), '_blank', 'noopener')
            }}
          />
          <button
            type="button"
            disabled={!valid}
            onClick={() => {
              navigator.clipboard?.writeText(`https://${inviteLink(code)}`).catch(() => {})
              add()
              setCopied(true)
            }}
            className="flex h-10 items-center justify-center gap-2 font-bold text-ink disabled:opacity-50"
          >
            <Copy size={20} aria-hidden /> {copied ? 'Lien copié' : 'Copier le lien'}
          </button>
          {addedId && (
            <PillButton variant="light" onClick={() => dispatch({ type: 'nutritionistGo', page: 'plan', patientId: addedId })}>
              Créer son plan
            </PillButton>
          )}
        </section>
      </div>
    </>
  )
}
