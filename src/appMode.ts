/**
 * Quelle app afficher. Le même code donne deux apps :
 *   ?app=pro      NutriCare Pro, réservée au nutritionniste
 *   ?app=patient  NutriCare, l'app de la personne suivie
 *   ?app=demo     les deux espaces avec le bouton de bascule, données fictives, rien n'est envoyé au serveur
 * Sans paramètre : l'app patient. Le choix est retenu sur l'appareil : une fois ouverte avec ?app=patient,
 * l'app reste l'app patient même si on la rouvre sans le paramètre.
 */
export type AppMode = 'demo' | 'pro' | 'patient'

const KEY = 'nutricare-app-mode'
const valid = (v: string | null): v is AppMode => v === 'demo' || v === 'pro' || v === 'patient'

function detect(): AppMode {
  const fromUrl = new URLSearchParams(window.location.search).get('app')
  if (valid(fromUrl)) {
    try {
      window.localStorage.setItem(KEY, fromUrl)
    } catch {
      // Stockage indisponible : le mode vaut pour cette visite.
    }
    return fromUrl
  }
  try {
    const saved = window.localStorage.getItem(KEY)
    if (valid(saved)) return saved
  } catch {
    // Rien de retenu.
  }
  return 'patient'
}

export const APP_MODE: AppMode = detect()

/** Adresse de l'app patient, avec le code d'invitation déjà rempli. */
export const patientAppLink = (code: string) =>
  `${window.location.host}${import.meta.env.BASE_URL}?app=patient&code=${code}`
