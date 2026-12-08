import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { denormalize, normalize, supabaseTransport, syncOnce, type Store, type SyncedData } from '../services/sync'
import { APP_MODE } from '../appMode'
import { getToken, SESSION_EVENT } from '../services/session'
import {
  demoNow,
  initialData,
  isSameDay,
  type AppData,
  type DifficultyKind,
  type EndReason,
  type MealMoment,
  type Patient,
  type Plan,
  type ConfirmedMeal,
  type Cook,
  type Filters,
  type LinkRequestReason,
  type MealOption,
  type OtherMoment,
  type WeeklyCheck,
} from './demoData'

export type View = 'welcome' | 'nutritionist' | 'patient'
/** N1 Connexion, N1b Mot de passe oublié, N2 Création du compte, puis l'espace. */
export type NutritionistScreen = 'login' | 'forgot' | 'signup' | 'in'
/** Pages d'un onglet : liste, N3 Inviter, 10 Fiche, 11 Plan. */
export type NutritionistPage = 'list' | 'invite' | 'patient' | 'plan'
export type NutritionistTab = 'patients' | 'plans' | 'rendez-vous' | 'profil'
export type PatientTab = 'accueil' | 'plan' | 'historique'
/**
 * Pages de l'onglet Accueil : 2 Accueil, 5 Options (et 5b), 6 Détail, 6b Changé, 6d Pas pris,
 * 6c Enregistré, 7 Partager, 8 Point de la semaine.
 */
export type PatientPage =
  | 'home'
  | 'options'
  | 'detail'
  | 'changed'
  | 'skipped'
  | 'saved'
  | 'share'
  | 'weekly'
  | 'profile'
  | 'pin-change'
/** Écrans d'entrée du patient (A, Ab, B, C, D/Db, E), puis l'app. */
export type PatientScreen = 'invite' | 'invite-invalid' | 'identity' | 'pin-create' | 'login' | 'request-link' | 'app'

/** Accès de cet appareil : quel patient y est connecté, et son PIN (gardé sur l'appareil). */
export type PatientAccess = {
  patientId: string | null
  /** Identité renvoyée par le serveur pour le code entré, avant la première synchronisation. */
  identity?: { code: string; name: string; goal: string; phone: string; doctor: string }
  registered: boolean
  pin: string | null
  attemptsLeft: number
  consentAt: string | null
}

/** Filtres de départ d'un patient qui n'en a pas encore. */
export const DEFAULT_FILTERS: Filters = { have: [], budget: 1000, minutes: 30 }

/** Patient connecté sur cet appareil. En démo, Awa ; dans l'app patient, personne tant que le code n'est pas entré. */
export const patientIdOf = (state: AppState) => state.access.patientId ?? (APP_MODE === 'patient' ? '' : 'awa')

export const MAX_PIN_ATTEMPTS = 3

export type AppState = AppData & {
  access: PatientAccess
  ui: {
    view: View
    nutritionistScreen: NutritionistScreen
    nutritionistPage: NutritionistPage
    nutritionistPatientId: string
    nutritionistTab: NutritionistTab
    patientTab: PatientTab
    patientScreen: PatientScreen
    /** Écran d'où vient la demande de lien (retour et motif). */
    requestFrom: PatientScreen
    patientPage: PatientPage
    selectedOptionId: string | null
    /** Dernier repas enregistré, montré sur l'écran 6c. */
    lastMealId: string | null
    /** Onglet où revenir en quittant les pages 5 et 14 (Accueil, Mon plan ou Historique). */
    pageFrom: PatientTab
    /** Mon plan : repas ouvert (liste simple de ses options), hors dîner. */
    planMoment: OtherMoment | null
  }
}

