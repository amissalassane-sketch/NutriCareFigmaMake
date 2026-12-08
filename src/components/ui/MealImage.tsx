import { useState } from 'react'
import { Utensils } from 'lucide-react'

/** Photo du plat ; si elle manque ou ne charge pas, une tuile avec l'icône repas. */
export default function MealImage({ src, className = '' }: { src?: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed)
    return (
      <span aria-hidden className={`flex shrink-0 items-center justify-center bg-lemon-soft text-pine ${className}`}>
        <Utensils size={24} strokeWidth={2} />
      </span>
    )
  return <img src={src} alt="" onError={() => setFailed(true)} className={`shrink-0 object-cover ${className}`} />
}
