import { useRef, useState } from 'react'
import { ArrowRight, Check, Info, MessageCircle, Phone } from 'lucide-react'
import Logo from '../../../components/Logo'
import Badge from '../../../components/ui/Badge'
import Card from '../../../components/ui/Card'
import PrimaryButton from '../../../components/ui/PrimaryButton'
import SecondaryButton from '../../../components/ui/SecondaryButton'
import { patientIdOf, useAppState, type PatientScreen } from '../../../state/AppStateProvider'
import { APP_MODE } from '../../../appMode'
import { ApiError, auth } from '../../../services/session'
import { initials, maskPhone, type LinkRequestReason } from '../../../state/demoData'
import CodeCells, { CODE_LENGTH } from './CodeCells'
import EntryLayout, { EntryTitle, TextLink } from './EntryLayout'
import { DesktopPinHint, PinDots, PinPad, usePin } from './PinInput'


/** Code apporté par le lien d'invitation (?code=…). En démo, on arrive par le lien de Dr Tokpo. */
function codeFromLink(sent: string) {
  const fromUrl = new URLSearchParams(window.location.search).get('code')
  const code = (fromUrl ?? sent).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH)
  return Array.from({ length: CODE_LENGTH }, (_, i) => code[i] ?? '')
}

function usePatient() {
  const { state, dispatch } = useAppState()
  // Écrans B à E : le patient choisi par son code. Sur l'écran A, aucun patient n'est encore connu dans l'app patient.
  const identity = state.access.identity
  const known = state.patients.find((p) => p.id === patientIdOf(state))
  // Avant la première synchronisation, l'app patient ne connaît que l'identité renvoyée pour le code.
  const patient = (known ??
    (identity && {
      id: patientIdOf(state),
      name: identity.name,
      goal: identity.goal,
      phone: identity.phone,
      inviteCode: identity.code,
    }))!
  const go = (screen: PatientScreen) => dispatch({ type: 'goPatientScreen', screen })
  return { state, dispatch, patient, go, doctor: identity?.doctor ?? state.nutritionist.name }
}

