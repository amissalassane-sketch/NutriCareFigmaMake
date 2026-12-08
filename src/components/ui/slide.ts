/**
 * Glissement du rond citron au clic (classes slide-* dans index.css).
 * Le rond part vers la droite, puis l'action du bouton se lance.
 */
export const SLIDE_MS = 380

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** Vrai si le bouton est déjà en train de glisser (évite un double clic). */
export const isSliding = (el: HTMLElement) => el.hasAttribute('data-sliding')

/**
 * Fait glisser le rond, puis lance `then` une fois le glissement fini.
 * Sans `then` (bouton d'envoi de formulaire), seule l'animation joue.
 */
export function slide(el: HTMLElement, then?: () => void) {
  if (reducedMotion()) {
    then?.()
    return
  }
  el.setAttribute('data-sliding', '')
  window.setTimeout(() => {
    then?.()
    // Si le bouton est toujours affiché, le rond revient à sa place.
    window.setTimeout(() => el.removeAttribute('data-sliding'), 450)
  }, SLIDE_MS)
}
