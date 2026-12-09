import type { InputHTMLAttributes, ReactNode } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import { initials } from '../../state/demoData'
import type { PatientStatus } from '../../state/demoData'

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const cls = { sm: 'size-8 text-[12px]', md: 'size-10 text-sm', lg: 'size-14 text-[19px] md:size-16 md:text-[22px]' }[size]
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full bg-lemon-soft font-title font-semibold text-pine ${cls}`}>
      {initials(name)}
    </span>
  )
}

export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-10 items-center gap-2 self-start font-bold text-pine hover:underline">
      <ArrowLeft size={20} strokeWidth={2} aria-hidden />
      {label}
    </button>
  )
}

export function PageTitle({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <h1 className="text-[32px] text-ink md:text-[40px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[16px] text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  )
}

/** Bloc gris clair, rayon 24 px. */
export function Panel({ className = '', children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section {...rest} className={`rounded-3xl bg-canvas p-5 md:p-6 ${className}`}>
      {children}
    </section>
  )
}

export function Field({
  label,
  hint,
  trailing,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; trailing?: ReactNode }) {
  const id = rest.id ?? rest.name ?? label
  const hintId = hint ? `${id}-hint` : undefined
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-bold text-muted">
        {label}
      </label>
      {/* Le bouton à droite (œil du mot de passe) est hors du libellé et centré sur le champ */}
      <div className="relative">
        <input
          id={id}
          aria-describedby={hintId}
          {...rest}
          className={`h-14 w-full min-w-0 rounded-2xl border border-transparent bg-white px-4 text-[16px] leading-normal text-ink outline-none transition placeholder:text-muted/70 focus:border-forest ${trailing ? 'pr-14' : ''} ${rest.className ?? ''}`}
        />
        {trailing && <div className="absolute right-2 top-1/2 flex -translate-y-1/2">{trailing}</div>}
      </div>
      {hint && (
        <span id={hintId} className="text-[14px] text-muted">
          {hint}
        </span>
      )}
    </div>
  )
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-2 text-[14px] text-muted">
      <Info size={18} strokeWidth={2} aria-hidden className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

export function ProgressBar({ percent, tone }: { percent: number; tone?: 'forest' | 'amber' | 'lemon' }) {
  const t = tone ?? (percent >= 60 ? 'forest' : 'amber')
  const color = { forest: 'bg-pine', amber: 'bg-amber', lemon: 'bg-lemon' }[t]
  return (
    <span className="block h-2 w-full overflow-hidden rounded-full bg-line" aria-hidden>
      <span className={`block h-full rounded-full ${color}`} style={{ width: `${Math.min(100, percent)}%` }} />
    </span>
  )
}

const statusStyles: Record<PatientStatus, { label: string; className: string }> = {
  actif: { label: 'Suivi en cours', className: 'bg-lemon-soft text-pine' },
  invite: { label: 'Invité', className: 'bg-mist text-muted ring-1 ring-line' },
  termine: { label: 'Suivi terminé', className: 'bg-mist text-muted ring-1 ring-line' },
}
export function StatusPill({ status, label }: { status: PatientStatus; label?: string }) {
  const s = statusStyles[status]
  return <span className={`inline-flex h-7 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-bold ${s.className}`}>{label ?? s.label}</span>
}

export function PillButton({
  children,
  onClick,
  variant = 'dark',
  className = '',
  type = 'button',
  disabled,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'dark' | 'light'
  className?: string
  type?: 'button' | 'submit'
  disabled?: boolean
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-[15px] font-bold transition disabled:opacity-50 ${
        variant === 'dark' ? 'bg-forest text-white hover:bg-[#0f3326]' : 'bg-white text-ink ring-1 ring-line hover:bg-lemon-soft'
      } ${className}`}
    >
      {children}
    </button>
  )
}

/** Action principale : en bas de l'écran sur téléphone, dans le flux sur ordinateur. */
export function MobileAction({ children }: { children: ReactNode }) {
  return (
    <div className="pb-safe fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-white via-white to-white/0 px-page pt-6 md:static md:bg-none md:p-0">
      {children}
    </div>
  )
}

export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[15px] text-ink">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#1f5e46]" />
      <span>{children}</span>
    </label>
  )
}
