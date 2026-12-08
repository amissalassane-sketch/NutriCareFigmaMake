# NutriCare

Deux apps reliées pour l'accompagnement nutritionnel entre deux consultations :
**NutriCare Pro** pour le nutritionniste, **NutriCare** pour la personne suivie.

## Adresses

Site en ligne : https://nutricare-sepia.vercel.app

| Adresse | App |
|---|---|
| `/?app=pro` | NutriCare Pro (nutritionniste) |
| `/` | page de présentation (landing) ; un appareil déjà connecté retrouve directement son app |
| `/?app=patient` | NutriCare (patient) ; un lien d'invitation `?code=…` y mène aussi |
| `/?app=admin` | administration : comptes nutritionnistes, codes d'accès, activité (compte des secrets uniquement) |
| `/?app=demo` | présentation : les deux espaces, patients fictifs, rien n'est envoyé au serveur |

Les apps Pro et patient démarrent vides : pas de patients fictifs, pas de badge « démo ».

**Compte administrateur** : l'e-mail et le mot de passe ne sont pas dans le code (le dépôt est public).
Ce sont deux secrets de la fonction Supabase, `NUTRICARE_PRO_EMAIL` et `NUTRICARE_PRO_PASSWORD`.
Pour changer le mot de passe, change le secret : le compte suit à la connexion suivante.

**Autres nutritionnistes** : pas d'inscription libre. Dans l'espace admin (`/?app=admin`), l'administrateur
crée un code d'accès (8 caractères, usage unique, 7 jours) et le donne à un nutritionniste vérifié, qui
crée son compte avec « Créer votre compte ». Chaque nutritionniste ne voit que ses patients (règle
appliquée par le serveur). Mot de passe oublié : l'administrateur crée un code de réinitialisation lié
à l'e-mail du compte. Il peut aussi désactiver un compte.

**Pages légales** : `/confidentialite`, `/mentions-legales`, `/conditions`, `/cookies`
(`src/legal/`, contact dans `src/legal/contact.ts`, réécritures dans `vercel.json`).

## Comment ça marche, sans Figma Make

```
GitHub (branche main) ──► Vercel construit et met le site en ligne, tout seul
supabase/functions/server ──► fonction Supabase « make-server-6873370d » (à redéployer à chaque changement)
```

- **Le site** : chaque commit sur `main` est mis en ligne par Vercel en 1 à 2 minutes. Une branche ou une PR reçoit sa propre adresse d'aperçu.
- **Le serveur** : le code de `supabase/functions/server` n'est **pas** redéployé automatiquement. Après une modification, il faut le redéployer (voir plus bas).

## Travailler sur le code

Avec Node 22 et pnpm :

```bash
pnpm install
pnpm dev        # http://localhost:8443/?app=pro
pnpm build      # vérifie que tout compile
```

Le site local utilise le vrai serveur Supabase (`utils/supabase/info.tsx`).

## Redéployer le serveur

Avec la [CLI Supabase](https://supabase.com/docs/guides/cli), connecté au compte qui possède le projet :

```bash
supabase functions deploy make-server-6873370d --project-ref xxejyipzklpqidwvijjv
```

`supabase/config.toml` indique que cette fonction se trouve dans `supabase/functions/server`.

Secrets du compte nutritionniste :

```bash
supabase secrets set NUTRICARE_PRO_EMAIL=... NUTRICARE_PRO_PASSWORD=... --project-ref xxejyipzklpqidwvijjv
```

## Organisation du code

- `src/appMode.ts` : quelle page afficher (`?app=`, landing par défaut)
- `src/landing/Landing.tsx` : la page de présentation ; ses captures sont dans `public/landing/`
- `src/services/session.ts` : connexion (nutritionniste, code d'invitation, PIN)
- `src/services/sync.ts` : synchronisation avec Supabase, enregistrement par enregistrement
- `src/state/` : état de l'app et données de démo
- `src/spaces/nutritionist`, `src/spaces/patient` : les écrans
- `supabase/functions/server/logic.tsx` : règles du serveur (qui voit et écrit quoi)

## Attention

Ne modifie plus le projet dans Figma Make **et** sur GitHub en même temps : les deux versions finiraient par diverger. GitHub est maintenant la référence.
