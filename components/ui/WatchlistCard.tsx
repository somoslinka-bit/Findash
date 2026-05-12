'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { TrendingUp, TrendingDown, X, Plus } from 'lucide-react'
import { cn, formatPrice, formatPercent, getPriceColorClass } from '@/lib/utils'
import { useWatchlistStore } from '@/store/watchlist'
import { Skeleton } from '@/components/ui/Skeleton'
import { TickerInput, type TickerResult } from '@/components/ui/TickerInput'

type Quote = {
  symbol: string
  shortName: string | null
  regularMarketPrice: number | null
  regularMarketChange: number | null
  regularMarketChangePercent: number | null
}

function WatchlistItem({ ticker, onRemove }: { ticker: string; onRemove: () => void }) {
  const [quote, setQuote] = useState<Quote | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/quote?ticker=${ticker}`)
      .then((r) => r.json())
      .then((d: Quote) => setQuote(d))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [ticker])

  if (loading) {
    return (
      <div className="flex items-center justify-between px-4 py-3 border-b border-border last:border-0">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-20" />
      </div>
    )
  }

  const pct = quote?.regularMarketChangePercent
  const isUp = pct != null && pct >= 0

  return (
    <div className="flex items-center justify-between px-4 py-3 hover:bg-card-hover transition-colors duration-100 border-b border-border last:border-0 group">
      <Link href={`/stock/${ticker}`} className="flex items-center gap-3 flex-1 min-w-0">
        <div className={cn(
          'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0',
          isUp ? 'bg-positive/10' : 'bg-negative/10'
        )}>
          {isUp
            ? <TrendingUp className="w-3.5 h-3.5 text-positive" />
            : <TrendingDown className="w-3.5 h-3.5 text-negative" />
          }
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-accent">{ticker}</p>
          <p className="text-xs text-text-secondary truncate">{quote?.shortName ?? '—'}</p>
        </div>
      </Link>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-medium number-font">{quote?.regularMarketPrice != null ? formatPrice(quote.regularMarketPrice) : '—'}</p>
          <p className={cn('text-xs number-font', getPriceColorClass(pct))}>
            {pct != null ? formatPercent(pct) : '—'}
          </p>
        </div>
        <button
          onClick={onRemove}
          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-negative/10 text-text-secondary hover:text-negative transition-all duration-150 cursor-pointer"
          aria-label={`Quitar ${ticker} de watchlist`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}

export function WatchlistCard() {
  const { tickers, loaded, remove, add } = useWatchlistStore()
  const [newTicker, setNewTicker] = useState('')

  function handleAdd(symbol?: string) {
    const t = (symbol ?? newTicker).trim().toUpperCase()
    if (t) { add(t); setNewTicker('') }
  }

  function handleSelect(r: TickerResult) {
    add(r.symbol)
    setNewTicker('')
  }

  if (!loaded) {
    return (
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <Skeleton className="h-5 w-24" />
        </div>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between px-4 py-3 border-b border-border">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-xl">
      {/* contenido con overflow-hidden para respetar bordes redondeados */}
      <div className="overflow-hidden rounded-t-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="text-sm font-medium text-text-secondary uppercase tracking-wider">Watchlist</h3>
          <span className="text-xs text-muted">{tickers.length} activos</span>
        </div>

        {tickers.length === 0 ? (
          <div className="px-4 py-6 text-center text-text-secondary text-sm">
            Tu watchlist está vacía
          </div>
        ) : (
          tickers.map((t) => (
            <WatchlistItem key={t} ticker={t} onRemove={() => remove(t)} />
          ))
        )}
      </div>

      {/* formulario fuera del overflow-hidden para que el dropdown no se corte */}
      <div className="flex gap-2 p-3 border-t border-border relative">
        <TickerInput
          value={newTicker}
          onChange={setNewTicker}
          onSelect={handleSelect}
          onEnter={() => handleAdd()}
          placeholder="Agregar ticker..."
          className="flex-1"
          inputClassName="text-xs py-2"
        />
        <button
          type="button"
          onClick={() => handleAdd()}
          className="p-2 bg-accent hover:bg-accent-hover rounded-lg text-white transition-colors cursor-pointer"
          aria-label="Agregar a watchlist"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
