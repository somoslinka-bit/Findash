'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Plus, Star, StarOff, ExternalLink, Globe } from 'lucide-react'
import { cn, formatPrice, formatPercent, formatMarketCap, formatVolume, getPriceColorClass } from '@/lib/utils'
import { PriceChart } from '@/components/stock/PriceChart'
import { FundamentalsCard } from '@/components/stock/FundamentalsCard'
import { NewsFeed } from '@/components/stock/NewsFeed'
import { AIAnalysis } from '@/components/stock/AIAnalysis'
import { Skeleton } from '@/components/ui/Skeleton'
import { Badge } from '@/components/ui/Badge'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { useWatchlistStore } from '@/store/watchlist'
import { usePortfolioStore } from '@/store/portfolio'
import type { QuoteResult, FundamentalsResult } from '@/lib/yahoo'

export default function StockPage() {
  const { ticker } = useParams<{ ticker: string }>()
  const [quote, setQuote] = useState<QuoteResult | null>(null)
  const [fundamentals, setFundamentals] = useState<FundamentalsResult | null>(null)
  const [loadingQuote, setLoadingQuote] = useState(true)
  const [loadingFundamentals, setLoadingFundamentals] = useState(true)
  const [error, setError] = useState('')

  const { toggle, has } = useWatchlistStore()
  const { addPosition } = usePortfolioStore()
  const inWatchlist = has(ticker)

  useEffect(() => {
    if (!ticker) return
    setLoadingQuote(true)
    setError('')
    fetch(`/api/quote?ticker=${ticker}`)
      .then((r) => r.json())
      .then((d: QuoteResult & { error?: string }) => {
        if (d.error) setError(d.error)
        else setQuote(d)
      })
      .catch(() => setError('No se pudo cargar el activo'))
      .finally(() => setLoadingQuote(false))

    setLoadingFundamentals(true)
    fetch(`/api/fundamentals?ticker=${ticker}`)
      .then((r) => r.json())
      .then((d: FundamentalsResult) => setFundamentals(d))
      .catch(() => {})
      .finally(() => setLoadingFundamentals(false))
  }, [ticker])

  const pct = quote?.regularMarketChangePercent
  const change = quote?.regularMarketChange

  return (
    <div className="space-y-5 pb-20 lg:pb-0">
      {/* Back */}
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary transition-colors cursor-pointer">
        <ArrowLeft className="w-4 h-4" />
        Dashboard
      </Link>

      {error && <ErrorMessage message={error} />}

      {/* Header */}
      <div className="bg-card border border-border rounded-xl p-5">
        {loadingQuote ? (
          <div className="space-y-3">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-4 w-64" />
          </div>
        ) : quote ? (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-text-primary">{ticker.toUpperCase()}</h1>
                {fundamentals?.sector && (
                  <Badge variant="accent">{fundamentals.sector}</Badge>
                )}
                {quote.exchange && (
                  <Badge variant="neutral">{quote.exchange}</Badge>
                )}
              </div>
              <p className="text-text-secondary text-sm mb-3">{quote.longName ?? quote.shortName}</p>

              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-bold number-font">
                  {formatPrice(quote.regularMarketPrice)}
                </span>
                <div className={cn('flex flex-col', getPriceColorClass(pct))}>
                  <span className="text-lg font-medium number-font">
                    {change != null ? (change >= 0 ? '+' : '') + formatPrice(change) : '—'}
                  </span>
                  <span className="text-sm number-font">{pct != null ? formatPercent(pct) : '—'}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-1 mt-3 text-sm text-text-secondary">
                <span>Volumen: <span className="text-text-primary number-font">{formatVolume(quote.regularMarketVolume)}</span></span>
                <span>Market Cap: <span className="text-text-primary number-font">{formatMarketCap(quote.marketCap)}</span></span>
                <span>Open: <span className="text-text-primary number-font">{formatPrice(quote.regularMarketOpen)}</span></span>
                <span>Prev. Close: <span className="text-text-primary number-font">{formatPrice(quote.regularMarketPreviousClose)}</span></span>
                <span>Day High: <span className="text-positive number-font">{formatPrice(quote.regularMarketDayHigh)}</span></span>
                <span>Day Low: <span className="text-negative number-font">{formatPrice(quote.regularMarketDayLow)}</span></span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => toggle(ticker)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all duration-150 cursor-pointer',
                  inWatchlist
                    ? 'border-accent/50 bg-accent/10 text-accent'
                    : 'border-border hover:border-accent/30 text-text-secondary hover:text-text-primary'
                )}
              >
                {inWatchlist ? <StarOff className="w-4 h-4" /> : <Star className="w-4 h-4" />}
                {inWatchlist ? 'En watchlist' : 'Watchlist'}
              </button>
              <button
                onClick={() => {
                  const p = quote.regularMarketPrice
                  if (p) {
                    addPosition({
                      ticker: ticker.toUpperCase(),
                      name: quote.shortName ?? ticker,
                      shares: 1,
                      buyPrice: p,
                      buyDate: new Date().toISOString().split('T')[0],
                    })
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-accent hover:bg-accent-hover text-white transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Al portfolio
              </button>
              {fundamentals?.website && (
                <a
                  href={fundamentals.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-border hover:border-accent/30 text-text-secondary hover:text-text-primary transition-colors duration-150 cursor-pointer"
                >
                  <Globe className="w-4 h-4" />
                  Sitio web
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* Description */}
      {fundamentals?.description && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-xs text-text-secondary font-medium uppercase tracking-wider mb-2">Sobre la empresa</h3>
          <p className="text-sm text-text-secondary leading-relaxed line-clamp-4">{fundamentals.description}</p>
        </div>
      )}

      {/* Chart */}
      <PriceChart ticker={ticker} currentPrice={quote?.regularMarketPrice} />

      {/* Fundamentals + AI */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <FundamentalsCard data={fundamentals} loading={loadingFundamentals} />
        <AIAnalysis ticker={ticker} fundamentals={fundamentals} />
      </div>

      {/* News */}
      <div>
        <h2 className="text-sm font-medium text-text-secondary uppercase tracking-wider mb-3">
          Noticias recientes · {ticker.toUpperCase()}
        </h2>
        <NewsFeed ticker={ticker} limit={8} />
      </div>
    </div>
  )
}
