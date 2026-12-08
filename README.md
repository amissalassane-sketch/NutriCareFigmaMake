# NutriCare

Deux apps reliées pour l'accompagnement nutritionnel entre deux consultations :
**NutriCare Pro** pour le nutritionniste, **NutriCare** pour la personne suivie.
Données de démonstration uniquement.

## Adresses

Site en ligne : https://nutricare-sepia.vercel.app

| Adresse | App |
|---|---|
| `/?app=pro` | NutriCare Pro (nutritionniste) |
| `/?app=patient` | NutriCare (patient) |
| `/?app=demo` | les deux espaces avec la bascule, pour présenter |

Compte de démonstration du nutritionniste : `dr.tokpo@cabinet.bj` / `demo-tokpo`.
Codes d'invitation de démo : `TKP427` (Awa), `KFA512` (Koffi), `MRD318` (Mariam).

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

## Organisation du code

- `src/appMode.ts` : quelle app afficher (`?app=`)
- `src/services/session.ts` : connexion (nutritionniste, code d'invitation, PIN)
- `src/services/sync.ts` : synchronisation avec Supabase, enregistrement par enregistrement
- `src/state/` : état de l'app et données de démo
- `src/spaces/nutritionist`, `src/spaces/patient` : les écrans
- `supabase/functions/server/logic.tsx` : règles du serveur (qui voit et écrit quoi)

## Attention

Ne modifie plus le projet dans Figma Make **et** sur GitHub en même temps : les deux versions finiraient par diverger. GitHub est maintenant la référence.
