'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, TrendingUp } from 'lucide-react'
import { cn, debounce } from '@/lib/utils'
import { Skeleton } from '@/components/ui/Skeleton'

type SearchResult = {
  symbol: string
  shortName: string
  longName: string
  exchange: string
  type: string
}

export function SearchBar() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const search = useCallback(
    debounce(async (q: string) => {
      if (!q.trim()) { setResults([]); setLoading(false); return }
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
        const data = await res.json() as { results: SearchResult[] }
        setResults(data.results ?? [])
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 350),
    []
  )

  useEffect(() => {
    if (query.length > 0) {
      setOpen(true)
      search(query)
    } else {
      setOpen(false)
      setResults([])
    }
  }, [query, search])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function handleSelect(symbol: string) {
    setQuery('')
    setOpen(false)
    router.push(`/stock/${symbol}`)
  }

  return (
    <div ref={ref} className="relative w-full max-w-lg">
      <div className={cn(
        'flex items-center gap-2 bg-card border rounded-xl px-4 py-2.5 transition-colors duration-150',
        open ? 'border-accent/50' : 'border-border hover:border-border/80'
      )}>
        <Search className="w-4 h-4 text-text-secondary flex-shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar ticker o empresa... (ej: AAPL, Tesla)"
          className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-muted outline-none min-w-0"
          aria-label="Buscar activos financieros"
          onKeyDown={(e) => {
            if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur() }
            if (e.key === 'Enter' && results.length > 0) handleSelect(results[0].symbol)
          }}
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setOpen(false) }}
            className="text-text-secondary hover:text-text-primary transition-colors duration-150 cursor-pointer"
            aria-label="Limpiar búsqueda"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute top-full mt-2 w-full bg-card border border-border rounded-xl shadow-2xl z-50 overflow-hidden animate-slide-up">
          {loading ? (
            <div className="p-4 space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="w-12 h-10" />
                  <Skeleton className="flex-1 h-10" />
                </div>
              ))}
            </div>
          ) : results.length > 0 ? (
            <ul role="listbox">
              {results.map((r) => (
                <li key={r.symbol}>
                  <button
                    onClick={() => handleSelect(r.symbol)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-card-hover transition-colors duration-100 cursor-pointer text-left"
                    role="option"
                  >
                    <div className="w-12 flex-shrink-0">
                      <span className="text-accent font-semibold text-sm">{r.symbol}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-text-primary truncate">{r.shortName || r.longName}</p>
                      <p className="text-xs text-text-secondary">{r.exchange} · {r.type}</p>
                    </div>
                    <TrendingUp className="w-4 h-4 text-text-secondary flex-shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          ) : query.length > 0 ? (
            <div className="px-4 py-6 text-center text-text-secondary text-sm">
              No se encontraron resultados para &quot;{query}&quot;
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