type Action =
  | { type: 'setView'; view: View }
  | { type: 'resetDemo' }
  | { type: 'publishDemoPlan' }
  | { type: 'openPatientPage'; page: PatientPage; optionId?: string; from?: PatientTab }
  | { type: 'openPlanMoment'; moment: OtherMoment | null }
  | { type: 'setSharing'; patientId: string; enabled: boolean }
  | { type: 'setReminders'; patientId: string; enabled: boolean }
  | { type: 'changePin'; pin: string }
  | { type: 'hydrate'; state: AppState }
  | { type: 'setNutritionistTab'; tab: NutritionistTab }
  | { type: 'setPatientTab'; tab: PatientTab }
  | { type: 'goPatientScreen'; screen: PatientScreen }
  | { type: 'selectPatient'; patientId: string; identity?: PatientAccess['identity']; screen?: PatientScreen }
  | { type: 'acceptIdentity' }
  | { type: 'createPin'; pin: string }
  | { type: 'pinFailed'; attemptsLeft?: number }
  | { type: 'unlock' }
  | { type: 'lock' }
  | { type: 'addLinkRequest'; patientId: string; reason: LinkRequestReason }
  | { type: 'resolveLinkRequest'; id: string }
  | { type: 'addDinnerOption'; patientId: string; option: MealOption }
  | { type: 'publishPlan'; patientId: string }
  | { type: 'recordMeal'; meal: Omit<ConfirmedMeal, 'id' | 'date' | 'shared'> }
  | { type: 'addWeeklyCheck'; check: Omit<WeeklyCheck, 'id' | 'date'> }
  | { type: 'setCook'; patientId: string; cook: Cook }
  | { type: 'addDifficulty'; patientId: string; kind: DifficultyKind; text: string; amount?: number; key?: string }
  | { type: 'addNote'; patientId: string; text: string; topics: string[] }
  | { type: 'nutritionistAuth'; screen: NutritionistScreen }
  | { type: 'nutritionistGo'; page: NutritionistPage; tab?: NutritionistTab; patientId?: string }
  | { type: 'addPatient'; patient: Patient }
  | { type: 'renewInvite'; patientId: string; code: string; requestId?: string }
  | { type: 'remindPatients'; ids: string[] }
  | { type: 'savePlanOption'; patientId: string; moment: MealMoment; option: MealOption }
  | { type: 'removePlanOption'; patientId: string; moment: MealMoment; optionId: string }
  | { type: 'setPlanGoal'; patientId: string; goal: string }
  | { type: 'saveDraft'; patientId: string }
  | { type: 'endFollowUp'; patientId: string; reason: EndReason }
  | { type: 'resumeFollowUp'; patientId: string }
  | { type: 'setNutritionistPref'; key: keyof AppState['nutritionistPrefs']; value: boolean }
  | { type: 'setNutritionistProfile'; profile: AppState['nutritionist'] }
  | { type: 'updatePatient'; patientId: string; changes: Partial<Pick<Patient, 'phone' | 'name' | 'goal'>> }
  | { type: 'deletePatient'; patientId: string }
  | { type: 'setFilters'; patientId: string; filters: Filters }
  | { type: 'applyRemote'; data: SyncedData }
  | { type: 'setAppointment'; patientId: string; datetime: string }

const uid = () => Math.random().toString(36).slice(2, 10)
const now = () => demoNow().toISOString()

