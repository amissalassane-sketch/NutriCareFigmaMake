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
  | { role: "pro"; nutritionistId: string; email?: string; exp: number; v?: string }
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
/** Collections propres à chaque nutritionniste : l'app les voit sous la clé « main ». */
const BY_NUTRITIONIST = new Set(["nutritionist", "nutritionistPrefs"]);
/** Ce qu'un patient a le droit d'écrire, et seulement pour lui-même. */
const PATIENT_WRITES = new Set(["confirmedMeals", "weeklyChecks", "difficulties", "linkRequests", "settings", "cooks", "filters"]);

const STATUSES = new Set(["suivi", "change", "saute"]);
const REASONS = new Set(["budget", "temps", "ingredient_manquant", "repas_familial", "envie", "autre"]);

const DATA = "nc2:";
const SESSION = "ncsess:";
const PIN = "ncauth:pin:";
const PRO = "ncauth:pro:";
const ACCESS = "ncauth:access:";
const RATE = "ncrate:";
const MAIL_RESET = "ncauth:mailreset:";
const MAIN = "main";
const SESSION_DAYS = 30;
export const MAX_PIN_ATTEMPTS = 3;
export const ACCESS_CODE_DAYS = 7;
export const MIN_PASSWORD = 10;
/** Code reçu par e-mail pour changer de mot de passe : 6 chiffres, 15 minutes, 5 essais. */
export const MAIL_CODE_MINUTES = 15;
export const MAX_MAIL_CODE_ATTEMPTS = 5;
export const MAX_RESET_MAILS_PER_EMAIL = 3;

/** Envoi d'un e-mail (branché sur le SMTP dans index.tsx, remplacé par un faux dans les tests). */
export type SendMail = (mail: { to: string; subject: string; text: string; html: string }) => Promise<void>;

/**
 * Limites contre les essais au hasard (codes d'invitation, codes d'accès, mot de passe).
 * Seuls les échecs comptent, sur une fenêtre de 15 minutes.
 */
export const RATE_WINDOW_MS = 15 * 60_000;
export const MAX_CODE_FAILS_PER_IP = 10;
export const MAX_PRO_FAILS_PER_IP = 10;
export const MAX_PRO_FAILS_PER_EMAIL = 5;

/** Compte administrateur, lu dans les secrets du serveur (jamais écrit dans le code public). */
export type ProAccount = { email: string; password: string; nutritionistId: string };

/** Fiche publique d'un nutritionniste : ce que ses patients voient. */
const PROFILE_FIELDS = ["name", "role", "officePhone", "cabinet", "address"] as const;

/* ---------- Outils ---------- */

const hex = (bytes: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

export function randomToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

/** Code d'accès lisible à voix haute : sans 0/O, 1/I/L. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function randomAccessCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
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
const normEmail = (email: unknown) => (typeof email === "string" ? email.trim().toLowerCase() : "");
export const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 120;

/**
 * Numéro au format international. Au Bénin, depuis le 30 novembre 2024, tous les numéros
 * ont 10 chiffres et commencent par 01 : +229 01 XX XX XX XX.
 */
export function normPhone(phone: unknown): string | null {
  if (typeof phone !== "string") return null;
  const digits = phone.replace(/[^\d+]/g, "");
  if (!/^\+\d{8,15}$/.test(digits)) return null;
  if (digits.startsWith("+229") && !/^\+22901\d{8}$/.test(digits)) return null;
  return digits;
}

const cleanText = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}

/* ---------- Le service ---------- */

