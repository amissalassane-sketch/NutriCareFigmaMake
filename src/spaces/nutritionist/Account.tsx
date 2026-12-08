import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Ban, Check, Copy, KeyRound, LogOut, Lock, Plus, RotateCcw, ShieldCheck, User, Users } from 'lucide-react'
import SecondaryButton from '../../components/ui/SecondaryButton'
import { APP_MODE } from '../../appMode'
import { PHONE_HINT, admin, auth, formatPhone, normPhone, type AccessCode, type ProAccountRow } from '../../services/session'
import { useAppState } from '../../state/AppStateProvider'
import { shortDate } from '../../state/demoData'
import { legalHref } from '../../legal/routes'
import { Field, Note, PageTitle, Panel, PillButton } from './ui'

const MIN_PASSWORD = 10

function Status({ ok, children }: { ok: boolean; children: string }) {
  return (
    <p role={ok ? 'status' : 'alert'} className={`rounded-2xl p-4 text-[15px] ${ok ? 'bg-lemon-soft text-ink' : 'bg-peach text-clay'}`}>
      {children}
    </p>
  )
}

/** Fiche du nutritionniste : ce que ses patients voient (nom, titre, cabinet, numéro). */
function ProfileForm() {
  const { state, dispatch } = useAppState()
  const n = state.nutritionist
  const [form, setForm] = useState({
    name: n.name,
    role: n.role || 'Nutritionniste',
    officePhone: n.officePhone ? formatPhone(n.officePhone) : '+229 01 ',
    cabinet: n.cabinet ?? '',
    address: n.address ?? '',
  })
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  // La fiche arrive du serveur après la connexion : on remplit le formulaire tant qu'il n'a pas été touché.
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    if (!touched)
      setForm({
        name: n.name,
        role: n.role || 'Nutritionniste',
        officePhone: n.officePhone ? formatPhone(n.officePhone) : '+229 01 ',
        cabinet: n.cabinet ?? '',
        address: n.address ?? '',
      })
  }, [n.name, n.role, n.officePhone, n.cabinet, n.address, touched])
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setTouched(true)
    setMsg(null)
    setForm({ ...form, [key]: e.target.value })
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    const phone = normPhone(form.officePhone)
    if (form.name.trim().length < 2) return setMsg({ ok: false, text: 'Indiquez votre nom.' })
    if (!phone) return setMsg({ ok: false, text: `Numéro WhatsApp invalide. ${PHONE_HINT}` })
    dispatch({
      type: 'setNutritionistProfile',
      profile: { ...n, name: form.name.trim(), role: form.role.trim() || 'Nutritionniste', officePhone: phone, cabinet: form.cabinet.trim(), address: form.address.trim() },
    })
    setTouched(false)
    setMsg({ ok: true, text: 'Fiche enregistrée. Vos patients voient ces informations.' })
  }
  return (
    <Panel aria-labelledby="account">
      <h2 id="account" className="flex items-center gap-3 text-[20px] text-ink">
        <User size={22} aria-hidden /> Ma fiche
      </h2>
      <form onSubmit={save} noValidate className="mt-4 flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nom affiché aux patients" name="profile-name" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Ex. Dr Awa Houngbo" />
          <Field label="Titre" name="profile-role" value={form.role} onChange={set('role')} />
        </div>
        <Field label="Numéro WhatsApp du cabinet" name="profile-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.officePhone} onChange={set('officePhone')} hint={PHONE_HINT} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Cabinet" name="profile-cabinet" value={form.cabinet} onChange={set('cabinet')} placeholder="Ex. Cabinet Santé Plus" />
          <Field label="Ville ou quartier" name="profile-address" value={form.address} onChange={set('address')} placeholder="Ex. Cotonou, Fidjrossè" />
        </div>
        <div className="flex justify-between gap-3 rounded-2xl bg-white p-4 text-[15px]">
          <span className="text-muted">E-mail de connexion</span>
          <span className="min-w-0 truncate font-bold text-ink">{n.email || '…'}</span>
        </div>
        {msg && <Status ok={msg.ok}>{msg.text}</Status>}
        <PillButton type="submit" className="self-start">Enregistrer ma fiche</PillButton>
      </form>
    </Panel>
  )
}

