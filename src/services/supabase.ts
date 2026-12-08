import { projectId, publicAnonKey } from '../../utils/supabase/info'
import { fullPrice, type ConfirmedMeal, type MealMoment, type MealReason } from '../state/demoData'
import type { AppState } from '../state/AppStateProvider'

export const NUTRITIONIST_ID = 'tokpo'

export type NutritionistRecord = { id: string; name: string; title: string; email: string }
export type PatientRecord = {
  id: string
  nutritionist_id: string
  display_name: string
  invite_code: string
  pin: string | null
  status: 'invited' | 'active'
}
export type PlanMealRecord = {
  id: string
  patient_id: string
  moment: 'petit_dejeuner' | 'dejeuner' | 'diner'
  name: string
  portions: { item: string; measure: string }[]
  budget_fcfa: number
  prep_minutes: number
  ingredients: string[]
  published: boolean
}
export type MealLogRecord = {
  id: string
  patient_id: string
  plan_meal_id: string
  date: string
  status: 'suivi' | 'change' | 'saute'
  reason: MealReason | null
  note: string
  created_at: string
}
export type NoteRecord = {
  id: string
  patient_id: string
  author: 'patient' | 'nutritionist'
  text: string
  created_at: string
}
export type AppointmentRecord = { id: string; patient_id: string; datetime: string; place: string }

export type SharedData = {
  nutritionists: NutritionistRecord[]
  patients: PatientRecord[]
  plan_meals: PlanMealRecord[]
  meal_logs: MealLogRecord[]
  notes: NoteRecord[]
  appointments: AppointmentRecord[]
}

const endpoint = `https://${projectId}.supabase.co/functions/v1/make-server-6873370d/data`
const headers = {
  Authorization: `Bearer ${publicAnonKey}`,
  apikey: publicAnonKey,
  'Content-Type': 'application/json',
}

const momentToRecord = (moment: MealMoment): PlanMealRecord['moment'] | null =>
  moment === 'petit-dejeuner' ? 'petit_dejeuner' : moment === 'dejeuner' || moment === 'diner' ? moment : null

export function toSharedData(state: AppState): SharedData {
  const planMeals: PlanMealRecord[] = []
  for (const plan of state.plans) {
    const groups = [
      ['petit-dejeuner', plan.otherMeals['petit-dejeuner']],
      ['dejeuner', plan.otherMeals.dejeuner],
      ['diner', plan.dinnerOptions],
    ] as const
    for (const [moment, options] of groups) {
      for (const option of options) {
        const meal = 'ingredients' in option ? option : { ...option, ingredients: [], minutes: 0 }
        planMeals.push({
          id: option.id,
          patient_id: plan.patientId,
          moment: momentToRecord(moment)!,
          name: option.title,
          portions: option.portions.map((portion) => ({ item: portion.food, measure: portion.amount })),
          budget_fcfa: 'ingredients' in meal ? fullPrice(meal) : 0,
          prep_minutes: 'minutes' in meal ? meal.minutes : 0,
          ingredients: 'ingredients' in meal ? meal.ingredients.map((ingredient) => ingredient.label) : [],
          published: plan.published,
        })
      }
    }
  }

  return {
    nutritionists: [{ id: NUTRITIONIST_ID, name: state.nutritionist.name, title: state.nutritionist.role, email: 'dr.tokpo@cabinet.bj' }],
    patients: state.patients.map((patient) => ({
      id: patient.id,
      nutritionist_id: NUTRITIONIST_ID,
      display_name: patient.name,
      invite_code: patient.inviteCode,
      pin: patient.id === 'awa' ? state.access.pin : null,
      status: patient.status === 'invite' ? 'invited' : 'active',
    })),
    plan_meals: planMeals,
    meal_logs: state.confirmedMeals.map((meal) => ({
      id: meal.id,
      patient_id: meal.patientId,
      plan_meal_id: meal.optionId,
      date: meal.date.slice(0, 10),
      status: meal.status,
      reason: meal.status === 'suivi' ? null : (meal.reason ?? 'autre'),
      note: meal.changeNote ?? '',
      created_at: meal.date,
    })),
    notes: state.notes.map((note) => ({
      id: note.id,
      patient_id: note.patientId,
      author: 'nutritionist',
      text: note.text,
      created_at: note.date,
    })),
    appointments: state.patients.map((patient) => ({
      id: `appointment-${patient.id}`,
      patient_id: patient.id,
      datetime: patient.appointmentAt,
      place: 'Cabinet Dr Tokpo',
    })),
  }
}

export async function syncSharedData(state: AppState) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ nutritionist_id: NUTRITIONIST_ID, data: toSharedData(state) }),
  })
  if (!response.ok) throw new Error(`Synchronisation impossible (${response.status})`)
}

export async function fetchSharedData(): Promise<SharedData> {
  const response = await fetch(`${endpoint}?nutritionist_id=${encodeURIComponent(NUTRITIONIST_ID)}`, { headers })
  if (!response.ok) throw new Error(`Lecture impossible (${response.status})`)
  return response.json()
}

export function mergeRemoteMealLogs(state: AppState, records: MealLogRecord[]): ConfirmedMeal[] {
  const current = new Map(state.confirmedMeals.map((meal) => [meal.id, meal]))
  const planMeal = (id: string) =>
    state.plans
      .flatMap((plan) => [
        ...plan.otherMeals['petit-dejeuner'].map((option) => ({ option, moment: 'petit-dejeuner' as const })),
        ...plan.otherMeals.dejeuner.map((option) => ({ option, moment: 'dejeuner' as const })),
        ...plan.dinnerOptions.map((option) => ({ option, moment: 'diner' as const })),
      ])
      .find(({ option }) => option.id === id)

  for (const record of records) {
    if (current.has(record.id)) continue
    const linked = planMeal(record.plan_meal_id)
    if (!linked) continue
    current.set(record.id, {
      id: record.id,
      patientId: record.patient_id,
      date: record.created_at,
      moment: linked.moment,
      optionId: record.plan_meal_id,
      optionTitle: linked.option.title,
      status: record.status,
      reason: record.reason ?? undefined,
      changeNote: record.note || undefined,
      toBuy: 0,
      missing: [],
      shared: true,
    })
  }
  return [...current.values()]
}
