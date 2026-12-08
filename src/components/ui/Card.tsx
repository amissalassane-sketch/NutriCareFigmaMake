import type { HTMLAttributes } from 'react'

/** Carte blanche, rayon 24 px, marge intérieure 24 px. */
export default function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={`rounded-3xl bg-white p-6 ${className}`} />
}