function PasswordForm({ isAdmin }: { isAdmin: boolean }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (next.length < MIN_PASSWORD) return setMsg({ ok: false, text: `Le nouveau mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.` })
    setBusy(true)
    setMsg(null)
    try {
      await auth.changeProPassword(current, next)
      setCurrent('')
      setNext('')
      setMsg({ ok: true, text: 'Mot de passe changé. Vos autres appareils sont déconnectés.' })
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Erreur inattendue. Réessayez.' })
    } finally {
      setBusy(false)
    }
  }
  return (
    <Panel aria-labelledby="password">
      <h2 id="password" className="flex items-center gap-3 text-[20px] text-ink">
        <Lock size={22} aria-hidden /> Mot de passe
      </h2>
      {isAdmin ? (
        <p className="mt-3 text-ink">
          Compte administrateur : son mot de passe se change dans les secrets du serveur (Supabase, <code className="rounded bg-white px-1">NUTRICARE_PRO_PASSWORD</code>).
        </p>
      ) : (
        <form onSubmit={save} noValidate className="mt-4 flex flex-col gap-4">
          <Field label="Mot de passe actuel" name="current-password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <Field label="Nouveau mot de passe" name="new-password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} hint={`${MIN_PASSWORD} caractères au moins.`} />
          {msg && <Status ok={msg.ok}>{msg.text}</Status>}
          <PillButton type="submit" disabled={busy || !current || !next} className="self-start">
            {busy ? 'Vérification…' : 'Changer le mot de passe'}
          </PillButton>
        </form>
      )}
    </Panel>
  )
}

const prettyCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`
const statusLabel: Record<AccessCode['status'], string> = { open: 'Valable', used: 'Utilisé', expired: 'Expiré' }

/** Administrateur : codes d'accès à usage unique et comptes des nutritionnistes. */
function AdminAccess() {
  const [data, setData] = useState<{ codes: AccessCode[]; accounts: ProAccountRow[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fresh, setFresh] = useState<AccessCode | null>(null)
  const [resetEmail, setResetEmail] = useState('')
  const [copied, setCopied] = useState(false)
  const load = useCallback(async () => {
    try {
      setData(await admin.list())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inattendue.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  const run = async (task: () => Promise<unknown>) => {
    setError(null)
    try {
      await task()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inattendue.')
    }
  }
  const create = (kind: 'signup' | 'reset') =>
    run(async () => {
      setCopied(false)
      setFresh(await admin.createCode(kind, kind === 'reset' ? resetEmail : ''))
    })
  const message = fresh
    ? fresh.kind === 'signup'
      ? `Votre code d'accès NutriCare : ${prettyCode(fresh.code)}. Créez votre compte sur ${window.location.origin}/?app=pro (« Créer votre compte »). Il sert une seule fois et expire le ${new Date(fresh.expiresAt).toLocaleDateString('fr-FR')}.`
      : `Votre code de réinitialisation NutriCare : ${prettyCode(fresh.code)}. Sur ${window.location.origin}/?app=pro, touchez « Mot de passe oublié ? ». Il expire le ${new Date(fresh.expiresAt).toLocaleDateString('fr-FR')}.`
    : ''

  return (
    <Panel aria-labelledby="admin" className="lg:col-span-2">
      <h2 id="admin" className="flex items-center gap-3 text-[20px] text-ink">
        <ShieldCheck size={22} aria-hidden /> Accès des nutritionnistes
      </h2>
      <p className="mt-2 text-ink">
        Vous seul pouvez ouvrir un compte nutritionniste. Vérifiez d'abord que la personne exerce, puis donnez-lui un code : il sert une seule fois et expire au bout de 7 jours.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <h3 className="flex items-center gap-2 font-sans text-[17px] font-bold text-ink">
            <Plus size={20} aria-hidden /> Nouveau nutritionniste
          </h3>
          <PillButton onClick={() => void create('signup')} className="self-start">Créer un code d'accès</PillButton>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <h3 className="flex items-center gap-2 font-sans text-[17px] font-bold text-ink">
            <RotateCcw size={20} aria-hidden /> Mot de passe oublié
          </h3>
          <Field label="E-mail du compte" name="reset-for" type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} className="!bg-canvas" />
          <PillButton onClick={() => void create('reset')} disabled={!resetEmail} className="self-start">Créer un code de réinitialisation</PillButton>
        </div>
      </div>
      {fresh && (
        <div role="status" className="mt-4 flex flex-col gap-3 rounded-2xl bg-lemon p-4">
          <p className="text-[14px] text-ink/80">{fresh.kind === 'signup' ? "Code d'accès" : 'Code de réinitialisation'} à transmettre</p>
          <p className="font-title text-[32px] font-semibold tracking-[0.12em] text-ink">{prettyCode(fresh.code)}</p>
          <p className="text-[15px] text-ink">{message}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(message).catch(() => {})
                setCopied(true)
              }}
              className="flex h-11 items-center gap-2 rounded-full bg-white px-4 font-bold text-ink"
            >
              {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} {copied ? 'Message copié' : 'Copier le message'}
            </button>
          </div>
        </div>
      )}
      {error && <div className="mt-4"><Status ok={false}>{error}</Status></div>}

      <h3 className="mt-6 flex items-center gap-2 font-sans text-[17px] font-bold text-ink">
        <Users size={20} aria-hidden /> Comptes
      </h3>
      <ul className="mt-3 flex flex-col gap-2">
        {(data?.accounts ?? []).map((a) => (
          <li key={a.email} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-ink">{a.name || 'Fiche à compléter'} {a.role === 'admin' && <span className="text-[13px] font-normal text-muted">· administrateur</span>}</p>
              <p className="truncate text-[14px] text-muted">
                {a.email} · {a.patients} patient{a.patients > 1 ? 's' : ''}
                {a.createdAt ? ` · depuis le ${shortDate(a.createdAt)}` : ''}
              </p>
            </div>
            {a.role !== 'admin' && (
              <button
                type="button"
                onClick={() => void run(() => admin.setDisabled(a.email, !a.disabled))}
                className={`flex h-10 items-center gap-2 rounded-full px-4 text-[15px] font-bold ${a.disabled ? 'bg-lemon text-ink' : 'bg-canvas text-clay'}`}
              >
                {a.disabled ? <Check size={18} aria-hidden /> : <Ban size={18} aria-hidden />} {a.disabled ? 'Réactiver' : 'Désactiver'}
              </button>
            )}
          </li>
        ))}
        {data && !data.accounts.length && <li className="text-muted">Aucun compte pour l'instant.</li>}
      </ul>

      <h3 className="mt-6 flex items-center gap-2 font-sans text-[17px] font-bold text-ink">
        <KeyRound size={20} aria-hidden /> Codes créés
      </h3>
      <ul className="mt-3 flex flex-col gap-2">
        {(data?.codes ?? []).map((c) => (
          <li key={c.code} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 text-[15px]">
            <span className="font-bold tracking-[0.08em] text-ink">{prettyCode(c.code)}</span>
            <span className="text-muted">
              {c.kind === 'signup' ? 'Inscription' : `Réinitialisation · ${c.email}`} · {statusLabel[c.status]}
              {c.usedBy ? ` par ${c.usedBy}` : ''}
            </span>
            {c.status === 'open' && (
              <button type="button" onClick={() => void run(() => admin.revokeCode(c.code))} className="ml-auto font-bold text-clay hover:underline">
                Annuler
              </button>
            )}
          </li>
        ))}
        {data && !data.codes.length && <li className="text-muted">Aucun code pour l'instant.</li>}
      </ul>
    </Panel>
  )
}

