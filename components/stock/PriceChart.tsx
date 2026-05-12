'use client'

import { useState, useEffect } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine
} from 'recharts'
import { cn, formatPrice, formatDate, formatPercent } from '@/lib/utils'
import { SkeletonChart } from '@/components/ui/Skeleton'
import { ErrorMessage } from '@/components/ui/ErrorMessage'

type Period = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '5Y'

const PERIODS: Period[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y']

type DataPoint = { date: string; close: number; open: number; high: number; low: number; volume: number }

interface PriceChartProps {
  ticker: string
  currentPrice?: number | null
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { value: number; payload: DataPoint }[] }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-xl text-sm">
      <p className="text-text-secondary mb-1">{formatDate(d.date)}</p>
      <p className="text-text-primary font-semibold">{formatPrice(d.close)}</p>
      <div className="text-xs text-text-secondary mt-1 space-y-0.5">
        <p>Open: {formatPrice(d.open)}</p>
        <p>High: {formatPrice(d.high)}</p>
        <p>Low: {formatPrice(d.low)}</p>
      </div>
    </div>
  )
}

export function PriceChart({ ticker, currentPrice }: PriceChartProps) {
  const [period, setPeriod] = useState<Period>('1M')
  const [data, setData] = useState<DataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    fetch(`/api/history?ticker=${ticker}&period=${period}`)
      .then((r) => r.json())
      .then((d: { data?: DataPoint[]; error?: string }) => {
        if (cancelled) return
        if (d.error) { setError(d.error); setData([]) }
        else setData(d.data ?? [])
      })
      .catch(() => { if (!cancelled) setError('Error al cargar datos históricos') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [ticker, period])

  const first = data[0]?.close ?? 0
  const last = data[data.length - 1]?.close ?? 0
  const change = first > 0 ? ((last - first) / first) * 100 : 0
  const isPositive = change >= 0
  const lineColor = isPositive ? '#22c55e' : '#ef4444'

  if (loading) return <SkeletonChart />

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-medium text-text-secondary">Precio histórico</h3>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-2xl font-semibold number-font">
              {formatPrice(currentPrice ?? last)}
            </span>
            <span className={cn('text-sm font-medium', isPositive ? 'text-positive' : 'text-negative')}>
              {formatPercent(change)} ({period})
            </span>
          </div>
        </div>
        <div className="flex gap-1">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-150 cursor-pointer',
                period === p
                  ? 'bg-accent text-white'
                  : 'text-text-secondary hover:text-text-primary hover:bg-card-hover'
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorMessage message={error} />
      ) : data.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-text-secondary text-sm">
          Sin datos para este período
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2d3e" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: '#6b7280', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => {
                const d = new Date(v)
                if (period === '1D') return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                if (period === '5Y') return d.getFullYear().toString()
                return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              }}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: '#6b7280', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `$${v.toFixed(0)}`}
              domain={['auto', 'auto']}
              width={60}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#3b82f6', strokeWidth: 1, strokeDasharray: '4 4' }} />
            {first > 0 && (
              <ReferenceLine y={first} stroke="#2a2d3e" strokeDasharray="4 4" />
            )}
            <Line
              type="monotone"
              dataKey="close"
              stroke={lineColor}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: lineColor, strokeWidth: 0 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
