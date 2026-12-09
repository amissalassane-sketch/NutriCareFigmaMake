import { patientAppLink } from '../appMode'
// Calculs du suivi, lus par l'espace nutritionniste. Tout vient de l'état partagé : rien n'est inventé.
import type { AppState } from './AppStateProvider'
import {
  demoNow,
  findPlanOption,
  isSameDay,
  sharedMeals,
  weeklyFeelings,
  weekStart,
  type ConfirmedMeal,
  type Patient,
  type Plan,
} from './demoData'

const DAY = 86_400_000

export const getPatient = (state: AppState, id: string) => state.patients.find((p) => p.id === id)
export const getPlan = (state: AppState, id: string) => state.plans.find((p) => p.patientId === id)

/** Repas visibles par le nutritionniste (partagés), du plus récent au plus ancien. */
export const visibleMeals = (state: AppState, patientId: string) =>
  [...sharedMeals(state.confirmedMeals, patientId)].sort((a, b) => b.date.localeCompare(a.date))

export const thisWeekMeals = (state: AppState, patientId: string) => {
  const start = weekStart(demoNow())
  return visibleMeals(state, patientId).filter((m) => new Date(m.date) >= start)
}

const planMoments = (state: AppState, patientId: string) => {
  const plan = getPlan(state, patientId)
  if (!plan) return []
  return (['petit-dejeuner', 'dejeuner', 'diner'] as const).filter((moment) =>
    moment === 'diner' ? plan.dinnerOptions.length > 0 : plan.otherMeals[moment].length > 0,
  )
}

/** Repas appliqués : (suivis + changés) / (moments du plan × jours écoulés). */
export const weekPercent = (state: AppState, patientId: string) => {
  const meals = thisWeekMeals(state, patientId)
  const moments = planMoments(state, patientId)
  if (moments.length === 0) return null
  const days = ((demoNow().getDay() + 6) % 7) + 1
  const applied = meals.filter((m) => moments.includes(m.moment as (typeof moments)[number]) && m.status !== 'saute').length
  return Math.min(100, Math.round((applied / (moments.length * days)) * 100))
}

/** Dernière activité : dernier repas enregistré ou dernière connexion connue. */
export const lastActivity = (state: AppState, patient: Patient) => {
  const dates = state.confirmedMeals.filter((m) => m.patientId === patient.id).map((m) => m.date)
  if (patient.lastActiveAt) dates.push(patient.lastActiveAt)
  return dates.sort().at(-1) ?? null
}

export const daysInactive = (state: AppState, patient: Patient) => {
  const last = lastActivity(state, patient)
  if (!last) return null
  const a = new Date(last)
  a.setHours(0, 0, 0, 0)
  const b = demoNow()
  b.setHours(0, 0, 0, 0)
  return Math.round((b.getTime() - a.getTime()) / DAY)
}

/** Patients suivis sans activité depuis 5 jours ou plus. */
export const inactivePatients = (state: AppState) =>
  state.patients.filter((p) => p.status === 'actif' && (daysInactive(state, p) ?? 0) >= 5)

/** Repas appliqués cette semaine selon les moments réellement présents dans chaque plan. */
export const confirmedThisWeek = (state: AppState) => {
  const days = ((demoNow().getDay() + 6) % 7) + 1
  const active = state.patients.filter((p) => p.status === 'actif')
  const done = active.reduce((n, p) => {
    const moments = planMoments(state, p.id)
    return n + thisWeekMeals(state, p.id).filter((m) => moments.includes(m.moment as (typeof moments)[number]) && m.status !== 'saute').length
  }, 0)
  const expected = active.reduce((n, p) => n + planMoments(state, p.id).length * days, 0)
  return { done, expected }
}

export type DifficultyCount = { key: string; label: string; count: number; icon: 'wallet' | 'pot' | 'users' | 'basket' | 'other' }

const categories: Record<string, Omit<DifficultyCount, 'count' | 'key'>> = {
  budget: { label: 'Budget souvent limité', icon: 'wallet' },
  temps: { label: 'Pas le temps de cuisiner', icon: 'pot' },
  repas_familial: { label: 'Repas familial difficile', icon: 'users' },
  ingredient_manquant: { label: 'Ingrédient manquant', icon: 'basket' },
  envie: { label: "Manque d'envie", icon: 'other' },
  autre: { label: 'Autre difficulté', icon: 'other' },
}

/** Bilan sur une période : repas suivis, changés, sautés, et raisons données (toutes, triées). */
export const periodSummary = (state: AppState, patientId: string, days: number) => {
  const since = demoNow().getTime() - days * DAY
  const meals = visibleMeals(state, patientId).filter((m) => new Date(m.date).getTime() >= since)
  const count = (s: ConfirmedMeal['status']) => meals.filter((m) => m.status === s).length
  const reasons = new Map<string, DifficultyCount>()
  meals
    .filter((m) => m.status !== 'suivi' && m.reason)
    .forEach((m) => {
      const cat = categories[m.reason!] ?? categories.autre
      reasons.set(m.reason!, { key: m.reason!, ...cat, count: (reasons.get(m.reason!)?.count ?? 0) + 1 })
    })
  const total = meals.length
  return {
    total,
    suivi: count('suivi'),
    change: count('change'),
    saute: count('saute'),
    percent: total ? Math.round((count('suivi') / total) * 100) : null,
    reasons: [...reasons.values()].sort((a, b) => b.count - a.count),
    activeDays: new Set(meals.map((m) => new Date(m.date).toDateString())).size,
  }
}