/** 17 · Profil : fiche, mot de passe, et pour l'administrateur, l'accès des nutritionnistes. */
export function NutritionistProfile() {
  const { dispatch } = useAppState()
  const [role, setRole] = useState<'admin' | 'pro' | null>(APP_MODE === 'demo' ? 'pro' : null)
  useEffect(() => {
    if (APP_MODE !== 'pro') return
    auth
      .me()
      .then((me) => setRole(me.role === 'admin' ? 'admin' : 'pro'))
      .catch(() => setRole('pro'))
  }, [])
  return (
    <>
      <PageTitle title="Profil" subtitle="Votre fiche, votre compte" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ProfileForm />
        <div className="flex flex-col gap-5">
          {APP_MODE === 'pro' && <PasswordForm isAdmin={role === 'admin'} />}
          <Panel aria-labelledby="privacy">
            <h2 id="privacy" className="flex items-center gap-3 text-[20px] text-ink">
              <Lock size={22} aria-hidden /> Confidentialité
            </h2>
            <p className="mt-3 text-ink">
              Vous ne voyez que vos patients. Les repas enregistrés quand un patient a coupé le partage ne vous sont jamais envoyés. Vos notes restent privées.
            </p>
            <Note>
              <a href={legalHref('confidentialite')} target="_blank" rel="noopener" className="font-bold text-pine underline">Politique de confidentialité</a>
              {' · '}
              <a href={legalHref('conditions')} target="_blank" rel="noopener" className="font-bold text-pine underline">Conditions d'utilisation</a>
            </Note>
          </Panel>
        </div>
        {role === 'admin' && <AdminAccess />}
      </div>
      <div className="md:max-w-[320px]">
        <SecondaryButton icon={LogOut} label="Se déconnecter" className="bg-canvas text-ink" onClick={() => (APP_MODE === 'demo' ? dispatch({ type: 'nutritionistAuth', screen: 'login' }) : void auth.logout())} />
      </div>
    </>
  )
}
