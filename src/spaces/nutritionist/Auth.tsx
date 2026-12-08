import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Send } from 'lucide-react'
import Logo from '../../components/Logo'
import PrimaryButton from '../../components/ui/PrimaryButton'
import { useAppState } from '../../state/AppStateProvider'
import { APP_MODE } from '../../appMode'
import { ApiError, auth } from '../../services/session'
import { Checkbox, Field } from './ui'

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`

function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white md:flex-row md:p-3">
      <aside className="relative hidden w-[44%] max-w-[560px] shrink-0 flex-col overflow-hidden rounded-3xl bg-lemon p-8 md:flex">
        <Logo />
        <h2 className="mt-10 text-[40px] leading-[1.1] text-ink">Suivez vos patients entre deux consultations.</h2>
        <p className="mt-4 max-w-[360px] text-[16px] text-ink/80">
          Voyez ce qu'ils mangent vraiment, avec leur budget et ce qu'ils trouvent au marché.
        </p>
        <img src={img('option-1-plat.jpg')} alt="" className="mt-auto ml-auto aspect-square w-[70%] max-w-[340px] translate-x-6 translate-y-6 rounded-full object-cover" />
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="pt-safe px-6 md:hidden">
          <Logo />
        </header>
        <main className="pb-safe mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center px-6 py-8">{children}</main>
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

/** N1 · Connexion (préremplie pour la démo). */
function Login() {
  const { dispatch } = useAppState()
  const [show, setShow] = useState(false)
  const [email, setEmail] = useState('dr.tokpo@cabinet.bj')
  const [password, setPassword] = useState('demo-tokpo')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      // Le serveur vérifie le mot de passe et ouvre une session : sans elle, aucune donnée n'est partagée.
      await auth.pro(email, password)
      dispatch({ type: 'nutritionistAuth', screen: 'in' })
    } catch (err) {
      // Démo hors ligne : on entre quand même, les données restent sur cet appareil.
      if (APP_MODE === 'demo' && err instanceof ApiError && err.status === 0) dispatch({ type: 'nutritionistAuth', screen: 'in' })
      else setError(err instanceof Error ? err.message : 'Erreur inattendue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <h1 className="text-[34px] text-ink md:text-[40px]">Bon retour</h1>
        <p className="mt-2 text-muted">Connectez-vous à votre espace nutritionniste.</p>
      </div>
      <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="!bg-canvas" />
      <div className="relative">
        <Field label="Mot de passe" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="!bg-canvas pr-14" />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          className="absolute bottom-2 right-2 flex size-10 items-center justify-center rounded-full text-muted hover:text-ink"
        >
          {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Checkbox checked onChange={() => {}}>
          Rester connecté sur cet ordinateur
        </Checkbox>
        <Link onClick={() => dispatch({ type: 'nutritionistAuth', screen: 'forgot' })}>Mot de passe oublié ?</Link>
      </div>
      {error && (
        <p role="alert" className="rounded-2xl bg-peach p-4 text-[16px] text-clay">
          {error}
        </p>
      )}
      <PrimaryButton type="submit" icon={ArrowRight} label={busy ? 'Connexion…' : 'Se connecter'} disabled={busy} />
      <p className="text-center text-[15px] text-muted">
        Pas encore de compte ? <Link onClick={() => dispatch({ type: 'nutritionistAuth', screen: 'signup' })}>Créer un compte nutritionniste</Link>
      </p>
    </form>
  )
}

/** N1b · Mot de passe oublié : lien envoyé par e-mail. */
function Forgot() {
  const { dispatch } = useAppState()
  const [email, setEmail] = useState('dr.tokpo@cabinet.bj')
  const [sent, setSent] = useState(false)
  const back = () => dispatch({ type: 'nutritionistAuth', screen: 'login' })
  return (
    <div className="flex flex-col gap-5">
      <button type="button" onClick={back} className="flex h-10 items-center gap-2 self-start font-bold text-pine">
        <ArrowLeft size={20} aria-hidden /> Connexion
      </button>
      <div>
        <h1 className="text-[34px] text-ink md:text-[40px]">Mot de passe oublié</h1>
        <p className="mt-2 text-muted">Nous vous envoyons un lien par e-mail pour choisir un nouveau mot de passe.</p>
      </div>
      {sent ? (
        <p role="status" className="flex gap-3 rounded-2xl bg-lemon-soft p-4 text-ink">
          <Check size={24} aria-hidden className="shrink-0 text-pine" />
          <span>Lien envoyé à {email}. Il est valable 1 heure.</span>
        </p>
      ) : (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            setSent(true)
          }}
        >
          <Field label="Adresse e-mail" name="forgot-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="!bg-canvas" />
          <PrimaryButton type="submit" icon={Send} label="Envoyer le lien" />
        </form>
      )}
      {sent && <PrimaryButton icon={ArrowLeft} label="Retour à la connexion" onClick={back} />}
    </div>
  )
}

/** N2 · Création du compte, avec l'engagement sur les plans publiés. */
function Signup() {
  const { dispatch } = useAppState()
  const [agreed, setAgreed] = useState(false)
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        // Un seul cabinet pour l'instant : la création de compte reste une maquette, hors de la démo elle ne connecte pas.
        if (agreed) dispatch({ type: 'nutritionistAuth', screen: APP_MODE === 'demo' ? 'in' : 'login' })
      }}
    >
      <button type="button" onClick={() => dispatch({ type: 'nutritionistAuth', screen: 'login' })} className="flex h-10 items-center gap-2 self-start font-bold text-pine">
        <ArrowLeft size={20} aria-hidden /> Connexion
      </button>
      <div>
        <h1 className="text-[34px] text-ink md:text-[40px]">Créer mon compte</h1>
        <p className="mt-2 text-muted">Pour suivre vos patients entre deux consultations.</p>
      </div>
      <Field label="Nom et prénom" name="signup-name" required defaultValue="Dr Tokpo" className="!bg-canvas" />
      <Field label="Adresse e-mail" name="signup-email" type="email" required defaultValue="dr.tokpo@cabinet.bj" className="!bg-canvas" />
      <Field label="Numéro WhatsApp du cabinet" name="signup-phone" type="tel" defaultValue="+229 01 21 30 45" className="!bg-canvas" />
      <Field label="Mot de passe" name="signup-password" type="password" required minLength={8} defaultValue="demo-tokpo" className="!bg-canvas" />
      <div className="rounded-2xl bg-canvas p-4">
        <Checkbox checked={agreed} onChange={setAgreed}>
          Je reste responsable des plans que je publie. NutriCare n'invente aucun repas et ne donne aucun conseil médical : chaque option vient de moi.
        </Checkbox>
      </div>
      <PrimaryButton type="submit" icon={ArrowRight} label="Créer mon compte" disabled={!agreed} />
    </form>
  )
}

export default function NutritionistAuth() {
  const { state } = useAppState()
  const screen = state.ui.nutritionistScreen
  return <AuthLayout>{screen === 'forgot' ? <Forgot /> : screen === 'signup' ? <Signup /> : <Login />}</AuthLayout>
}