export function createService(
  kv: Kv,
  now: () => number = Date.now,
  adminAccount?: ProAccount,
  options: { sendMail?: SendMail; appUrl?: string } = {},
) {
  const adminEmail = adminAccount ? normEmail(adminAccount.email) : "";
  const adminId = adminAccount?.nutritionistId ?? "";
  const isAdmin = (s: Session) => s.role === "pro" && !!adminId && s.nutritionistId === adminId;

  /**
   * Empreinte des secrets administrateur. Changer l'e-mail ou le mot de passe dans les secrets
   * la change : toutes les sessions administrateur ouvertes avant cessent aussitôt de fonctionner.
   */
  let adminVersionCache: Promise<string> | null = null;
  const adminVersion = () =>
    (adminVersionCache ??= crypto.subtle
      .digest("SHA-256", new TextEncoder().encode(`${adminEmail}\n${adminAccount?.password ?? ""}`))
      .then((d) => hex(d).slice(0, 24)));

  async function readAll(): Promise<Store> {
    const rows = (await kv.getByPrefix(DATA)) as Row[];
    const store: Store = {};
    for (const name of COLLECTIONS) store[name] = {};
    for (const row of rows) if (row && ALL.has(row.c)) store[row.c][row.k] = row.v;
    return store;
  }

  /** Nutritionniste d'un patient. Les fiches d'avant les comptes multiples sont à l'administrateur. */
  const ownerOf = (patient: any) => patient?.nutritionistId || adminId;

  async function newSession(data: { role: "pro"; nutritionistId: string; email: string } | { role: "patient"; patientId: string }) {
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
    // Session administrateur ouverte avec d'anciens identifiants : refusée.
    if (isAdmin(s) && (s as { v?: string }).v !== (await adminVersion())) {
      await kv.del(SESSION + token);
      throw new HttpError(401, "Session expirée");
    }
    return s;
  }

  async function proSession(token: string | null | undefined) {
    const s = await session(token);
    if (s.role !== "pro") throw new HttpError(403, "Réservé aux nutritionnistes");
    return s;
  }

  async function adminSession(token: string | null | undefined) {
    const s = await proSession(token);
    if (!isAdmin(s)) throw new HttpError(403, "Réservé à l'administrateur NutriCare");
    return s;
  }

  /** Ferme toutes les sessions d'un nutritionniste (compte désactivé, mot de passe changé). */
  async function closeSessions(nutritionistId: string, except?: string) {
    // Les jetons de chaque nutritionniste sont listés à part (ncsess:by:<id>).
    const list = ((await kv.get(`${SESSION}by:${nutritionistId}`)) as string[] | null) ?? [];
    const keep = list.filter((t) => t === except);
    const drop = list.filter((t) => t !== except);
    if (drop.length) await kv.mdel(drop.map((t) => SESSION + t));
    await kv.set(`${SESSION}by:${nutritionistId}`, keep);
  }

  async function proSessionFor(account: any, email: string) {
    const token = randomToken();
    const session: Session = {
      role: "pro",
      nutritionistId: account.nutritionistId,
      email,
      exp: now() + SESSION_DAYS * 86_400_000,
      ...(account.nutritionistId === adminId ? { v: await adminVersion() } : {}),
    };
    await kv.set(SESSION + token, session);
    const key = `${SESSION}by:${account.nutritionistId}`;
    const list = ((await kv.get(key)) as string[] | null) ?? [];
    // On garde les 20 dernières sessions connues (plusieurs appareils).
    await kv.set(key, [...list, token].slice(-20));
    return token;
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

  /** Fiche publique d'un nutritionniste (ce que voient ses patients). */
  async function publicProfile(nutritionistId: string) {
    const row = (await kv.get(`${DATA}nutritionist:${nutritionistId}`)) as Row | null;
    const v = row?.v ?? {};
    return Object.fromEntries(PROFILE_FIELDS.map((f) => [f, v[f] ?? ""]));
  }

  /** Le compte administrateur est créé à sa première connexion, à partir des secrets. */
  async function ensureAdmin() {
    if (!adminAccount) return;
    const account = await kv.get(PRO + adminEmail);
    const current = account && sameText(await hashSecret(adminAccount.password, account.salt), account.hash);
    if (current && (account.role !== "admin" || account.email !== adminEmail)) {
      await kv.set(PRO + adminEmail, { ...account, role: "admin", email: adminEmail, disabled: false });
    }
    if (!current) {
      const salt = randomToken();
      await kv.set(PRO + adminEmail, {
        ...(account ?? { createdAt: new Date(now()).toISOString() }),
        nutritionistId: adminId,
        email: adminEmail,
        role: "admin",
        disabled: false,
        salt,
        hash: await hashSecret(adminAccount.password, salt),
      });
    }
  }

  /** Ce qu'une session a le droit de voir. Le PIN et les comptes ne sont jamais dans ces données. */
  async function scope(store: Store, s: Session): Promise<Store> {
    const out: Store = {};
    if (s.role === "pro") {
      const own = new Set(
        Object.entries(store.patients ?? {}).filter(([, p]) => ownerOf(p) === s.nutritionistId).map(([k]) => k),
      );
      for (const name of COLLECTIONS) {
        const map = store[name] ?? {};
        if (BY_PATIENT_KEY.has(name)) out[name] = Object.fromEntries(Object.entries(map).filter(([k]) => own.has(k)));
        else if (BY_PATIENT_FIELD.has(name)) {
          // Repas enregistrés pendant que le patient avait coupé le partage : jamais envoyés au nutritionniste.
          out[name] = Object.fromEntries(
            Object.entries(map).filter(([, v]) => own.has(v?.patientId) && !(name === "confirmedMeals" && v?.shared === false)),
          );
        } else if (BY_NUTRITIONIST.has(name)) out[name] = s.nutritionistId in map ? { [MAIN]: map[s.nutritionistId] } : {};
        else out[name] = {};
      }
      if (out.nutritionist[MAIN]) out.nutritionist[MAIN] = { ...out.nutritionist[MAIN], email: s.email ?? "" };
      return out;
    }
    const own = s.patientId;
    const patient = store.patients?.[own];
    for (const name of COLLECTIONS) {
      const map = store[name] ?? {};
      if (BY_PATIENT_KEY.has(name)) out[name] = own in map ? { [own]: map[own] } : {};
      else if (BY_PATIENT_FIELD.has(name)) {
        out[name] = Object.fromEntries(Object.entries(map).filter(([, v]) => v?.patientId === own));
      } else out[name] = {};
    }
    // Le patient voit la fiche publique de SON nutritionniste, rien des autres.
    if (patient) out.nutritionist = { [MAIN]: await publicProfile(ownerOf(patient)) };
    // Les notes du nutritionniste restent privées.
    out.notes = {};
    return out;
  }

  /* ---------- Codes d'accès (créés par l'administrateur) ---------- */

  async function readAccess(code: string) {
    return (await kv.get(ACCESS + code)) as
      | { code: string; kind: "signup" | "reset"; email?: string; createdAt: string; expiresAt: number; usedAt?: string; usedBy?: string }
      | null;
  }

  async function useAccess(rawCode: unknown, kind: "signup" | "reset", ip?: string) {
    await checkRate("access-ip", ip, MAX_CODE_FAILS_PER_IP);
    const code = normCode(rawCode);
    const rec = code ? await readAccess(code) : null;
    if (!rec || rec.kind !== kind || rec.usedAt || rec.expiresAt < now()) {
      await countFail("access-ip", ip);
      throw new HttpError(404, "Ce code d'accès n'existe pas, a déjà servi ou a expiré");
    }
    return { code, rec };
  }

  function validPassword(password: unknown): asserts password is string {
    if (typeof password !== "string" || password.length < MIN_PASSWORD || password.length > 200) {
      throw new HttpError(400, `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères`);
    }
  }

  function cleanProfile(input: any) {
    const name = cleanText(input?.name, 80);
    const role = cleanText(input?.role, 60) || "Nutritionniste";
    const cabinet = cleanText(input?.cabinet, 100);
    const address = cleanText(input?.address, 160);
    const officePhone = input?.officePhone ? normPhone(input.officePhone) : "";
    if (name.length < 2) throw new HttpError(400, "Indiquez votre nom (2 caractères au moins)");
    if (officePhone === null) {
      throw new HttpError(400, "Numéro WhatsApp invalide. Format attendu : +229 01 XX XX XX XX, ou un numéro international avec son indicatif.");
    }
    return { name, role, officePhone: officePhone ?? "", cabinet, address };
  }

  return {
    /* ----- Nutritionnistes ----- */

    async loginPro(email: unknown, password: unknown, ip?: string) {
      const mail = normEmail(email);
      if (!mail || typeof password !== "string" || !password) throw new HttpError(400, "E-mail et mot de passe requis");
      await checkRate("pro-ip", ip, MAX_PRO_FAILS_PER_IP);
      await checkRate("pro-mail", mail, MAX_PRO_FAILS_PER_EMAIL);
      if (mail === adminEmail) await ensureAdmin();
      let account = await kv.get(PRO + mail);
      // Ancien e-mail administrateur (remplacé dans les secrets) : ce compte n'existe plus.
      if (account && adminId && account.nutritionistId === adminId && mail !== adminEmail) {
        await kv.del(PRO + mail);
        account = null;
      }
      if (!account || !sameText(await hashSecret(password, account.salt), account.hash)) {
        await countFail("pro-ip", ip);
        await countFail("pro-mail", mail);
        throw new HttpError(401, "E-mail ou mot de passe incorrect");
      }
      if (account.disabled) throw new HttpError(403, "Ce compte est désactivé. Contactez l'équipe NutriCare.");
      await clearFails("pro-mail", mail);
      return { token: await proSessionFor(account, mail) };
    },

    /** Inscription d'un nutritionniste : seulement avec un code d'accès donné par l'administrateur. */
    async signupPro(input: any, ip?: string) {
      const mail = normEmail(input?.email);
      if (!validEmail(mail)) throw new HttpError(400, "Adresse e-mail invalide");
      validPassword(input?.password);
      const profile = cleanProfile(input);
      const { code, rec } = await useAccess(input?.code, "signup", ip);
      if (await kv.get(PRO + mail)) throw new HttpError(409, "Un compte existe déjà avec cette adresse e-mail");
      const nutritionistId = `n${randomToken().slice(0, 12)}`;
      const salt = randomToken();
      const account = {
        nutritionistId,
        email: mail,
        role: "pro",
        disabled: false,
        createdAt: new Date(now()).toISOString(),
        salt,
        hash: await hashSecret(input.password, salt),
      };
      await kv.set(PRO + mail, account);
      await kv.mset(
        [`${DATA}nutritionist:${nutritionistId}`, `${DATA}nutritionistPrefs:${nutritionistId}`],
        [
          { c: "nutritionist", k: nutritionistId, v: profile },
          { c: "nutritionistPrefs", k: nutritionistId, v: { newMeals: true, linkRequests: true, weeklyChecks: true } },
        ],
      );
      await kv.set(ACCESS + code, { ...rec, usedAt: new Date(now()).toISOString(), usedBy: mail });
      return { token: await proSessionFor(account, mail) };
    },

    /**
     * Mot de passe oublié, étape 1 : un code à 6 chiffres part par e-mail à l'adresse du compte.
     * La réponse est la même que le compte existe ou non : personne ne peut tester des adresses.
     */
    async requestPasswordReset(email: unknown, ip?: string) {
      const mail = normEmail(email);
      if (!validEmail(mail)) throw new HttpError(400, "Adresse e-mail invalide");
      if (!options.sendMail) {
        throw new HttpError(503, "L'envoi d'e-mails n'est pas encore activé sur NutriCare.", { mailDisabled: true });
      }
      await checkRate("resetmail-ip", ip, MAX_CODE_FAILS_PER_IP);
      await checkRate("resetmail-mail", mail, MAX_RESET_MAILS_PER_EMAIL);
      await countFail("resetmail-ip", ip);
      await countFail("resetmail-mail", mail);
      const account = await kv.get(PRO + mail);
      const usable = account && !account.disabled && mail !== adminEmail && account.nutritionistId !== adminId;
      if (usable) {
        const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
        const salt = randomToken();
        await kv.set(MAIL_RESET + mail, {
          salt,
          hash: await hashSecret(code, salt),
          exp: now() + MAIL_CODE_MINUTES * 60_000,
          attempts: 0,
        });
        const link = options.appUrl ? `${options.appUrl}/?app=pro` : "";
        try {
          await options.sendMail({
            to: mail,
            subject: `${code} est votre code NutriCare`,
            text: [
              "Bonjour,",
              "",
              `Voici votre code pour choisir un nouveau mot de passe NutriCare : ${code}`,
              `Il est valable ${MAIL_CODE_MINUTES} minutes.`,
              "",
              "Vous n'avez rien demandé ? Ignorez ce message : votre mot de passe actuel reste valable.",
              link ? `\n${link}` : "",
              "",
              "L'équipe NutriCare",
            ].join("\n"),
            html: `<div style="font-family:Arial,sans-serif;font-size:16px;color:#14201b;line-height:1.5;max-width:480px">
<p>Bonjour,</p>
<p>Voici votre code pour choisir un nouveau mot de passe NutriCare :</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:8px;background:#ecf6c9;border-radius:16px;padding:16px 24px;display:inline-block;margin:8px 0">${code}</p>
<p>Il est valable ${MAIL_CODE_MINUTES} minutes.</p>
<p style="color:#5b665f">Vous n'avez rien demandé ? Ignorez ce message : votre mot de passe actuel reste valable.</p>
<p>L'équipe NutriCare</p></div>`,
          });
        } catch (error) {
          await kv.del(MAIL_RESET + mail);
          console.log("Envoi d'e-mail impossible", error);
          throw new HttpError(502, "L'e-mail n'a pas pu partir. Réessayez dans quelques minutes.");
        }
      }
      return { sent: true, minutes: MAIL_CODE_MINUTES };
    },

    /**
     * Mot de passe oublié, étape 2. Deux sortes de codes :
     * 6 chiffres reçus par e-mail, ou code de réinitialisation donné par l'équipe NutriCare (8 caractères).
     */
    async resetProPassword(input: any, ip?: string) {
      const mail = normEmail(input?.email);
      validPassword(input?.password);
      const digits = typeof input?.code === "string" ? input.code.replace(/\D/g, "") : "";
      if (digits.length === 6 && normCode(input?.code).length === 6) {
        await checkRate("access-ip", ip, MAX_CODE_FAILS_PER_IP);
        const rec = await kv.get(MAIL_RESET + mail);
        const wrong = async (message = "Code incorrect ou expiré. Demandez-en un nouveau.") => {
          await countFail("access-ip", ip);
          throw new HttpError(400, message);
        };
        if (!rec || rec.exp < now() || rec.attempts >= MAX_MAIL_CODE_ATTEMPTS) {
          if (rec) await kv.del(MAIL_RESET + mail);
          return wrong();
        }
        if (!sameText(await hashSecret(digits, rec.salt), rec.hash)) {
          const attempts = rec.attempts + 1;
          if (attempts >= MAX_MAIL_CODE_ATTEMPTS) await kv.del(MAIL_RESET + mail);
          else await kv.set(MAIL_RESET + mail, { ...rec, attempts });
          return wrong(
            attempts >= MAX_MAIL_CODE_ATTEMPTS
              ? "Trop d'essais. Demandez un nouveau code."
              : `Code incorrect. Encore ${MAX_MAIL_CODE_ATTEMPTS - attempts} essai${MAX_MAIL_CODE_ATTEMPTS - attempts > 1 ? "s" : ""}.`,
          );
        }
        const account = await kv.get(PRO + mail);
        await kv.del(MAIL_RESET + mail);
        if (!account || account.disabled) return wrong();
        const salt = randomToken();
        await kv.set(PRO + mail, { ...account, salt, hash: await hashSecret(input.password, salt) });
        await closeSessions(account.nutritionistId);
        await clearFails("pro-mail", mail);
        await clearFails("resetmail-mail", mail);
        return { token: await proSessionFor(account, mail) };
      }
      const { code, rec } = await useAccess(input?.code, "reset", ip);
      if (rec.email !== mail) {
        await countFail("access-ip", ip);
        throw new HttpError(404, "Ce code d'accès n'existe pas, a déjà servi ou a expiré");
      }
      const account = await kv.get(PRO + mail);
      if (!account) throw new HttpError(404, "Aucun compte pour cette adresse e-mail");
      if (mail === adminEmail) throw new HttpError(409, "Le mot de passe administrateur se change dans les secrets du serveur");
      const salt = randomToken();
      await kv.set(PRO + mail, { ...account, salt, hash: await hashSecret(input.password, salt) });
      await kv.set(ACCESS + code, { ...rec, usedAt: new Date(now()).toISOString(), usedBy: mail });
      await closeSessions(account.nutritionistId);
      await clearFails("pro-mail", mail);
      return { token: await proSessionFor(account, mail) };
    },

    async changeProPassword(token: string | null | undefined, current: unknown, next: unknown) {
      const s = await proSession(token);
      const mail = s.email ?? "";
      if (isAdmin(s)) throw new HttpError(409, "Le mot de passe administrateur se change dans les secrets du serveur");
      const account = mail ? await kv.get(PRO + mail) : null;
      if (!account || typeof current !== "string" || !sameText(await hashSecret(current, account.salt), account.hash)) {
        throw new HttpError(401, "Mot de passe actuel incorrect");
      }
      validPassword(next);
      const salt = randomToken();
      await kv.set(PRO + mail, { ...account, salt, hash: await hashSecret(next, salt) });
      await closeSessions(account.nutritionistId, token ?? undefined);
      return { success: true };
    },

    /** Qui est connecté : pour afficher l'espace administrateur. */
    async me(token: string | null | undefined) {
      const s = await session(token);
      if (s.role === "patient") return { role: "patient" };
      return { role: isAdmin(s) ? "admin" : "pro", email: s.email ?? "" };
    },

    /** Administrateur : crée un code d'accès à usage unique (inscription, ou mot de passe oublié). */
    async createAccessCode(token: string | null | undefined, kind: unknown, email: unknown) {
      await adminSession(token);
      if (kind !== "signup" && kind !== "reset") throw new HttpError(400, "Type de code inconnu");
      const mail = normEmail(email);
      if (kind === "reset") {
        if (!(await kv.get(PRO + mail))) throw new HttpError(404, "Aucun compte pour cette adresse e-mail");
        if (mail === adminEmail) throw new HttpError(409, "Le mot de passe administrateur se change dans les secrets du serveur");
      }
      let code = randomAccessCode();
      while (await kv.get(ACCESS + code)) code = randomAccessCode();
      const rec = {
        code,
        kind,
        ...(kind === "reset" ? { email: mail } : {}),
        createdAt: new Date(now()).toISOString(),
        expiresAt: now() + ACCESS_CODE_DAYS * 86_400_000,
      };
      await kv.set(ACCESS + code, rec);
      return rec;
    },

    /**
     * Administrateur : comptes, codes d'accès et activité par nutritionniste.
     * Uniquement des chiffres : ni repas, ni notes, ni identité des patients.
     */
    async listAccess(token: string | null | undefined) {
      await adminSession(token);
      const codes = ((await kv.getByPrefix(ACCESS)) as any[]).filter(Boolean);
      const accounts = ((await kv.getByPrefix(PRO)) as any[]).filter(
        (a) => a && !(a.nutritionistId === adminId && a.email !== adminEmail),
      );
      const store = await readAll();
      const weekAgo = now() - 7 * 86_400_000;
      const time = (v: unknown) => (typeof v === "string" ? Date.parse(v) || 0 : 0);
      const stats = (nid: string) => {
        const patients = Object.values(store.patients).filter((p: any) => ownerOf(p) === nid) as any[];
        const ids = new Set(patients.map((p) => p.id));
        const meals = Object.values(store.confirmedMeals).filter((m: any) => ids.has(m?.patientId)) as any[];
        const lastActive = Math.max(0, ...patients.map((p) => time(p.lastActiveAt)), ...meals.map((m) => time(m.date)));
        return {
          patients: patients.length,
          active: patients.filter((p) => p.status === "actif").length,
          invited: patients.filter((p) => p.status === "invite").length,
          ended: patients.filter((p) => p.status === "termine").length,
          publishedPlans: patients.filter((p) => store.plans[p.id]?.published).length,
          meals7d: meals.filter((m) => time(m.date) >= weekAgo).length,
          patientsActive7d: new Set(meals.filter((m) => time(m.date) >= weekAgo).map((m) => m.patientId)).size,
          lastActivity: lastActive ? new Date(lastActive).toISOString() : "",
        };
      };
      const rows = accounts.map((a) => ({
        email: a.email ?? "",
        name: store.nutritionist[a.nutritionistId]?.name ?? "",
        cabinet: store.nutritionist[a.nutritionistId]?.cabinet ?? "",
        officePhone: store.nutritionist[a.nutritionistId]?.officePhone ?? "",
        role: a.role ?? "pro",
        disabled: !!a.disabled,
        createdAt: a.createdAt ?? "",
        ...stats(a.nutritionistId),
      }));
      const sum = (k: "patients" | "active" | "invited" | "ended" | "meals7d" | "patientsActive7d") => rows.reduce((n, r) => n + r[k], 0);
      return {
        totals: {
          nutritionists: rows.filter((r) => !r.disabled).length,
          patients: sum("patients"),
          active: sum("active"),
          invited: sum("invited"),
          ended: sum("ended"),
          meals7d: sum("meals7d"),
          patientsActive7d: sum("patientsActive7d"),
          openCodes: codes.filter((c) => !c.usedAt && c.expiresAt >= now()).length,
        },
        codes: codes
          .map((c) => ({ ...c, status: c.usedAt ? "used" : c.expiresAt < now() ? "expired" : "open" }))
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
        accounts: rows.sort((a, b) => (a.role === "admin" ? -1 : b.role === "admin" ? 1 : a.name.localeCompare(b.name))),
      };
    },

    /** Administrateur : désactive ou réactive un compte (ses sessions sont fermées). */
    async setProDisabled(token: string | null | undefined, email: unknown, disabled: unknown) {
      await adminSession(token);
      const mail = normEmail(email);
      if (mail === adminEmail) throw new HttpError(409, "Le compte administrateur ne peut pas être désactivé");
      const account = await kv.get(PRO + mail);
      if (!account) throw new HttpError(404, "Aucun compte pour cette adresse e-mail");
      await kv.set(PRO + mail, { ...account, disabled: !!disabled });
      if (disabled) await closeSessions(account.nutritionistId);
      return { success: true };
    },

    /** Administrateur : annule un code d'accès pas encore utilisé. */
    async revokeAccessCode(token: string | null | undefined, code: unknown) {
      await adminSession(token);
      const c = normCode(code);
      const rec = c ? await readAccess(c) : null;
      if (!rec) throw new HttpError(404, "Code introuvable");
      if (rec.usedAt) throw new HttpError(409, "Ce code a déjà servi");
      await kv.del(ACCESS + c);
      return { success: true };
    },

    /* ----- Patients ----- */

    /** Écran « C'est bien vous ? » : juste de quoi se reconnaître, téléphone masqué. */
    async checkCode(code: unknown, ip?: string) {
      await checkRate("code-ip", ip, MAX_CODE_FAILS_PER_IP);
      const patient = await findPatientByCode(normCode(code));
      if (!patient) {
        await countFail("code-ip", ip);
        throw new HttpError(404, "Ce code n'existe pas ou a expiré");
      }
      const pin = await kv.get(PIN + patient.id);
      const doctor = (await publicProfile(ownerOf(patient))).name || "votre nutritionniste";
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

    /** Le nutritionniste efface le PIN d'un de SES patients : le patient en choisit un nouveau avec son code. */
    async resetPin(token: string | null | undefined, patientId: unknown) {
      const s = await proSession(token);
      if (typeof patientId !== "string") throw new HttpError(400, "Patient requis");
      const row = (await kv.get(`${DATA}patients:${patientId}`)) as Row | null;
      if (!row || ownerOf(row.v) !== s.nutritionistId) throw new HttpError(404, "Patient introuvable");
      await kv.del(PIN + patientId);
      return { success: true };
    },

    async logout(token: string | null | undefined) {
      if (token && /^[0-9a-f]{64}$/.test(token)) await kv.del(SESSION + token);
      return { success: true };
    },

    /* ----- Données ----- */

    async read(token: string | null | undefined) {
      const s = await session(token);
      return { store: await scope(await readAll(), s) };
    },

    /** Applique les opérations autorisées et renvoie celles qui sont refusées. */
    async write(token: string | null | undefined, ops: unknown) {
      const s = await session(token);
      if (!Array.isArray(ops) || ops.length > 100) throw new HttpError(400, "Liste d'opérations invalide");
      const rejected: { c: string; k: string; error: string }[] = [];
      const accepted: Op[] = [];
      let codes: Map<string, string> | null = null;
      // Patients du nutritionniste connecté, y compris ceux créés plus haut dans cette même liste.
      let own: Set<string> | null = null;
      const ownPatients = async () => {
        if (own) return own;
        const rows = (await kv.getByPrefix(`${DATA}patients:`)) as Row[];
        own = new Set(rows.filter((r) => s.role === "pro" && ownerOf(r.v) === s.nutritionistId).map((r) => r.k));
        return own;
      };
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
        let key = op.k;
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
        } else {
          // Un nutritionniste n'écrit que pour SES patients et sa propre fiche.
          const mine = await ownPatients();
          if (BY_NUTRITIONIST.has(op.c)) {
            if (op.k !== MAIN || op.v === undefined) {
              refuse("Non autorisé");
              continue;
            }
            key = s.nutritionistId;
            if (op.c === "nutritionist") {
              try {
                op.v = cleanProfile(op.v);
              } catch (e) {
                refuse(e instanceof HttpError ? e.message : "Fiche invalide");
                continue;
              }
            }
          } else if (op.c === "patients") {
            const existing = (await kv.get(`${DATA}patients:${op.k}`)) as Row | null;
            if (existing && ownerOf(existing.v) !== s.nutritionistId) {
              refuse("Non autorisé");
              continue;
            }
            if (op.v !== undefined) op.v = { ...(op.v as object), nutritionistId: s.nutritionistId };
          } else if (BY_PATIENT_KEY.has(op.c)) {
            if (!mine.has(op.k)) {
              refuse("Non autorisé");
              continue;
            }
          } else if (BY_PATIENT_FIELD.has(op.c)) {
            const existing = (await kv.get(`${DATA}${op.c}:${op.k}`)) as Row | null;
            const ownsNew = op.v === undefined || mine.has((op.v as { patientId?: string }).patientId ?? "");
            const ownsOld = !existing || mine.has(existing.v?.patientId);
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
          const patient = op.v as { inviteCode?: string; phone?: string };
          const code = patient.inviteCode;
          if (typeof code !== "string" || code.length !== 6) {
            refuse("Le code d'invitation doit contenir 6 caractères");
            continue;
          }
          if (patient.phone && normPhone(patient.phone) === null) {
            refuse("Numéro WhatsApp invalide");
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
          if (s.role === "pro") (await ownPatients()).add(op.k);
        }
        accepted.push({ ...op, k: key });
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
      // Patient supprimé par le nutritionniste : tout ce qui le concerne part avec lui (PIN compris).
      const removed = new Set(deletes.filter((op) => op.c === "patients").map((op) => op.k));
      if (removed.size) {
        const keys = [...removed].map((id) => PIN + id);
        for (const name of BY_PATIENT_KEY) for (const id of removed) keys.push(`${DATA}${name}:${id}`);
        for (const name of BY_PATIENT_FIELD) {
          const rows = (await kv.getByPrefix(`${DATA}${name}:`)) as Row[];
          for (const row of rows) if (removed.has(row.v?.patientId)) keys.push(`${DATA}${name}:${row.k}`);
        }
        await kv.mdel(keys);
      }
      return { success: true, rejected };
    },
  };
}