const updatePlan = (state: AppState, patientId: string, fn: (p: Plan) => Plan): AppState => ({
  ...state,
  plans: state.plans.map((p) => (p.patientId === patientId ? fn({ ...p, updatedAt: now() }) : p)),
})
const updatePatient = (state: AppState, id: string, fn: (p: Patient) => Patient): AppState => ({
  ...state,
  patients: state.patients.map((p) => (p.id === id ? fn(p) : p)),
})

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'nutritionistAuth':
      return {
        ...state,
        ui: { ...state.ui, nutritionistScreen: action.screen, nutritionistTab: 'patients', nutritionistPage: 'list' },
      }
    case 'nutritionistGo':
      return {
        ...state,
        ui: {
          ...state.ui,
          nutritionistPage: action.page,
          nutritionistTab: action.tab ?? state.ui.nutritionistTab,
          nutritionistPatientId: action.patientId ?? state.ui.nutritionistPatientId,
        },
      }
    case 'addPatient': {
      const empty: Plan = {
        patientId: action.patient.id,
        published: false,
        goalText: action.patient.goal,
        updatedAt: now(),
        dinnerOptions: [],
        otherMeals: { 'petit-dejeuner': [], dejeuner: [], collation: [] },
      }
      return {
        ...state,
        patients: [...state.patients, action.patient],
        plans: [...state.plans, empty],
        settings: { ...state.settings, [action.patient.id]: { reminders: true, sharing: true, sharingChangedAt: null } },
      }
    }
    case 'renewInvite': {
      const patient = state.patients.find((p) => p.id === action.patientId)
      if (!patient || patient.status !== 'invite' || state.patients.some((p) => p.id !== action.patientId && p.inviteCode === action.code)) return state
      const next = updatePatient(state, action.patientId, (p) => ({ ...p, inviteCode: action.code }))
      return {
        ...next,
        linkRequests: next.linkRequests.map((r) => (r.id === action.requestId ? { ...r, status: 'traitee' } : r)),
      }
    }
    case 'remindPatients':
      return {
        ...state,
        patients: state.patients.map((p) => (action.ids.includes(p.id) ? { ...p, remindedAt: now() } : p)),
      }
    case 'savePlanOption':
      return updatePlan(state, action.patientId, (p) => {
        const list = (action.moment === 'diner' ? p.dinnerOptions : p.otherMeals[action.moment]) as MealOption[]
        const next = list.some((o) => o.id === action.option.id)
          ? list.map((o) => (o.id === action.option.id ? action.option : o))
          : [...list, action.option]
        return action.moment === 'diner'
          ? { ...p, published: false, dinnerOptions: next }
          : { ...p, published: false, otherMeals: { ...p.otherMeals, [action.moment]: next } }
      })
    case 'removePlanOption':
      return updatePlan(state, action.patientId, (p) =>
        action.moment === 'diner'
          ? { ...p, dinnerOptions: p.dinnerOptions.filter((o) => o.id !== action.optionId) }
          : {
              ...p,
              otherMeals: {
                ...p.otherMeals,
                [action.moment]: (p.otherMeals[action.moment] as MealOption[]).filter((o) => o.id !== action.optionId),
              },
            },
      )
    case 'setPlanGoal':
      return updatePlan(state, action.patientId, (p) => ({ ...p, published: false, goalText: action.goal }))
    case 'saveDraft':
      return updatePlan(state, action.patientId, (p) => p)
    case 'endFollowUp':
      return updatePatient(state, action.patientId, (p) => ({
        ...p,
        status: 'termine',
        endReason: action.reason,
        endedAt: now(),
      }))
    case 'resumeFollowUp':
      return updatePatient(state, action.patientId, (p) => ({
        ...p,
        status: 'actif',
        endReason: undefined,
        endedAt: undefined,
        lastActiveAt: now(),
      }))
    case 'setNutritionistPref':
      return { ...state, nutritionistPrefs: { ...state.nutritionistPrefs, [action.key]: action.value } }
    case 'setNutritionistProfile':
      return { ...state, nutritionist: action.profile }
    case 'updatePatient':
      return { ...state, patients: state.patients.map((p) => (p.id === action.patientId ? { ...p, ...action.changes } : p)) }
    case 'deletePatient': {
      // Tout ce qui concerne ce patient disparaît ; le serveur efface aussi son code PIN.
      const id = action.patientId
      const omit = <T,>(rec: Record<string, T>) => Object.fromEntries(Object.entries(rec).filter(([k]) => k !== id))
      return {
        ...state,
        patients: state.patients.filter((p) => p.id !== id),
        plans: state.plans.filter((p) => p.patientId !== id),
        confirmedMeals: state.confirmedMeals.filter((m) => m.patientId !== id),
        weeklyChecks: state.weeklyChecks.filter((w) => w.patientId !== id),
        difficulties: state.difficulties.filter((d) => d.patientId !== id),
        notes: state.notes.filter((n) => n.patientId !== id),
        linkRequests: state.linkRequests.filter((l) => l.patientId !== id),
        settings: omit(state.settings),
        cooks: omit(state.cooks),
        weeklyPoints: omit(state.weeklyPoints),
        filters: omit(state.filters),
        ui: { ...state.ui, nutritionistPage: 'list' },
      }
    }
    case 'resetDemo':
      return initialState
    case 'hydrate':
      return action.state
    case 'setView':
      // Seule la démo bascule d'un espace à l'autre ; les apps Pro et patient restent dans le leur.
      return APP_MODE === 'demo' ? { ...state, ui: { ...state.ui, view: action.view } } : state
    case 'setNutritionistTab':
      return { ...state, ui: { ...state.ui, nutritionistTab: action.tab, nutritionistPage: 'list' } }
    case 'setPatientTab':
      return {
        ...state,
        ui: { ...state.ui, patientTab: action.tab, patientPage: 'home', pageFrom: action.tab, planMoment: null },
      }
    case 'openPlanMoment':
      return { ...state, ui: { ...state.ui, patientTab: 'plan', patientPage: 'home', planMoment: action.moment } }
    case 'setSharing':
      return {
        ...state,
        settings: {
          ...state.settings,
          [action.patientId]: { ...state.settings[action.patientId], sharing: action.enabled, sharingChangedAt: now() },
        },
      }
    case 'setReminders':
      return {
        ...state,
        settings: {
          ...state.settings,
          [action.patientId]: { ...state.settings[action.patientId], reminders: action.enabled },
        },
      }
    case 'changePin':
      return { ...state, access: { ...state.access, pin: keepPin(action.pin), attemptsLeft: MAX_PIN_ATTEMPTS } }
    case 'openPatientPage':
      return {
        ...state,
        ui: {
          ...state.ui,
          patientTab: 'accueil',
          patientPage: action.page,
          selectedOptionId: action.optionId ?? state.ui.selectedOptionId,
          pageFrom: action.page === 'home' ? 'accueil' : (action.from ?? state.ui.pageFrom),
        },
      }
    case 'publishDemoPlan': {
      // Démo : ajoute l'option 1 (guidelines) en tête du plan d'Awa, puis publie.
      const option = state.prefilledDinnerOption
      return {
        ...state,
        plans: state.plans.map((p) =>
          p.patientId === 'awa'
            ? {
                ...p,
                published: true,
                updatedAt: now(),
                dinnerOptions: p.dinnerOptions.some((o) => o.id === option.id)
                  ? p.dinnerOptions
                  : [option, ...p.dinnerOptions],
              }
            : p,
        ),
      }
    }
    case 'goPatientScreen':
      return {
        ...state,
        ui: {
          ...state.ui,
          patientScreen: action.screen,
          requestFrom: action.screen === 'request-link' ? state.ui.patientScreen : state.ui.requestFrom,
        },
      }
    case 'selectPatient':
      // Code d'invitation reconnu : cet appareil devient celui de ce patient.
      return {
        ...state,
        access: {
          patientId: action.patientId,
          identity: action.identity,
          // Compte qui a déjà un PIN (nouvel appareil) : on passe directement à la reconnexion.
          registered: action.screen === 'login',
          pin: null,
          attemptsLeft: MAX_PIN_ATTEMPTS,
          consentAt: null,
        },
        ui: { ...state.ui, patientScreen: action.screen ?? 'identity' },
      }
    case 'acceptIdentity':
      return { ...state, access: { ...state.access, consentAt: now() }, ui: { ...state.ui, patientScreen: 'pin-create' } }
    case 'createPin': {
      // Le patient a rejoint NutriCare : il passe « actif » côté nutritionniste.
      const pid = patientIdOf(state)
      return {
        ...state,
        patients: state.patients.map((p) => (p.id === pid && p.status === 'invite' ? { ...p, status: 'actif', lastActiveAt: now() } : p)),
        filters: state.filters[pid] ? state.filters : { ...state.filters, [pid]: DEFAULT_FILTERS },
        settings: state.settings[pid]
          ? state.settings
          : { ...state.settings, [pid]: { reminders: true, sharing: true, sharingChangedAt: null } },
        access: { ...state.access, registered: true, pin: keepPin(action.pin), attemptsLeft: MAX_PIN_ATTEMPTS },
        ui: { ...state.ui, patientScreen: 'app', patientTab: 'accueil' },
      }
    }
    case 'pinFailed':
      return {
        ...state,
        access: { ...state.access, attemptsLeft: action.attemptsLeft ?? Math.max(0, state.access.attemptsLeft - 1) },
      }
    case 'unlock':
      return {
        ...state,
        access: { ...state.access, attemptsLeft: MAX_PIN_ATTEMPTS },
        // Retour avec le PIN : toujours sur l'accueil, pas sur la page ouverte avant la déconnexion.
        ui: { ...state.ui, patientScreen: 'app', patientTab: 'accueil', patientPage: 'home', pageFrom: 'accueil', planMoment: null },
      }
    case 'lock':
      return { ...state, ui: { ...state.ui, patientScreen: 'login' } }
    case 'addLinkRequest':
      return {
        ...state,
        linkRequests: [
          ...state.linkRequests,
          { id: uid(), patientId: action.patientId, reason: action.reason, date: now(), status: 'nouvelle' },
        ],
      }
    case 'resolveLinkRequest':
      return {
        ...state,
        linkRequests: state.linkRequests.map((r) => (r.id === action.id ? { ...r, status: 'traitee' } : r)),
      }
    case 'addDinnerOption':
      return {
        ...state,
        plans: state.plans.map((p) =>
          p.patientId === action.patientId ? { ...p, dinnerOptions: [...p.dinnerOptions, action.option] } : p,
        ),
      }
    case 'publishPlan':
      return {
        ...state,
        plans: state.plans.map((p) =>
          p.patientId === action.patientId ? { ...p, published: true, needsReview: false, updatedAt: now() } : p,
        ),
      }
    case 'recordMeal': {
      // Enregistre le repas puis ouvre 6c. Partage coupé : le nutritionniste ne le reçoit pas.
      const shared = state.settings[action.meal.patientId]?.sharing ?? true
      const meal: ConfirmedMeal = { ...action.meal, id: uid(), date: now(), shared }
      return {
        ...state,
        confirmedMeals: [...state.confirmedMeals, meal],
        ui: { ...state.ui, patientTab: 'accueil', patientPage: 'saved', lastMealId: meal.id },
      }
    }
    case 'addWeeklyCheck':
      return { ...state, weeklyChecks: [...state.weeklyChecks, { ...action.check, id: uid(), date: now() }] }
    case 'setCook':
      return { ...state, cooks: { ...state.cooks, [action.patientId]: action.cook } }
    case 'addDifficulty': {
      const today = demoNow()
      const duplicate =
        action.key && state.difficulties.some((d) => d.key === action.key && isSameDay(new Date(d.date), today))
      if (duplicate) return state
      const { type: _type, ...difficulty } = action
      return { ...state, difficulties: [...state.difficulties, { ...difficulty, id: uid(), date: now() }] }
    }
    case 'addNote':
      return {
        ...state,
        notes: [
          ...state.notes,
          { id: uid(), patientId: action.patientId, text: action.text, topics: action.topics, date: now() },
        ],
      }
    case 'setFilters':
      return { ...state, filters: { ...state.filters, [action.patientId]: action.filters } }
    case 'setAppointment': {
      const at = new Date(action.datetime)
      return updatePatient(state, action.patientId, (patient) => ({
        ...patient,
        appointmentAt: at.toISOString(),
        nextAppointment: at.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }),
        nextAppointmentTime: `${at.getHours()} h${at.getMinutes() ? ` ${String(at.getMinutes()).padStart(2, '0')}` : ''}`,
      }))
    }
    case 'applyRemote':
      // Données venues de Supabase : l'écran ouvert (ui) et le PIN de cet appareil (access) ne changent pas.
      return { ...state, ...action.data }
  }
}

