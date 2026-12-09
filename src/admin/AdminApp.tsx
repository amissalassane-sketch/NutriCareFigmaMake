import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity,
  ArrowRight,
  Ban,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react'
import BottomNav from '../components/ui/BottomNav'
import Logo from '../components/Logo'
import PrimaryButton from '../components/ui/PrimaryButton'
import { ApiError, admin, api, auth, formatPhone, getToken, setToken, type AccessCode, type AdminTotals, type ProAccountRow } from '../services/session'
import { whatsappLink } from '../services/external'
import { landingHref, legalHref } from '../legal/routes'

type Data = { totals: AdminTotals; codes: AccessCode[]; accounts: ProAccountRow[] }
type Tab = 'apercu' | 'nutritionnistes' | 'codes'

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'apercu', label: "Vue d'ensemble", icon: LayoutDashboard },
  { id: 'nutritionnistes', label: 'Nutritionnistes', icon: Stethoscope },
  { id: 'codes', label: "Codes d'accès", icon: KeyRound },
]

const pretty = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`
const day = (iso: string) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const ago = (iso: string) => {
  if (!iso) return 'Jamais'
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000)
  return days <= 0 ? "Aujourd'hui" : days === 1 ? 'Hier' : `Il y a ${days} jours`
}
const proLink = () => `${window.location.origin}${import.meta.env.BASE_URL}?app=pro`

function codeMessage(c: AccessCode) {
  const until = new Date(c.expiresAt).toLocaleDateString('fr-FR')
  return c.kind === 'signup'
    ? `Bonjour, voici votre code d'accès NutriCare : ${pretty(c.code)}. Ouvrez ${proLink()}, touchez « Créer votre compte » et saisissez ce code. Il sert une seule fois et expire le ${until}.`
    : `Bonjour, voici votre code de réinitialisation NutriCare : ${pretty(c.code)}. Ouvrez ${proLink()}, touchez « Mot de passe oublié ? » et choisissez un nouveau mot de passe. Le code expire le ${until}.`
}

/* ---------- Connexion ---------- */

function AdminLogin({ onIn }: { onIn: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!email.trim() || !password) return setError('Indiquez votre adresse e-mail et votre mot de passe.')
    setBusy(true)
    setError(null)
    try {
      await auth.pro(email, password)
      const me = await auth.me()
      if (me.role !== 'admin') {
        // Compte nutritionniste : il garde son accès à l'espace Pro, pas à l'administration.
        await api('/auth/logout', { body: {} }).catch(() => {})
        setToken(null)
        return setError("Ce compte n'est pas administrateur. L'espace nutritionniste est sur ?app=pro.")
      }
      onIn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inattendue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="flex min-h-svh items-center justify-center bg-canvas p-4">
      <form onSubmit={submit} noValidate className="flex w-full max-w-[440px] flex-col gap-5 rounded-[32px] bg-white p-6 md:p-8">
        <Logo />
        <div>
          <h1 className="flex items-center gap-3 text-[32px] text-ink">
            <ShieldCheck size={30} aria-hidden className="text-pine" /> Administration
          </h1>
          <p className="mt-2 text-muted">Réservé à l'équipe NutriCare. Le compte est celui des secrets du serveur.</p>
        </div>
        <label className="flex flex-col gap-2">
          <span className="text-[15px] font-bold text-muted">Adresse e-mail</span>
          <input type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-14 rounded-2xl bg-canvas px-4 text-[16px] text-ink outline-none focus:ring-2 focus:ring-forest" />
        </label>
        <div className="flex flex-col gap-2">
          <label htmlFor="admin-password" className="text-[15px] font-bold text-muted">Mot de passe</label>
          <div className="relative">
            <input id="admin-password" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-14 w-full rounded-2xl bg-canvas px-4 pr-14 text-[16px] text-ink outline-none focus:ring-2 focus:ring-forest" />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute right-2 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink">
              {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="rounded-2xl bg-peach p-4 text-[16px] text-clay">
            {error}
          </p>
        )}
        <PrimaryButton type="submit" icon={ArrowRight} label={busy ? 'Connexion…' : 'Se connecter'} disabled={busy} />
      </form>
    </div>
  )
}

/* ---------- Briques ---------- */

