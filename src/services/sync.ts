/**
 * Synchronisation par enregistrement avec Supabase.
 *
 * Supabase est la source de vérité. Chaque appareil garde une copie locale et la
 * dernière version connue du serveur (la « base »). À chaque passage :
 *   1. on lit le serveur ;
 *   2. on fusionne enregistrement par enregistrement : ce qui a changé ici depuis la
 *      base est gardé, le reste vient du serveur ;
 *   3. on envoie uniquement les enregistrements modifiés ici.
 * Deux appareils qui modifient des enregistrements différents ne s'effacent donc plus.
 */
import { projectId, publicAnonKey } from '../../utils/supabase/info'
import type { AppData } from '../state/demoData'

/** Collections synchronisées et la façon de reconnaître chaque enregistrement. */
export const COLLECTIONS = {
  patients: { kind: 'list', key: 'id' },
  plans: { kind: 'list', key: 'patientId' },
  confirmedMeals: { kind: 'list', key: 'id' },
  weeklyChecks: { kind: 'list', key: 'id' },
  difficulties: { kind: 'list', key: 'id' },
  notes: { kind: 'list', key: 'id' },
  linkRequests: { kind: 'list', key: 'id' },
  settings: { kind: 'record' },
  cooks: { kind: 'record' },
  weeklyPoints: { kind: 'record' },
  filters: { kind: 'record' },
  nutritionist: { kind: 'single' },
  nutritionistPrefs: { kind: 'single' },
} as const

export type CollectionName = keyof typeof COLLECTIONS
export type SyncedData = Pick<AppData, CollectionName>
/** Forme à plat : collection → clé → enregistrement. */
export type Store = Record<string, Record<string, unknown>>
export type Op = { c: string; k: string; v?: unknown }

const SINGLE_KEY = 'main'
const names = Object.keys(COLLECTIONS) as CollectionName[]

export function normalize(data: SyncedData): Store {
  const store: Store = {}
  for (const name of names) {
    const spec = COLLECTIONS[name]
    const value = data[name] as unknown
    const out: Record<string, unknown> = {}
    if (spec.kind === 'list') {
      for (const item of (value as Record<string, unknown>[]) ?? []) out[String(item[spec.key])] = item
    } else if (spec.kind === 'record') {
      Object.assign(out, (value as Record<string, unknown>) ?? {})
    } else if (value !== undefined) {
      out[SINGLE_KEY] = value
    }
    store[name] = out
  }
  return store
}

const sortValue = (v: unknown) => {
  const r = v as Record<string, unknown>
  return String(r?.date ?? r?.updatedAt ?? r?.followedSince ?? '')
}