function Avatar({ name, size = 'md' }: { name: string; size?: 'md' | 'lg' }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full bg-lemon-soft font-title font-semibold text-pine ${
        size === 'lg' ? 'size-[72px] text-[24px]' : 'size-14 text-[19px]'
      }`}
    >
      {initials(name)}
    </span>
  )
}

/** A · Code d'invitation et Ab · Code invalide. */
function InviteCodeScreen({ invalid }: { invalid: boolean }) {
  const { state, dispatch, patient, go, doctor } = usePatient()
  // En démo, le lien de Dr Tokpo remplit le code d'Awa ; dans l'app patient, seul un vrai lien (?code=) le remplit.
  const demoCode = APP_MODE === 'demo' ? (patient?.inviteCode ?? '') : ''
  const [code, setCode] = useState(() => (invalid ? Array(CODE_LENGTH).fill('') : codeFromLink(demoCode)))
  const firstRef = useRef<HTMLInputElement | null>(null)
  const value = code.join('')
  const complete = value.length === CODE_LENGTH
  const [busy, setBusy] = useState(false)
  const [netError, setNetError] = useState<string | null>(null)

  const submit = async () => {
    if (!complete || busy) return
    if (APP_MODE !== 'patient') {
      // Démo : le code désigne un patient des données de démo. Jamais un suivi terminé.
      const match = state.patients.find((p) => p.inviteCode === value && p.status !== 'termine')
      if (match) dispatch({ type: 'selectPatient', patientId: match.id })
      else go('invite-invalid')
      return
    }
    // App patient : c'est le serveur qui reconnaît le code.
    setBusy(true)
    setNetError(null)
    try {
      const found = await auth.checkCode(value)
      dispatch({
        type: 'selectPatient',
        patientId: found.patientId,
        identity: { code: value, name: found.name, goal: found.goal, phone: found.phone, doctor: found.doctor },
        screen: found.hasPin ? 'login' : 'identity',
      })
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) go('invite-invalid')
      else setNetError(e instanceof Error ? e.message : 'Erreur inattendue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }
  const retry = () => {
    setCode(Array(CODE_LENGTH).fill(''))
    go('invite')
    firstRef.current?.focus()
  }

  return (
    <EntryLayout
      step={1}
      footer={
        invalid ? (
          <>
            <PrimaryButton icon={ArrowRight} label="Réessayer" onClick={retry} />
            <TextLink tone="pine" label="Demander un nouveau lien" onClick={() => go('request-link')} />
          </>
        ) : (
          <>
            <PrimaryButton icon={ArrowRight} label={busy ? 'Vérification…' : 'Continuer'} onClick={submit} disabled={!complete || busy} />
            <TextLink label="Je n'ai pas de code" onClick={() => go('request-link')} />
          </>
        )
      }
    >
      <EntryTitle className="mt-5">Entrez votre code d'invitation</EntryTitle>
      <p className="mt-3 text-[17px] text-muted">Il vous a été envoyé par votre nutritionniste, par WhatsApp ou par SMS.</p>

      <div className="mt-6">
        <CodeCells
          value={code}
          firstRef={firstRef}
          invalid={invalid}
          onSubmit={submit}
          onChange={(next) => {
            setCode(next)
            if (invalid) go('invite')
          }}
        />
      </div>

      {netError && (
        <p role="alert" className="mt-5 rounded-2xl bg-peach p-4 text-[16px] text-clay">
          {netError}
        </p>
      )}
      {invalid ? (
        <div role="alert" className="mt-5 flex gap-3 rounded-2xl bg-peach p-4 text-[16px] text-clay">
          <Info size={24} strokeWidth={2} aria-hidden className="shrink-0 text-pine" />
          <p>Ce code n'existe pas ou a expiré. Vérifiez le message de {doctor}, ou demandez-lui un nouveau lien.</p>
        </div>
      ) : (
        <>
          <div className="mt-5 flex gap-3 rounded-2xl bg-lemon-soft p-4 text-[16px] text-ink">
            <Info size={24} strokeWidth={2} aria-hidden className="shrink-0 text-pine" />
            <p>Vous avez reçu un lien ? Touchez-le : le code se remplit tout seul.</p>
          </div>
          {APP_MODE === 'demo' && value === demoCode && (
            <div className="mt-4">
              <Badge variant="demo" label="Code démo" />
            </div>
          )}
        </>
      )}
    </EntryLayout>
  )
}

/** B · Confirmer son identité, avec le consentement au partage. */
function IdentityScreen() {
  const { dispatch, patient, go, doctor } = usePatient()
  const [consent, setConsent] = useState(false)

  return (
    <EntryLayout
      step={2}
      onBack={() => go('invite')}
      footer={
        <>
          {!consent && (
            <p id="consent-hint" className="text-center text-[15px] text-muted">
              Cochez la case pour continuer.
            </p>
          )}
          <PrimaryButton
            icon={Check}
            label="Oui, c'est moi"
            disabled={!consent}
            aria-describedby={consent ? undefined : 'consent-hint'}
            onClick={() => consent && dispatch({ type: 'acceptIdentity' })}
          />
          <TextLink label="Ce n'est pas moi" onClick={() => go('request-link')} />
        </>
      }
    >
      <EntryTitle className="mt-5">C'est bien vous ?</EntryTitle>

      <Card className="mt-5">
        <div className="flex items-center gap-4">
          <Avatar name={patient.name} />
          <div className="min-w-0">
            <p className="font-title text-[24px] font-semibold leading-tight text-ink">{patient.name}</p>
            <p className="mt-0.5 text-[15px] text-muted">Invitée par {doctor}, nutritionniste</p>
          </div>
        </div>
        <dl className="mt-5 flex flex-col gap-3 border-t border-line pt-4 text-[17px]">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted">Objectif</dt>
            <dd className="font-bold text-ink">{patient.goal}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted">Téléphone</dt>
            <dd className="whitespace-nowrap font-bold text-ink">{maskPhone(patient.phone)}</dd>
          </div>
        </dl>
      </Card>

      <label className="mt-3 flex cursor-pointer gap-4 rounded-3xl bg-white p-6 text-[16px] text-ink">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border-2 transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest ${
            consent ? 'border-pine bg-pine text-white' : 'border-muted bg-white'
          }`}
        >
          {consent && <Check size={16} strokeWidth={3} />}
        </span>
        <span>
          J'accepte que {doctor} voie mes choix de repas et mes points de la semaine. Je peux arrêter quand je veux.
        </span>
      </label>
    </EntryLayout>
  )
}

