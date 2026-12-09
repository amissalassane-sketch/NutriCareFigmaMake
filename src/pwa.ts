/**
 * App installable : manifeste selon l'espace (patient ou nutritionniste),
 * ouverture sans réseau (public/sw.js), et invitation à installer.
 */
import { APP_MODE } from './appMode'

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

let deferred: InstallPrompt | null = null
export const INSTALL_EVENT = 'nutricare-install'

export const isStandalone = () => {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    )
  } catch {
    return false
  }
}

/** iPhone et iPad : pas de bouton « Installer », il faut passer par Partager. */
export const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Le navigateur propose l'installation (Android, Chrome et Edge sur ordinateur). */
export const canPromptInstall = () => deferred !== null

/** Ouvre la fenêtre d'installation du navigateur. Vrai si la personne a accepté. */
export async function promptInstall() {
  if (!deferred) return false
  const event = deferred
  deferred = null
  await event.prompt()
  const { outcome } = await event.userChoice
  window.dispatchEvent(new Event(INSTALL_EVENT))
  return outcome === 'accepted'
}

/**
 * Une couleur par app, même feuille : patient (citron), nutritionniste (forêt), administrateur (ambre).
 * La présentation et la démo prennent l'icône nutritionniste, celle de la marque.
 */
const ICON_SET = APP_MODE === 'patient' ? 'patient' : APP_MODE === 'admin' ? 'admin' : 'pro'
const TITLES = { patient: 'NutriCare', pro: 'NutriCare Pro', admin: 'NutriCare Admin' } as const

export function setupPwa() {
  const base = import.meta.env.BASE_URL
  // Icône de l'onglet et icône iPhone (favoris, écran d'accueil) aux couleurs de l'app.
  const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? document.createElement('link')
  favicon.rel = 'icon'
  favicon.type = 'image/svg+xml'
  favicon.href = `${base}favicon-${ICON_SET}.svg`
  document.head.appendChild(favicon)
  const apple = document.createElement('link')
  apple.rel = 'apple-touch-icon'
  apple.href = `${base}icons/${ICON_SET}/apple-touch-icon.png`
  document.head.appendChild(apple)

  if (APP_MODE !== 'patient' && APP_MODE !== 'pro' && APP_MODE !== 'admin') return

  const link = document.createElement('link')
  link.rel = 'manifest'
  link.href = `${import.meta.env.BASE_URL}manifest-${APP_MODE}.webmanifest`
  document.head.appendChild(link)

  for (const [name, content] of [
    ['apple-mobile-web-app-capable', 'yes'],
    ['mobile-web-app-capable', 'yes'],
    ['apple-mobile-web-app-title', TITLES[APP_MODE]],
    // L'app reste claire même quand le téléphone est en mode sombre : pas de mélange clair/sombre.
    ['color-scheme', 'light'],
    ['apple-mobile-web-app-status-bar-style', 'default'],
  ]) {
    const meta = document.createElement('meta')
    meta.name = name
    meta.content = content
    document.head.appendChild(meta)
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event as InstallPrompt
    window.dispatchEvent(new Event(INSTALL_EVENT))
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    window.dispatchEvent(new Event(INSTALL_EVENT))
  })

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
        // Sans service worker, l'app marche quand même, seulement pas hors ligne.
      })
    })
  }
}
