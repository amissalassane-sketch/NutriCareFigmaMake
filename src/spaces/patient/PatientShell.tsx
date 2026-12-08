import {
  Calendar,
  ChartColumn,
  Check,
  ChevronRight,
  Clock,
  House,
  Phone,
  Share2,
  User,
  Utensils,
  type LucideIcon,
} from 'lucide-react'
import Logo from '../../components/Logo'
import Badge, { type BadgeVariant } from '../../components/ui/Badge'
import Card from '../../components/ui/Card'
import SecondaryButton from '../../components/ui/SecondaryButton'
import { patientIdOf, useAppState, type PatientTab } from '../../state/AppStateProvider'
import PatientEntry from './entry/PatientEntry'
import MealOptions from './meals/MealOptions'
import { MealChanged, MealSaved, MealSkipped, OptionDetail } from './meals/MealFlow'
import SharePlan from './follow/SharePlan'
import WeeklyCheck from './follow/WeeklyCheck'
import MyPlan, { PlanMomentOptions } from './plan/MyPlan'
import History from './history/History'
import Profile, { ChangePin } from './profile/Profile'
import { dinnerImage, findPlanOption, todayFixedMeals, todaysMeal } from '../../state/demoData'
import InstallCard from './InstallCard'

const nav: { tab: PatientTab; label: string; icon: LucideIcon }[] = [
  { tab: 'accueil', label: 'Accueil', icon: House },
  { tab: 'plan', label: 'Mon plan', icon: Utensils },
  { tab: 'historique', label: 'Historique', icon: Clock },
]

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`

/** Rond profil : ouvre 14 · Profil et réglages. */
function ProfileButton() {
  const { state, dispatch } = useAppState()
  return (
    <button
      type="button"
      aria-label="Mon profil"
      onClick={() => {
        dispatch({ type: 'openPatientPage', page: 'profile', from: state.ui.patientTab })
        window.scrollTo({ top: 0 })
      }}
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-ink transition hover:bg-lemon-soft"
    >
      <User size={24} strokeWidth={2} aria-hidden />
    </button>
  )
}

/** 2b · Plan en préparation : le plan d'Awa n'est pas encore publié. */
function PlanPreparing() {
  const { state } = useAppState()
  const patient = state.patients.find((p) => p.id === patientIdOf(state))!
  const doctor = state.nutritionist.name
  const waiting: { icon: LucideIcon; text: string }[] = [
    { icon: Check, text: 'Votre compte est prêt' },
    { icon: Clock, text: `Plan en préparation par ${doctor}` },
    { icon: Calendar, text: `Prochain rendez-vous : ${patient.nextAppointment}` },
  ]
  return (
    <div className="mt-5 flex flex-1 flex-col">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-5">
        <section className="rounded-[32px] bg-lemon p-6">
          <span className="flex size-16 items-center justify-center rounded-full bg-white text-pine">
            <Clock size={32} strokeWidth={2} aria-hidden />
          </span>
          <h2 className="mt-5 text-[30px] text-ink">Votre plan arrive</h2>
          <p className="mt-3 text-[17px] text-ink/80">
            {doctor} prépare vos repas et vos options. Vous recevrez un message WhatsApp dès qu'il est prêt.
          </p>
        </section>
        <Card className="!p-5 lg:!p-6">
          <h2 className="font-sans text-[16px] font-bold text-muted">En attendant</h2>
          <ul className="mt-3 flex flex-col gap-3">
            {waiting.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-4 text-[17px] text-ink">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lemon-soft text-pine">
                  <Icon size={20} strokeWidth={2} aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="mt-auto pt-8 lg:mt-8 lg:max-w-[360px]">
        <SecondaryButton
          icon={Phone}
          label="Appeler le cabinet"
          className="text-ink"
          onClick={() => (window.location.href = `tel:${state.nutritionist.officePhone}`)}
          disabled={!state.nutritionist.officePhone}
        />
      </div>
    </div>
  )
}

type MealRow = { label: string; title: string; image: string; status: BadgeVariant }

/** 2 · Accueil : dîner de ce soir, repas du jour, raccourcis. */
function Home() {
  const { state, dispatch } = useAppState()
  const patientId = patientIdOf(state)
  const plan = state.plans.find((p) => p.patientId === patientId)!
  const count = plan.dinnerOptions.length
  const dinner = todaysMeal(state.confirmedMeals, patientId)
  const dinnerOption = dinner && findPlanOption(plan, 'diner', dinner.optionId)
  const openPage = (page: 'share' | 'weekly') => {
    dispatch({ type: 'openPatientPage', page })
    window.scrollTo({ top: 0 })
  }

  const meals: MealRow[] = [
    // Matin et midi : ce qu'Awa a enregistré aujourd'hui, sinon le repas prévu, à faire.
    ...todayFixedMeals.map((m) => {
      const meal = todaysMeal(state.confirmedMeals, patientId, m.moment)
      const option = meal && findPlanOption(plan, m.moment, meal.optionId)
      return {
        label: m.label,
        title: meal?.optionTitle ?? m.title,
        image: option?.image ?? m.image,
        status: meal?.status ?? ('a-faire' as const),
      }
    }),
    {
      label: 'Dîner',
      title: dinner?.optionTitle ?? 'À choisir',
      image: dinnerOption?.image ?? dinnerImage,
      status: dinner?.status ?? 'a-faire',
    },
  ]

  return (
    <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-5">
      <button
        type="button"
        onClick={() => dispatch({ type: 'openPatientPage', page: 'options' })}
        className="relative flex min-h-[224px] overflow-hidden rounded-[32px] bg-lemon p-6 text-left lg:min-h-[320px] lg:p-8"
        aria-label={`Mon dîner de ce soir, ${count} options prévues par ${state.nutritionist.name}`}
      >
        <span className="relative z-10 flex max-w-[55%] flex-col">
          <span className="font-title text-[32px] font-semibold leading-[1.1] text-ink lg:text-[40px]">
            Mon dîner de ce soir
          </span>
          <span className="mt-3 text-[15px] text-ink/80 lg:text-[17px]">
            {count} option{count > 1 ? 's' : ''} prévue{count > 1 ? 's' : ''} par {state.nutritionist.name}.
          </span>
          <span className="mt-auto flex size-[52px] items-center justify-center rounded-full bg-ink text-lemon">
            <ChevronRight size={24} strokeWidth={2} aria-hidden />
          </span>
        </span>
        <img
          src={img('option-1-plat.jpg')}
          alt=""
          className="absolute -right-6 top-1/2 size-[170px] -translate-y-1/2 rounded-full object-cover min-[400px]:size-[190px] lg:right-6 lg:size-[260px]"
        />
      </button>

      <div className="flex flex-col">
        <h2 className="font-sans text-[17px] font-bold text-muted">Aujourd'hui</h2>
        <ul className="mt-3 flex flex-col gap-3">
          {meals.map((m) => (
            <li key={m.label} className="flex items-center gap-4 rounded-3xl bg-white p-4">
              <img src={m.image} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] text-muted">{m.label}</p>
                <p className="truncate text-[18px] font-bold text-ink">{m.title}</p>
              </div>
              <Badge variant={m.status} />
            </li>
          ))}
        </ul>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <SecondaryButton icon={Share2} label="Partager" onClick={() => openPage('share')} />
          <SecondaryButton icon={ChartColumn} label="Mon point" onClick={() => openPage('weekly')} />
        </div>
      </div>
    </div>
  )
}

/** Espace patient : entrée (A à E), puis l'app. Téléphone d'abord ; barre du haut dès 1024 px. */
export default function PatientShell() {
  const { state, dispatch } = useAppState()
  const screen = state.ui.patientScreen
  const tab = state.ui.patientTab
  const go = (t: PatientTab) => dispatch({ type: 'setPatientTab', tab: t })
  const patient = state.patients.find((p) => p.id === patientIdOf(state))
  const plan = state.plans.find((p) => p.patientId === patient?.id)
  const published = !!plan?.published
  const firstName = patient?.name.split(' ')[0] ?? ''
  // Pages 5 à 8 et 14 : plein écran, sans barre du bas. Les pages des repas demandent un plan publié.
  const page = state.ui.patientPage
  const accountPage = page === 'profile' || page === 'pin-change'
  const subPage = tab === 'accueil' && page !== 'home' && (published || accountPage) ? page : null
  const planMoment = published && tab === 'plan' ? state.ui.planMoment : null
  const showBottomNav = !subPage && !planMoment

  // Patient introuvable (suivi supprimé, autre appareil) : retour au code d'invitation.
  if (!patient || !plan) return <PatientEntry screen={screen === 'app' ? 'invite' : screen} />
  if (screen !== 'app') return <PatientEntry screen={screen} />

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      {/* Barre du haut (ordinateur) */}
      <header className="sticky top-0 z-10 hidden border-b border-line bg-canvas/95 backdrop-blur lg:block">
        <div className="mx-auto flex h-20 max-w-[1264px] items-center gap-6 px-8">
          <Logo />
          <nav aria-label="Menu principal" className="mx-auto flex items-center gap-2">
            {nav.map(({ tab: t, label, icon: Icon }) => {
                const active = tab === t
                return (
                  <button
                    key={t}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => go(t)}
                    className={`flex h-12 items-center gap-2 rounded-2xl px-4 text-[17px] transition ${
                      active ? 'bg-lemon font-bold text-ink' : 'text-muted hover:bg-white hover:text-ink'
                    }`}
                  >
                    <Icon size={24} strokeWidth={2} aria-hidden />
                    {label}
                  </button>
                )
              })}
          </nav>
          <ProfileButton />
        </div>
      </header>

      <main
        className={`pt-safe mx-auto flex w-full max-w-[1264px] flex-1 flex-col px-6 lg:px-8 lg:pb-12 lg:pt-10 ${showBottomNav ? 'pb-32' : 'pb-safe'}`}
      >
        {subPage === 'options' && <MealOptions />}
        {subPage === 'detail' && <OptionDetail />}
        {subPage === 'changed' && <MealChanged />}
        {subPage === 'skipped' && <MealSkipped />}
        {subPage === 'saved' && <MealSaved />}
        {subPage === 'share' && <SharePlan />}
        {subPage === 'weekly' && <WeeklyCheck />}
        {subPage === 'profile' && <Profile />}
        {subPage === 'pin-change' && <ChangePin />}
        {planMoment && <PlanMomentOptions moment={planMoment} />}
        {!subPage && !planMoment && (
          <>
            {tab === 'accueil' && (
              <div className="mb-4 flex items-center justify-between gap-4 lg:hidden">
                <Logo />
                <ProfileButton />
              </div>
            )}

            <h1 className="text-[34px] text-ink lg:text-[40px]">
              {tab === 'accueil' ? `Bonjour ${firstName}` : nav.find((n) => n.tab === tab)?.label}
            </h1>
            {tab === 'accueil' && <InstallCard />}

            {tab === 'historique' ? (
              <History />
            ) : !published ? (
              // Accueil et Mon plan : 2b tant que le plan n'est pas publié.
              <PlanPreparing />
            ) : tab === 'accueil' ? (
              <>
                <p className="mt-2 text-[16px] text-muted">
                  Objectif : {patient.goal.toLowerCase()} · suivie par {state.nutritionist.name}
                </p>
                <Home />
              </>
            ) : (
              <MyPlan />
            )}
          </>
        )}
      </main>

      {/* Barre de navigation du bas (téléphone) */}
      {showBottomNav && (
        <nav
          aria-label="Menu principal"
          className="pb-safe fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-line bg-white px-2 pt-3 lg:hidden"
        >
          {nav.map(({ tab: t, label, icon: Icon }) => {
            const active = tab === t
            return (
              <button
                key={t}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => go(t)}
                className={`flex min-w-0 flex-col items-center gap-1 pb-1 text-[15px] ${active ? 'font-bold text-ink' : 'text-muted'}`}
              >
                <Icon size={24} strokeWidth={2} aria-hidden />
                <span className="max-w-full truncate">{label}</span>
              </button>
            )
          })}
        </nav>
      )}
    </div>
  )
}