/** Vraies apps : on part de zéro. Seule la démo charge des patients fictifs. */
const startingData: AppData =
  APP_MODE === 'demo'
    ? initialData
    : {
        ...initialData,
        // Fiche vide : chaque nutritionniste saisit son vrai nom, son numéro et son cabinet.
        nutritionist: { name: '', role: 'Nutritionniste', officePhone: '', cabinet: '', address: '' },
        patients: [],
        plans: [],
        confirmedMeals: [],
        settings: {},
        weeklyChecks: [],
        cooks: {},
        difficulties: [],
        weeklyPoints: {},
        notes: [],
        filters: {},
        linkRequests: [],
      }

const initialState: AppState = {
  ...startingData,
  access: {
    patientId: APP_MODE === 'patient' ? null : 'awa',
    registered: false,
    pin: null,
    attemptsLeft: MAX_PIN_ATTEMPTS,
    consentAt: null,
  },
  ui: {
    view: APP_MODE === 'patient' ? 'patient' : 'nutritionist',
    nutritionistScreen: 'login',
    nutritionistPage: 'list',
    nutritionistPatientId: 'awa',
    nutritionistTab: 'patients',
    patientTab: 'accueil',
    patientScreen: 'invite',
    requestFrom: 'invite',
    patientPage: 'home',
    selectedOptionId: null,
    lastMealId: null,
    pageFrom: 'accueil',
    planMoment: null,
  },
}

