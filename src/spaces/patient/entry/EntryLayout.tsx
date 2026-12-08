import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import Logo from '../../../components/Logo'

type Props = {
  onBack?: () => void
  step?: 1 | 2 | 3
  children: ReactNode
  footer?: ReactNode
}

/** Mise en page des écrans d'entrée : retour, étape, barre de progression, action en bas. */
export default function EntryLayout({ onBack, step, children, footer }: Props) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <div className="pt-safe px-6 lg:px-8 lg:pt-6">
        <span className="hidden lg:block">
          <Logo />
        </span>
      </div>

      <div className="pb-safe mx-auto flex w-full max-w-[480px] flex-1 flex-col px-6 lg:pt-8">
        {(onBack || step) && (
          <div className="mt-4 flex h-11 items-center justify-between">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                aria-label="Retour"
                className="flex size-11 items-center justify-center rounded-full bg-white text-ink transition hover:bg-lemon-soft"
              >
                <ArrowLeft size={24} strokeWidth={2} aria-hidden />
              </button>
            ) : (
              <span />
            )}
            {step && <span className="text-[16px] text-muted">Étape {step} sur 3</span>}
          </div>
        )}
        {step && (
          <div className="mt-4 grid grid-cols-3 gap-2" aria-hidden>
            {[1, 2, 3].map((n) => (
              <span key={n} className={`h-1.5 rounded-full ${n <= step ? 'bg-ink' : 'bg-line'}`} />
            ))}
          </div>
        )}

        <div className="flex flex-1 flex-col">{children}</div>

        {footer && <div className="mt-8 flex flex-col items-stretch gap-2 pb-4">{footer}</div>}
      </div>
    </div>
  )
}

export function EntryTitle({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <h1 className={`text-[34px] leading-[1.15] text-ink ${className}`}>{children}</h1>
}

export function TextLink({
  label,
  onClick,
  tone = 'muted',
}: {
  label: string
  onClick: () => void
  tone?: 'muted' | 'pine'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-12 rounded-full px-4 text-[17px] font-bold transition hover:bg-white ${tone === 'pine' ? 'text-pine' : 'text-muted'}`}
    >
      {label}
    </button>
  )
}
