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

export function setupPwa() {
  // Icône iPhone (favoris, écran d'accueil) : la feuille du logo, sur toutes les pages.
  const apple = document.createElement('link')
  apple.rel = 'apple-touch-icon'
  apple.href = `${import.meta.env.BASE_URL}icons/apple-touch-icon.png`
  document.head.appendChild(apple)

  if (APP_MODE !== 'patient' && APP_MODE !== 'pro') return

  const link = document.createElement('link')
  link.rel = 'manifest'
  link.href = `${import.meta.env.BASE_URL}manifest-${APP_MODE}.webmanifest`
  document.head.appendChild(link)

  for (const [name, content] of [
    ['apple-mobile-web-app-capable', 'yes'],
    ['mobile-web-app-capable', 'yes'],
    ['apple-mobile-web-app-title', APP_MODE === 'pro' ? 'NutriCare Pro' : 'NutriCare'],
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