function Card({ title, icon: Icon, children, className = '' }: { title?: string; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-canvas p-5 md:p-6 ${className}`}>
      {title && (
        <h2 className="mb-4 flex items-center gap-3 text-[20px] text-ink">
          {Icon && <Icon size={22} aria-hidden />} {title}
        </h2>
      )}
      {children}
    </section>
  )
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-3xl bg-white p-5">
      <p className="text-[15px] text-muted">{label}</p>
      <p className="mt-1 font-title text-[40px] font-semibold leading-none text-ink">{value}</p>
      {hint && <p className="mt-2 text-[14px] text-muted">{hint}</p>}
    </div>
  )
}

function Pill({ children, onClick, tone = 'dark', disabled }: { children: ReactNode; onClick: () => void; tone?: 'dark' | 'light' | 'danger'; disabled?: boolean }) {
  const cls = { dark: 'bg-forest text-white hover:bg-[#0f3326]', light: 'bg-white text-ink hover:bg-lemon-soft', danger: 'bg-white text-clay hover:bg-peach' }[tone]
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-bold transition disabled:opacity-50 ${cls}`}>
      {children}
    </button>
  )
}

/** Code tout juste créé, prêt à transmettre. */
function FreshCode({ code, phone }: { code: AccessCode; phone?: string }) {
  const [copied, setCopied] = useState(false)
  const message = codeMessage(code)
  return (
    <div role="status" className="flex flex-col gap-3 rounded-3xl bg-lemon p-5">
      <p className="text-[14px] text-ink/80">{code.kind === 'signup' ? "Code d'accès" : `Code de réinitialisation pour ${code.email}`}</p>
      <p className="font-title text-[36px] font-semibold tracking-[0.12em] text-ink">{pretty(code.code)}</p>
      <p className="text-[15px] text-ink">{message}</p>
      <div className="flex flex-wrap gap-2">
        <Pill
          tone="light"
          onClick={() => {
            navigator.clipboard?.writeText(message).catch(() => {})
            setCopied(true)
          }}
        >
          {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} {copied ? 'Message copié' : 'Copier le message'}
        </Pill>
        <a href={whatsappLink(phone ?? '', message)} target="_blank" rel="noopener" className="flex h-11 items-center gap-2 rounded-full bg-forest px-4 text-[15px] font-bold text-white">
          <MessageCircle size={18} aria-hidden /> {phone ? 'Envoyer sur WhatsApp' : 'Ouvrir WhatsApp'}
        </a>
      </div>
    </div>
  )
}

/* ---------- Onglets ---------- */

function Overview({ data }: { data: Data }) {
  const t = data.totals
  const quiet = data.accounts.filter((a) => a.role !== 'admin' && !a.disabled && a.patients > 0 && a.meals7d === 0)
  const emptyProfiles = data.accounts.filter((a) => !a.disabled && !a.name)
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-gutter grid-cols-2 lg:grid-cols-4">
        <Stat label="Nutritionnistes actifs" value={t.nutritionists} />
        <Stat label="Patients suivis" value={t.active} hint={`${t.invited} invité${t.invited > 1 ? 's' : ''}, ${t.ended} terminé${t.ended > 1 ? 's' : ''}`} />
        <Stat label="Repas enregistrés (7 jours)" value={t.meals7d} hint="Repas partagés et non partagés" />
        <Stat label="Patients actifs (7 jours)" value={t.patientsActive7d} hint={t.active ? `sur ${t.active} suivis` : undefined} />
      </div>
      {(quiet.length > 0 || emptyProfiles.length > 0 || t.openCodes > 0) && (
        <Card title="À surveiller" icon={Activity}>
          <ul className="flex flex-col gap-2 text-[16px] text-ink">
            {emptyProfiles.map((a) => (
              <li key={`p-${a.email}`} className="rounded-2xl bg-white p-4">
                <b>{a.email}</b> n'a pas rempli sa fiche : ses patients ne voient ni son nom ni son numéro.
              </li>
            ))}
            {quiet.map((a) => (
              <li key={`q-${a.email}`} className="rounded-2xl bg-white p-4">
                Aucun repas enregistré cette semaine chez les {a.patients} patient{a.patients > 1 ? 's' : ''} de <b>{a.name || a.email}</b>.
              </li>
            ))}
            {t.openCodes > 0 && (
              <li className="rounded-2xl bg-white p-4">
                {t.openCodes} code{t.openCodes > 1 ? 's' : ''} d'accès pas encore utilisé{t.openCodes > 1 ? 's' : ''}.
              </li>
            )}
          </ul>
        </Card>
      )}
      <Card title="Ce que vous voyez ici" icon={ShieldCheck}>
        <p className="text-ink">
          Des chiffres par nutritionniste, jamais les repas, les notes ni l'identité des patients. Pour un problème précis sur un patient, passez par son nutritionniste. C'est ce que promet la{' '}
          <a href={legalHref('confidentialite')} target="_blank" rel="noopener" className="font-bold text-pine underline">politique de confidentialité</a>.
        </p>
      </Card>
    </div>
  )
}

