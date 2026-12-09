import ConsultationReport from './ConsultationReport'
import { useState } from 'react'
import { CalendarPlus, Check, CookingPot, EyeOff, Flag, MessageCircle, Pencil, Phone, Plus, RotateCcw, ShoppingBasket, Trash2, Users, Wallet, CircleAlert, type LucideIcon, FileText } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import Dialog from '../../components/ui/Dialog'
import MealImage from '../../components/ui/MealImage'
import PrimaryButton from '../../components/ui/PrimaryButton'
import SecondaryButton from '../../components/ui/SecondaryButton'
import { ChoiceChip } from '../patient/meals/MealFlow'
import { useAppState } from '../../state/AppStateProvider'
import { dayLabel, endReasons, formatPrice, mealMomentLabels, shortDate, type EndReason } from '../../state/demoData'
import {
  difficultyCounts,
  getPatient,
  getPlan,
  habitTotals,
  lastSevenDays,
  latestCheck,
  longDate,
  mealImage,
  timeLabel,
  visibleMeals,
  weekPercent,
  weightText,
  type DifficultyCount,
} from '../../state/followUp'
import { Avatar, BackLink, MobileAction, PillButton, ProgressBar } from './ui'
import { isSliding, slide } from '../../components/ui/slide'
import { APP_MODE } from '../../appMode'
import { PHONE_HINT, formatPhone, normPhone } from '../../services/session'
import { addToCalendar, telLink, whatsappLink } from '../../services/external'

const icons: Record<DifficultyCount['icon'], LucideIcon> = { wallet: Wallet, pot: CookingPot, users: Users, basket: ShoppingBasket, other: CircleAlert }
const noteTopics = ['Budget', 'Temps', 'Famille', 'Portions', 'Aliments', 'Motivation', 'Rendez-vous']

