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

/**
 * Vrai pendant le glissement qui précède l'action : un second clic est ignoré.
 * (Le rond peut rester à droite un peu plus longtemps sans bloquer le bouton.)
 */
export const isSliding = (el: HTMLElement) => el.hasAttribute('data-slide-lock')

/**
 * Fait glisser le rond, puis lance `then` une fois le glissement fini.
 * Sans `then` (bouton d'envoi de formulaire), seule l'animation joue et rien n'est bloqué.
 */
export function slide(el: HTMLElement, then?: () => void) {
  if (reducedMotion()) {
    then?.()
    return
  }
  el.setAttribute('data-sliding', '')
  if (then) el.setAttribute('data-slide-lock', '')
  window.setTimeout(() => {
    el.removeAttribute('data-slide-lock')
    then?.()
    // Si le bouton est toujours affiché, le rond revient à sa place.
    window.setTimeout(() => el.removeAttribute('data-sliding'), 450)
  }, SLIDE_MS)
}
