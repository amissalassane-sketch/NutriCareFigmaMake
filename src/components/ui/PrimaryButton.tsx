import type { ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }

/** Pilule #14402F de 56 px, rond citron de 44 px à gauche, 12 px puis libellé centré.
 *  Au survol, le rond glisse vers la droite (classes slide-* dans index.css). */
export default function PrimaryButton({ icon: Icon, label, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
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
