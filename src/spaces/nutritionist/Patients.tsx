import { useMemo, useState } from 'react'
import { BellRing, ChevronRight, Copy, Info, MessageCircle, Plus, Search, Send, Users } from 'lucide-react'
import Dialog from '../../components/ui/Dialog'
import MealImage from '../../components/ui/MealImage'
import PrimaryButton from '../../components/ui/PrimaryButton'
import SecondaryButton from '../../components/ui/SecondaryButton'
import { auth } from '../../services/session'
import { useAppState } from '../../state/AppStateProvider'
import { linkRequestReasons, type Patient } from '../../state/demoData'
import {
  confirmedThisWeek,
  daysInactive,
  difficultyCounts,
  firstName,
  inactivePatients,
  inviteLink,
  mealImage,
  newUniqueInviteCode,
  shortDifficulty,
  visibleMeals,
  waLink,
  weekPercent,
} from '../../state/followUp'
import { Avatar, Checkbox, PageTitle, PillButton, ProgressBar, StatusPill } from './ui'
import { isSliding, slide } from '../../components/ui/slide'

const ago = (iso: string) => {
  const min = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  return min < 60 ? `il y a ${min} min` : `il y a ${Math.round(min / 60)} h`
}

/** 9 · Mes patients. */
export default function Patients() {
  const { state, dispatch } = useAppState()
  const [query, setQuery] = useState('')
  const [renewFor, setRenewFor] = useState<{ patientId: string; requestId: string } | null>(null)
  const [remindOpen, setRemindOpen] = useState(false)
  const invite = () => dispatch({ type: 'nutritionistGo', page: 'invite', tab: 'patients' })

  if (state.patients.length === 0) return <NoPatients onInvite={invite} />

  const week = confirmedThisWeek(state)
  const inactive = inactivePatients(state)
  const top = difficultyCounts(state)[0]
  const requests = state.linkRequests.filter((r) => r.status === 'nouvelle').reverse()
  const list = state.patients.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
  const open = (id: string) => dispatch({ type: 'nutritionistGo', page: 'patient', patientId: id })

  return (
    <>
      <PageTitle title="Mes patients" subtitle="Ce qu'ils ont choisi depuis la dernière consultation">
        <label className="relative hidden lg:block">
          <span className="sr-only">Rechercher un patient</span>
          <Search size={20} aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un patient" className="h-12 w-[260px] rounded-full bg-canvas pl-11 pr-4 text-[16px] outline-none focus:ring-2 focus:ring-forest" />
        </label>
        <button type="button" onClick={(e) => !isSliding(e.currentTarget) && slide(e.currentTarget, invite)} className="slide-btn flex h-12 items-center gap-3 rounded-full bg-forest pl-1.5 pr-5 font-bold text-white hover:bg-[#0f3326] [--dot:36px] [--slide-extra:14px] [--slide-label:-34px]">
          <span className="slide-dot flex size-9 items-center justify-center rounded-full bg-lemon text-ink">
            <Plus size={20} aria-hidden />
          </span>
          <span className="slide-label">Inscrire un patient</span>
        </button>
      </PageTitle>

      <div className="grid gap-gutter grid-cols-2 lg:grid-cols-3">
        <div className="rounded-3xl bg-lemon p-5">
          <p className="text-[14px] text-ink/80">Repas appliqués cette semaine</p>
          <p className="mt-2 font-title text-[28px] font-semibold text-ink md:text-[36px]">
            {week.done} sur {week.expected}
          </p>
        </div>
        <div className="rounded-3xl bg-peach p-5">
          <p className="text-[14px] text-clay">À relancer, aucune activité depuis 5 jours</p>
          <p className="mt-2 font-title text-[28px] font-semibold text-ink md:text-[36px]">{inactive.length}</p>
        </div>
        <div className="col-span-2 rounded-3xl bg-canvas p-5 lg:col-span-1">
          <p className="text-[14px] text-muted">Difficulté la plus citée</p>
          <p className="mt-2 font-title text-[28px] font-semibold text-ink md:text-[36px]">{shortDifficulty(top)}</p>
        </div>
      </div>

      {(requests.length > 0 || inactive.length > 0) && (
        <section aria-labelledby="todo" className="flex flex-col gap-3">
          <h2 id="todo" className="font-sans text-[17px] font-bold text-muted">
            À traiter
          </h2>
          <div className="grid gap-gutter grid-cols-1 lg:grid-cols-2">
            {requests.map((r) => {
              const p = state.patients.find((x) => x.id === r.patientId)
              return (
                <div key={r.id} className="flex items-center gap-4 rounded-3xl bg-peach p-4 md:p-5">
                  <Info size={24} aria-hidden className="shrink-0 text-clay" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink">{p?.name ?? 'Patient'} demande un nouveau lien</p>
                    <p className="text-[14px] text-muted">
                      {linkRequestReasons[r.reason]} · {ago(r.date)}
                    </p>
                  </div>
                  <PillButton onClick={() => setRenewFor({ patientId: r.patientId, requestId: r.id })}>
                    <span className="hidden sm:inline">Renvoyer le lien</span>
                    <span className="sm:hidden">Renvoyer</span>
                  </PillButton>
                </div>
              )
            })}
            {inactive.length > 0 && (
              <div className="flex flex-col gap-4 rounded-3xl bg-canvas p-4 sm:flex-row sm:items-center md:p-5">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <BellRing size={24} aria-hidden className="shrink-0 text-clay" />
                  <div className="min-w-0">
                    <p className="font-bold text-ink">
                      {inactive.length} patient{inactive.length > 1 ? 's' : ''} inactif{inactive.length > 1 ? 's' : ''} depuis 5 jours
                    </p>
                    <p className="truncate text-[14px] text-muted">{inactive.map((p) => p.name).join(', ')}</p>
                  </div>
                </div>
                <PillButton onClick={() => setRemindOpen(true)}>
                  <MessageCircle size={20} aria-hidden /> Relancer sur WhatsApp
                </PillButton>
              </div>
            )}
          </div>
        </section>
      )}

      <label className="relative lg:hidden">
        <span className="sr-only">Rechercher un patient</span>
        <Search size={20} aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un patient" className="h-14 w-full rounded-full bg-canvas pl-12 pr-4 outline-none focus:ring-2 focus:ring-forest" />
      </label>

      <PatientTable patients={list} onOpen={open} />

      {renewFor && <RenewLink {...renewFor} onClose={() => setRenewFor(null)} />}
      {remindOpen && <RemindDialog patients={inactive} onClose={() => setRemindOpen(false)} />}
    </>
  )
}