/** Le PIN n'est gardé dans l'état que pour la démo locale ; ailleurs, le serveur seul le connaît (haché). */
function keepPin(pin: string) {
  return APP_MODE === 'demo' ? pin : null
}

/** Clé du localStorage. Changer la version si la forme des données change. */
const STORAGE_KEY = APP_MODE === 'demo' ? 'nutricare-demo-v5' : `nutricare-${APP_MODE}-v2`

/** Reprend l'état enregistré dans le navigateur ; sinon, les données de départ. */
function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialState
    const saved = JSON.parse(raw) as Partial<AppState>
    const ui = { ...initialState.ui, ...saved.ui, ...(APP_MODE === 'demo' ? {} : { view: initialState.ui.view }) }
    // Arrivée par un lien d'invitation : on repart de l'écran du code, pas d'une erreur précédente.
    if (new URLSearchParams(window.location.search).has('code') && ui.patientScreen === 'invite-invalid') ui.patientScreen = 'invite'
    const access = { ...initialState.access, ...saved.access }
    // Hors démo, le PIN n'est jamais gardé sur le téléphone (efface aussi les anciennes copies).
    if (APP_MODE !== 'demo') access.pin = null
    return { ...initialState, ...saved, access, ui }
  } catch {
    return initialState
  }
}

