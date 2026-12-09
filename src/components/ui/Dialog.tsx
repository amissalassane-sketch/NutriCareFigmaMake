import { useEffect, useRef, type ReactNode } from 'react'

/** Fenêtre : panneau qui monte du bas sur téléphone, au centre sur ordinateur. */
export default function Dialog({
  open,
  title,
  onClose,
  children,
  actions,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  actions: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center lg:items-center lg:p-8">
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="sheet-up pb-safe px-page relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[32px] bg-canvas pt-3 outline-none lg:max-w-[480px] lg:animate-none lg:rounded-[32px] lg:p-8"
      >
        <span className="mx-auto block h-1.5 w-12 rounded-full bg-line lg:hidden" aria-hidden />
        <h2 id="dialog-title" className="mt-5 text-[26px] leading-tight text-ink lg:mt-0">
          {title}
        </h2>
        <div className="mt-3 text-[17px] text-muted">{children}</div>
        <div className="mt-8 flex flex-col gap-3 pb-4 lg:pb-0">{actions}</div>
      </div>
    </div>
  )
}