/** C · Choisir un code PIN. */
function PinCreateScreen() {
  const { state, dispatch, go } = usePatient()
  const [error, setError] = useState<string | null>(null)
  const { pin, push, pop, reset } = usePin(async (value) => {
    if (APP_MODE === 'patient') {
      // Le PIN est enregistré sur le serveur (chiffré), avec le code d'invitation.
      try {
        await auth.claim(state.access.identity?.code ?? '', value)
      } catch (e) {
        reset()
        return setError(e instanceof Error ? e.message : 'Erreur inattendue. Réessayez.')
      }
    }
    dispatch({ type: 'createPin', pin: value })
  })

  return (
    <EntryLayout step={3} onBack={() => go('identity')} footer={<PinPad onDigit={push} onDelete={pop} />}>
      <EntryTitle className="mt-5">Choisissez un code à 4 chiffres</EntryTitle>
      <p className="mt-3 text-[17px] text-muted">Il vous servira à ouvrir NutriCare. Évitez votre date de naissance.</p>
      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-peach p-4 text-[16px] text-clay">
          {error}
        </p>
      )}
      <div className="mt-12">
        <PinDots length={pin.length} />
        <DesktopPinHint />
      </div>
    </EntryLayout>
  )
}

/** D · Reconnexion et Db · PIN incorrect. */
function LoginScreen() {
  const { state, dispatch, patient, go } = usePatient()
  const { attemptsLeft, pin: savedPin } = state.access
  const [error, setError] = useState(false)
  const blocked = attemptsLeft === 0
  const firstName = patient.name.split(' ')[0]

  const [netError, setNetError] = useState<string | null>(null)
  const { pin, push, pop, reset } = usePin(async (value) => {
    if (APP_MODE === 'patient') {
      // Le serveur vérifie le PIN et compte les essais.
      try {
        await auth.patient(patient.id, value)
        dispatch({ type: 'changePin', pin: value })
        return dispatch({ type: 'unlock' })
      } catch (e) {
        reset()
        if (e instanceof ApiError && (e.status === 401 || e.status === 423)) {
          dispatch({ type: 'pinFailed', attemptsLeft: Number(e.data.attemptsLeft ?? 0) })
          return setError(true)
        }
        return setNetError(e instanceof Error ? e.message : 'Erreur inattendue. Réessayez.')
      }
    }
    if (value === savedPin) return dispatch({ type: 'unlock' })
    dispatch({ type: 'pinFailed' })
    setError(true)
    reset()
  }, !blocked)

  const type = (d: string) => {
    setError(false)
    setNetError(null)
    push(d)
  }

  const message = netError
    ? netError
    : blocked
    ? 'Code bloqué. Demandez un nouveau lien.'
    : error
      ? `Code incorrect. Il vous reste ${attemptsLeft} essai${attemptsLeft > 1 ? 's' : ''}.`
      : 'Entrez votre code PIN'

  return (
    <EntryLayout
      footer={
        <>
          <PinPad onDigit={type} onDelete={pop} disabled={blocked} />
          <div className="mt-2 flex items-center justify-between">
            <TextLink tone="pine" label="Code oublié ?" onClick={() => go('request-link')} />
            <TextLink label="Ce n'est pas moi" onClick={() => go('invite')} />
          </div>
        </>
      }
    >
      <span className="mt-4 lg:hidden">
        <Logo />
      </span>
      <div className="mt-14 flex flex-col items-center text-center">
        <Avatar name={patient.name} size="lg" />
        <h1 className="mt-4 text-[34px] text-ink">Bon retour, {firstName}</h1>
        <p role={error || blocked || netError ? 'alert' : undefined} className={`mt-2 text-[17px] ${error || blocked || netError ? 'text-clay' : 'text-muted'}`}>
          {message}
        </p>
        <div className="mt-4">
          <PinDots length={pin.length} error={error || blocked} />
          <DesktopPinHint />
        </div>
      </div>
    </EntryLayout>
  )
}