function usePatientRow(p: Patient) {
  const { state } = useAppState()
  const meals = visibleMeals(state, p.id).slice(0, 3)
  const percent = weekPercent(state, p.id)
  const difficulties = difficultyCounts(state, p.id).slice(0, 2).map((d) => d.label)
  const inactiveDays = daysInactive(state, p)
  return { meals, percent, difficulties, inactiveDays, images: meals.map((m) => mealImage(state, m)) }
}

function Respect({ p, percent }: { p: Patient; percent: number | null }) {
  if (p.status === 'invite') return <StatusPill status="invite" />
  if (p.status === 'termine') return <StatusPill status="termine" />
  if (percent === null) return <span className="text-[14px] text-muted">Aucun repas cette semaine</span>
  return (
    <span className="flex items-center gap-3">
      <span className="w-full max-w-[140px]">
        <ProgressBar percent={percent} />
      </span>
      <span className="w-12 shrink-0 text-right text-[15px] text-ink">{percent} %</span>
    </span>
  )
}

function PatientTable({ patients, onOpen }: { patients: Patient[]; onOpen: (id: string) => void }) {
  if (patients.length === 0) return <p className="rounded-3xl bg-canvas p-6 text-center text-muted">Aucun patient ne correspond.</p>
  return (
    <>
      {/* Tableau (ordinateur) */}
      <div className="hidden overflow-hidden rounded-3xl bg-canvas p-2 md:block">
        <table className="w-full border-separate border-spacing-y-1 text-left">
          <thead>
            <tr className="text-[14px] text-muted">
              {['Patient', 'Derniers repas', 'Repas appliqués', 'Écart récurrent', 'Prochain RDV'].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <Row key={p.id} p={p} onOpen={onOpen} />
            ))}
          </tbody>
        </table>
      </div>
      {/* Cartes (téléphone) */}
      <ul className="flex flex-col gap-3 md:hidden">
        {patients.map((p) => (
          <Card key={p.id} p={p} onOpen={onOpen} />
        ))}
      </ul>
    </>
  )
}

