import type { LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'

export type BottomNavItem<K extends string> = { key: K; label: string; icon: LucideIcon }

type Props<K extends string> = {
  items: BottomNavItem<K>[]
  active: K | null
  onSelect: (key: K) => void
  label: string
  /** Classes de visibilité, par exemple « lg:hidden ». */
  className?: string
}

/**
 * Barre du bas (téléphone) : fond forêt, une bosse au-dessus de l'onglet actif avec un rond citron.
 * Au changement d'onglet, la bosse glisse et l'icône monte dans le rond.
 * Hauteur fixe (64 px + zone de la barre d'accueil) : elle ne bouge jamais au défilement.
 */
export default function BottomNav<K extends string>({ items, active, onSelect, label, className = '' }: Props<K>) {
  const index = items.findIndex((i) => i.key === active)
  const style = { '--n': items.length, '--i': Math.max(0, index) } as CSSProperties
  return (
    <nav aria-label={label} style={style} className={`fixed inset-x-0 bottom-0 z-30 ${className}`}>
      <div className="relative bg-forest" style={{ paddingBottom: 'var(--safe-bottom)' }}>
        {index >= 0 && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[var(--nav-h)] px-page">
            <div className="relative h-full">
              <div className="nav-bump absolute inset-y-0 left-0">
                <svg viewBox="0 0 120 32" className="absolute left-1/2 top-[-31px] h-8 w-[120px] -translate-x-1/2 fill-forest">
                  <path d="M0 32 C 26 32 30 0 60 0 C 90 0 94 32 120 32 Z" />
                </svg>
                <span className="absolute left-1/2 top-[-26px] size-[52px] -translate-x-1/2 rounded-full bg-lemon" />
              </div>
            </div>
          </div>
        )}
        <div className="relative grid h-[var(--nav-h)] px-page" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {items.map(({ key, label: text, icon: Icon }) => {
            const on = key === active
            return (
              <button
                key={key}
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => onSelect(key)}
                className="nav-item flex min-w-0 flex-col items-center justify-start gap-1 pt-3"
              >
                <span className={`nav-icon flex size-6 items-center justify-center ${on ? 'text-ink' : 'text-white/75'}`}>
                  <Icon size={24} strokeWidth={2} aria-hidden />
                </span>
                <span className={`max-w-full truncate text-[13px] leading-4 ${on ? 'font-bold text-lemon' : 'text-white/75'}`}>{text}</span>
              </button>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
