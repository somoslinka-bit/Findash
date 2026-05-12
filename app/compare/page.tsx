'use client'

import { useState, useCallback } from 'react'
import { Plus, X, BarChart2 } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts'
import { cn, formatPrice, formatMarketCap, formatPercent, formatNumber, CHART_COLORS, normalizeToBase100 } from '@/lib/utils'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { Skeleton } from '@/components/ui/Skeleton'
import { TickerInput } from '@/components/ui/TickerInput'

type Period = '1M' | '3M' | '6M' | '1Y' | '5Y'
const PERIODS: Period[] = ['1M', '3M', '6M', '1Y', '5Y']

type TickerData = {
  ticker: string
  name: string
  price: number | null
  changePercent: number | null
  marketCap: number | null
  pe: number | null
  eps: number | null
  dividendYield: number | null
  beta: number | null
  ytdChange: number | null
  series: { date: string; value: number }[]
  color: string
  error?: string
}

type ChartPoint = Record<string, number | string>

function buildChartData(tickers: TickerData[]): ChartPoint[] {
  if (!tickers.length) return []
  const allDates = Array.from(new Set(tickers.flatMap((t) => t.series.map((s) => s.date)))).sort()
  return allDates.map((date) => {
    const point: ChartPoint = { date }
    tickers.forEach((t) => {
      const found = t.series.find((s) => s.date === date)
      if (found) point[t.ticker] = found.value
    })
    return point
  })
}

function CompareTooltip({ active, payload, label }: {
  active?: boolean
  payload?: { name: string; value: number; color: string }[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-xl text-sm">
      <p className="text-text-secondary mb-2 text-xs">{label ? new Date(label).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-text-secondary">{p.name}:</span>
          <span className="font-medium" style={{ color: p.color }}>{p.value?.toFixed(2)}</span>
        </div>
      ))}
    </div>
  )
}

