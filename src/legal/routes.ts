/** Pages d'information publiques, servies à leur propre adresse (voir vercel.json). */
export const LEGAL_PAGES = {
  confidentialite: 'Politique de confidentialité',
  'mentions-legales': 'Mentions légales',
  conditions: "Conditions d'utilisation",
  cookies: 'Cookies et stockage',
} as const

export type LegalPage = keyof typeof LEGAL_PAGES

export const legalHref = (page: LegalPage) => `${import.meta.env.BASE_URL}${page}`

/** Page de présentation, même quand une session est ouverte sur l'appareil. */
export const landingHref = `${import.meta.env.BASE_URL}?app=landing`

/** La page légale demandée par l'adresse, ou null. */
export function currentLegalPage(): LegalPage | null {
  const path = window.location.pathname.replace(import.meta.env.BASE_URL, '').replace(/\/$/, '')
  return path in LEGAL_PAGES ? (path as LegalPage) : null
}