/** Reconstruit les données de l'app. L'ordre local est gardé, les nouveaux arrivent à la suite. */
export function denormalize(store: Store, previous: SyncedData): SyncedData {
  const out = {} as Record<CollectionName, unknown>
  for (const name of names) {
    const spec = COLLECTIONS[name]
    const map = store[name] ?? {}
    if (spec.kind === 'list') {
      const before = (previous[name] as Record<string, unknown>[]) ?? []
      const seen = new Set<string>()
      const list: unknown[] = []
      for (const item of before) {
        const k = String(item[spec.key])
        if (k in map) {
          list.push(map[k])
          seen.add(k)
        }
      }
      const added = Object.keys(map)
        .filter((k) => !seen.has(k))
        .sort((a, b) => sortValue(map[a]).localeCompare(sortValue(map[b])) || a.localeCompare(b))
      for (const k of added) list.push(map[k])
      out[name] = list
    } else if (spec.kind === 'record') {
      out[name] = { ...map }
    } else {
      out[name] = SINGLE_KEY in map ? map[SINGLE_KEY] : previous[name]
    }
  }
  return out as SyncedData
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Fusion à trois versions, enregistrement par enregistrement.
 * local = cet appareil, base = dernière version serveur connue, server = version serveur actuelle.
 */
export function merge(local: Store, base: Store, server: Store): Store {
  const out: Store = {}
  for (const name of names) {
    const l = local[name] ?? {}
    const b = base[name] ?? {}
    const s = server[name] ?? {}
    const result: Record<string, unknown> = {}
    for (const k of new Set([...Object.keys(l), ...Object.keys(b), ...Object.keys(s)])) {
      const changedHere = !same(l[k], b[k])
      const value = changedHere ? l[k] : s[k]
      if (value !== undefined) result[k] = value
    }
    out[name] = result
  }
  return out
}

/** Ce qu'il faut envoyer pour que le serveur rejoigne « target ». */
export function diff(target: Store, server: Store): Op[] {
  const ops: Op[] = []
  for (const name of names) {
    const t = target[name] ?? {}
    const s = server[name] ?? {}
    for (const k of new Set([...Object.keys(t), ...Object.keys(s)])) {
      if (same(t[k], s[k])) continue
      ops.push(k in t ? { c: name, k, v: t[k] } : { c: name, k })
    }
  }
  return ops
}

export function applyOps(store: Store, ops: Op[]): Store {
  const out: Store = Object.fromEntries(Object.entries(store).map(([c, m]) => [c, { ...m }]))
  for (const op of ops) {
    out[op.c] ??= {}
    if (op.v === undefined) delete out[op.c][op.k]
    else out[op.c][op.k] = op.v
  }
  return out
}

export const isEmpty = (store: Store) => Object.values(store).every((m) => Object.keys(m).length === 0)

/* ---------- Accès au serveur ---------- */

const endpoint = `https://${projectId}.supabase.co/functions/v1/make-server-6873370d/store`
const headers = {
  Authorization: `Bearer ${publicAnonKey}`,
  apikey: publicAnonKey,
  'Content-Type': 'application/json',
}

export type Rejected = { c: string; k: string; error: string }
export type Transport = {
  read: () => Promise<Store>
  /** Renvoie les opérations refusées par le serveur. */
  write: (ops: Op[]) => Promise<Rejected[]>
}

export const supabaseTransport: Transport = {
  async read() {
    const response = await fetch(endpoint, { headers })
    if (!response.ok) throw new Error(`Lecture impossible (${response.status})`)
    return ((await response.json()) as { store: Store }).store
  },
  async write(ops) {
    // Envoi par paquets pour rester sous la taille maximale d'une requête.
    const rejected: Rejected[] = []
    for (let i = 0; i < ops.length; i += 100) {
      const response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ ops: ops.slice(i, i + 100) }) })
      if (!response.ok) throw new Error(`Écriture impossible (${response.status})`)
      rejected.push(...(((await response.json()) as { rejected?: Rejected[] }).rejected ?? []))
    }
    return rejected
  },
}

/**
 * Un passage complet : lire, fusionner, écrire.
 * Renvoie les données fusionnées et la nouvelle base.
 */
export async function syncOnce(
  local: Store,
  base: Store,
  transport: Transport,
): Promise<{ merged: Store; base: Store; rejected: Rejected[] }> {
  const server = await transport.read()
  // Appareil jamais synchronisé : ses données locales sont la démo de départ, pas des modifications.
  // Il prend le serveur tel quel, ou le remplit si le serveur est vide.
  let merged = isEmpty(base) ? (isEmpty(server) ? local : server) : merge(local, base, server)
  const ops = diff(merged, server)
  const rejected = ops.length ? await transport.write(ops) : []
  if (rejected.length) {
    // Un enregistrement refusé reprend la version du serveur.
    const refused = new Set(rejected.map((r) => `${r.c}\u0000${r.k}`))
    const revert: Op[] = rejected.map((r) => ({ c: r.c, k: r.k, v: server[r.c]?.[r.k] }))
    merged = applyOps(merged, revert)
    return { merged, base: applyOps(server, ops.filter((op) => !refused.has(`${op.c}\u0000${op.k}`))), rejected }
  }
  return { merged, base: applyOps(server, ops), rejected }
}
