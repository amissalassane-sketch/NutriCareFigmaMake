import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'

export const CODE_LENGTH = 6
const clean = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '')

type Props = {
  value: string[]
  onChange: (value: string[]) => void
  onSubmit: () => void
  invalid?: boolean
  firstRef?: React.RefObject<HTMLInputElement | null>
}

/** 6 cases du code d'invitation : passage automatique, collage, retour arrière. */
export default function CodeCells({ value, onChange, onSubmit, invalid = false, firstRef }: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([])

  const fill = (start: number, chars: string) => {
    const next = [...value]
    chars
      .slice(0, CODE_LENGTH - start)
      .split('')
      .forEach((c, k) => (next[start + k] = c))
    onChange(next)
    refs.current[Math.min(start + chars.length, CODE_LENGTH - 1)]?.focus()
  }

  const onInput = (i: number, raw: string) => {
    const chars = clean(raw)
    if (!chars) {
      const next = [...value]
      next[i] = ''
      onChange(next)
      return
    }
    fill(i, chars.slice(-1))
  }

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[i] && i > 0) {
      e.preventDefault()
      const next = [...value]
      next[i - 1] = ''
      onChange(next)
      refs.current[i - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus()
    else if (e.key === 'ArrowRight' && i < CODE_LENGTH - 1) refs.current[i + 1]?.focus()
    else if (e.key === 'Enter') onSubmit()
  }

  const onPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const chars = clean(e.clipboardData.getData('text'))
    if (chars) fill(chars.length >= CODE_LENGTH ? 0 : i, chars)
  }

  return (
    <div role="group" aria-label="Code d'invitation" className="flex gap-2">
      {value.map((c, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el
            if (i === 0 && firstRef) firstRef.current = el
          }}
          value={c}
          onChange={(e) => onInput(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={(e) => onPaste(i, e)}
          onFocus={(e) => e.target.select()}
          aria-label={`Caractère ${i + 1} sur ${CODE_LENGTH}`}
          aria-invalid={invalid || undefined}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className={`h-16 w-0 min-w-0 flex-1 rounded-2xl border-2 bg-white text-center font-title text-[30px] font-semibold uppercase text-ink caret-pine outline-none transition focus:border-forest ${
            invalid ? 'border-amber' : 'border-transparent'
          }`}
        />
      ))}
    </div>
  )
}
