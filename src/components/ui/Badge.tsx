export type BadgeVariant = 'suivi' | 'change' | 'saute' | 'a-faire' | 'demo'

const styles: Record<BadgeVariant, { label: string; className: string }> = {
  suivi: { label: 'Suivi', className: 'bg-lemon-soft text-pine' },
  change: { label: 'Changé', className: 'bg-peach text-clay' },
  saute: { label: 'Sauté', className: 'bg-mist text-muted line-through decoration-1' },
  'a-faire': { label: 'À faire', className: 'bg-mist text-muted' },
  demo: { label: 'Données démo', className: 'bg-lemon-soft text-pine' },
}

/** Badge : capitales espacées, rayon 8 px. */
export default function Badge({ variant, label, compact = false }: { variant: BadgeVariant; label?: string; compact?: boolean }) {
  const s = styles[variant]
  return (
    <span
      className={`inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-lg font-bold uppercase leading-none ${compact ? 'px-2 text-[12px] tracking-[0.05em] sm:px-2.5 sm:text-[13px] sm:tracking-[0.08em]' : 'px-2.5 text-[13px] tracking-[0.08em]'} ${s.className}`}
    >
      {label ?? s.label}
    </span>
  )
}
