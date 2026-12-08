import type { ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; icon?: LucideIcon; label: string }

/** Puce : active en citron, inactive en blanc. */
export default function Chip({ active = false, icon: Icon, label, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={active}
      {...rest}
      className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[15px] transition ${
        active ? 'border-lemon bg-lemon font-bold text-ink' : 'border-white bg-white text-ink hover:border-line'
      } ${className}`}
    >
      {Icon && <Icon size={20} strokeWidth={2} aria-hidden />}
      {label}
    </button>
  )
}
