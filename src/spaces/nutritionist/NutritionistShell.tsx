import { useEffect, useState, type ReactNode } from 'react'
import { Calendar, PanelLeftClose, PanelLeftOpen, User, Users, Utensils, type LucideIcon } from 'lucide-react'
import Logo from '../../components/Logo'
import { useAppState, type NutritionistTab } from '../../state/AppStateProvider'
import NutritionistAuth from './Auth'
import Invite from './Invite'
import PatientFile from './PatientFile'
import Patients from './Patients'
import PlanEditor from './PlanEditor'
import { Appointments, Plans } from './Tabs'
import { NutritionistProfile } from './Account'
import { Avatar } from './ui'

type NavItem = { tab: NutritionistTab; label: string; short: string; icon: LucideIcon }

const nav: NavItem[] = [
  { tab: 'patients', label: 'Mes patients', short: 'Patients', icon: Users },
  { tab: 'plans', label: 'Plans', short: 'Plans', icon: Utensils },
  { tab: 'rendez-vous', label: 'Rendez-vous', short: 'Rendez-vous', icon: Calendar },
]
const SIDEBAR_KEY = 'nutricare-nutritionist-sidebar-collapsed'

/** Espace nutritionniste : ordinateur d'abord, menu latéral de 248 px ; onglets en bas sous 768 px. */
export default function NutritionistShell() {
  const { state, dispatch } = useAppState()
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_KEY) === 'true'
    } catch {
      return false
    }
  })
  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_KEY, String(collapsed))
    } catch {
      // Le menu reste utilisable si le stockage local est indisponible.
    }
  }, [collapsed])
  if (state.ui.nutritionistScreen !== 'in') return <NutritionistAuth />

  const tab = state.ui.nutritionistTab
  const page = state.ui.nutritionistPage
  const go = (t: NutritionistTab) => {
    dispatch({ type: 'setNutritionistTab', tab: t })
    window.scrollTo({ top: 0 })
  }
  const { name, role } = state.nutritionist
  // Pages de détail (fiche, plan, invitation) : plein écran sur téléphone, action principale en bas.
  const showTabs = page === 'list'

  let content: ReactNode
  if (page === 'plan') content = <PlanEditor />
  else if (tab === 'patients') content = page === 'invite' ? <Invite /> : page === 'patient' ? <PatientFile /> : <Patients />
  else if (tab === 'plans') content = <Plans />
  else if (tab === 'rendez-vous') content = <Appointments />
  else content = <NutritionistProfile />

  return (
    <div className="min-h-dvh bg-white md:flex">
      {/* Menu latéral (ordinateur) */}
      <div className="sticky top-0 hidden h-dvh shrink-0 p-3 md:block">
        <aside className={`flex h-full flex-col rounded-3xl bg-canvas transition-[width] duration-200 ${collapsed ? 'w-[72px] p-3' : 'w-[248px] p-4 pt-6'}`}>
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-3 px-2'}`}>
            {!collapsed && <Logo size="sm" />}
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? 'Afficher le menu' : 'Masquer le menu'}
              className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted transition hover:bg-white hover:text-ink"
            >
              {collapsed ? <PanelLeftOpen size={22} strokeWidth={2} aria-hidden /> : <PanelLeftClose size={22} strokeWidth={2} aria-hidden />}
            </button>
          </div>
          <nav aria-label="Menu principal" className={`${collapsed ? 'mt-5' : 'mt-8'} flex flex-col gap-3`}>
            {nav.map(({ tab: t, label, icon: Icon }) => {
              const active = tab === t
              return (
                <button
                  key={t}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  aria-label={collapsed ? label : undefined}
                  onClick={() => go(t)}
                  className={`group relative flex h-12 items-center rounded-2xl text-left text-[17px] transition ${
                    collapsed ? 'justify-center px-0' : 'gap-3 px-4'
                  } ${
                    active ? 'bg-lemon font-bold text-ink' : 'text-muted hover:bg-white hover:text-ink'
                  }`}
                >
                  <Icon size={24} strokeWidth={2} aria-hidden />
                  {!collapsed && label}
                  {collapsed && <Tooltip label={label} />}
                </button>
              )
            })}
          </nav>
          <button
            type="button"
            onClick={() => go('profil')}
            aria-current={tab === 'profil' ? 'page' : undefined}
            aria-label={`${name || 'Ma fiche'} · ${role} · Profil`}
            className={`group relative mt-auto flex items-center rounded-2xl text-left transition ${
              collapsed ? 'justify-center p-2' : 'gap-3 p-3'
            } ${
              tab === 'profil' ? 'bg-lemon' : 'bg-white hover:ring-1 hover:ring-line'
            }`}
          >
            <Avatar name={name || '?'} size={collapsed ? 'sm' : 'md'} />
            {!collapsed && (
              <span className="min-w-0 leading-tight">
                <span className="block truncate font-title font-semibold text-ink">{name || 'Ma fiche'}</span>
                <span className="mt-0.5 block text-sm text-muted">{role}</span>
              </span>
            )}
            {collapsed && <Tooltip label="Profil" />}
          </button>
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="pt-safe px-6 md:hidden">
          <Logo size="sm" />
        </header>

        <main className={`mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-6 pt-5 md:px-8 md:pb-8 md:pt-4 ${showTabs ? 'pb-32' : 'pb-12'}`}>
          {content}
        </main>
      </div>

      {/* Barre d'onglets (téléphone) */}
      {showTabs && (
        <nav aria-label="Menu principal" className="pb-safe fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-line bg-white px-2 pt-3 md:hidden">
          {nav.map(({ tab: t, short, icon: Icon }) => (
            <TabButton key={t} active={tab === t} label={short} onClick={() => go(t)}>
              <Icon size={24} strokeWidth={2} aria-hidden />
            </TabButton>
          ))}
          <TabButton active={tab === 'profil'} label="Profil" onClick={() => go('profil')}>
            <User size={24} strokeWidth={2} aria-hidden />
          </TabButton>
        </nav>
      )}
    </div>
  )
}

function Tooltip({ label }: { label: string }) {
  return (
    <span role="tooltip" className="pointer-events-none absolute left-full z-20 ml-3 hidden whitespace-nowrap rounded-xl bg-ink px-3 py-2 text-sm font-bold text-white shadow-lg group-hover:block group-focus-visible:block">
      {label}
    </span>
  )
}

function TabButton({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={`flex min-w-0 flex-col items-center gap-1 pb-1 text-sm ${active ? 'font-bold text-ink' : 'text-muted'}`}
    >
      {children}
      <span className="max-w-full truncate">{label}</span>
    </button>
  )
}
