import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from 'lucide-react'
import Logo from '../../components/Logo'
import PrimaryButton from '../../components/ui/PrimaryButton'
import { useAppState } from '../../state/AppStateProvider'
import { APP_MODE } from '../../appMode'
import { ApiError, PHONE_HINT, auth, normPhone } from '../../services/session'
import { CONTACT_EMAIL } from '../../legal/contact'
import { legalHref } from '../../legal/routes'

const MIN_PASSWORD = 10
import { Checkbox, Field } from './ui'

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`

function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-white md:flex-row md:p-3">
      <aside className="relative hidden w-[44%] max-w-[560px] shrink-0 flex-col overflow-hidden rounded-3xl bg-lemon p-8 md:flex">
        <Logo />
        <h2 className="mt-10 text-[40px] leading-[1.1] text-ink">Suivez vos patients entre deux consultations.</h2>
        <p className="mt-4 max-w-[360px] text-[16px] text-ink/80">
          Voyez ce qu'ils mangent vraiment, avec leur budget et ce qu'ils trouvent au marché.
        </p>
        <img src={img('option-1-plat.jpg')} alt="" className="mt-auto ml-auto aspect-square w-[70%] max-w-[340px] translate-x-6 translate-y-6 rounded-full object-cover" />
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="pt-safe px-page md:hidden">
          <Logo />
        </header>
        <main className="pb-safe mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center px-page py-8">{children}</main>
      </div>
    </div>
  )
}

function Link({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="font-bold text-pine hover:underline">
      {children}
    </button>
  )
}

/** N1 · Connexion (préremplie seulement dans la démo). */
function Login() {
  const { dispatch } = useAppState()
  const [show, setShow] = useState(false)
  const demo = APP_MODE === 'demo'
  const [email, setEmail] = useState(demo ? 'dr.tokpo@cabinet.bj' : '')
  const [password, setPassword] = useState(demo ? 'demo-tokpo' : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!email.trim() || !password) return setError('Indiquez votre adresse e-mail et votre mot de passe.')
    setBusy(true)
    setError(null)
    try {
      // Le serveur vérifie le mot de passe et ouvre une session. La démo, elle, reste sur l'appareil.
      if (!demo) await auth.pro(email, password)
      dispatch({ type: 'nutritionistAuth', screen: 'in' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inattendue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div>
        <h1 className="text-[34px] text-ink md:text-[40px]">Espace nutritionniste</h1>
        <p className="mt-2 text-muted">Réservé aux nutritionnistes qui ont reçu un accès de l'équipe NutriCare.</p>
      </div>
      <Field label="Adresse e-mail" name="email" type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className="!bg-canvas" />
      <PasswordField label="Mot de passe" name="password" autoComplete="current-password" value={password} onChange={setPassword} show={show} onToggle={() => setShow(!show)} />
      <div className="flex justify-end">
        <Link onClick={() => dispatch({ type: 'nutritionistAuth', screen: 'forgot' })}>Mot de passe oublié ?</Link>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <PrimaryButton type="submit" icon={ArrowRight} label={busy ? 'Connexion…' : 'Se connecter'} disabled={busy} />
      <p className="text-center text-[15px] text-muted">
        Vous avez reçu un code d'accès ? <Link onClick={() => dispatch({ type: 'nutritionistAuth', screen: 'signup' })}>Créer votre compte</Link>
      </p>
    </form>
  )
}

function PasswordField({
  label,
  name,
  autoComplete,
  value,
  onChange,
  show,
  onToggle,
  hint,
}: {
  label: string
  name: string
  autoComplete: string
  value: string
  onChange: (v: string) => void
  show: boolean
  onToggle: () => void
  hint?: string
}) {
  return (
    <Field
      label={label}
      name={name}
      type={show ? 'text' : 'password'}
      autoComplete={autoComplete}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      hint={hint}
      className="!bg-canvas"
      trailing={
        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          className="flex size-10 items-center justify-center rounded-full text-muted hover:text-ink"
        >
          {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
        </button>
      }
    />
  )
}

function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-2xl bg-peach p-4 text-[16px] text-clay">
      {children}
    </p>
  )
}

function BackToLogin() {
  const { dispatch } = useAppState()
  return (
    <button type="button" onClick={() => dispatch({ type: 'nutritionistAuth', screen: 'login' })} className="flex h-10 items-center gap-2 self-start font-bold text-pine">
      <ArrowLeft size={20} aria-hidden /> Connexion
    </button>
  )
}

/**
 * N1b · Mot de passe oublié, en libre-service.
 * 1. L'adresse du compte. 2. Le code à 6 chiffres reçu par e-mail et le nouveau mot de passe.
 * Un code de l'équipe NutriCare (8 caractères) marche aussi à l'étape 2, en secours.
 */
function Forgot() {
  const { dispatch } = useAppState()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReactNode>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [wait, setWait] = useState(0)
  const mail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('NutriCare : mot de passe oublié')}`

  useEffect(() => {
    if (wait <= 0) return
    const t = window.setTimeout(() => setWait(wait - 1), 1000)
    return () => window.clearTimeout(t)
  }, [wait])

  const send = async () => {
    if (busy) return
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setError('Indiquez l\'adresse e-mail de votre compte.')
    setBusy(true)
    setError(null)
    try {
      if (APP_MODE !== 'demo') await auth.requestReset(email.trim())
      setStep('code')
      setInfo(`Si un compte existe avec ${email.trim()}, un code à 6 chiffres vient de partir. Il est valable 15 minutes. Pensez à regarder dans les courriers indésirables.`)
      setWait(60)
    } catch (err) {
      if (err instanceof ApiError && err.data?.mailDisabled) {
        setError(
          <>
            L'envoi automatique n'est pas encore disponible. Écrivez à{' '}
            <a href={mail} className="font-bold underline">{CONTACT_EMAIL}</a> pour recevoir un code, puis saisissez-le ici.
          </>,
        )
        setStep('code')
      } else setError(err instanceof Error ? err.message : 'Erreur inattendue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (step === 'email') return send()
    if (busy) return
    if (!code.trim()) return setError('Saisissez le code reçu.')
    if (password.length < MIN_PASSWORD) return setError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`)
    setBusy(true)
    setError(null)
    try {
      if (APP_MODE !== 'demo') await auth.resetPassword({ code: code.trim(), email: email.trim(), password })
      dispatch({ type: 'nutritionistAuth', screen: 'in' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inattendue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <BackToLogin />
      <div>
        <h1 className="text-[34px] text-ink md:text-[40px]">Mot de passe oublié</h1>
        <p className="mt-2 text-muted">
          {step === 'email'
            ? 'Indiquez l\'adresse e-mail de votre compte. Vous recevez un code pour choisir un nouveau mot de passe.'
            : 'Saisissez le code reçu et choisissez votre nouveau mot de passe.'}
        </p>
      </div>
      <Field
        label="Adresse e-mail du compte"
        name="reset-email"
        type="email"
        autoComplete="username"
        inputMode="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value)
          if (step === 'code') setStep('email')
        }}
        className="!bg-canvas"
      />
      {step === 'code' && (
        <>
          {info && (
            <p role="status" className="rounded-2xl bg-lemon/40 p-4 text-[16px] text-ink">
              {info}
            </p>
          )}
          <Field
            label="Code reçu"
            name="reset-code"
            autoComplete="one-time-code"
            inputMode="text"
            autoCapitalize="characters"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 12))}
            placeholder="123456"
            className="!bg-canvas font-bold tracking-[0.12em]"
          />
          <PasswordField label="Nouveau mot de passe" name="reset-password" autoComplete="new-password" value={password} onChange={setPassword} show={show} onToggle={() => setShow(!show)} hint={`${MIN_PASSWORD} caractères au moins.`} />
        </>
      )}
      {error && <ErrorBox>{error}</ErrorBox>}
      {step === 'email' ? (
        <PrimaryButton type="submit" icon={ArrowRight} label={busy ? 'Envoi…' : 'Recevoir un code'} disabled={busy || !email.trim()} />
      ) : (
        <>
          <PrimaryButton type="submit" icon={Check} label={busy ? 'Vérification…' : 'Changer le mot de passe'} disabled={busy || !code.trim()} />
          <button type="button" onClick={send} disabled={busy || wait > 0} className="h-11 self-center font-bold text-pine disabled:text-muted">
            {wait > 0 ? `Renvoyer le code (${wait} s)` : 'Renvoyer le code'}
          </button>
        </>
      )}
    </form>
  )
}

/** N2 · Création du compte : seulement avec un code d'accès donné par l'équipe NutriCare. */
function Signup() {
  const { dispatch } = useAppState()
  const [form, setForm] = useState({ code: '', name: '', role: 'Nutritionniste', email: '', officePhone: '+229 01 ', cabinet: '', address: '', password: '' })
  const [agreed, setAgreed] = useState(false)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const phone = normPhone(form.officePhone)
    if (!form.code.trim()) return setError("Indiquez le code d'accès reçu de l'équipe NutriCare.")
    if (form.name.trim().length < 2) return setError('Indiquez votre nom.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) return setError('Adresse e-mail invalide.')
    if (!phone) return setError(`Numéro WhatsApp invalide. ${PHONE_HINT}`)
    if (form.password.length < MIN_PASSWORD) return setError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`)
    if (!agreed) return setError("Acceptez les conditions d'utilisation pour continuer.")
    setBusy(true)
    setError(null)
    try {
      if (APP_MODE !== 'demo') await auth.signup({ ...form, officePhone: phone })
      dispatch({ type: 'nutritionistAuth', screen: 'in' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inattendue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <BackToLogin />
      <div>
        <h1 className="text-[34px] text-ink md:text-[40px]">Créer votre compte</h1>
        <p className="mt-2 text-muted">
          Avec le code d'accès que l'équipe NutriCare vous a donné. Pas de code ? Écrivez à{' '}
          <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('NutriCare : demande d\'accès nutritionniste')}`} className="font-bold text-pine underline">{CONTACT_EMAIL}</a>.
        </p>
      </div>
      <Field label="Code d'accès" name="access-code" autoComplete="one-time-code" autoCapitalize="characters" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="XXXX-XXXX" className="!bg-canvas font-bold tracking-[0.15em]" />
      <div className="grid gap-gutter grid-cols-1 sm:grid-cols-2">
        <Field label="Nom affiché aux patients" name="signup-name" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Ex. Dr Awa Houngbo" className="!bg-canvas" />
        <Field label="Titre" name="signup-role" autoComplete="organization-title" value={form.role} onChange={set('role')} className="!bg-canvas" />
      </div>
      <Field label="Adresse e-mail (pour vous connecter)" name="signup-email" type="email" autoComplete="email" inputMode="email" value={form.email} onChange={set('email')} className="!bg-canvas" />
      <Field label="Numéro WhatsApp du cabinet" name="signup-phone" type="tel" autoComplete="tel" inputMode="tel" value={form.officePhone} onChange={set('officePhone')} hint={PHONE_HINT} className="!bg-canvas" />
      <div className="grid gap-gutter grid-cols-1 sm:grid-cols-2">
        <Field label="Cabinet" name="signup-cabinet" autoComplete="organization" value={form.cabinet} onChange={set('cabinet')} placeholder="Ex. Cabinet Santé Plus" className="!bg-canvas" />
        <Field label="Ville ou quartier" name="signup-address" autoComplete="address-level2" value={form.address} onChange={set('address')} placeholder="Ex. Cotonou, Fidjrossè" className="!bg-canvas" />
      </div>
      <PasswordField label="Mot de passe" name="signup-password" autoComplete="new-password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} show={show} onToggle={() => setShow(!show)} hint={`${MIN_PASSWORD} caractères au moins.`} />
      <div className="rounded-2xl bg-canvas p-4">
        <Checkbox checked={agreed} onChange={setAgreed}>
          J'accepte les <a href={legalHref('conditions')} target="_blank" rel="noopener" className="font-bold text-pine underline">conditions d'utilisation</a> et la{' '}
          <a href={legalHref('confidentialite')} target="_blank" rel="noopener" className="font-bold text-pine underline">politique de confidentialité</a>. Je reste responsable des plans que je publie : NutriCare n'invente aucun repas et ne donne aucun conseil médical.
        </Checkbox>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <PrimaryButton type="submit" icon={ArrowRight} label={busy ? 'Création…' : 'Créer mon compte'} disabled={busy} />
    </form>
  )
}

export default function NutritionistAuth() {
  const { state } = useAppState()
  const screen = state.ui.nutritionistScreen
  return <AuthLayout>{screen === 'forgot' ? <Forgot /> : screen === 'signup' ? <Signup /> : <Login />}</AuthLayout>
}
