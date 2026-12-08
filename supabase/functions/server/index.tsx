import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();
const TABLES = ["nutritionists", "patients", "plan_meals", "meal_logs", "notes", "appointments"] as const;
const reasons = new Set(["budget", "temps", "ingredient_manquant", "repas_familial", "envie", "autre"]);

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

app.get("/make-server-6873370d/data", async (c) => {
  const nutritionistId = c.req.query("nutritionist_id");
  if (!nutritionistId) return c.json({ error: "nutritionist_id requis" }, 400);
  const stored = Object.fromEntries(
    await Promise.all(TABLES.map(async (table) => [table, (await kv.get(`nutricare:${table}`)) ?? []])),
  ) as Record<(typeof TABLES)[number], any[]>;
  const patients = stored.patients.filter((patient) => patient.nutritionist_id === nutritionistId);
  const patientIds = new Set(patients.map((patient) => patient.id));
  return c.json({
    nutritionists: stored.nutritionists.filter((nutritionist) => nutritionist.id === nutritionistId),
    patients,
    plan_meals: stored.plan_meals.filter((meal) => patientIds.has(meal.patient_id)),
    meal_logs: stored.meal_logs.filter((log) => patientIds.has(log.patient_id)),
    notes: stored.notes.filter((note) => patientIds.has(note.patient_id)),
    appointments: stored.appointments.filter((appointment) => patientIds.has(appointment.patient_id)),
  });
});

app.post("/make-server-6873370d/data", async (c) => {
  const body = await c.req.json();
  const nutritionistId = body?.nutritionist_id;
  const data = body?.data;
  if (!nutritionistId || !data || TABLES.some((table) => !Array.isArray(data[table]))) {
    return c.json({ error: "Structure de données invalide" }, 400);
  }
  if (data.patients.some((patient) => patient.nutritionist_id !== nutritionistId)) {
    return c.json({ error: "Accès à un autre nutritionniste interdit" }, 403);
  }
  const codes = data.patients.map((patient) => patient.invite_code);
  if (new Set(codes).size !== codes.length || codes.some((code) => typeof code !== "string" || code.length !== 6)) {
    return c.json({ error: "Les codes d'invitation doivent être uniques et contenir 6 caractères" }, 400);
  }
  if (data.plan_meals.some((meal) => typeof meal.published !== "boolean")) {
    return c.json({ error: "published doit être un booléen" }, 400);
  }
  if (
    data.meal_logs.some((log) =>
      log.status === "suivi" ? log.reason !== null : !reasons.has(log.reason)
    )
  ) {
    return c.json({ error: "reason est invalide pour le statut du repas" }, 400);
  }
  await kv.mset(
    TABLES.map((table) => `nutricare:${table}`),
    TABLES.map((table) => data[table]),
  );
  return c.json({ success: true });
});

Deno.serve(app.fetch);
