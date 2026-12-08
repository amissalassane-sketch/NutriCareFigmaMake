/** Interrupteur : vert foncé quand il est activé. */
export default function Switch({
  checked,
  onChange,
  labelledBy,
  describedBy,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  labelledBy: string
  describedBy?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onClick={() => onChange(!checked)}
      className={`relative h-8 w-[52px] shrink-0 rounded-full transition ${checked ? 'bg-pine' : 'bg-line'}`}
    >
      <span
        aria-hidden
        className={`absolute top-1 size-6 rounded-full bg-white shadow-sm transition-[left] ${checked ? 'left-[24px]' : 'left-1'}`}
      />
    </button>
  )
}
