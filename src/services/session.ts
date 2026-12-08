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

export const auth = {
  pro: async (email: string, password: string) =>
    setToken((await api<{ token: string }>('/auth/pro', { body: { email, password } })).token),
  checkCode: (code: string) => api<CodeIdentity>('/auth/code', { body: { code } }),
  claim: async (code: string, pin: string) =>
    setToken((await api<{ token: string }>('/auth/claim', { body: { code, pin } })).token),
  patient: async (patientId: string, pin: string) =>
    setToken((await api<{ token: string }>('/auth/patient', { body: { patientId, pin } })).token),
  changePin: (pin: string, currentPin: string) => api('/auth/pin', { body: { pin, currentPin } }),
  resetPin: (patientId: string) => api('/auth/reset-pin', { body: { patientId } }),
  logout: async () => {
    await api('/auth/logout', { body: {} }).catch(() => {})
    setToken(null)
  },
}
