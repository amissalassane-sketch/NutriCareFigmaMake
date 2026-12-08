import { Leaf } from 'lucide-react'

/** Logo NutriCare : carré vert arrondi avec une feuille, nom en Outfit. */
export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const sm = size === 'sm'
  return (
    <span className="flex shrink-0 items-center gap-2.5">
      <span
        className={`flex items-center justify-center rounded-lg bg-pine text-lemon-soft ${sm ? 'size-8' : 'size-[30px]'}`}
      >
        <Leaf size={sm ? 18 : 17} strokeWidth={2} aria-hidden />
      </span>
      <span className={`font-title font-semibold text-ink ${sm ? 'text-lg' : 'text-xl'}`}>NutriCare</span>
    </span>
  )
}