export default function ComparePage() {
  const [input, setInput] = useState('')
  const [tickers, setTickers] = useState<TickerData[]>([])
  const [period, setPeriod] = useState<Period>('1M')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const addTicker = useCallback(async (overrideSymbol?: string) => {
    const t = (overrideSymbol ?? input).trim().toUpperCase()
    if (!t || tickers.find((x) => x.ticker === t) || tickers.length >= 4) return
    setInput('')
    setError('')
    setLoading(true)

    const color = CHART_COLORS[tickers.length % CHART_COLORS.length]

    try {
      const [quoteRes, fundamentalsRes, histRes] = await Promise.allSettled([
        fetch(`/api/quote?ticker=${t}`).then((r) => r.json()),
        fetch(`/api/fundamentals?ticker=${t}`).then((r) => r.json()),
        fetch(`/api/history?ticker=${t}&period=${period}`).then((r) => r.json()),
      ])

      type QuoteRes = { shortName?: string; regularMarketPrice?: number; regularMarketChangePercent?: number; marketCap?: number; error?: string }
      type FundRes = { trailingPE?: number; eps?: number; dividendYield?: number; beta?: number }
      type HistRes = { data?: { date: string; close: number }[]; error?: string }

      const q = quoteRes.status === 'fulfilled' ? quoteRes.value as QuoteRes : null
      const f = fundamentalsRes.status === 'fulfilled' ? fundamentalsRes.value as FundRes : null
      const h = histRes.status === 'fulfilled' ? histRes.value as HistRes : null

      if (q?.error) { setError(q.error); setLoading(false); return }

      const raw = (h?.data ?? []) as { date: string; close: number }[]
      const series = normalizeToBase100(raw)

      const firstDate = raw[0]?.date ? new Date(raw[0].date) : null
      const lastDate = raw[raw.length - 1]?.date ? new Date(raw[raw.length - 1].date) : null
      const startOfYear = new Date(new Date().getFullYear(), 0, 1)

      let ytdChange: number | null = null
      if (firstDate && lastDate && firstDate < startOfYear) {
        const ytdStart = raw.find((r) => new Date(r.date) >= startOfYear)
        if (ytdStart && raw[raw.length - 1]) {
          ytdChange = ((raw[raw.length - 1].close - ytdStart.close) / ytdStart.close) * 100
        }
      }

      const newTicker: TickerData = {
        ticker: t,
        name: q?.shortName ?? t,
        price: q?.regularMarketPrice ?? null,
        changePercent: q?.regularMarketChangePercent ?? null,
        marketCap: q?.marketCap ?? null,
        pe: f?.trailingPE ?? null,
        eps: f?.eps ?? null,
        dividendYield: f?.dividendYield ?? null,
        beta: f?.beta ?? null,
        ytdChange,
        series,
        color,
      }

      setTickers((prev) => [...prev, newTicker])
    } catch {
      setError(`Error al cargar ${t}`)
    } finally {
      setLoading(false)
    }
  }, [input, tickers, period])

  async function changePeriod(p: Period) {
    setPeriod(p)
    if (!tickers.length) return
    setLoading(true)
    const updated = await Promise.all(
      tickers.map(async (t) => {
        try {
          const res = await fetch(`/api/history?ticker=${t.ticker}&period=${p}`)
          const d = await res.json() as { data?: { date: string; close: number }[] }
          const series = normalizeToBase100(d.data ?? [])
          return { ...t, series }
        } catch {
          return t
        }
      })
    )
    setTickers(updated)
    setLoading(false)
  }

  const chartData = buildChartData(tickers)

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-center gap-3 pt-2">
        <BarChart2 className="w-6 h-6 text-accent" />
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Comparar activos</h1>
          <p className="text-text-secondary text-sm">Hasta 4 activos simultáneos</p>
        </div>
      </div>

      {/* Input */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex gap-2 flex-wrap">
          <div className="flex-1 flex gap-2 min-w-0">
            <TickerInput
              value={input}
              onChange={setInput}
              onSelect={(r) => addTicker(r.symbol)}
              onEnter={() => addTicker()}
              placeholder="Ticker (ej: AAPL, GOOGL, AMZN...)"
              disabled={tickers.length >= 4}
              className="flex-1"
            />
            <button
              onClick={() => addTicker()}
              disabled={loading || tickers.length >= 4 || !input.trim()}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              Agregar
            </button>
          </div>

          {tickers.length > 0 && (
            <div className="flex gap-1">
              {PERIODS.map((p) => (
                <button
                  key={p}
                  onClick={() => changePeriod(p)}
                  className={cn(
                    'px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer',
                    period === p ? 'bg-accent text-white' : 'text-text-secondary hover:text-text-primary hover:bg-card-hover border border-border'
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        {tickers.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {tickers.map((t) => (
              <div
                key={t.ticker}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border"
                style={{ borderColor: t.color + '40', background: t.color + '10', color: t.color }}
              >
                {t.ticker}
                <button
                  onClick={() => setTickers((prev) => prev.filter((x) => x.ticker !== t.ticker))}
                  className="hover:opacity-70 transition-opacity cursor-pointer"
                  aria-label={`Quitar ${t.ticker}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && <ErrorMessage message={error} />}

      {loading && (
        <div className="bg-card border border-border rounded-xl p-5">
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {/* Chart */}
      {chartData.length > 0 && !loading && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-medium text-text-secondary uppercase tracking-wider mb-4">
            Rendimiento normalizado (base 100) · {period}
          </h3>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2d3e" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: '#6b7280', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: '#6b7280', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${v.toFixed(0)}`}
                domain={['auto', 'auto']}
                width={45}
              />
              <Tooltip content={<CompareTooltip />} cursor={{ stroke: '#3b82f6', strokeWidth: 1, strokeDasharray: '4 4' }} />
              <Legend
                formatter={(value) => <span className="text-xs text-text-secondary">{value}</span>}
              />
              {tickers.map((t) => (
                <Line
                  key={t.ticker}
                  type="monotone"
                  dataKey={t.ticker}
                  stroke={t.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Comparison table */}
      {tickers.length > 0 && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-border">
            <h3 className="text-sm font-medium text-text-secondary uppercase tracking-wider">Comparativa de métricas</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-4 py-3 text-left text-xs text-text-secondary font-medium uppercase tracking-wider">Métrica</th>
                  {tickers.map((t) => (
                    <th key={t.ticker} className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: t.color }}>
                      {t.ticker}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Precio', getValue: (t: TickerData) => formatPrice(t.price) },
                  { label: 'Var. hoy', getValue: (t: TickerData) => t.changePercent != null ? formatPercent(t.changePercent) : '—' },
                  { label: 'Market Cap', getValue: (t: TickerData) => formatMarketCap(t.marketCap) },
                  { label: 'P/E Ratio', getValue: (t: TickerData) => formatNumber(t.pe) },
                  { label: 'EPS', getValue: (t: TickerData) => t.eps != null ? formatPrice(t.eps) : '—' },
                  { label: 'Dividendo', getValue: (t: TickerData) => t.dividendYield != null ? formatPercent(t.dividendYield * 100) : '—' },
                  { label: 'Beta', getValue: (t: TickerData) => formatNumber(t.beta) },
                  { label: 'YTD', getValue: (t: TickerData) => t.ytdChange != null ? formatPercent(t.ytdChange) : '—' },
                ].map((row) => (
                  <tr key={row.label} className="border-b border-border last:border-0 hover:bg-card-hover transition-colors duration-100">
                    <td className="px-4 py-3 text-text-secondary">{row.label}</td>
                    {tickers.map((t) => (
                      <td key={t.ticker} className="px-4 py-3 text-right number-font font-medium">{row.getValue(t)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tickers.length === 0 && !loading && (
        <div className="bg-card border border-border rounded-xl p-16 text-center">
          <BarChart2 className="w-12 h-12 text-text-secondary mx-auto mb-4" />
          <p className="text-text-primary font-medium mb-2">Empezá la comparación</p>
          <p className="text-text-secondary text-sm">Ingresá hasta 4 tickers para comparar su rendimiento y métricas.</p>
        </div>
      )}
    </div>
  )
}
