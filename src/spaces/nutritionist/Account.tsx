import { useEffect, useState, type FormEvent } from 'react'
import { LogOut, Lock, ShieldCheck, User } from 'lucide-react'
import SecondaryButton from '../../components/ui/SecondaryButton'
import { APP_MODE } from '../../appMode'
import { PHONE_HINT, auth, formatPhone, normPhone } from '../../services/session'
import { useAppState } from '../../state/AppStateProvider'
import { landingHref, legalHref } from '../../legal/routes'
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

/** Raccourci vers l'espace administrateur, pour le compte administrateur seulement. */
function AdminLink() {
  return (
    <Panel aria-labelledby="admin" className="lg:col-span-2">
      <h2 id="admin" className="flex items-center gap-3 text-[20px] text-ink">
        <ShieldCheck size={22} aria-hidden /> Administration
      </h2>
      <p className="mt-2 text-ink">Comptes des nutritionnistes, codes d'accès et activité de NutriCare.</p>
      <a href={`${import.meta.env.BASE_URL}?app=admin`} className="mt-4 inline-flex h-12 items-center gap-2 rounded-full bg-forest px-5 font-bold text-white hover:bg-[#0f3326]">
        Ouvrir l'espace administrateur
      </a>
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
      <div className="grid gap-gutter grid-cols-1 lg:grid-cols-2">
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
              {' · '}
              <a href={landingHref} className="font-bold text-pine underline">Site NutriCare</a>
            </Note>
          </Panel>
        </div>
        {role === 'admin' && <AdminLink />}
      </div>
      <div className="md:max-w-[320px]">
        <SecondaryButton icon={LogOut} label="Se déconnecter" className="bg-canvas text-ink" onClick={() => (APP_MODE === 'demo' ? dispatch({ type: 'nutritionistAuth', screen: 'login' }) : void auth.logout())} />
      </div>
    </>
  )
}
