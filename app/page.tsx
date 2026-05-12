'use client'

import { useEffect, useState } from 'react'
import { SearchBar } from '@/components/layout/SearchBar'
import { WatchlistCard } from '@/components/ui/WatchlistCard'
import { NewsFeed } from '@/components/stock/NewsFeed'
import { StatCard } from '@/components/ui/StatCard'
import { usePortfolioStore } from '@/store/portfolio'
import { formatPrice, formatPercent, getPriceColorClass, cn } from '@/lib/utils'
import { Activity, TrendingUp, Newspaper, Briefcase } from 'lucide-react'
import Link from 'next/link'

type QuoteData = {
  regularMarketPrice: number | null
  regularMarketChange: number | null
  regularMarketChangePercent: number | null
  symbol: string
}

function PortfolioSummary() {
  const { positions, loaded } = usePortfolioStore()
  const [quotes, setQuotes] = useState<Record<string, QuoteData>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!loaded || !positions.length) { setLoading(false); return }
    const tickers = Array.from(new Set(positions.map((p) => p.ticker)))
    Promise.all(
      tickers.map((t) =>
        fetch(`/api/quote?ticker=${t}`)
          .then((r) => r.json() as Promise<QuoteData>)
          .then((d) => [t, d] as const)
          .catch(() => [t, null] as const)
      )
    ).then((results) => {
      const map: Record<string, QuoteData> = {}
      results.forEach(([t, d]) => { if (d) map[t] = d })
      setQuotes(map)
    }).finally(() => setLoading(false))
  }, [positions, loaded])

  if (!loaded || loading) {
    return (
      <div className="bg-card border border-border rounded-xl p-5 space-y-2">
        <div className="skeleton h-4 w-24" />
        <div className="skeleton h-8 w-32" />
        <div className="skeleton h-3 w-20" />
      </div>
    )
  }

  if (!positions.length) {
    return (
      <Link href="/portfolio" className="block bg-card border border-border rounded-xl p-5 hover:border-accent/30 transition-colors cursor-pointer group">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-sm font-medium text-text-primary group-hover:text-accent transition-colors">Portfolio vacío</p>
            <p className="text-xs text-text-secondary">Hacé click para agregar posiciones</p>
          </div>
        </div>
      </Link>
    )
  }

  let totalCost = 0
  let totalValue = 0
  let dayChange = 0

  positions.forEach((p) => {
    const q = quotes[p.ticker]
    totalCost += p.shares * p.buyPrice
    if (q?.regularMarketPrice) {
      totalValue += p.shares * q.regularMarketPrice
      if (q.regularMarketChange) {
        dayChange += p.shares * q.regularMarketChange
      }
    }
  })

  const totalReturn = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0
  const totalGain = totalValue - totalCost

  return (
    <Link href="/portfolio" className="block">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="Valor total"
          value={formatPrice(totalValue)}
          className="cursor-pointer hover:border-accent/30"
        />
        <StatCard
          label="Ganancia total"
          value={formatPrice(totalGain)}
          sub={formatPercent(totalReturn)}
          valueClassName={getPriceColorClass(totalGain)}
          className="cursor-pointer hover:border-accent/30"
        />
        <StatCard
          label="Cambio hoy"
          value={formatPrice(dayChange)}
          valueClassName={getPriceColorClass(dayChange)}
          className="cursor-pointer hover:border-accent/30"
        />
        <StatCard
          label="Posiciones"
          value={String(positions.length)}
          sub="activos distintos"
          className="cursor-pointer hover:border-accent/30"
        />
      </div>
    </Link>
  )
}

export default function DashboardPage() {
  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary flex items-center gap-2">
            <Activity className="w-6 h-6 text-accent" />
            FinDash
          </h1>
          <p className="text-text-secondary text-sm mt-0.5">Dashboard financiero personal</p>
        </div>
        <SearchBar />
      </div>

      {/* Portfolio summary */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-text-secondary" />
          <h2 className="text-sm font-medium text-text-secondary uppercase tracking-wider">Portfolio</h2>
          <Link href="/portfolio" className="ml-auto text-xs text-accent hover:underline">Ver detalle →</Link>
        </div>
        <PortfolioSummary />
      </section>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Watchlist */}
        <div className="lg:col-span-1">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-text-secondary" />
            <h2 className="text-sm font-medium text-text-secondary uppercase tracking-wider">Watchlist</h2>
          </div>
          <WatchlistCard />
        </div>

        {/* News */}
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <Newspaper className="w-4 h-4 text-text-secondary" />
            <h2 className="text-sm font-medium text-text-secondary uppercase tracking-wider">Noticias globales</h2>
            <Link href="/news" className="ml-auto text-xs text-accent hover:underline">Ver más →</Link>
          </div>
          <NewsFeed limit={6} />
        </div>
      </div>
    </div>
  )
}
