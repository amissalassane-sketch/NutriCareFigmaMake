import { Database } from 'lucide-react'

/** Rappel permanent dans les apps Pro et patient : toutes les données sont fictives. */
export default function DemoBadge() {
  return (
    <div
      role="note"
      className="pointer-events-none fixed right-4 top-4 z-50 flex h-8 items-center gap-2 rounded-full border border-line bg-white/95 px-3 text-pine shadow-sm lg:right-6 lg:top-auto lg:bottom-6"
    >
      <Database size={14} strokeWidth={2} aria-hidden />
      <span className="text-[11px] font-bold uppercase tracking-[0.08em]">Données démo</span>
    </div>
  )
}
