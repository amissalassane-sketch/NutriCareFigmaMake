import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-6873370d/health", (c) => {
  return c.json({ status: "ok" });
});

// Stockage par enregistrement : une clé par enregistrement (nc2:<collection>:<clé>).
// Chaque appareil n'envoie que ce qu'il a modifié, donc deux appareils ne s'effacent plus.
const COLLECTIONS = new Set([
  "patients", "plans", "confirmedMeals", "weeklyChecks", "difficulties", "notes", "linkRequests",
  "settings", "cooks", "weeklyPoints", "filters", "nutritionist", "nutritionistPrefs",
]);
const STATUSES = new Set(["suivi", "change", "saute"]);
const REASONS = new Set(["budget", "temps", "ingredient_manquant", "repas_familial", "envie", "autre"]);
const PREFIX = "nc2:";

app.get("/make-server-6873370d/store", async (c) => {
  const rows = (await kv.getByPrefix(PREFIX)) as { c: string; k: string; v: unknown }[];
  const store: Record<string, Record<string, unknown>> = {};
  for (const name of COLLECTIONS) store[name] = {};
  for (const row of rows) {
    if (row && COLLECTIONS.has(row.c)) store[row.c][row.k] = row.v;
  }
  return c.json({ store });
});

// Applique les opérations valides et renvoie celles qui sont refusées (l'appareil reprend alors la version du serveur).
app.post("/make-server-6873370d/store", async (c) => {
  const body = await c.req.json().catch(() => null);
  const ops = body?.ops;
  if (!Array.isArray(ops) || ops.length > 100) return c.json({ error: "Liste d'opérations invalide" }, 400);
  const rejected: { c: string; k: string; error: string }[] = [];
  const accepted: { c: string; k: string; v?: unknown }[] = [];
  let codes: Map<string, string> | null = null;
  for (const op of ops) {
    const refuse = (error: string) => rejected.push({ c: String(op?.c), k: String(op?.k), error });
    if (!op || !COLLECTIONS.has(op.c) || typeof op.k !== "string" || !op.k || op.k.length > 120 || op.k.includes(":")) {
      refuse("Opération invalide");
      continue;
    }
    if (op.v !== undefined && JSON.stringify(op.v).length > 50_000) {
      refuse("Enregistrement trop lourd");
      continue;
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
        const rows = (await kv.getByPrefix(`${PREFIX}patients:`)) as { k: string; v: { inviteCode?: string } }[];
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
      upserts.map((op) => `${PREFIX}${op.c}:${op.k}`),
      upserts.map((op) => ({ c: op.c, k: op.k, v: op.v })),
    );
  }
  if (deletes.length) await kv.mdel(deletes.map((op) => `${PREFIX}${op.c}:${op.k}`));
  return c.json({ success: true, rejected });
});

Deno.serve(app.fetch);
