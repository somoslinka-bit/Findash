'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Search, Loader2 } from 'lucide-react'
import { cn, debounce } from '@/lib/utils'

export type TickerResult = {
  symbol: string
  shortName: string
  longName: string
  exchange: string
  type: string
}

type Props = {
  value: string
  onChange: (value: string) => void
  onSelect?: (result: TickerResult) => void
  onEnter?: () => void
  placeholder?: string
  disabled?: boolean
  className?: string
  inputClassName?: string
  autoFocus?: boolean
}

export function TickerInput({
  value,
  onChange,
  onSelect,
  onEnter,
  placeholder = 'Ticker (ej: AAPL)',
  disabled,
  className,
  inputClassName,
  autoFocus,
}: Props) {
  const [results, setResults] = useState<TickerResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const wrapRef = useRef<HTMLDivElement>(null)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const search = useCallback(
    debounce(async (q: string) => {
      if (!q.trim()) { setResults([]); setOpen(false); setLoading(false); return }
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
        const data = await res.json() as { results: TickerResult[] }
        const r = data.results ?? []
        setResults(r)
        setOpen(r.length > 0)
        setActiveIdx(-1)
      } catch {
        setResults([])
        setOpen(false)
      } finally {
        setLoading(false)
      }
    }, 300),
    []
  )

  useEffect(() => {
    if (value.length >= 1) search(value)
    else { setResults([]); setOpen(false) }
  }, [value, search])

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  function handleSelect(r: TickerResult) {
    onChange(r.symbol)
    setOpen(false)
    setResults([])
    onSelect?.(r)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === 'Enter') onEnter?.()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => Math.max(i - 1, -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (activeIdx >= 0 && results[activeIdx]) handleSelect(results[activeIdx])
      else if (results.length > 0) handleSelect(results[0])
      else onEnter?.()
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={wrapRef} className={cn('relative', className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted animate-spin" />
        )}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
          className={cn(
            'w-full bg-bg border border-border rounded-lg pl-9 pr-8 py-2.5 text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-muted disabled:opacity-50',
            inputClassName
          )}
        />
      </div>

      {open && results.length > 0 && (
        <ul
          className="absolute z-50 top-full mt-1 w-full bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
          style={{ minWidth: '260px' }}
        >
          {results.slice(0, 7).map((r, i) => (
            <li key={r.symbol}>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); handleSelect(r) }}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-2.5 transition-colors duration-75 cursor-pointer text-left border-b border-border last:border-0',
                  i === activeIdx ? 'bg-accent/10' : 'hover:bg-card-hover'
                )}
              >
                <span className="text-accent font-bold text-xs w-14 flex-shrink-0 tracking-wide">{r.symbol}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary truncate leading-tight">{r.shortName || r.longName}</p>
                  <p className="text-xs text-muted">{r.exchange}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