function Nutritionists({ data, run }: { data: Data; run: (task: () => Promise<unknown>) => Promise<void> }) {
  const [fresh, setFresh] = useState<{ code: AccessCode; phone?: string } | null>(null)
  return (
    <div className="flex flex-col gap-5">
      {fresh && <FreshCode code={fresh.code} phone={fresh.phone} />}
      <div className="flex flex-col gap-3">
        {data.accounts.map((a) => (
          <article key={a.email} className={`rounded-3xl p-5 ${a.disabled ? 'bg-peach/50' : 'bg-canvas'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[20px] text-ink">
                  {a.name || 'Fiche à compléter'}
                  {a.role === 'admin' && <span className="ml-2 align-middle text-[13px] font-normal text-muted">administrateur</span>}
                  {a.disabled && <span className="ml-2 align-middle text-[13px] font-bold text-clay">désactivé</span>}
                </h3>
                <p className="truncate text-[15px] text-muted">
                  {a.email}
                  {a.cabinet ? ` · ${a.cabinet}` : ''}
                  {a.officePhone ? ` · ${formatPhone(a.officePhone)}` : ''}
                </p>
                <p className="text-[14px] text-muted">Compte créé le {day(a.createdAt) || '…'} · dernière activité patient : {ago(a.lastActivity)}</p>
              </div>
              {a.role !== 'admin' && (
                <div className="flex flex-wrap gap-2">
                  {a.officePhone && (
                    <a href={whatsappLink(a.officePhone)} target="_blank" rel="noopener" className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-bold text-ink hover:bg-lemon-soft">
                      <MessageCircle size={18} aria-hidden /> WhatsApp
                    </a>
                  )}
                  <Pill tone="light" onClick={() => void run(async () => setFresh({ code: await admin.createCode('reset', a.email), phone: a.officePhone }))}>
                    <RotateCcw size={18} aria-hidden /> Code mot de passe
                  </Pill>
                  <Pill tone={a.disabled ? 'dark' : 'danger'} onClick={() => void run(() => admin.setDisabled(a.email, !a.disabled))}>
                    {a.disabled ? <Check size={18} aria-hidden /> : <Ban size={18} aria-hidden />} {a.disabled ? 'Réactiver' : 'Désactiver'}
                  </Pill>
                </div>
              )}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-[15px] sm:grid-cols-5">
              {[
                ['Patients', a.patients],
                ['Suivis', a.active],
                ['Invités', a.invited],
                ['Plans publiés', a.publishedPlans],
                ['Repas (7 j)', a.meals7d],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-white p-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-title text-[24px] font-semibold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </div>
  )
}

function Codes({ data, run }: { data: Data; run: (task: () => Promise<unknown>) => Promise<void> }) {
  const [fresh, setFresh] = useState<AccessCode | null>(null)
  const label = { open: 'Valable', used: 'Utilisé', expired: 'Expiré' } as const
  return (
    <div className="flex flex-col gap-5">
      <Card title="Ouvrir un compte nutritionniste" icon={KeyRound}>
        <p className="text-ink">
          Vérifiez d'abord que la personne exerce (diplôme, cabinet). Le code sert une seule fois et expire au bout de 7 jours.
        </p>
        <div className="mt-4">
          <Pill onClick={() => void run(async () => setFresh(await admin.createCode('signup')))}>
            <KeyRound size={18} aria-hidden /> Créer un code d'accès
          </Pill>
        </div>
      </Card>
      {fresh && <FreshCode code={fresh} />}
      <Card title="Codes créés">
        <ul className="flex flex-col gap-2">
          {data.codes.map((c) => (
            <li key={c.code} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 text-[15px]">
              <span className="font-bold tracking-[0.08em] text-ink">{pretty(c.code)}</span>
              <span className={`rounded-full px-3 py-1 text-[13px] font-bold ${c.status === 'open' ? 'bg-lemon-soft text-pine' : 'bg-canvas text-muted'}`}>{label[c.status]}</span>
              <span className="text-muted">
                {c.kind === 'signup' ? 'Inscription' : `Mot de passe · ${c.email}`} · créé le {day(c.createdAt)}
                {c.usedBy ? ` · utilisé par ${c.usedBy}` : c.status === 'open' ? ` · expire le ${day(new Date(c.expiresAt).toISOString())}` : ''}
              </span>
              {c.status === 'open' && (
                <span className="ml-auto flex gap-2">
                  <button type="button" onClick={() => setFresh(c)} className="font-bold text-pine hover:underline">
                    Message
                  </button>
                  <button type="button" onClick={() => void run(() => admin.revokeCode(c.code))} className="font-bold text-clay hover:underline">
                    Annuler
                  </button>
                </span>
              )}
            </li>
          ))}
          {!data.codes.length && <li className="text-muted">Aucun code pour l'instant.</li>}
        </ul>
      </Card>
    </div>
  )
}

/* ---------- L'espace ---------- */

function AdminSpace() {
  const [tab, setTab] = useState<Tab>('apercu')
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [denied, setDenied] = useState(false)
  const load = useCallback(async () => {
    try {
      setData(await admin.list())
      setError(null)
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) setDenied(true)
      setError(err instanceof Error ? err.message : 'Erreur inattendue.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  const run = useCallback(
    async (task: () => Promise<unknown>) => {
      setError(null)
      try {
        await task()
        await load()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur inattendue.')
      }
    },
    [load],
  )
  if (denied) return <AdminLogin onIn={() => window.location.reload()} />

  const current = TABS.find((t) => t.id === tab)!
  return (
    <div className="min-h-svh bg-white md:flex">
      <div className="sticky top-0 hidden h-dvh shrink-0 p-3 md:block">
        <aside className="flex h-full w-[216px] flex-col rounded-3xl bg-canvas p-4 pt-6">
          <div className="px-2">
            <Logo size="sm" />
            <p className="mt-2 flex items-center gap-2 text-[14px] font-bold text-pine">
              <ShieldCheck size={16} aria-hidden /> Administration
            </p>
          </div>
          <nav aria-label="Administration" className="mt-8 flex flex-col gap-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => setTab(id)}
                className={`flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[16px] transition ${tab === id ? 'bg-lemon font-bold text-ink' : 'text-muted hover:bg-white hover:text-ink'}`}
              >
                <Icon size={22} aria-hidden /> {label}
              </button>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-1">
            <a href={`${import.meta.env.BASE_URL}?app=pro`} className="flex h-12 items-center gap-3 rounded-2xl px-3 text-[16px] text-muted hover:bg-white hover:text-ink">
              <ExternalLink size={22} aria-hidden /> Espace nutritionniste
            </a>
            <a href={landingHref} className="flex h-12 items-center gap-3 rounded-2xl px-3 text-[16px] text-muted hover:bg-white hover:text-ink">
              <Globe size={22} aria-hidden /> Site NutriCare
            </a>
            <button type="button" onClick={() => void auth.logout()} className="flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[16px] text-clay hover:bg-peach">
              <LogOut size={22} aria-hidden /> Se déconnecter
            </button>
          </div>
        </aside>
      </div>

      <main className="px-page pb-nav mx-auto w-full max-w-[1100px] flex-1 pt-safe md:pb-10 md:pt-10">
        <header className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-[14px] font-bold text-pine md:hidden">
              <ShieldCheck size={16} aria-hidden /> Administration NutriCare
            </p>
            <h1 className="text-[32px] text-ink md:text-[40px]">{current.label}</h1>
          </div>
          <button type="button" onClick={() => void load()} aria-label="Actualiser" className="flex size-11 items-center justify-center rounded-full bg-canvas text-ink hover:bg-lemon-soft">
            <RefreshCw size={20} aria-hidden />
          </button>
        </header>
        {error && (
          <p role="alert" className="mb-5 rounded-2xl bg-peach p-4 text-clay">
            {error}
          </p>
        )}
        {!data ? (
          <p className="text-muted">Chargement…</p>
        ) : tab === 'apercu' ? (
          <Overview data={data} />
        ) : tab === 'nutritionnistes' ? (
          <Nutritionists data={data} run={run} />
        ) : (
          <Codes data={data} run={run} />
        )}
        <button type="button" onClick={() => void auth.logout()} className="mt-10 flex h-12 items-center gap-3 rounded-full px-4 font-bold text-clay hover:bg-peach md:hidden">
          <LogOut size={22} aria-hidden /> Se déconnecter
        </button>
      </main>

      {/* Menu du bas (téléphone) */}
      <BottomNav
        label="Administration"
        className="md:hidden"
        items={TABS.map((t) => ({ key: t.id, label: t.label, icon: t.icon }))}
        active={tab}
        onSelect={(t) => {
          setTab(t)
          window.scrollTo({ top: 0 })
        }}
      />
    </div>
  )
}

/** Espace administrateur : comptes nutritionnistes, codes d'accès et activité de NutriCare. */
export default function AdminApp() {
  const [inside, setInside] = useState(() => !!getToken())
  useEffect(() => {
    document.title = 'NutriCare · Administration'
  }, [])
  return inside ? <AdminSpace /> : <AdminLogin onIn={() => setInside(true)} />
}