/** Difficulté récurrente : même reason au moins 3 fois sur les 7 derniers jours. */
export const difficultyCounts = (state: AppState, patientId?: string): DifficultyCount[] => {
  const since = demoNow().getTime() - 7 * DAY
  const recent = (iso: string) => new Date(iso).getTime() >= since
  const mine = (id: string) => !patientId || id === patientId
  const counts = new Map<string, DifficultyCount>()
  const add = (key: string) => {
    const cat = categories[key] ?? categories.autre
    const prev = counts.get(key)
    counts.set(key, { key, ...cat, count: (prev?.count ?? 0) + 1 })
  }
  state.confirmedMeals
    .filter((m) => mine(m.patientId) && m.shared && recent(m.date) && m.status !== 'suivi' && m.reason)
    .forEach((m) => add(m.reason!))
  return [...counts.values()].filter((item) => item.count >= 3).sort((a, b) => b.count - a.count)
}

/** Mot court pour la difficulté la plus citée (carte de l'écran 9). */
export const shortDifficulty = (d?: DifficultyCount) =>
  !d ? 'Aucune' : ({ budget: 'Budget', temps: 'Temps', repas_familial: 'Famille', ingredient_manquant: 'Aliments' } as Record<string, string>)[d.key] ?? d.label

/** Les 7 derniers jours, Auj. en dernier : le dîner du jour, sinon le dernier repas. */
export const lastSevenDays = (state: AppState, patientId: string) => {
  const meals = visibleMeals(state, patientId)
  return Array.from({ length: 7 }, (_, i) => {
    const date = demoNow()
    date.setDate(date.getDate() - (6 - i))
    const day = meals.filter((m) => isSameDay(new Date(m.date), date))
    const meal = day.find((m) => m.moment === 'diner') ?? day[0]
    const label = i === 6 ? 'Auj.' : date.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')
    return { label: label[0].toUpperCase() + label.slice(1), meal }
  })
}

export const habitTotals = (state: AppState, patientId: string) => {
  const since = demoNow().getTime() - 7 * DAY
  const meals = visibleMeals(state, patientId).filter((m) => new Date(m.date).getTime() >= since)
  const count = (s: ConfirmedMeal['status']) => meals.filter((m) => m.status === s).length
  const freq = new Map<string, number>()
  meals.filter((m) => m.status !== 'saute').forEach((m) => freq.set(m.optionTitle, (freq.get(m.optionTitle) ?? 0) + 1))
  const top = [...freq.entries()].sort((a, b) => b[1] - a[1])[0]
  return { suivi: count('suivi'), change: count('change'), saute: count('saute'), mostFrequent: top?.[0] ?? null }
}

/** Ressenti et poids du dernier point de la semaine, avec le poids précédent. */
export const latestCheck = (state: AppState, patientId: string) => {
  const checks = state.weeklyChecks.filter((c) => c.patientId === patientId).sort((a, b) => a.date.localeCompare(b.date))
  const last = checks.at(-1)
  const weights = checks.map((c) => c.weight).filter((w): w is number => w !== null)
  return {
    feeling: last ? weeklyFeelings[last.feeling] : null,
    weights: weights.slice(-2),
  }
}

export const weightText = (weights: number[]) =>
  weights.length === 0 ? 'Pas encore déclaré' : weights.map((w) => `${w.toString().replace('.', ',')} kg`).join(' puis ')

export const mealImage = (state: AppState, meal: ConfirmedMeal) => {
  const plan = getPlan(state, meal.patientId)
  return plan ? findPlanOption(plan, meal.moment, meal.optionId)?.image : undefined
}

export type PlanStatus = 'Publié' | 'Brouillon'
export const planStatus = (plan: Plan): PlanStatus => (plan.published ? 'Publié' : 'Brouillon')

export const waLink = (phone: string, text: string) => `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
/** Lien vers l'app patient, code déjà rempli (sans https://, ajouté au moment de copier). */
export const inviteLink = (code: string) => patientAppLink(code)

/** Code d'invitation de 6 caractères : 3 lettres puis 3 chiffres. */
export const newInviteCode = () => {
  const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ'
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)]
  return `${pick(letters)}${pick(letters)}${pick(letters)}${Math.floor(100 + Math.random() * 900)}`
}

export const newUniqueInviteCode = (used: string[]) => {
  let code = newInviteCode()
  while (used.includes(code)) code = newInviteCode()
  return code
}

export const firstName = (name: string) => name.split(' ')[0]
export const timeLabel = (iso: string) => {
  const d = new Date(iso)
  return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`
}
export const longDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
