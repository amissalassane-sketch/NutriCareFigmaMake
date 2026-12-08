import { useState } from 'react'
import { Bell, Check, ChevronLeft, ChevronRight, LogOut, Lock, Plus, User } from 'lucide-react'
import Dialog from '../../components/ui/Dialog'
import PrimaryButton from '../../components/ui/PrimaryButton'
import SecondaryButton from '../../components/ui/SecondaryButton'
import Switch from '../../components/ui/Switch'
import { ChoiceChip } from '../patient/meals/MealFlow'
import { auth } from '../../services/session'
import { useAppState } from '../../state/AppStateProvider'
import { APP_MODE } from '../../appMode'
import { demoNow, shortDate, weekStart } from '../../state/demoData'
import { difficultyCounts, getPatient, latestCheck, planStatus, weekPercent, weightText } from '../../state/followUp'
import { Avatar, Field, PageTitle, Panel, PillButton } from './ui'

const templates = [
  { name: 'Diabète, budget serré', goal: 'Stabiliser la glycémie avec des repas à petit budget' },
  { name: 'Hypertension, peu de sel', goal: 'Réduire le sel, garder des plats familiaux' },
  { name: 'Prise de poids', goal: 'Prendre du poids avec trois repas et une collation par jour' },
]

/** 15 · Plans : plans des patients et modèles. */
export function Plans() {
  const { state, dispatch } = useAppState()
  const [template, setTemplate] = useState<(typeof templates)[number] | null>(null)
  const openPlan = (patientId: string) => dispatch({ type: 'nutritionistGo', page: 'plan', patientId })
  const rows = state.plans.map((plan) => ({ plan, patient: getPatient(state, plan.patientId) })).filter((r) => r.patient)
  const statusClass = { Publié: 'bg-lemon-soft text-pine', Brouillon: 'bg-white text-muted ring-1 ring-line' }

  return (
    <>
      <PageTitle title="Plans" subtitle="Les plans de vos patients et vos modèles" />
      <Panel aria-label="Plans des patients" className="!p-2 md:!p-2">
        <ul className="flex flex-col gap-1">
          <li className="hidden grid-cols-[1.2fr_1.6fr_120px_100px] gap-4 px-4 py-3 text-[14px] text-muted md:grid">
            <span>Patient</span>
            <span>Objectif</span>
            <span>Statut</span>
            <span>Mis à jour</span>
          </li>
          {rows.map(({ plan, patient }) => {
            const status = planStatus(plan)
            return (
              <li key={plan.patientId}>
                <button type="button" onClick={() => openPlan(plan.patientId)} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-2xl bg-white p-4 text-left transition hover:bg-lemon-soft md:grid-cols-[1.2fr_1.6fr_120px_100px]">
                  <span className="flex items-center gap-3">
                    <Avatar name={patient!.name} size="sm" />
                    <span className="font-bold text-ink">{patient!.name}</span>
                  </span>
                  <span className="col-span-2 row-start-2 text-[15px] text-muted md:col-span-1 md:row-start-auto md:text-ink">{plan.goalText}</span>
                  <span className={`col-start-2 row-start-1 inline-flex h-7 w-fit items-center rounded-full px-3 text-[13px] font-bold md:col-start-auto md:row-start-auto ${statusClass[status]}`}>{status}</span>
                  <span className="hidden text-[15px] text-ink md:block">{shortDate(plan.updatedAt)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </Panel>

      <section aria-labelledby="templates" className="flex flex-col gap-3">
        <h2 id="templates" className="text-[22px] text-ink">
          Modèles
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-5">
          {templates.map((t) => (
            <div key={t.name} className="flex flex-col gap-3 rounded-3xl bg-canvas p-5">
              <p className="font-title text-[19px] font-semibold text-ink">{t.name}</p>
              <p className="flex-1 text-[15px] text-muted">{t.goal}. Vous ajoutez ensuite vos options et leurs prix.</p>
              <PillButton variant="light" onClick={() => setTemplate(t)}>
                Utiliser
              </PillButton>
            </div>
          ))}
        </div>
      </section>

      {template && (
        <Dialog open title={`Utiliser « ${template.name} »`} onClose={() => setTemplate(null)} actions={<SecondaryButton label="Annuler" className="text-ink" onClick={() => setTemplate(null)} />}>
          <p>Pour quel patient ? L'objectif du modèle remplace celui du plan, vos options restent.</p>
          <div className="mt-4 flex flex-col gap-2">
            {rows.map(({ plan, patient }) => (
              <ChoiceChip
                key={plan.patientId}
                active={false}
                label={patient!.name}
                onClick={() => {
                  dispatch({ type: 'setPlanGoal', patientId: plan.patientId, goal: template.goal })
                  setTemplate(null)
                  openPlan(plan.patientId)
                }}
              />
            ))}
          </div>
        </Dialog>
      )}
    </>
  )
}

/** 16 · Rendez-vous : agenda de la semaine et résumé avant la consultation. */
export function Appointments() {
  const { state, dispatch } = useAppState()
  const start0 = weekStart(demoNow())
  const nextWith = [...state.patients].filter((p) => p.status !== 'termine').sort((a, b) => a.appointmentAt.localeCompare(b.appointmentAt))
  // Semaine du prochain rendez-vous par défaut.
  const firstWeek = nextWith[0] ? Math.max(0, Math.round((weekStart(new Date(nextWith[0].appointmentAt)).getTime() - start0.getTime()) / (7 * 86_400_000))) : 0
  const [offset, setOffset] = useState(firstWeek)
  const [selected, setSelected] = useState<string | null>(nextWith[0]?.id ?? null)
  const [creating, setCreating] = useState(false)
  const start = new Date(start0)
  start.setDate(start.getDate() + offset * 7)
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
  const p = selected ? getPatient(state, selected) : undefined

  return (
    <>
      <PageTitle title="Rendez-vous" subtitle="Votre semaine, et un résumé avant chaque consultation">
        <PillButton onClick={() => setCreating(true)}>
          <Plus size={18} aria-hidden /> Ajouter un rendez-vous
        </PillButton>
      </PageTitle>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Panel aria-label="Agenda de la semaine">
          <div className="flex items-center justify-between">
            <button type="button" aria-label="Semaine précédente" onClick={() => setOffset(offset - 1)} className="flex size-10 items-center justify-center rounded-full bg-white">
              <ChevronLeft size={20} aria-hidden />
            </button>
            <p className="font-bold text-ink">Semaine du {days[0].toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p>
            <button type="button" aria-label="Semaine suivante" onClick={() => setOffset(offset + 1)} className="flex size-10 items-center justify-center rounded-full bg-white">
              <ChevronRight size={20} aria-hidden />
            </button>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-7">
            {days.map((d) => {
              const appts = state.patients.filter((x) => x.status !== 'termine' && new Date(x.appointmentAt).toDateString() === d.toDateString())
              return (
                <li key={d.toISOString()} className={`flex gap-2 rounded-2xl bg-white p-3 md:min-h-[140px] md:flex-col ${appts.length === 0 ? 'hidden md:flex' : ''}`}>
                  <p className="w-16 shrink-0 text-[13px] text-muted md:w-auto">{d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}</p>
                  {appts.map((a) => (
                    <button key={a.id} type="button" onClick={() => setSelected(a.id)} className={`flex-1 rounded-xl px-2 py-2 text-left text-[13px] md:flex-none ${selected === a.id ? 'bg-forest text-white' : 'bg-lemon-soft text-ink'}`}>
                      <span className="block font-bold">{a.nextAppointmentTime}</span>
                      {a.name}
                    </button>
                  ))}
                </li>
              )
            })}
          </ul>
          {days.every((d) => !state.patients.some((x) => new Date(x.appointmentAt).toDateString() === d.toDateString())) && <p className="mt-3 text-center text-muted md:hidden">Aucun rendez-vous cette semaine.</p>}
        </Panel>

        {p && <BeforeAppointment patientId={p.id} onOpen={() => dispatch({ type: 'nutritionistGo', tab: 'patients', page: 'patient', patientId: p.id })} />}
      </div>
      {creating && <AppointmentDialog onClose={() => setCreating(false)} />}
    </>
  )
}

function AppointmentDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useAppState()
  const patients = state.patients.filter((patient) => patient.status !== 'termine')
  const [patientId, setPatientId] = useState(patients[0]?.id ?? '')
  const [datetime, setDatetime] = useState(() => (APP_MODE === 'demo' ? '2026-11-12T10:00' : `${new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)}T10:00`))
  return (
    <Dialog
      open
      title="Ajouter un rendez-vous"
      onClose={onClose}
      actions={
        <PrimaryButton
          icon={Check}
          label="Enregistrer le rendez-vous"
          disabled={!patientId || !datetime}
          onClick={() => {
            dispatch({ type: 'setAppointment', patientId, datetime })
            onClose()
          }}
        />
      }
    >
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="text-[15px] font-bold text-muted">Patient</span>
          <select value={patientId} onChange={(event) => setPatientId(event.target.value)} className="h-14 rounded-2xl bg-white px-4 text-ink outline-none focus:ring-2 focus:ring-forest">
            {patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name}</option>)}
          </select>
        </label>
        <Field label="Date et heure" name="appointment-datetime" type="datetime-local" value={datetime} onChange={(event) => setDatetime(event.target.value)} />
        <Field label="Lieu" name="appointment-place" value="Cabinet Dr Tokpo" disabled />
      </div>
    </Dialog>
  )
}

function BeforeAppointment({ patientId, onOpen }: { patientId: string; onOpen: () => void }) {
  const { state } = useAppState()
  const p = getPatient(state, patientId)!
  const percent = weekPercent(state, patientId)
  const top = difficultyCounts(state, patientId)[0]
  const check = latestCheck(state, patientId)
  const note = state.notes.filter((n) => n.patientId === patientId).at(-1)
  const rows: [string, string][] = [
    ['Repas appliqués cette semaine', percent === null ? 'Aucun repas' : `${percent} %`],
    ['Difficulté principale', top ? top.label : 'Aucune'],
    ['Ressenti', check.feeling ?? 'Pas encore'],
    ['Poids déclaré', weightText(check.weights)],
  ]
  return (
    <section aria-labelledby="before" className="flex flex-col gap-4 rounded-3xl bg-lemon p-5 md:p-6">
      <h2 id="before" className="text-[20px] text-ink">
        Avant le rendez-vous
      </h2>
      <div className="flex items-center gap-3">
        <Avatar name={p.name} />
        <div>
          <p className="font-bold text-ink">{p.name}</p>
          <p className="text-[14px] text-ink/80">
            {p.nextAppointment}, {p.nextAppointmentTime}
          </p>
        </div>
      </div>
      <dl className="flex flex-col gap-2 rounded-2xl bg-white p-4 text-[15px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-bold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-2xl bg-white p-4 text-[15px]">
        <p className="text-muted">Dernière note</p>
        <p className="mt-1 text-ink">{note?.text ?? 'Aucune note.'}</p>
      </div>
      <PillButton onClick={onOpen}>Ouvrir la fiche</PillButton>
    </section>
  )
}

/** 17 · Profil et réglages. */
export function NutritionistProfile() {
  const { state, dispatch } = useAppState()
  const prefs = state.nutritionistPrefs
  const toggles: [keyof typeof prefs, string][] = [
    ['newMeals', 'Nouveaux repas confirmés'],
    ['linkRequests', 'Demandes de lien'],
    ['weeklyChecks', 'Points de la semaine'],
  ]
  return (
    <>
      <PageTitle title="Profil" subtitle="Compte et réglages" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel aria-labelledby="account">
          <h2 id="account" className="flex items-center gap-3 text-[20px] text-ink">
            <User size={22} aria-hidden /> Compte
          </h2>
          <dl className="mt-4 flex flex-col gap-2 rounded-2xl bg-white p-4 text-[15px]">
            {[
              ['Nom', state.nutritionist.name],
              ['Rôle', state.nutritionist.role],
              ['E-mail', 'dr.tokpo@cabinet.bj'],
              ['Cabinet', '+229 01 21 30 45'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted">{k}</dt>
                <dd className="font-bold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel aria-labelledby="notifs">
          <h2 id="notifs" className="flex items-center gap-3 text-[20px] text-ink">
            <Bell size={22} aria-hidden /> Notifications
          </h2>
          <ul className="mt-4 flex flex-col gap-2">
            {toggles.map(([key, label]) => (
              <li key={key} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4">
                <span id={`pref-${key}`} className="text-ink">
                  {label}
                </span>
                <Switch checked={prefs[key]} labelledBy={`pref-${key}`} onChange={(v) => dispatch({ type: 'setNutritionistPref', key, value: v })} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel aria-labelledby="privacy" className="lg:col-span-2">
          <h2 id="privacy" className="flex items-center gap-3 text-[20px] text-ink">
            <Lock size={22} aria-hidden /> Confidentialité
          </h2>
          <p className="mt-3 text-ink">
            Vous voyez seulement les repas que vos patients acceptent de partager. Un patient peut couper le partage à tout moment : sa fiche l'indique. Vos notes restent privées.
          </p>
        </Panel>
      </div>
      <div className="md:max-w-[320px]">
        <SecondaryButton icon={LogOut} label="Se déconnecter" className="bg-canvas text-ink" onClick={() => {
            void auth.logout()
            dispatch({ type: 'nutritionistAuth', screen: 'login' })
          }} />
      </div>
    </>
  )
}
