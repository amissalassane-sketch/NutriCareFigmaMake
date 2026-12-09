import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import { createService, HttpError, type SendMail } from "./logic.tsx";
import nodemailer from "npm:nodemailer@6.9.16";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization", "apikey", "x-nutricare-session"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-6873370d/health", (c) => {
  return c.json({ status: "ok" });
});

// Données par enregistrement (nc2:<collection>:<clé>) et accès contrôlés.
// Les règles sont dans logic.tsx ; ici, seulement les routes.
// Le compte des secrets est l'administrateur : lui seul crée les codes d'accès des nutritionnistes.
const email = Deno.env.get("NUTRICARE_PRO_EMAIL");
const password = Deno.env.get("NUTRICARE_PRO_PASSWORD");

// Envoi des e-mails (codes de mot de passe oublié) par SMTP, en port 465 (TLS direct).
// Secrets : NUTRICARE_SMTP_USER et NUTRICARE_SMTP_PASS (pour Gmail : un « mot de passe d'application »).
// Facultatifs : NUTRICARE_SMTP_HOST (smtp.gmail.com par défaut), NUTRICARE_SMTP_FROM.
const smtpUser = Deno.env.get("NUTRICARE_SMTP_USER");
const smtpPass = Deno.env.get("NUTRICARE_SMTP_PASS");
let sendMail: SendMail | undefined;
if (smtpUser && smtpPass) {
  const transport = nodemailer.createTransport({
    host: Deno.env.get("NUTRICARE_SMTP_HOST") || "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: smtpUser, pass: smtpPass.replace(/\s+/g, "") },
  });
  const from = Deno.env.get("NUTRICARE_SMTP_FROM") || `NutriCare <${smtpUser}>`;
  sendMail = async (mail) => {
    await transport.sendMail({ from, ...mail });
  };
}

const service = createService(
  kv,
  Date.now,
  email && password ? { email, password, nutritionistId: "tokpo" } : undefined,
  { sendMail, appUrl: Deno.env.get("NUTRICARE_APP_URL") || "https://nutricare-sepia.vercel.app" },
);
const SESSION_HEADER = "x-nutricare-session";

async function handle(c: any, run: () => Promise<unknown>) {
  try {
    return c.json(await run());
  } catch (error) {
    if (error instanceof HttpError) return c.json({ error: error.message, ...error.extra }, error.status);
    console.log("Erreur serveur", error);
    return c.json({ error: "Erreur serveur" }, 500);
  }
}
const body = (c: any) => c.req.json().catch(() => ({}));
const token = (c: any) => c.req.header(SESSION_HEADER);
/** Adresse du client (première de x-forwarded-for), pour limiter les essais au hasard. */
const ip = (c: any): string | undefined =>
  c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || c.req.header("cf-connecting-ip") || undefined;

app.post("/make-server-6873370d/auth/pro", (c) =>
  handle(c, async () => {
    const b = await body(c);
    return service.loginPro(b.email, b.password, ip(c));
  }));
app.post("/make-server-6873370d/auth/signup", (c) => handle(c, async () => service.signupPro(await body(c), ip(c))));
app.post("/make-server-6873370d/auth/reset-request", (c) =>
  handle(c, async () => service.requestPasswordReset((await body(c)).email, ip(c))));
app.post("/make-server-6873370d/auth/reset", (c) => handle(c, async () => service.resetProPassword(await body(c), ip(c))));
app.post("/make-server-6873370d/auth/password", (c) =>
  handle(c, async () => {
    const b = await body(c);
    return service.changeProPassword(token(c), b.current, b.next);
  }));
app.get("/make-server-6873370d/auth/me", (c) => handle(c, () => service.me(token(c))));

// Espace administrateur : codes d'accès et comptes nutritionnistes.
app.get("/make-server-6873370d/admin/access", (c) => handle(c, () => service.listAccess(token(c))));
app.post("/make-server-6873370d/admin/codes", (c) =>
  handle(c, async () => {
    const b = await body(c);
    return service.createAccessCode(token(c), b.kind, b.email);
  }));
app.post("/make-server-6873370d/admin/codes/revoke", (c) =>
  handle(c, async () => service.revokeAccessCode(token(c), (await body(c)).code)));
app.post("/make-server-6873370d/admin/accounts/disabled", (c) =>
  handle(c, async () => {
    const b = await body(c);
    return service.setProDisabled(token(c), b.email, b.disabled);
  }));
app.post("/make-server-6873370d/auth/code", (c) => handle(c, async () => service.checkCode((await body(c)).code, ip(c))));
app.post("/make-server-6873370d/auth/claim", (c) =>
  handle(c, async () => {
    const b = await body(c);
    return service.claim(b.code, b.pin, ip(c));
  }));
app.post("/make-server-6873370d/auth/patient", (c) =>
  handle(c, async () => {
    const b = await body(c);
    return service.loginPatient(b.patientId, b.pin);
  }));
app.post("/make-server-6873370d/auth/pin", (c) =>
  handle(c, async () => {
    const b = await body(c);
    return service.changePin(token(c), b.pin, b.currentPin);
  }));
app.post("/make-server-6873370d/auth/reset-pin", (c) =>
  handle(c, async () => service.resetPin(token(c), (await body(c)).patientId)));
app.post("/make-server-6873370d/auth/logout", (c) => handle(c, () => service.logout(token(c))));

app.get("/make-server-6873370d/store", (c) => handle(c, () => service.read(token(c))));
app.post("/make-server-6873370d/store", (c) => handle(c, async () => service.write(token(c), (await body(c)).ops)));

Deno.serve(app.fetch);