const reasonFrom: Partial<Record<PatientScreen, LinkRequestReason>> = {
  invite: 'pas-de-code',
  'invite-invalid': 'code-invalide',
  identity: 'pas-moi',
  login: 'code-oublie',
}

/** E · Demander un lien : seul le nutritionniste peut renvoyer un lien. */
function RequestLinkScreen() {
  const { state, dispatch, patient, go, doctor } = usePatient()
  const from = state.ui.requestFrom
  // Sans code reconnu, on ne sait pas encore qui écrit : seul l'appel au cabinet est proposé.
  const sent = !!patient && state.linkRequests.some((r) => r.patientId === patient.id && r.status === 'nouvelle')

  const steps = [
    `Prévenez ${doctor} avec le bouton ci-dessous.`,
    'Il vous renvoie un lien sur WhatsApp.',
    "Touchez le lien : vous reprenez au code d'invitation.",
  ]

  return (
    <EntryLayout
      onBack={() => go(from === 'request-link' ? 'invite' : from)}
      footer={
        <>
          {sent ? (
            <div role="status" className="flex items-center gap-3 rounded-2xl bg-lemon-soft p-4 text-[16px] text-ink">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lemon">
                <Check size={24} strokeWidth={2} aria-hidden />
              </span>
              <p>
                Demande envoyée. {doctor} la voit dans son espace et vous renvoie un lien.
              </p>
            </div>
          ) : patient ? (
            <PrimaryButton
              icon={MessageCircle}
              label="Prévenir sur WhatsApp"
              onClick={() =>
                dispatch({ type: 'addLinkRequest', patientId: patient.id, reason: reasonFrom[from] ?? 'pas-de-code' })
              }
            />
          ) : null}
          <SecondaryButton
            icon={Phone}
            label="Appeler le cabinet"
            className="mt-2 text-ink"
            onClick={() => (window.location.href = `tel:${state.nutritionist.officePhone}`)}
          disabled={!state.nutritionist.officePhone}
          />
        </>
      }
    >
      <span className="mt-5 flex size-16 items-center justify-center rounded-full bg-peach text-clay">
        <Info size={28} strokeWidth={2} aria-hidden />
      </span>
      <EntryTitle className="mt-5">Demander un lien</EntryTitle>
      <p className="mt-3 text-[17px] text-muted">
        Pas de lien, code invalide ou code oublié ? Pour protéger vos informations, seul votre nutritionniste peut vous
        envoyer un lien.
      </p>
      <Card className="mt-5">
        <ol className="flex flex-col gap-4 text-[17px] text-ink">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lemon font-bold">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      </Card>
    </EntryLayout>
  )
}

/** Aiguillage des écrans d'entrée du patient. */
export default function PatientEntry({ screen }: { screen: Exclude<PatientScreen, 'app'> }) {
  switch (screen) {
    case 'invite':
    case 'invite-invalid':
      return <InviteCodeScreen key="invite" invalid={screen === 'invite-invalid'} />
    case 'identity':
      return <IdentityScreen />
    case 'pin-create':
      return <PinCreateScreen />
    case 'login':
      return <LoginScreen />
    case 'request-link':
      return <RequestLinkScreen />
  }
}
