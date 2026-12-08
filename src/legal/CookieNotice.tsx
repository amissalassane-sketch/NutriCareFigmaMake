import { useState } from 'react'
import { Cookie } from 'lucide-react'
import { legalHref } from './routes'

const KEY = 'nutricare-cookie-notice-v1'

const seen = () => {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Information sur le stockage : NutriCare n'a pas de cookie à accepter ou refuser
 * (seul le stockage nécessaire au service est utilisé), on informe donc une fois.
 */
/** `inline` : dans les apps, en haut de page, pour ne jamais cacher un bouton ou le menu du bas. */
export default function CookieNotice({ inline = false }: { inline?: boolean }) {
  const [hidden, setHidden] = useState(seen)
  if (hidden) return null
  const close = () => {
    try {
      window.localStorage.setItem(KEY, '1')
    } catch {
      // Navigation privée : le bandeau reviendra à la prochaine visite.
    }
    setHidden(true)
  }
  return (
    <div
      role="region"
      aria-label="Cookies et stockage"
      className={inline ? 'pt-safe px-3 pt-3 md:mx-auto md:max-w-[720px]' : 'pb-safe fixed inset-x-0 bottom-0 z-40 p-3 md:bottom-4 md:left-4 md:right-auto md:max-w-[420px] md:p-0'}
    >
      <div className="flex items-start gap-3 rounded-3xl bg-ink p-4 text-white shadow-[0_12px_40px_rgba(20,32,26,0.25)]">
        <Cookie size={22} aria-hidden className="mt-0.5 shrink-0 text-lemon" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-[1.5]">
            Aucun cookie publicitaire ni mesure d'audience. NutriCare garde seulement sur votre appareil ce qu'il faut pour fonctionner.{' '}
            <a href={legalHref('cookies')} className="font-bold text-lemon underline">En savoir plus</a>
          </p>
          <button type="button" onClick={close} className="mt-3 h-10 rounded-full bg-lemon px-5 text-[15px] font-bold text-ink transition hover:bg-lemon-soft">
            J'ai compris
          </button>
        </div>
      </div>
    </div>
  )
}
