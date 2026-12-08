import type { ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { isSliding, slide } from './slide'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }

/** Pilule #14402F de 56 px, rond citron de 44 px à gauche, 12 px puis libellé centré.
 *  Au clic, le rond glisse vers la droite, puis l'action se lance (voir slide.ts). */
export default function PrimaryButton({ icon: Icon, label, className = '', onClick, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      onClick={(e) => {
        const el = e.currentTarget
        if (isSliding(el)) {
          e.preventDefault()
          return
        }
        // Envoi de formulaire : on n'attend pas, le rond glisse pendant l'envoi.
        if (rest.type === 'submit') {
          slide(el)
          onClick?.(e)
          return
        }
        slide(el, () => onClick?.(e))
      }}
      className={`slide-btn flex h-14 w-full min-w-0 items-center gap-3 rounded-full bg-forest pl-1.5 pr-1.5 text-[17px] text-white transition hover:bg-[#0f3326] active:scale-[0.99] disabled:opacity-50 [--dot:44px] ${className}`}
    >
      <span className="slide-dot flex size-11 shrink-0 items-center justify-center rounded-full bg-lemon text-ink">
        <Icon size={24} strokeWidth={2} aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate text-center font-bold">{label}</span>
      {/* Équilibre optique pour garder le libellé centré */}
      <span className="size-11 shrink-0" aria-hidden />
    </button>
  )
}
