import type { ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon?: LucideIcon; label: string }

/** Pilule blanche de 56 px, icône et libellé vert. */
export default function SecondaryButton({ icon: Icon, label, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      className={`flex h-14 w-full min-w-0 items-center justify-center gap-3 rounded-full bg-white px-6 text-[17px] font-bold text-pine transition hover:bg-lemon-soft active:scale-[0.99] disabled:opacity-50 ${className}`}
    >
      {Icon && <Icon size={24} strokeWidth={2} aria-hidden className="shrink-0" />}
      <span className="truncate">{label}</span>
    </button>
  )
}
