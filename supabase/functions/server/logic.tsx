// Règles du serveur NutriCare, sans dépendance à Deno ni à Supabase : testables seules.
// index.tsx les branche sur le stockage KV et sur les routes HTTP.

export type Kv = {
  get: (key: string) => Promise<any>;
  set: (key: string, value: any) => Promise<void>;
  del: (key: string) => Promise<void>;
  mset: (keys: string[], values: any[]) => Promise<void>;
  mdel: (keys: string[]) => Promise<void>;
  getByPrefix: (prefix: string) => Promise<any[]>;
};

export type Session =
  | { role: "pro"; nutritionistId: string; exp: number }
  | { role: "patient"; patientId: string; exp: number };

type Op = { c: string; k: string; v?: unknown };
type Row = { c: string; k: string; v: any };
export type Store = Record<string, Record<string, any>>;

export const COLLECTIONS = [
  "patients", "plans", "confirmedMeals", "weeklyChecks", "difficulties", "notes", "linkRequests",
  "settings", "cooks", "weeklyPoints", "filters", "nutritionist", "nutritionistPrefs",
] as const;
const ALL = new Set<string>(COLLECTIONS);

/** Collections où chaque enregistrement porte un patientId. */
const BY_PATIENT_FIELD = new Set(["confirmedMeals", "weeklyChecks", "difficulties", "notes", "linkRequests"]);
/** Collections dont la clé est l'id du patient. */
const BY_PATIENT_KEY = new Set(["patients", "plans", "settings", "cooks", "weeklyPoints", "filters"]);
/** Ce qu'un patient a le droit d'écrire, et seulement pour lui-même. */
const PATIENT_WRITES = new Set(["confirmedMeals", "weeklyChecks", "difficulties", "linkRequests", "settings", "cooks", "filters"]);

const STATUSES = new Set(["suivi", "change", "saute"]);
const REASONS = new Set(["budget", "temps", "ingredient_manquant", "repas_familial", "envie", "autre"]);

const DATA = "nc2:";
const SESSION = "ncsess:";
const PIN = "ncauth:pin:";
const PRO = "ncauth:pro:";
const RATE = "ncrate:";
const SESSION_DAYS = 30;
export const MAX_PIN_ATTEMPTS = 3;

/**
 * Limites contre les essais au hasard (codes d'invitation, mot de passe).
 * Seuls les échecs comptent, sur une fenêtre de 15 minutes.
 */
export const RATE_WINDOW_MS = 15 * 60_000;
export const MAX_CODE_FAILS_PER_IP = 10;
export const MAX_PRO_FAILS_PER_IP = 10;
export const MAX_PRO_FAILS_PER_EMAIL = 5;

/** Compte du cabinet, lu dans les secrets du serveur (jamais écrit dans le code public). */
export type ProAccount = { email: string; password: string; nutritionistId: string };

/* ---------- Outils ---------- */

const hex = (bytes: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

export function randomToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

export async function hashSecret(secret: string, salt: string) {
  // PBKDF2 : lent exprès, pour qu'un PIN volé dans la base ne se devine pas en un instant.
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100_000 },
    key,
    256,
  );
  return hex(bits);
}

function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const validPin = (pin: unknown): pin is string => typeof pin === "string" && /^\d{4}$/.test(pin);
const normCode = (code: unknown) => (typeof code === "string" ? code.toUpperCase().replace(/[^A-Z0-9]/g, "") : "");
const maskPhone = (phone: string) => phone.replace(/\d(?=(?:\D*\d){2})/g, "•");

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}

/* ---------- Le service ---------- */