function Row({ p, onOpen }: { p: Patient; onOpen: (id: string) => void }) {
  const r = usePatientRow(p)
  return (
    <tr onClick={() => onOpen(p.id)} className="cursor-pointer bg-white transition hover:bg-lemon-soft [&>td:first-child]:rounded-l-2xl [&>td:last-child]:rounded-r-2xl">
      <td className="px-4 py-3">
        <button type="button" onClick={() => onOpen(p.id)} className="flex items-center gap-3 text-left">
          <Avatar name={p.name} />
          <span>
            <span className="block font-bold text-ink">{p.name}</span>
            <span className="block text-[14px] text-muted">{p.goal}</span>
          </span>
        </button>
      </td>
      <td className="px-4 py-3">
        <span className="flex gap-1.5">
          {r.images.length === 0 && <span className="text-[14px] text-muted">Pas encore</span>}
          {r.images.map((src, i) => (
            <MealImage key={i} src={src} className="size-9 rounded-lg" />
          ))}
        </span>
      </td>
      <td className="px-4 py-3">
        <Respect p={p} percent={r.percent} />
      </td>
      <td className="px-4 py-3 text-[15px] text-ink">
        {r.difficulties.length > 0 ? (
          <span className="inline-flex rounded-full bg-peach px-3 py-1 text-[13px] font-bold text-clay">{r.difficulties.join(', ')}</span>
        ) : (
          <span className="text-muted">Aucun</span>
        )}
        {p.status === 'actif' && (r.inactiveDays ?? 0) >= 5 && <span className="block text-[13px] text-clay">Inactif depuis {r.inactiveDays} jours</span>}
      </td>
      <td className="px-4 py-3 text-[15px] text-ink">{p.nextAppointment}</td>
    </tr>
  )
}

function Card({ p, onOpen }: { p: Patient; onOpen: (id: string) => void }) {
  const r = usePatientRow(p)
  return (
    <li>
      <button type="button" onClick={() => onOpen(p.id)} className="flex w-full items-center gap-4 rounded-3xl bg-canvas p-5 text-left">
        <Avatar name={p.name} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="font-bold text-ink">{p.name}</span>
            {r.percent !== null && p.status === 'actif' && <span className="text-[15px] text-muted">{r.percent} %</span>}
          </span>
          <span className="mt-0.5 block text-[15px] text-muted">{p.goal}</span>
          <span className="mt-2 block">
            {p.status === 'actif' && r.percent !== null ? <ProgressBar percent={r.percent} /> : <Respect p={p} percent={r.percent} />}
          </span>
          {p.status === 'actif' && (r.inactiveDays ?? 0) >= 5 && <span className="mt-1 block text-[13px] text-clay">Inactif depuis {r.inactiveDays} jours</span>}
          {r.difficulties.length > 0 && <span className="mt-2 inline-flex rounded-full bg-peach px-3 py-1 text-[13px] font-bold text-clay">{r.difficulties[0]}</span>}
        </span>
        <ChevronRight size={24} aria-hidden className="shrink-0 text-muted" />
      </button>
    </li>
  )
}

/** 9b · Aucun patient : les 3 étapes pour démarrer. */
function NoPatients({ onInvite }: { onInvite: () => void }) {
  const steps = ['Inscrivez un patient et envoyez-lui son invitation sur WhatsApp.', 'Créez son plan : les repas et les options, avec leur prix.', 'Suivez ses repas, ses difficultés et ses progrès entre deux consultations.']
  return (
    <>
      <PageTitle title="Mes patients" subtitle="Aucun patient pour le moment" />
      <section className="flex flex-col items-center gap-6 rounded-3xl bg-canvas p-8 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-lemon text-ink">
          <Users size={32} aria-hidden />
        </span>
        <h2 className="text-[24px] text-ink">Pour démarrer, 3 étapes</h2>
        <ol className="flex w-full max-w-[520px] flex-col gap-3 text-left">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-4 rounded-2xl bg-white p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lemon-soft font-title font-semibold text-pine">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        <div className="w-full max-w-[360px]">
          <PrimaryButton icon={Plus} label="Inscrire un patient" onClick={onInvite} />
        </div>
      </section>
    </>
  )
}

function copy(text: string) {
  navigator.clipboard?.writeText(text).catch(() => {})
}

/** 9c · Renvoyer le lien : nouveau code, Copier, Envoyer. */
function RenewLink({ patientId, requestId, onClose }: { patientId: string; requestId: string; onClose: () => void }) {
  const { state, dispatch } = useAppState()
  const p = state.patients.find((x) => x.id === patientId)!
  const [code] = useState(() => newUniqueInviteCode(state.patients.map((patient) => patient.inviteCode)))
  const [copied, setCopied] = useState(false)
  const message = `Bonjour ${firstName(p.name)}, voici votre nouveau lien NutriCare : ${inviteLink(code)}. Votre code : ${code}.`
  const done = () => {
    if (p.status === 'invite') dispatch({ type: 'renewInvite', patientId, code, requestId })
  }
  if (p.status !== 'invite') return <UnlockAccess patientId={patientId} requestId={requestId} onClose={onClose} />
  return (
    <Dialog
      open
      title={`Nouveau lien pour ${p.name}`}
      onClose={onClose}
      actions={
        <>
          <PrimaryButton
            icon={Send}
            label="Envoyer sur WhatsApp"
            onClick={() => {
              done()
              window.open(waLink(p.phone, message), '_blank', 'noopener')
              onClose()
            }}
          />
          <SecondaryButton
            icon={Copy}
            label={copied ? 'Lien copié' : 'Copier le lien'}
            onClick={() => {
              copy(`https://${inviteLink(code)}`)
              done()
              setCopied(true)
            }}
          />
        </>
      }
    >
      <p>L'ancien code ne marche plus. Ce nouveau code est valable 7 jours.</p>
      <CodeBoxes code={code} />
      <p className="mt-3 font-bold text-pine">{inviteLink(code)}</p>
    </Dialog>
  )
}