/** Dernière version du serveur connue par cet appareil, pour savoir ce qui a changé ici. */
const BASE_KEY = `nutricare-sync-base-${APP_MODE}-v2`
function loadBase(): Store {
  try {
    return JSON.parse(window.localStorage.getItem(BASE_KEY) ?? '{}') as Store
  } catch {
    return {}
  }
}
function saveBase(base: Store) {
  try {
    window.localStorage.setItem(BASE_KEY, JSON.stringify(base))
  } catch {
    // Stockage indisponible : la base reste en mémoire.
  }
}

/**
 * Le résultat d'un passage a été calculé à partir de l'état du début du passage.
 * Ce qui a changé ici depuis (« latest » différent de « sentStore ») est gardé.
 */
function mergeLatest(latest: Store, sentStore: Store, merged: Store): Store {
  const out: Store = {}
  for (const c of new Set([...Object.keys(latest), ...Object.keys(merged)])) {
    const l = latest[c] ?? {}
    const m = merged[c] ?? {}
    const sent = sentStore[c] ?? {}
    const result: Record<string, unknown> = {}
    for (const k of new Set([...Object.keys(l), ...Object.keys(m)])) {
      const changedSince = JSON.stringify(l[k]) !== JSON.stringify(sent[k])
      const v = changedSince ? l[k] : m[k]
      if (v !== undefined) result[k] = v
    }
    out[c] = result
  }
  return out
}

