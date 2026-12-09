/**
 * Connexion au serveur NutriCare.
 * Le nutritionniste se connecte avec son e-mail et son mot de passe, le patient avec
 * son code d'invitation puis son PIN. Le serveur vérifie tout et ne renvoie à chacun
 * que ce qu'il a le droit de voir.
 */
import { projectId, publicAnonKey } from '../../utils/supabase/info'
import { APP_MODE } from '../appMode'

const base = `https://${projectId}.supabase.co/functions/v1/make-server-6873370d`
const KEY = `nutricare-session-${APP_MODE}-v1`
export const SESSION_EVENT = 'nutricare-session'

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(KEY)
  } catch {
    return memory
  }
}
let memory: string | null = null

export function setToken(token: string | null) {
  memory = token
  try {
    if (token) window.localStorage.setItem(KEY, token)
    else window.localStorage.removeItem(KEY)
  } catch {
    // Navigation privée : la session reste en mémoire.
  }
  window.dispatchEvent(new Event(SESSION_EVENT))
}

/** Erreur renvoyée par le serveur, avec son code HTTP (401, 404, 423…). */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data: Record<string, unknown> = {},
  ) {
    super(message)
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = getToken()
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      headers: {
        Authorization: `Bearer ${publicAnonKey}`,
        apikey: publicAnonKey,
        'Content-Type': 'application/json',
        ...(token ? { 'x-nutricare-session': token } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  } catch {
    throw new ApiError(0, 'Pas de connexion internet. Réessayez dans un instant.')
  }
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>
  if (!response.ok) {
    // Session expirée : on oublie le jeton, l'écran de connexion reviendra.
    if (response.status === 401 && path === '/store') setToken(null)
    throw new ApiError(response.status, String(data.error ?? 'Erreur du serveur'), data)
  }
  return data as T
}

export type CodeIdentity = {
  patientId: string
  name: string
  goal: string
  phone: string
  doctor: string
  hasPin: boolean
}

export type ProSignup = {
  code: string
  email: string
  password: string
  name: string
  role: string
  officePhone: string
  cabinet: string
  address: string
}

export type AccessCode = {
  code: string
  kind: 'signup' | 'reset'
  email?: string
  createdAt: string
  expiresAt: number
  usedAt?: string
  usedBy?: string
  status: 'open' | 'used' | 'expired'
}

export type ProAccountRow = {
  email: string
  name: string
  cabinet: string
  officePhone: string
  role: string
  disabled: boolean
  createdAt: string
  patients: number
  active: number
  invited: number
  ended: number
  publishedPlans: number
  meals7d: number
  patientsActive7d: number
  lastActivity: string
}

export type AdminTotals = {
  nutritionists: number
  patients: number
  active: number
  invited: number
  ended: number
  meals7d: number
  patientsActive7d: number
  openCodes: number
}

/** Déconnexion : on oublie la session ET les données de cet appareil, puis retour à la page de présentation. */
async function logout() {
  await api('/auth/logout', { body: {} }).catch(() => {})
  setToken(null)
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(`nutricare-${APP_MODE}-`) || key.startsWith(`nutricare-sync-base-${APP_MODE}-`) || key === 'nutricare-app-mode') {
        window.localStorage.removeItem(key)
      }
    }
  } catch {
    // Stockage indisponible : rien à effacer.
  }
  window.location.assign(import.meta.env.BASE_URL)
}

export const auth = {
  pro: async (email: string, password: string) =>
    setToken((await api<{ token: string }>('/auth/pro', { body: { email, password } })).token),
  signup: async (input: ProSignup) => setToken((await api<{ token: string }>('/auth/signup', { body: input })).token),
  /** Envoie un code à 6 chiffres à l'adresse du compte (si elle existe). */
  requestReset: (email: string) => api<{ sent: boolean; minutes: number }>('/auth/reset-request', { body: { email } }),
  resetPassword: async (input: { code: string; email: string; password: string }) =>
    setToken((await api<{ token: string }>('/auth/reset', { body: input })).token),
  changeProPassword: (current: string, next: string) => api('/auth/password', { body: { current, next } }),
  me: () => api<{ role: 'admin' | 'pro' | 'patient'; email?: string }>('/auth/me'),
  checkCode: (code: string) => api<CodeIdentity>('/auth/code', { body: { code } }),
  claim: async (code: string, pin: string) =>
    setToken((await api<{ token: string }>('/auth/claim', { body: { code, pin } })).token),
  patient: async (patientId: string, pin: string) =>
    setToken((await api<{ token: string }>('/auth/patient', { body: { patientId, pin } })).token),
  changePin: (pin: string, currentPin: string) => api('/auth/pin', { body: { pin, currentPin } }),
  resetPin: (patientId: string) => api('/auth/reset-pin', { body: { patientId } }),
  logout,
}

/** Espace administrateur : codes d'accès et comptes des nutritionnistes. */
export const admin = {
  list: () => api<{ totals: AdminTotals; codes: AccessCode[]; accounts: ProAccountRow[] }>('/admin/access'),
  createCode: (kind: 'signup' | 'reset', email = '') =>
    api<AccessCode>('/admin/codes', { body: { kind, email } }),
  revokeCode: (code: string) => api('/admin/codes/revoke', { body: { code } }),
  setDisabled: (email: string, disabled: boolean) => api('/admin/accounts/disabled', { body: { email, disabled } }),
}

/** Écrit tout de suite sur le serveur et dit ce qui a été refusé (sans attendre la synchronisation). */
export async function writeNow(ops: { c: string; k: string; v?: unknown }[]) {
  const res = await api<{ rejected: { c: string; k: string; error: string }[] }>('/store', { body: { ops } })
  if (res.rejected?.length) throw new ApiError(400, res.rejected[0].error)
}

/** Numéro international ; au Bénin, 10 chiffres commençant par 01 (depuis novembre 2024). Null si invalide. */
export function normPhone(phone: string): string | null {
  const digits = phone.replace(/[^\d+]/g, '')
  if (!/^\+\d{8,15}$/.test(digits)) return null
  if (digits.startsWith('+229') && !/^\+22901\d{8}$/.test(digits)) return null
  return digits
}

/** Affichage lisible : +229 01 97 12 34 56. */
export function formatPhone(phone: string) {
  const d = phone.replace(/[^\d+]/g, '')
  const m = d.match(/^\+229(01)(\d{2})(\d{2})(\d{2})(\d{2})$/)
  return m ? `+229 ${m.slice(1).join(' ')}` : phone
}

export const PHONE_HINT = 'Format : +229 01 XX XX XX XX, ou un numéro étranger avec son indicatif (+33…).'
