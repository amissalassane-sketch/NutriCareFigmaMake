import { useEffect, useState } from 'react'
import { Download, Share, Smartphone, X } from 'lucide-react'
import { APP_MODE } from '../../appMode'
import { INSTALL_EVENT, canPromptInstall, isIOS, isStandalone, promptInstall } from '../../pwa'

const DISMISS_KEY = 'nutricare-install-dismissed-v1'

const dismissed = () => {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

/** Accueil patient : proposer d'installer l'app (icône sur l'écran d'accueil, ouverture sans réseau). */
export default function InstallCard() {
  const [, refresh] = useState(0)
  const [hidden, setHidden] = useState(dismissed)

  useEffect(() => {
    const update = () => refresh((n) => n + 1)
    window.addEventListener(INSTALL_EVENT, update)
    return () => window.removeEventListener(INSTALL_EVENT, update)
  }, [])

  const ios = isIOS()
  if (APP_MODE !== 'patient' || hidden || isStandalone() || !(canPromptInstall() || ios)) return null

  const close = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      // Navigation privée : la carte reviendra à la prochaine ouverture.
    }
    setHidden(true)
  }

  return (
    <section aria-label="Installer l'app" className="relative mt-5 flex items-start gap-4 rounded-3xl bg-white p-5 pr-14">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lemon text-ink">
        <Smartphone size={24} strokeWidth={2} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-sans text-[17px] font-bold text-ink">Installez NutriCare sur votre téléphone</h2>
        <p className="mt-1 text-[15px] text-muted">
          Une icône sur l'écran d'accueil, et l'app s'ouvre même avec peu de réseau.
        </p>
        {ios ? (
          <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[15px] text-ink">
            Touchez
            <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1 font-bold">
              <Share size={16} strokeWidth={2} aria-hidden /> Partager
            </span>
            puis <span className="whitespace-nowrap">« Sur l'écran d'accueil ».</span>
          </p>
        ) : (
          <button
            type="button"
            onClick={async () => {
              if (await promptInstall()) setHidden(true)
            }}
            className="mt-3 flex h-11 items-center gap-2 rounded-full bg-forest pl-1.5 pr-4 text-[15px] font-bold text-white transition hover:bg-[#0f3326]"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-lemon text-ink">
              <Download size={18} strokeWidth={2} aria-hidden />
            </span>
            Installer
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={close}
        aria-label="Plus tard"
        className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-full text-muted transition hover:bg-canvas hover:text-ink"
      >
        <X size={22} strokeWidth={2} aria-hidden />
      </button>
    </section>
  )
}