/** 10 · Fiche patient : dernier repas, habitudes, difficultés, progrès. Tout se lit dans l'état partagé. */
export default function PatientFile() {
  const { state, dispatch } = useAppState()
  const id = state.ui.nutritionistPatientId
  const p = getPatient(state, id)
  const plan = getPlan(state, id)
  const [noteOpen, setNoteOpen] = useState(false)
  const [endOpen, setEndOpen] = useState(false)
  const [phoneOpen, setPhoneOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  if (!p) return <p className="text-muted">Patient introuvable.</p>

  const settings = state.settings[id]
  const meals = visibleMeals(state, id)
  const latest = meals[0]
  const isToday = latest && dayLabel(latest.date) === "Aujourd'hui"
  const optionIndex = latest && plan ? (latest.moment === 'diner' ? plan.dinnerOptions : []).findIndex((o) => o.id === latest.optionId) : -1
  const days = lastSevenDays(state, id)
  const totals = habitTotals(state, id)
  const difficulties = difficultyCounts(state, id)
  const current = weekPercent(state, id)
  const history = (state.weeklyPoints[id] ?? []).filter((w) => w.label !== 'Cette semaine')
  const bars = [...history, ...(current !== null ? [{ label: 'Cette semaine', percent: current }] : [])]
  const check = latestCheck(state, id)
  const notes = state.notes.filter((n) => n.patientId === id).reverse()
  const ended = p.status === 'termine'
  const pronoun = p.status === 'invite' ? 'le patient' : 'la patiente'

  return (
    <>
      <BackLink label="Mes patients" onClick={() => dispatch({ type: 'nutritionistGo', page: 'list' })} />
      <div className="flex flex-col gap-3 md:gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={p.name} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] text-ink md:text-[40px]">{p.name}</h1>
            </div>
            <p className="text-[15px] text-muted">
              Objectif : {p.goal.toLowerCase()} · suivi depuis le {longDate(`${p.followedSince}T12:00`).replace(/^1 /, '1er ')} · rendez-vous le {p.nextAppointment}, {p.nextAppointmentTime}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 md:gap-3">
          <PillButton variant="light" onClick={() => dispatch({ type: 'nutritionistGo', page: 'plan', patientId: id })}>
            <Pencil size={18} aria-hidden /> Modifier le plan
          </PillButton>
          <PillButton variant="light" onClick={() => setReportOpen(true)}>
            <FileText size={18} aria-hidden /> Bilan de consultation
          </PillButton>
          {ended ? (
            <PillButton variant="light" onClick={() => dispatch({ type: 'resumeFollowUp', patientId: id })}>
              <RotateCcw size={18} aria-hidden /> Reprendre le suivi
            </PillButton>
          ) : (
            <PillButton variant="light" onClick={() => setEndOpen(true)}>
              <Flag size={18} aria-hidden /> Terminer le suivi
            </PillButton>
          )}
          <span className="hidden md:block">
            <button type="button" onClick={(e) => !isSliding(e.currentTarget) && slide(e.currentTarget, () => setNoteOpen(true))} className="slide-btn flex h-12 items-center gap-3 rounded-full bg-forest pl-1.5 pr-5 font-bold text-white hover:bg-[#0f3326] [--dot:36px] [--slide-extra:14px] [--slide-label:-34px]">
              <span className="slide-dot flex size-9 items-center justify-center rounded-full bg-lemon text-ink">
                <Plus size={20} aria-hidden />
              </span>
              <span className="slide-label">Ajouter une note</span>
            </button>
          </span>
        </div>
      </div>

      <ContactBar
        patientName={p.name}
        phone={p.phone}
        appointmentAt={p.appointmentAt}
        place={[state.nutritionist.cabinet, state.nutritionist.address].filter(Boolean).join(', ')}
        onEditPhone={() => setPhoneOpen(true)}
        onDelete={() => setDeleteOpen(true)}
      />

      {ended && (
        <p role="status" className="flex gap-3 rounded-2xl bg-canvas p-4 text-ink">
          <Flag size={22} aria-hidden className="shrink-0 text-pine" />
          <span>
            Suivi terminé le {shortDate(p.endedAt!)} · {endReasons[p.endReason!]}. L'historique reste disponible et le suivi peut reprendre.
          </span>
        </p>
      )}
      {settings && !settings.sharing && (
        <p role="status" className="flex gap-3 rounded-2xl bg-peach p-4 text-ink">
          <EyeOff size={22} aria-hidden className="shrink-0 text-clay" />
          <span>
            {p.name} a arrêté le partage{settings.sharingChangedAt ? ` le ${shortDate(settings.sharingChangedAt)}` : ''}. Ses nouveaux repas ne vous parviennent plus.
          </span>
        </p>
      )}
      {p.status === 'invite' && (
        <p className="rounded-2xl bg-canvas p-4 text-ink">Invitation envoyée, code {p.inviteCode}. Les repas s'afficheront dès que {p.name} sera entré dans l'app.</p>
      )}

      {latest && (
        <section aria-label="Dernier repas confirmé" className={`flex items-center gap-3 rounded-2xl border-2 p-3 md:gap-4 md:rounded-3xl md:p-4 ${isToday ? 'border-pine bg-lemon-soft' : 'border-line bg-canvas'}`}>
          <MealImage src={mealImage(state, latest)} className="size-12 rounded-xl md:size-14" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] text-pine">
              {isToday ? 'Nouveau · ' : ''}
              {dayLabel(latest.date).toLowerCase()} à {timeLabel(latest.date)}
            </p>
            <p className="font-bold text-ink">
              {mealMomentLabels[latest.moment]} {latest.status === 'suivi' ? 'suivi' : latest.status === 'change' ? 'changé' : 'sauté'} : {latest.optionTitle}
            </p>
            <p className="mt-0.5 hidden text-[14px] text-muted sm:block">
              {optionIndex >= 0 ? `Option ${optionIndex + 1} de votre plan · ` : ''}
              {latest.toBuy > 0 ? `environ ${formatPrice(latest.toBuy)} à acheter` : 'rien à acheter'}
              {latest.missing.length > 0 ? ` · il manquait : ${latest.missing.map((m) => m.label.toLowerCase()).join(', ')}` : ''}
            </p>
          </div>
          <span className="hidden sm:block">
            <Badge variant={latest.status} />
          </span>
        </section>
      )}

      <div className="grid gap-gutter grid-cols-1 lg:grid-cols-3">
        {/* Habitudes */}
        <section aria-labelledby="habits" className="rounded-2xl bg-lemon p-4 md:rounded-3xl md:p-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="habits" className="text-[20px] text-ink">
              Habitudes
            </h2>
            <span className="text-[14px] text-ink/80">7 derniers jours</span>
          </div>
          <ul className="mt-3 grid grid-cols-7 gap-1.5 md:mt-4">
            {days.map((d, i) => (
              <li key={i} className="flex flex-col items-center gap-1">
                {d.meal?.status === 'saute' ? (
                  <span className="flex aspect-square w-full items-center justify-center rounded-lg bg-peach text-[9px] font-bold uppercase text-clay">Sauté</span>
                ) : d.meal ? (
                  <MealImage src={mealImage(state, d.meal)} className={`aspect-square w-full rounded-lg ${i === 6 ? 'ring-2 ring-ink' : ''}`} />
                ) : (
                  <span className="flex aspect-square w-full items-center justify-center rounded-lg bg-white/60 text-[10px] text-muted">Rien</span>
                )}
                <span className="text-[11px] text-ink/80">{d.label}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2 md:mt-4">
            {[`Suivi ${totals.suivi}`, `Changé ${totals.change}`, `Sauté ${totals.saute}`].map((t) => (
              <span key={t} className="rounded-full bg-white px-3 py-1.5 text-[14px] font-bold text-ink">
                {t}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[15px] text-ink md:mt-4">{totals.mostFrequent ? `Plat le plus fréquent : ${totals.mostFrequent.toLowerCase()}.` : 'Aucun repas reçu sur 7 jours.'}</p>
        </section>

        {/* Difficultés */}
        <section aria-labelledby="difficulties" className="rounded-2xl bg-canvas p-4 md:rounded-3xl md:p-6">
          <h2 id="difficulties" className="text-[20px] text-ink">
            Difficultés
          </h2>
          <ul className="mt-3 flex flex-col gap-2 md:mt-4">
            {difficulties.length === 0 && <li className="text-muted">Aucune difficulté signalée sur 7 jours.</li>}
            {difficulties.map((d) => {
              const Icon = icons[d.icon]
              return (
                <li key={d.key} className="flex items-center gap-3 rounded-2xl bg-white p-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-peach text-clay">
                    <Icon size={20} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 font-bold text-ink">{d.label}</span>
                  <span className="shrink-0 text-[14px] text-muted">{d.count} fois</span>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 text-[13px] text-muted">Points de la semaine, repli sur une autre option, repas changés ou sautés.</p>
        </section>

        {/* Progrès */}
        <section aria-labelledby="progress" className="rounded-2xl bg-canvas p-4 md:rounded-3xl md:p-6">
          <h2 id="progress" className="text-[20px] text-ink">
            Progrès
          </h2>
          <p className="mt-1 text-[14px] text-muted">Repas appliqués</p>
          <ul className="mt-3 flex flex-col gap-3 md:mt-4">
            {bars.length === 0 && <li className="text-muted">Pas encore de repas.</li>}
            {bars.map((b) => (
              <li key={b.label}>
                <div className="flex justify-between text-[15px]">
                  <span className={b.label === 'Cette semaine' ? 'font-bold text-ink' : 'text-ink'}>{b.label}</span>
                  <span className="font-bold text-ink">{b.percent} %</span>
                </div>
                <div className="mt-1.5">
                  <ProgressBar percent={b.percent} tone={b.label === 'Cette semaine' ? 'forest' : 'lemon'} />
                </div>
              </li>
            ))}
          </ul>
          <dl className="mt-4 flex flex-col gap-2 rounded-2xl bg-white p-4 text-[15px]">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Ressenti déclaré</dt>
              <dd className="font-bold text-ink">{check.feeling ?? 'Pas encore'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Poids déclaré</dt>
              <dd className="text-right font-bold text-ink">{weightText(check.weights)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section aria-labelledby="notes" className="rounded-3xl bg-canvas p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="notes" className="text-[20px] text-ink">
            Mes notes privées
          </h2>
          <span className="text-[13px] text-muted">Visibles par vous seul</span>
        </div>
        <ul className="mt-3 flex flex-col gap-2">
          {notes.length === 0 && <li className="text-muted">Aucune note. Notez ce que vous voulez ajuster au prochain rendez-vous.</li>}
          {notes.map((n) => (
            <li key={n.id} className="rounded-2xl bg-white p-4">
              <p className="text-[13px] text-muted">
                {dayLabel(n.date)}
                {n.topics?.length ? ` · ${n.topics.join(', ')}` : ''}
              </p>
              <p className="mt-1 text-ink">{n.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="h-20 md:hidden" aria-hidden />
      <div className="md:hidden">
        <MobileAction>
          <PrimaryButton icon={Plus} label="Ajouter une note" onClick={() => setNoteOpen(true)} />
        </MobileAction>
      </div>

      {noteOpen && <NoteDialog patientId={id} onClose={() => setNoteOpen(false)} />}
      {endOpen && <EndDialog patientId={id} pronoun={pronoun} onClose={() => setEndOpen(false)} />}
      {phoneOpen && <PhoneDialog patientId={id} phone={p.phone} onClose={() => setPhoneOpen(false)} />}
      {reportOpen && <ConsultationReport patientId={id} onClose={() => setReportOpen(false)} />}
      {deleteOpen && <DeleteDialog patientId={id} name={p.name} onClose={() => setDeleteOpen(false)} />}
    </>
  )
}

/** 10b · Ajouter une note : note privée et sujets. */
/** Contacter le patient avec les apps du téléphone : WhatsApp, appel, agenda. */
function ContactBar({
  patientName,
  phone,
  appointmentAt,
  place,
  onEditPhone,
  onDelete,
}: {
  patientName: string
  phone: string
  appointmentAt?: string
  place: string
  onEditPhone: () => void
  onDelete: () => void
}) {
  const chip = 'flex h-11 items-center gap-2 rounded-full bg-canvas px-4 text-[15px] font-bold text-ink transition hover:bg-lemon-soft'
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[15px] text-muted">{formatPhone(phone)}</span>
      <a href={whatsappLink(phone)} target="_blank" rel="noopener" className={chip}>
        <MessageCircle size={18} aria-hidden /> WhatsApp
      </a>
      <a href={telLink(phone)} className={chip}>
        <Phone size={18} aria-hidden /> Appeler
      </a>
      {appointmentAt && (
        <button
          type="button"
          className={chip}
          onClick={() =>
            addToCalendar({
              title: `Consultation NutriCare · ${patientName}`,
              start: new Date(appointmentAt),
              location: place || undefined,
            })
          }
        >
          <CalendarPlus size={18} aria-hidden /> Ajouter à mon agenda
        </button>
      )}
      <button type="button" className={chip} onClick={onEditPhone}>
        <Pencil size={18} aria-hidden /> Modifier le numéro
      </button>
      <button type="button" className="flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-bold text-clay hover:bg-peach" onClick={onDelete}>
        <Trash2 size={18} aria-hidden /> Supprimer
      </button>
    </div>
  )
}

function PhoneDialog({ patientId, phone, onClose }: { patientId: string; phone: string; onClose: () => void }) {
  const { dispatch } = useAppState()
  const [value, setValue] = useState(formatPhone(phone))
  const clean = normPhone(value)
  return (
    <Dialog
      open
      title="Numéro WhatsApp"
      onClose={onClose}
      actions={
        <>
          <PrimaryButton
            icon={Check}
            label="Enregistrer"
            disabled={!clean}
            onClick={() => {
              if (clean) dispatch({ type: 'updatePatient', patientId, changes: { phone: clean } })
              onClose()
            }}
          />
          <SecondaryButton label="Annuler" className="text-ink" onClick={onClose} />
        </>
      }
    >
      <label className="flex flex-col gap-2">
        <span className="sr-only">Numéro WhatsApp</span>
        <input
          type="tel"
          inputMode="tel"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="h-14 w-full rounded-2xl bg-white px-4 text-[16px] text-ink outline-none focus:ring-2 focus:ring-forest"
        />
        <span className={`text-[14px] ${clean ? 'text-muted' : 'text-clay'}`}>{PHONE_HINT}</span>
      </label>
    </Dialog>
  )
}

function DeleteDialog({ patientId, name, onClose }: { patientId: string; name: string; onClose: () => void }) {
  const { dispatch } = useAppState()
  return (
    <Dialog
      open
      title={`Supprimer ${name} ?`}
      onClose={onClose}
      actions={
        <>
          <PrimaryButton
            icon={Trash2}
            label="Supprimer définitivement"
            onClick={() => {
              dispatch({ type: 'deletePatient', patientId })
              onClose()
            }}
          />
          <SecondaryButton label="Annuler" className="text-ink" onClick={onClose} />
        </>
      }
    >
      <p>
        Sa fiche, son plan, ses repas, ses points et vos notes seront effacés{APP_MODE === 'pro' ? ' du serveur' : ''}. Son code ne fonctionnera plus. Pour simplement arrêter, préférez « Terminer le suivi » : l'historique reste.
      </p>
    </Dialog>
  )
}

function NoteDialog({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { dispatch } = useAppState()
  const [text, setText] = useState('')
  const [topics, setTopics] = useState<string[]>([])
  return (
    <Dialog
      open
      title="Ajouter une note"
      onClose={onClose}
      actions={
        <>
          <PrimaryButton
            icon={Check}
            label="Enregistrer la note"
            disabled={!text.trim()}
            onClick={() => {
              dispatch({ type: 'addNote', patientId, text: text.trim(), topics })
              onClose()
            }}
          />
          <SecondaryButton label="Annuler" className="text-ink" onClick={onClose} />
        </>
      }
    >
      <p>Note privée : le patient ne la voit pas.</p>
      <textarea
        aria-label="Note"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        placeholder="Ex. : le soir, la famille mange autre chose. Proposer un plat commun, prêt en 30 minutes."
        className="mt-4 w-full rounded-2xl bg-white p-4 text-[16px] text-ink outline-none focus:ring-2 focus:ring-forest"
      />
      <p className="mt-4 font-bold text-ink">Sujets</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {noteTopics.map((t) => (
          <ChoiceChip key={t} label={t} active={topics.includes(t)} onClick={() => setTopics(topics.includes(t) ? topics.filter((x) => x !== t) : [...topics, t])} />
        ))}
      </div>
    </Dialog>
  )
}

/** 10c · Terminer le suivi : raison ; l'historique reste. */
function EndDialog({ patientId, pronoun, onClose }: { patientId: string; pronoun: string; onClose: () => void }) {
  const { dispatch } = useAppState()
  const [reason, setReason] = useState<EndReason | null>(null)
  return (
    <Dialog
      open
      title="Terminer le suivi"
      onClose={onClose}
      actions={
        <>
          <PrimaryButton
            icon={Flag}
            label="Terminer le suivi"
            disabled={!reason}
            onClick={() => {
              dispatch({ type: 'endFollowUp', patientId, reason: reason! })
              onClose()
            }}
          />
          <SecondaryButton label="Annuler" className="text-ink" onClick={onClose} />
        </>
      }
    >
      <p>L'historique reste disponible. Vous pourrez reprendre le suivi plus tard. Pourquoi terminer ?</p>
      <div role="radiogroup" aria-label="Raison" className="mt-4 flex flex-col gap-2">
        {(Object.keys(endReasons) as EndReason[]).map((r) => (
          <ChoiceChip key={r} label={r === 'arret' ? endReasons[r].replace('La patiente', pronoun[0].toUpperCase() + pronoun.slice(1)) : endReasons[r]} active={reason === r} onClick={() => setReason(r)} />
        ))}
      </div>
    </Dialog>
  )
}