type Ctx = { state: AppState; dispatch: React.Dispatch<Action> }
const AppStateContext = createContext<Ctx | null>(null)

/** Un seul état partagé par les deux espaces : une action dans l'un se voit dans l'autre. */
export default function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Stockage indisponible (navigation privée) : la démo continue en mémoire.
    }
  }, [state])

  // Synchronisation avec Supabase, la source de vérité. Voir src/services/sync.ts.
  const stateRef = useRef(state)
  stateRef.current = state
  const baseRef = useRef<Store>(loadBase())
  const running = useRef(false)
  const again = useRef(false)

  const runSync = useRef(async () => {
    if (running.current) {
      again.current = true
      return
    }
    // La démo reste sur l'appareil : ses données fictives n'atteignent jamais le serveur.
    // Sans session, rien n'est lu ni envoyé : le serveur refuserait.
    if (APP_MODE === 'demo' || !getToken()) return
    running.current = true
    try {
      do {
        again.current = false
        const sent = normalize(stateRef.current)
        const result = await syncOnce(sent, baseRef.current, supabaseTransport)
        baseRef.current = result.base
        saveBase(result.base)
        // On refusionne avec l'état le plus récent : une action faite pendant l'aller-retour n'est pas perdue.
        const latest = normalize(stateRef.current)
        const data = denormalize(mergeLatest(latest, sent, result.merged), stateRef.current)
        if (JSON.stringify(normalize(data)) !== JSON.stringify(latest)) dispatch({ type: 'applyRemote', data })
      } while (again.current)
    } catch {
      // Hors ligne ou serveur indisponible : la démo continue en local, le prochain passage réessaie.
    } finally {
      running.current = false
    }
  })

  // Envoi peu après chaque modification des données (pas de l'écran ouvert).
  const dataKey = JSON.stringify(normalize(state))
  useEffect(() => {
    const timeout = window.setTimeout(() => void runSync.current(), 400)
    return () => window.clearTimeout(timeout)
  }, [dataKey])

  // Lecture au démarrage puis toutes les 10 secondes : le stockage KV ne diffuse pas les changements.
  useEffect(() => {
    void runSync.current()
    const interval = window.setInterval(() => void runSync.current(), 10_000)
    const onFocus = () => void runSync.current()
    // Nouvelle session (connexion, autre patient) : l'appareil reprend ce que le serveur lui montre.
    const onSession = () => {
      baseRef.current = {}
      saveBase({})
      if (!getToken()) return requireLogin()
      void runSync.current()
    }
    // Session absente ou expirée dans les apps Pro et patient : retour à l'écran de connexion.
    const requireLogin = () => {
      if (APP_MODE === 'pro') dispatch({ type: 'nutritionistAuth', screen: 'login' })
      if (APP_MODE === 'patient' && stateRef.current.access.patientId) dispatch({ type: 'lock' })
    }
    if (!getToken()) {
      const { ui } = stateRef.current
      if ((APP_MODE === 'pro' && ui.nutritionistScreen === 'in') || (APP_MODE === 'patient' && ui.patientScreen === 'app')) requireLogin()
    }
    window.addEventListener('focus', onFocus)
    window.addEventListener(SESSION_EVENT, onSession)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener(SESSION_EVENT, onSession)
    }
  }, [])

  // Un autre onglet a changé la démo : on reprend son état.
  useEffect(() => {
    // Seulement en démo : les apps Pro et patient se tiennent à jour par Supabase.
    if (APP_MODE !== 'demo') return
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) dispatch({ type: 'hydrate', state: loadState() })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState() {
  const ctx = useContext(AppStateContext)
  if (!ctx) throw new Error('useAppState doit être utilisé dans AppStateProvider')
  return ctx
}
