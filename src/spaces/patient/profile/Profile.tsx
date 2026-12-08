import { useCallback, useRef, useState } from 'react'
import { Bell, CalendarPlus, Check, ChevronRight, EyeOff, Lock, LogOut, MessageCircle, Phone, User } from 'lucide-react'
import Dialog from '../../../components/ui/Dialog'
import PrimaryButton from '../../../components/ui/PrimaryButton'
import SecondaryButton from '../../../components/ui/SecondaryButton'
import Switch from '../../../components/ui/Switch'
import { APP_MODE } from '../../../appMode'
import { ApiError, auth } from '../../../services/session'
import { useAppState, patientIdOf } from '../../../state/AppStateProvider'
import { initials, shortDate } from '../../../state/demoData'
import { BackButton } from '../meals/MealOptions'
import { addToCalendar, telLink, whatsappLink } from '../../../services/external'
import { landingHref, legalHref } from '../../../legal/routes'
import { DesktopPinHint, PinDots, PinPad, usePin } from '../entry/PinInput'


/** « 1er octobre », « 5 octobre ». */
const longDate = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`)
  const month = d.toLocaleDateString('fr-FR', { month: 'long' })
  return `${d.getDate() === 1 ? '1er' : d.getDate()} ${month}`
}

/** 14 · Profil et réglages. */
export default function Profile() {
  const { state, dispatch } = useAppState()
  const PATIENT_ID = patientIdOf(state)
  const [confirmStop, setConfirmStop] = useState(false)
  const closeConfirm = useCallback(() => setConfirmStop(false), [])
  const patient = state.patients.find((p) => p.id === PATIENT_ID)!
  const settings = state.settings[PATIENT_ID]
  const doctor = state.nutritionist.name

  // Retour vers l'onglet d'où vient le profil.
  const back = () =>
    state.ui.pageFrom === 'accueil'
      ? dispatch({ type: 'openPatientPage', page: 'home' })
      : dispatch({ type: 'setPatientTab', tab: state.ui.pageFrom })

  // Couper le partage demande une confirmation ; le réactiver est immédiat.
  const setSharing = (enabled: boolean) =>
    enabled ? dispatch({ type: 'setSharing', patientId: PATIENT_ID, enabled: true }) : setConfirmStop(true)

  return (
    <div className="mt-4 flex flex-1 flex-col lg:mt-0">
      <BackButton onClick={back} />

      <div className="mt-6 flex items-center gap-4">
        <span className="flex size-[60px] shrink-0 items-center justify-center rounded-full bg-lemon-soft font-title text-[24px] font-semibold text-pine">
          {initials(patient.name)}
        </span>
        <div className="min-w-0">
          <h1 className="text-[30px] leading-tight text-ink">{patient.name}</h1>
          <p className="text-[16px] text-muted">
            Suivie par {doctor} depuis le {longDate(patient.followedSince)}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-gutter grid-cols-1 lg:grid-cols-2">
        <section aria-labelledby="my-nutritionist" className="self-start rounded-3xl bg-white p-6">
          <h2 id="my-nutritionist" className="font-sans text-[16px] font-normal text-muted">
            Mon nutritionniste
          </h2>
          <div className="mt-4 flex items-center gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lemon-soft text-[15px] text-pine">
              {initials(doctor)}
            </span>
            <div className="min-w-0">
              <p className="text-[18px] font-bold text-ink">{doctor}</p>
              {state.nutritionist.cabinet && <p className="text-[15px] text-muted">{[state.nutritionist.cabinet, state.nutritionist.address].filter(Boolean).join(', ')}</p>}
              <p className="text-[16px] text-muted">
                Prochain rendez-vous : {patient.nextAppointment}, {patient.nextAppointmentTime}
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-gutter grid-cols-1 sm:grid-cols-2">
            {state.nutritionist.officePhone && (
              <>
                <SecondaryButton
                  icon={MessageCircle}
                  label="WhatsApp"
                  className="bg-mist text-ink"
                  onClick={() => window.open(whatsappLink(state.nutritionist.officePhone), '_blank', 'noopener')}
                />
                <SecondaryButton icon={Phone} label="Appeler" className="bg-mist text-ink" onClick={() => (window.location.href = telLink(state.nutritionist.officePhone))} />
              </>
            )}
            {patient.appointmentAt && (
              <SecondaryButton
                icon={CalendarPlus}
                label="Ajouter le rendez-vous à mon agenda"
                className="bg-mist text-ink sm:col-span-2"
                onClick={() =>
                  addToCalendar({
                    title: `Rendez-vous avec ${doctor}`,
                    start: new Date(patient.appointmentAt!),
                    location: [state.nutritionist.cabinet, state.nutritionist.address].filter(Boolean).join(', ') || undefined,
                  })
                }
              />
            )}
          </div>
        </section>

        <section aria-label="Réglages" className="rounded-3xl bg-white px-6 py-2">
          <button
            type="button"
            onClick={() => dispatch({ type: 'openPatientPage', page: 'pin-change' })}
            className="flex min-h-16 w-full items-center gap-4 border-b border-line py-3 text-left"
          >
            <Lock size={24} strokeWidth={2} aria-hidden className="shrink-0 text-ink" />
            <span className="flex-1 text-[17px] font-bold text-ink">Changer mon code PIN</span>
            <ChevronRight size={24} strokeWidth={2} aria-hidden className="shrink-0 text-muted" />
          </button>

          {/* Rappel réel : un événement quotidien dans l'agenda du téléphone, qui sonne même app fermée. */}
          <button
            type="button"
            onClick={() => {
              const start = new Date()
              start.setHours(18, 30, 0, 0)
              if (start.getTime() < Date.now()) start.setDate(start.getDate() + 1)
              addToCalendar({
                title: 'NutriCare : choisir mon dîner',
                start,
                minutes: 15,
                daily: true,
                details: `Ouvrez NutriCare pour choisir votre dîner parmi les options de ${doctor}. ${window.location.origin}/?app=patient`,
              })
            }}
            className="flex min-h-16 w-full items-center gap-4 border-b border-line py-4 text-left"
          >
            <Bell size={24} strokeWidth={2} aria-hidden className="shrink-0 text-ink" />
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-bold text-ink">Rappel du dîner dans mon agenda</span>
              <span className="block text-[15px] text-muted">Chaque soir à 18 h 30, modifiable dans votre agenda</span>
            </span>
            <ChevronRight size={24} strokeWidth={2} aria-hidden className="shrink-0 text-muted" />
          </button>

          <div className="flex min-h-16 items-center gap-4 py-4">
            {settings.sharing ? (
              <User size={24} strokeWidth={2} aria-hidden className="shrink-0 text-ink" />
            ) : (
              <EyeOff size={24} strokeWidth={2} aria-hidden className="shrink-0 text-clay" />
            )}
            <div className="min-w-0 flex-1">
              <p id="sharing-label" className="text-[17px] font-bold text-ink">
                Partage avec {doctor}
              </p>
              <p id="sharing-desc" className={`text-[15px] ${settings.sharing ? 'text-muted' : 'text-clay'}`}>
                {settings.sharing
                  ? 'Vous pouvez arrêter quand vous voulez'
                  : `Arrêté le ${shortDate(settings.sharingChangedAt ?? new Date().toISOString())}. ${doctor} ne voit plus vos nouveaux repas.`}
              </p>
            </div>
            <Switch checked={settings.sharing} labelledBy="sharing-label" describedBy="sharing-desc" onChange={setSharing} />
          </div>
        </section>
      </div>

      <div className="mt-auto flex justify-center pt-10 lg:mt-10 lg:justify-start">
        <button
          type="button"
          onClick={() => {
            // Se déconnecter ferme aussi la session serveur : il faudra le PIN pour rouvrir.
            if (APP_MODE === 'patient') void auth.logout()
            dispatch({ type: 'lock' })
          }}
          className="flex h-14 items-center gap-3 rounded-full px-6 font-title text-[18px] font-semibold text-clay hover:bg-peach"
        >
          <LogOut size={24} strokeWidth={2} aria-hidden />
          Se déconnecter
        </button>
      </div>
      <p className="mt-2 text-center text-[14px] text-muted lg:text-left">
        Pour revenir, il faudra votre code d'invitation et votre code PIN.{' '}
        <a href={legalHref('confidentialite')} className="font-bold text-pine underline">Confidentialité</a>
        {' · '}
        <a href={landingHref} className="font-bold text-pine underline">Découvrir NutriCare</a>
      </p>

      <Dialog
        open={confirmStop}
        title={`Arrêter le partage avec ${doctor} ?`}
        onClose={closeConfirm}
        actions={
          <>
            <PrimaryButton
              icon={EyeOff}
              label="Arrêter le partage"
              onClick={() => {
                dispatch({ type: 'setSharing', patientId: PATIENT_ID, enabled: false })
                setConfirmStop(false)
              }}
            />
            <SecondaryButton label="Garder le partage" className="text-ink" onClick={closeConfirm} />
          </>
        }
      >
        <p>
          {doctor} ne verra plus vos nouveaux repas. Ce qu'il a déjà reçu reste dans votre fiche. Vous pourrez réactiver
          le partage ici.
        </p>
      </Dialog>
    </div>
  )
}

type PinStep = 'current' | 'new' | 'confirm' | 'done'

const pinTitles: Record<Exclude<PinStep, 'done'>, string> = {
  current: 'Entrez votre code actuel',
  new: 'Choisissez un nouveau code',
  confirm: 'Tapez encore le nouveau code',
}

/** Changer mon code PIN : code actuel, nouveau code, puis confirmation. */
export function ChangePin() {
  const { state, dispatch } = useAppState()
  const [step, setStep] = useState<PinStep>('current')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const back = () => dispatch({ type: 'openPatientPage', page: 'profile' })

  // Hors démo, le code actuel n'est gardé nulle part sur le téléphone :
  // on le retient le temps de l'écran, et c'est le serveur qui le vérifie à la fin.
  const current = useRef('')
  const { pin, push, pop, reset } = usePin(async (value) => {
    reset()
    if (step === 'current') {
      if (APP_MODE !== 'patient' && value !== state.access.pin) return setError('Code incorrect. Réessayez.')
      current.current = value
      setError(null)
      return setStep('new')
    }
    if (step === 'new') {
      if (value === current.current) return setError("C'est votre code actuel. Choisissez-en un autre.")
      setError(null)
      setDraft(value)
      return setStep('confirm')
    }
    if (value !== draft) {
      setError('Les deux codes ne sont pas pareils. Recommencez.')
      return setStep('new')
    }
    if (APP_MODE === 'patient') {
      try {
        await auth.changePin(value, current.current)
      } catch (e) {
        if (e instanceof ApiError && e.status === 423) {
          setError('Code bloqué après trop d\'essais. Demandez à votre nutritionniste de le débloquer.')
          return setStep('current')
        }
        if (e instanceof ApiError && e.data.wrongCurrent) {
          const left = Number(e.data.attemptsLeft ?? 0)
          setError(`Code actuel incorrect. Encore ${left} essai${left > 1 ? 's' : ''}.`)
          return setStep('current')
        }
        setError(e instanceof Error ? e.message : 'Erreur inattendue. Réessayez.')
        return setStep('new')
      }
    }
    dispatch({ type: 'changePin', pin: value })
    setStep('done')
  }, step !== 'done')

  const type = (d: string) => {
    setError(null)
    push(d)
  }

  if (step === 'done')
    return (
      <div className="flex flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-[560px]">
        <div role="status" className="my-auto flex flex-col items-center pt-10 text-center">
          <span className="flex size-[120px] items-center justify-center rounded-full bg-lemon text-forest">
            <Check size={48} strokeWidth={2.5} aria-hidden />
          </span>
          <h1 className="mt-6 text-[32px] leading-[1.15] text-ink">Code PIN changé</h1>
          <p className="mt-3 text-[17px] text-muted">Utilisez votre nouveau code la prochaine fois.</p>
        </div>
        <div className="pt-8">
          <PrimaryButton icon={Check} label="Retour au profil" onClick={back} />
        </div>
      </div>
    )

  return (
    <div className="mt-4 flex flex-1 flex-col lg:mt-0 lg:max-w-[560px]">
      <BackButton onClick={back} />
      <h1 className="mt-5 text-[34px] leading-[1.15] text-ink lg:text-[40px]">{pinTitles[step]}</h1>
      <p role={error ? 'alert' : undefined} className={`mt-3 text-[17px] ${error ? 'text-clay' : 'text-muted'}`}>
        {error ?? (step === 'current' ? "Pour vérifier que c'est bien vous." : '4 chiffres. Évitez votre date de naissance.')}
      </p>
      <div className="mt-10">
        <PinDots length={pin.length} error={!!error} />
        <DesktopPinHint />
      </div>
      <div className="mt-auto pt-10">
        <PinPad onDigit={type} onDelete={pop} />
      </div>
    </div>
  )
}
