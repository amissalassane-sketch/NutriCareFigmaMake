/**
 * Quelle page afficher. Le même code donne :
 *   ?app=pro      NutriCare Pro, réservée au nutritionniste
 *   ?app=patient  NutriCare, l'app de la personne suivie
 *   ?app=admin    espace administrateur (comptes nutritionnistes, codes d'accès, activité)
 *   ?app=landing  la page de présentation, toujours (même connecté)
 *   ?app=demo     les deux espaces avec le bouton de bascule, données fictives, rien n'est envoyé au serveur
 *   sans paramètre : la page de présentation (landing), sauf si quelqu'un est déjà connecté
 *                    sur cet appareil : il retrouve alors directement son app.
 */
export type AppMode = 'landing' | 'demo' | 'pro' | 'patient' | 'admin'

const KEY = 'nutricare-app-mode'
const valid = (v: string | null): v is Exclude<AppMode, 'landing'> => v === 'demo' || v === 'pro' || v === 'patient' || v === 'admin'

/** Même clé que services/session.ts : une session ouverte sur cet appareil. */
const hasSession = (mode: string) => {
  try {
    return !!window.localStorage.getItem(`nutricare-session-${mode}-v1`)
  } catch {
    return false
  }
}

function detect(): AppMode {
  const params = new URLSearchParams(window.location.search)
  const fromUrl = params.get('app')
  if (valid(fromUrl)) {
    try {
      window.localStorage.setItem(KEY, fromUrl)
    } catch {
      // Stockage indisponible : le mode vaut pour cette visite.
    }
    return fromUrl
  }
  // ?app=landing : la présentation, même avec une session ouverte (rien n'est oublié).
  if (fromUrl === 'landing') return 'landing'
  // Un lien d'invitation (?code=…) ouvre toujours l'app patient.
  if (params.has('code')) return 'patient'
  try {
    const saved = window.localStorage.getItem(KEY)
    if ((saved === 'pro' || saved === 'patient' || saved === 'admin') && hasSession(saved)) return saved
  } catch {
    // Rien de retenu.
  }
  return 'landing'
}

export const APP_MODE: AppMode = detect()

/** Adresse de l'app patient, avec le code d'invitation déjà rempli. */
export const patientAppLink = (code: string) =>
  `${window.location.host}${import.meta.env.BASE_URL}?app=patient&code=${code}`