export function createService(kv: Kv, now: () => number = Date.now, proAccount?: ProAccount) {
  async function readAll(): Promise<Store> {
    const rows = (await kv.getByPrefix(DATA)) as Row[];
    const store: Store = {};
    for (const name of COLLECTIONS) store[name] = {};
    for (const row of rows) if (row && ALL.has(row.c)) store[row.c][row.k] = row.v;
    return store;
  }

  async function newSession(data: { role: "pro"; nutritionistId: string } | { role: "patient"; patientId: string }) {
    const token = randomToken();
    const session = { ...data, exp: now() + SESSION_DAYS * 86_400_000 } as Session;
    await kv.set(SESSION + token, session);
    return token;
  }

  async function session(token: string | undefined | null): Promise<Session> {
    if (!token || !/^[0-9a-f]{64}$/.test(token)) throw new HttpError(401, "Connexion requise");
    const s = (await kv.get(SESSION + token)) as Session | null;
    if (!s || s.exp < now()) {
      if (s) await kv.del(SESSION + token);
      throw new HttpError(401, "Session expirée");
    }
    return s;
  }

  /* Compteurs d'échecs : ncrate:<type>:<clé> = { count, start } */
  async function rateKey(bucket: string, key: string) {
    // La clé (IP, e-mail) est hachée : pas d'adresse en clair dans la base.
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${bucket}:${key}`));
    return `${RATE}${bucket}:${hex(digest).slice(0, 32)}`;
  }

  async function checkRate(bucket: string, key: string | undefined, max: number) {
    if (!key) return;
    const rec = await kv.get(await rateKey(bucket, key));
    if (rec && now() - rec.start < RATE_WINDOW_MS && rec.count >= max) {
      const wait = Math.ceil((rec.start + RATE_WINDOW_MS - now()) / 60_000);
      throw new HttpError(429, `Trop d'essais. Réessayez dans ${wait} minute${wait > 1 ? "s" : ""}.`, { retryInMinutes: wait });
    }
  }

  async function countFail(bucket: string, key: string | undefined) {
    if (!key) return;
    const k = await rateKey(bucket, key);
    const rec = await kv.get(k);
    const fresh = !rec || now() - rec.start >= RATE_WINDOW_MS;
    await kv.set(k, fresh ? { count: 1, start: now() } : { ...rec, count: rec.count + 1 });
  }

  async function clearFails(bucket: string, key: string | undefined) {
    if (key) await kv.del(await rateKey(bucket, key));
  }

  async function findPatientByCode(code: string) {
    const rows = (await kv.getByPrefix(`${DATA}patients:`)) as Row[];
    return rows.map((r) => r.v).find((p) => p?.inviteCode === code && p.status !== "termine");
  }

  async function setPatientActive(patientId: string) {
    const row = (await kv.get(`${DATA}patients:${patientId}`)) as Row | null;
    if (!row) return;
    if (row.v.status === "invite") row.v = { ...row.v, status: "actif" };
    row.v = { ...row.v, lastActiveAt: new Date(now()).toISOString() };
    await kv.set(`${DATA}patients:${patientId}`, row);
  }

  /** Ce qu'une session a le droit de voir. Le PIN n'est jamais dans ces données. */
  function scope(store: Store, s: Session): Store {
    if (s.role === "pro") return store;
    const own = s.patientId;
    const out: Store = {};
    for (const name of COLLECTIONS) {
      const map = store[name] ?? {};
      if (BY_PATIENT_KEY.has(name)) out[name] = own in map ? { [own]: map[own] } : {};
      else if (BY_PATIENT_FIELD.has(name)) {
        out[name] = Object.fromEntries(Object.entries(map).filter(([, v]) => v?.patientId === own));
      } else if (name === "nutritionist") out[name] = map;
      else out[name] = {};
    }
    // Le patient voit son propre code d'invitation, pas besoin de plus.
    return out;
  }

  return {
    async loginPro(email: unknown, password: unknown, ip?: string) {
      const mail = typeof email === "string" ? email.trim().toLowerCase() : "";
      if (!mail || typeof password !== "string") throw new HttpError(400, "E-mail et mot de passe requis");
      await checkRate("pro-ip", ip, MAX_PRO_FAILS_PER_IP);
      await checkRate("pro-mail", mail, MAX_PRO_FAILS_PER_EMAIL);
      let account = await kv.get(PRO + mail);
      // Le compte du cabinet est créé à la première connexion, à partir des secrets du serveur.
      // Si les secrets changent (nouveau mot de passe), le compte suit.
      if (proAccount && mail === proAccount.email.trim().toLowerCase()) {
        const current = account && sameText(await hashSecret(proAccount.password, account.salt), account.hash);
        if (!current) {
          const salt = randomToken();
          account = { nutritionistId: proAccount.nutritionistId, salt, hash: await hashSecret(proAccount.password, salt) };
          await kv.set(PRO + mail, account);
        }
      }
      if (!account || !sameText(await hashSecret(password, account.salt), account.hash)) {
        await countFail("pro-ip", ip);
        await countFail("pro-mail", mail);
        throw new HttpError(401, "E-mail ou mot de passe incorrect");
      }
      await clearFails("pro-mail", mail);
      return { token: await newSession({ role: "pro", nutritionistId: account.nutritionistId }) };
    },

    /** Écran « C'est bien vous ? » : juste de quoi se reconnaître, téléphone masqué. */
    async checkCode(code: unknown, ip?: string) {
      await checkRate("code-ip", ip, MAX_CODE_FAILS_PER_IP);
      const patient = await findPatientByCode(normCode(code));
      if (!patient) {
        await countFail("code-ip", ip);
        throw new HttpError(404, "Ce code n'existe pas ou a expiré");
      }
      const pin = await kv.get(PIN + patient.id);
      const doctor = ((await kv.get(`${DATA}nutritionist:main`)) as Row | null)?.v?.name ?? "votre nutritionniste";
      return {
        patientId: patient.id,
        name: patient.name,
        goal: patient.goal,
        phone: maskPhone(String(patient.phone ?? "")),
        doctor,
        hasPin: !!pin,
      };
    },

    /** Première connexion : le code d'invitation et un nouveau PIN. */
    async claim(code: unknown, pin: unknown, ip?: string) {
      if (!validPin(pin)) throw new HttpError(400, "Le PIN doit contenir 4 chiffres");
      await checkRate("code-ip", ip, MAX_CODE_FAILS_PER_IP);
      const patient = await findPatientByCode(normCode(code));
      if (!patient) {
        await countFail("code-ip", ip);
        throw new HttpError(404, "Ce code n'existe pas ou a expiré");
      }
      if (await kv.get(PIN + patient.id)) throw new HttpError(409, "Ce compte a déjà un PIN");
      const salt = randomToken();
      await kv.set(PIN + patient.id, { salt, hash: await hashSecret(pin, salt), attempts: 0 });
      await setPatientActive(patient.id);
      return { token: await newSession({ role: "patient", patientId: patient.id }), patientId: patient.id };
    },

    /** Reconnexion avec le PIN, 3 essais. Au-delà, seul le nutritionniste débloque. */
    async loginPatient(patientId: unknown, pin: unknown) {
      if (typeof patientId !== "string" || !validPin(pin)) throw new HttpError(400, "PIN invalide");
      const record = await kv.get(PIN + patientId);
      if (!record) throw new HttpError(404, "Aucun PIN pour ce compte");
      if (record.attempts >= MAX_PIN_ATTEMPTS) throw new HttpError(423, "Code bloqué", { attemptsLeft: 0 });
      if (!sameText(await hashSecret(pin, record.salt), record.hash)) {
        const attempts = record.attempts + 1;
        await kv.set(PIN + patientId, { ...record, attempts });
        throw new HttpError(attempts >= MAX_PIN_ATTEMPTS ? 423 : 401, "Code incorrect", {
          attemptsLeft: Math.max(0, MAX_PIN_ATTEMPTS - attempts),
        });
      }
      if (record.attempts) await kv.set(PIN + patientId, { ...record, attempts: 0 });
      await setPatientActive(patientId);
      return { token: await newSession({ role: "patient", patientId }) };
    },

    /** Changer de PIN demande l'ancien : il n'est gardé nulle part ailleurs que haché ici. */
    async changePin(token: string | null | undefined, pin: unknown, currentPin: unknown) {
      const s = await session(token);
      if (s.role !== "patient") throw new HttpError(403, "Réservé au patient");
      if (!validPin(pin)) throw new HttpError(400, "Le PIN doit contenir 4 chiffres");
      if (!validPin(currentPin)) throw new HttpError(400, "Code actuel requis");
      const record = await kv.get(PIN + s.patientId);
      if (!record) throw new HttpError(404, "Aucun PIN pour ce compte");
      if (record.attempts >= MAX_PIN_ATTEMPTS) throw new HttpError(423, "Code bloqué", { attemptsLeft: 0 });
      if (!sameText(await hashSecret(currentPin, record.salt), record.hash)) {
        const attempts = record.attempts + 1;
        await kv.set(PIN + s.patientId, { ...record, attempts });
        throw new HttpError(attempts >= MAX_PIN_ATTEMPTS ? 423 : 401, "Code actuel incorrect", {
          attemptsLeft: Math.max(0, MAX_PIN_ATTEMPTS - attempts),
          wrongCurrent: true,
        });
      }
      if (pin === currentPin) throw new HttpError(400, "C'est votre code actuel. Choisissez-en un autre.");
      const salt = randomToken();
      await kv.set(PIN + s.patientId, { salt, hash: await hashSecret(pin, salt), attempts: 0 });
      return { success: true };
    },

    /** Le nutritionniste efface le PIN : le patient en choisit un nouveau avec son code d'invitation. */
    async resetPin(token: string | null | undefined, patientId: unknown) {
      const s = await session(token);
      if (s.role !== "pro") throw new HttpError(403, "Réservé au nutritionniste");
      if (typeof patientId !== "string") throw new HttpError(400, "Patient requis");
      await kv.del(PIN + patientId);
      return { success: true };
    },

    async logout(token: string | null | undefined) {
      if (token && /^[0-9a-f]{64}$/.test(token)) await kv.del(SESSION + token);
      return { success: true };
    },

    async read(token: string | null | undefined) {
      const s = await session(token);
      return { store: scope(await readAll(), s) };
    },

    /** Applique les opérations autorisées et renvoie celles qui sont refusées. */
    async write(token: string | null | undefined, ops: unknown) {
      const s = await session(token);
      if (!Array.isArray(ops) || ops.length > 100) throw new HttpError(400, "Liste d'opérations invalide");
      const rejected: { c: string; k: string; error: string }[] = [];
      const accepted: Op[] = [];
      let codes: Map<string, string> | null = null;
      for (const op of ops as Op[]) {
        const refuse = (error: string) => rejected.push({ c: String(op?.c), k: String(op?.k), error });
        if (!op || !ALL.has(op.c) || typeof op.k !== "string" || !op.k || op.k.length > 120 || op.k.includes(":")) {
          refuse("Opération invalide");
          continue;
        }
        if (op.v !== undefined && JSON.stringify(op.v).length > 50_000) {
          refuse("Enregistrement trop lourd");
          continue;
        }
        if (s.role === "patient") {
          // Un patient n'écrit que ses propres repas, points, difficultés, demandes et réglages.
          if (!PATIENT_WRITES.has(op.c)) {
            refuse("Non autorisé");
            continue;
          }
          if (BY_PATIENT_KEY.has(op.c) && op.k !== s.patientId) {
            refuse("Non autorisé");
            continue;
          }
          if (BY_PATIENT_FIELD.has(op.c)) {
            const existing = (await kv.get(`${DATA}${op.c}:${op.k}`)) as Row | null;
            const ownsNew = op.v === undefined || (op.v as { patientId?: string }).patientId === s.patientId;
            const ownsOld = !existing || existing.v?.patientId === s.patientId;
            if (!ownsNew || !ownsOld) {
              refuse("Non autorisé");
              continue;
            }
          }
        }
        if (op.c === "confirmedMeals" && op.v !== undefined) {
          const meal = op.v as { status?: string; reason?: string | null };
          if (!STATUSES.has(meal.status ?? "")) {
            refuse("status invalide");
            continue;
          }
          if (meal.reason !== undefined && meal.reason !== null && !REASONS.has(meal.reason)) {
            refuse("reason invalide");
            continue;
          }
        }
        if (op.c === "patients" && op.v !== undefined) {
          const code = (op.v as { inviteCode?: string }).inviteCode;
          if (typeof code !== "string" || code.length !== 6) {
            refuse("Le code d'invitation doit contenir 6 caractères");
            continue;
          }
          if (!codes) {
            const rows = (await kv.getByPrefix(`${DATA}patients:`)) as Row[];
            codes = new Map(rows.map((row) => [row.k, row.v?.inviteCode ?? ""]));
          }
          if ([...codes].some(([k, other]) => k !== op.k && other === code)) {
            refuse("Ce code d'invitation est déjà utilisé");
            continue;
          }
          codes.set(op.k, code);
        }
        accepted.push(op);
      }
      const upserts = accepted.filter((op) => op.v !== undefined);
      const deletes = accepted.filter((op) => op.v === undefined);
      if (upserts.length) {
        await kv.mset(
          upserts.map((op) => `${DATA}${op.c}:${op.k}`),
          upserts.map((op) => ({ c: op.c, k: op.k, v: op.v })),
        );
      }
      if (deletes.length) await kv.mdel(deletes.map((op) => `${DATA}${op.c}:${op.k}`));
      // Patient supprimé par le nutritionniste : son PIN part avec lui.
      const removedPatients = deletes.filter((op) => op.c === "patients").map((op) => PIN + op.k);
      if (removedPatients.length) await kv.mdel(removedPatients);
      return { success: true, rejected };
    },
  };
}
