'use client'

import { useEffect, useState, useMemo, useRef } from 'react'
import Link from 'next/link'
import { Star, Plus, X, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react'
import { cn, formatPrice, formatPercent, formatMarketCap, formatNumber, getPriceColorClass } from '@/lib/utils'
import { useWatchlistStore } from '@/store/watchlist'
import { TickerInput, type TickerResult } from '@/components/ui/TickerInput'
import { Skeleton } from '@/components/ui/Skeleton'

type WatchlistRow = {
  ticker: string
  name: string | null
  sector: string | null
  price: number | null
  changePercent: number | null
  marketCap: number | null
  pe: number | null
  beta: number | null
}

export default function WatchlistPage() {
  const { tickers, loaded, add, remove } = useWatchlistStore()
  const [rows, setRows] = useState<WatchlistRow[]>([])
  const [fetching, setFetching] = useState(false)
  const [newTicker, setNewTicker] = useState('')
  const [sectorFilter, setSectorFilter] = useState('Todos')
  const prevKeyRef = useRef('')

  async function loadRows(tickerList: string[]) {
    if (!tickerList.length) { setRows([]); return }
    setFetching(true)
    const results = await Promise.all(
      tickerList.map(async (t) => {
        try {
          const [quoteRes, fundRes] = await Promise.allSettled([
            fetch(`/api/quote?ticker=${t}`).then((r) => r.json()),
            fetch(`/api/fundamentals?ticker=${t}`).then((r) => r.json()),
          ])
          const q = quoteRes.status === 'fulfilled' ? quoteRes.value : {}
          const f = fundRes.status === 'fulfilled' ? fundRes.value : {}
          return {
            ticker: t,
            name: q?.shortName ?? null,
            sector: f?.sector ?? null,
            price: q?.regularMarketPrice ?? null,
            changePercent: q?.regularMarketChangePercent ?? null,
            marketCap: q?.marketCap ?? null,
            pe: f?.trailingPE ?? null,
            beta: f?.beta ?? null,
          } as WatchlistRow
        } catch {
          return { ticker: t, name: null, sector: null, price: null, changePercent: null, marketCap: null, pe: null, beta: null }
        }
      })
    )
    setRows(results)
    setFetching(false)
  }

  useEffect(() => {
    if (!loaded) return
    const key = tickers.join(',')
    if (key === prevKeyRef.current) return
    prevKeyRef.current = key
    loadRows(tickers)
  }, [loaded, tickers])

  function handleSelect(r: TickerResult) {
    add(r.symbol)
    setNewTicker('')
  }

  function handleAdd() {
    const t = newTicker.trim().toUpperCase()
    if (t) { add(t); setNewTicker('') }
  }

  function handleRemove(ticker: string) {
    remove(ticker)
    setRows((prev) => prev.filter((r) => r.ticker !== ticker))
  }

  const sectors = useMemo(() => {
    const unique = Array.from(new Set(rows.map((r) => r.sector).filter(Boolean) as string[]))
    return ['Todos', ...unique.sort()]
  }, [rows])

  useEffect(() => {
    if (sectorFilter !== 'Todos' && !sectors.includes(sectorFilter)) setSectorFilter('Todos')
  }, [sectors, sectorFilter])

  const filtered = useMemo(
    () => sectorFilter === 'Todos' ? rows : rows.filter((r) => r.sector === sectorFilter),
    [rows, sectorFilter]
  )

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-center justify-between pt-2 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Star className="w-6 h-6 text-accent" />
          <div>
            <h1 className="text-2xl font-semibold text-text-primary">Seguimientos</h1>
            <p className="text-text-secondary text-sm">{tickers.length} activo{tickers.length !== 1 ? 's' : ''} en watchlist</p>
          </div>
        </div>
        <button
          onClick={() => { prevKeyRef.current = ''; loadRows(tickers) }}
          disabled={fetching || !tickers.length}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-card-hover border border-border text-sm transition-colors cursor-pointer disabled:opacity-40"
        >
          <RefreshCw className={cn('w-4 h-4', fetching && 'animate-spin')} />
          Actualizar
        </button>
      </div>

      {/* Agregar ticker */}
      <div className="bg-card border border-border rounded-xl p-4">
        <p className="text-xs text-text-secondary font-medium mb-3 uppercase tracking-wider">Agregar activo</p>
        <div className="flex gap-2">
          <TickerInput
            value={newTicker}
            onChange={setNewTicker}
            onSelect={handleSelect}
            onEnter={handleAdd}
            placeholder="Ticker o empresa (ej: AAPL, Tesla...)"
            className="flex-1"
          />
          <button
            onClick={handleAdd}
            disabled={!newTicker.trim()}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            Agregar
          </button>
        </div>
      </div>

      {/* Filtros por sector */}
      {sectors.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {sectors.map((s) => (
            <button
              key={s}
              onClick={() => setSectorFilter(s)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-150 cursor-pointer',
                sectorFilter === s
                  ? 'bg-accent text-white border-accent'
                  : 'text-text-secondary border-border hover:text-text-primary hover:bg-card-hover'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Tabla */}
      {!loaded || fetching ? (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-border">
            <Skeleton className="h-4 w-32" />
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4 border-b border-border last:border-0">
              <Skeleton className="h-7 w-7 rounded-lg" />
              <Skeleton className="h-4 w-14" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-4 w-16 ml-auto" />
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </div>
      ) : tickers.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-16 text-center">
          <Star className="w-12 h-12 text-text-secondary mx-auto mb-4" />
          <p className="text-text-primary font-medium mb-2">Tu watchlist está vacía</p>
          <p className="text-text-secondary text-sm">Usá el buscador de arriba para agregar activos.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center">
          <p className="text-text-primary font-medium mb-1">Sin resultados</p>
          <p className="text-text-secondary text-sm">No hay activos en el rubro "{sectorFilter}".</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-bg/40">
                  <th className="px-5 py-3 text-left text-xs text-text-secondary font-medium uppercase tracking-wider w-10"></th>
                  <th className="px-3 py-3 text-left text-xs text-text-secondary font-medium uppercase tracking-wider">Ticker</th>
                  <th className="px-3 py-3 text-left text-xs text-text-secondary font-medium uppercase tracking-wider">Empresa</th>
                  <th className="px-3 py-3 text-left text-xs text-text-secondary font-medium uppercase tracking-wider">Rubro</th>
                  <th className="px-3 py-3 text-right text-xs text-text-secondary font-medium uppercase tracking-wider">Precio</th>
                  <th className="px-3 py-3 text-right text-xs text-text-secondary font-medium uppercase tracking-wider">Var. hoy</th>
                  <th className="px-3 py-3 text-right text-xs text-text-secondary font-medium uppercase tracking-wider">Mkt Cap</th>
                  <th className="px-3 py-3 text-right text-xs text-text-secondary font-medium uppercase tracking-wider">P/E</th>
                  <th className="px-3 py-3 text-right text-xs text-text-secondary font-medium uppercase tracking-wider">Beta</th>
                  <th className="px-5 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const isUp = row.changePercent != null && row.changePercent >= 0
                  return (
                    <tr key={row.ticker} className="border-b border-border last:border-0 hover:bg-card-hover transition-colors duration-100 group">
                      <td className="px-5 py-3.5">
                        <div className={cn(
                          'w-7 h-7 rounded-lg flex items-center justify-center',
                          isUp ? 'bg-positive/10' : 'bg-negative/10'
                        )}>
                          {isUp
                            ? <TrendingUp className="w-3.5 h-3.5 text-positive" />
                            : <TrendingDown className="w-3.5 h-3.5 text-negative" />
                          }
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <Link href={`/stock/${row.ticker}`} className="font-bold text-accent hover:underline">
                          {row.ticker}
                        </Link>
                      </td>
                      <td className="px-3 py-3.5 text-text-primary max-w-[180px] truncate">{row.name ?? '—'}</td>
                      <td className="px-3 py-3.5">
                        {row.sector
                          ? <span className="px-2 py-0.5 rounded-full text-xs bg-accent/10 text-accent font-medium whitespace-nowrap">{row.sector}</span>
                          : <span className="text-text-secondary">—</span>
                        }
                      </td>
                      <td className="px-3 py-3.5 text-right number-font font-medium text-text-primary">
                        {row.price != null ? formatPrice(row.price) : '—'}
                      </td>
                      <td className={cn('px-3 py-3.5 text-right number-font font-medium', getPriceColorClass(row.changePercent))}>
                        {row.changePercent != null ? formatPercent(row.changePercent) : '—'}
                      </td>
                      <td className="px-3 py-3.5 text-right number-font text-text-secondary">
                        {formatMarketCap(row.marketCap)}
                      </td>
                      <td className="px-3 py-3.5 text-right number-font text-text-secondary">
                        {formatNumber(row.pe)}
                      </td>
                      <td className="px-3 py-3.5 text-right number-font text-text-secondary">
                        {formatNumber(row.beta)}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => handleRemove(row.ticker)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-negative/10 text-text-secondary hover:text-negative transition-all duration-150 cursor-pointer"
                          aria-label={`Quitar ${row.ticker}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
