'use client'

import { useEffect, useState, useCallback } from 'react'
import { RefreshCw, Briefcase } from 'lucide-react'
import { usePortfolioStore } from '@/store/portfolio'
import { PositionsTable } from '@/components/portfolio/PositionsTable'
import { PortfolioPieChart } from '@/components/portfolio/PortfolioPieChart'
import { AddPositionForm } from '@/components/portfolio/AddPositionForm'
import { StatCard } from '@/components/ui/StatCard'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatPrice, formatPercent, getPriceColorClass } from '@/lib/utils'

type QuoteData = {
  regularMarketPrice: number | null
  regularMarketChange: number | null
  regularMarketChangePercent: number | null
  symbol: string
}

type QuoteMap = Record<string, { price: number | null; changePercent: number | null }>

export default function PortfolioPage() {
  const { positions, loaded, removePosition, updatePosition } = usePortfolioStore()
  const [quotes, setQuotes] = useState<QuoteMap>({})
  const [loading, setLoading] = useState(false)

  const fetchQuotes = useCallback(async () => {
    if (!positions.length) { setLoading(false); return }
    setLoading(true)
    const tickers = Array.from(new Set(positions.map((p) => p.ticker)))
    const results = await Promise.allSettled(
      tickers.map((t) =>
        fetch(`/api/quote?ticker=${t}`)
          .then((r) => r.json() as Promise<QuoteData>)
          .then((d) => [t, { price: d.regularMarketPrice, changePercent: d.regularMarketChangePercent }] as const)
      )
    )
    const map: QuoteMap = {}
    results.forEach((r) => {
      if (r.status === 'fulfilled') {
        const [t, data] = r.value
        map[t] = data
      }
    })
    setQuotes(map)
    setLoading(false)
  }, [positions])

  useEffect(() => {
    if (loaded) fetchQuotes()
  }, [loaded, fetchQuotes])

  let totalCost = 0
  let totalValue = 0
  let dayChange = 0

  positions.forEach((p) => {
    const q = quotes[p.ticker]
    totalCost += p.shares * p.buyPrice
    if (q?.price) {
      totalValue += p.shares * q.price
    }
  })

  const pieData = positions
    .filter((p) => quotes[p.ticker]?.price != null)
    .map((p) => ({
      ticker: p.ticker,
      name: p.ticker,
      value: p.shares * (quotes[p.ticker]?.price ?? p.buyPrice),
    }))
    .sort((a, b) => b.value - a.value)

  const totalReturn = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0
  const totalGain = totalValue - totalCost

  positions.forEach((p) => {
    const q = quotes[p.ticker]
    if (q?.price && q?.changePercent != null) {
      dayChange += p.shares * (q.price / (1 + q.changePercent / 100)) * (q.changePercent / 100)
    }
  })

  if (!loaded) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-3">
          <Briefcase className="w-6 h-6 text-accent" />
          <div>
            <h1 className="text-2xl font-semibold text-text-primary">Portfolio</h1>
            <p className="text-text-secondary text-sm">{positions.length} posición{positions.length !== 1 ? 'es' : ''}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchQuotes}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-text-secondary hover:text-text-primary border border-border rounded-lg hover:border-accent/30 transition-all duration-150 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <AddPositionForm />
        </div>
      </div>

      {/* Stats */}
      {positions.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Inversión inicial" value={formatPrice(totalCost)} />
          <StatCard
            label="Valor actual"
            value={formatPrice(totalValue)}
          />
          <StatCard
            label="Retorno total"
            value={formatPrice(totalGain)}
            sub={formatPercent(totalReturn)}
            valueClassName={getPriceColorClass(totalGain)}
          />
          <StatCard
            label="Cambio hoy"
            value={formatPrice(dayChange)}
            valueClassName={getPriceColorClass(dayChange)}
          />
        </div>
      )}

      {/* Chart + Table */}
      {positions.length > 0 ? (
        <>
          {pieData.length > 0 && <PortfolioPieChart data={pieData} />}
          <PositionsTable
            positions={positions}
            quotes={quotes}
            totalValue={totalValue}
            onRemove={removePosition}
            onUpdate={updatePosition}
          />
        </>
      ) : (
        <div className="bg-card border border-border rounded-xl p-16 text-center">
          <Briefcase className="w-12 h-12 text-text-secondary mx-auto mb-4" />
          <h2 className="text-text-primary font-medium mb-2">Portfolio vacío</h2>
          <p className="text-text-secondary text-sm mb-6">Agregá tu primera posición para empezar a hacer seguimiento de tus inversiones.</p>
          <AddPositionForm />
        </div>
      )}
    </div>
  )
}