/** Patient déjà inscrit (PIN oublié ou bloqué) : on efface son PIN sur le serveur, il en choisit un nouveau avec son code. */
function UnlockAccess({ patientId, requestId, onClose }: { patientId: string; requestId: string; onClose: () => void }) {
  const { state, dispatch } = useAppState()
  const p = state.patients.find((x) => x.id === patientId)!
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const message = `Bonjour ${firstName(p.name)}, votre accès NutriCare est débloqué. Ouvrez ce lien et choisissez un nouveau code PIN : ${inviteLink(p.inviteCode)}`
  const unlock = async () => {
    setBusy(true)
    setError(null)
    try {
      await auth.resetPin(patientId)
      dispatch({ type: 'resolveLinkRequest', id: requestId })
      window.open(waLink(p.phone, message), '_blank', 'noopener')
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inattendue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      title={`Débloquer l'accès de ${p.name}`}
      onClose={onClose}
      actions={
        <>
          <PrimaryButton icon={Send} label={busy ? 'Déblocage…' : 'Débloquer et envoyer sur WhatsApp'} disabled={busy} onClick={unlock} />
          <SecondaryButton label="Annuler" className="text-ink" onClick={onClose} />
        </>
      }
    >
      <p>Son code PIN sera effacé. Avec son lien d'invitation, il en choisira un nouveau. Ses repas et son plan ne changent pas.</p>
      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-peach p-4 text-clay">
          {error}
        </p>
      )}
    </Dialog>
  )
}

export function CodeBoxes({ code }: { code: string }) {
  return (
    <div aria-label={`Code ${code.split('').join(' ')}`} className="mt-4 grid grid-cols-6 gap-2">
      {code.split('').map((c, i) => (
        <span key={i} aria-hidden className="flex h-14 items-center justify-center rounded-xl bg-white font-title text-[24px] font-semibold text-ink">
          {c}
        </span>
      ))}
    </div>
  )
}

/** 9d · Relancer sur WhatsApp : patients à cocher, message prêt. */
function RemindDialog({ patients, onClose }: { patients: Patient[]; onClose: () => void }) {
  const { state, dispatch } = useAppState()
  const [checked, setChecked] = useState<string[]>(() => patients.map((p) => p.id))
  const [text, setText] = useState(`Bonjour, c'est ${state.nutritionist.name}. Je n'ai pas vu vos repas depuis quelques jours. Tout va bien ? Dites-moi ce qui vous bloque, on adapte ensemble.`)
  const selected = useMemo(() => patients.filter((p) => checked.includes(p.id)), [patients, checked])
  return (
    <Dialog
      open
      title="Relancer sur WhatsApp"
      onClose={onClose}
      actions={
        <>
          {selected.map((p) => (
            <a
              key={p.id}
              href={waLink(p.phone, text)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => dispatch({ type: 'remindPatients', ids: [p.id] })}
              className="flex h-14 items-center justify-center gap-3 rounded-full bg-forest font-bold text-white hover:bg-[#0f3326]"
            >
              <MessageCircle size={24} aria-hidden /> Envoyer à {p.name}
            </a>
          ))}
          <SecondaryButton label="Fermer" className="text-ink" onClick={onClose} />
        </>
      }
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3">Patients à relancer</legend>
        {patients.map((p) => (
          <div key={p.id} className="rounded-2xl bg-white p-4">
            <Checkbox checked={checked.includes(p.id)} onChange={(v) => setChecked(v ? [...checked, p.id] : checked.filter((id) => id !== p.id))}>
              <span className="font-bold">{p.name}</span>
              <span className="block text-[14px] text-muted">
                Inactif depuis {daysInactive(state, p)} jours{p.remindedAt ? ' · déjà relancé' : ''}
              </span>
            </Checkbox>
          </div>
        ))}
      </fieldset>
      <label className="mt-4 flex flex-col gap-2">
        <span className="font-bold text-ink">Message prêt</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className="rounded-2xl bg-white p-4 text-[16px] text-ink outline-none focus:ring-2 focus:ring-forest" />
      </label>
    </Dialog>
  )
}
