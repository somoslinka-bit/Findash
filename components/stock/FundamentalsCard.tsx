'use client'

import { formatNumber, formatPercent, formatMarketCap, formatPrice } from '@/lib/utils'
import { Skeleton } from '@/components/ui/Skeleton'

type Fundamentals = {
  trailingPE: number | null
  forwardPE: number | null
  eps: number | null
  dividendYield: number | null
  beta: number | null
  fiftyTwoWeekHigh: number | null
  fiftyTwoWeekLow: number | null
  marketCap: number | null
  priceToBook: number | null
  returnOnEquity: number | null
  grossMargins: number | null
  profitMargins: number | null
}

interface FundamentalsCardProps {
  data: Fundamentals | null
  loading?: boolean
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
      <span className="text-sm text-text-secondary">{label}</span>
      <span className="text-sm font-medium number-font text-text-primary">{value}</span>
    </div>
  )
}

export function FundamentalsCard({ data, loading }: FundamentalsCardProps) {
  if (loading) {
    return (
      <div className="bg-card border border-border rounded-xl p-5 space-y-3">
        <Skeleton className="h-5 w-1/3 mb-2" />
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    )
  }

  if (!data) return null

  const items: { label: string; value: string }[] = [
    { label: 'P/E Ratio (TTM)', value: formatNumber(data.trailingPE) },
    { label: 'P/E Ratio (Forward)', value: formatNumber(data.forwardPE) },
    { label: 'EPS (TTM)', value: data.eps != null ? formatPrice(data.eps) : '—' },
    { label: 'Market Cap', value: formatMarketCap(data.marketCap) },
    { label: 'Beta', value: formatNumber(data.beta) },
    { label: 'Dividend Yield', value: data.dividendYield != null ? formatPercent(data.dividendYield * 100) : '—' },
    { label: 'Price / Book', value: formatNumber(data.priceToBook) },
    { label: '52W High', value: formatPrice(data.fiftyTwoWeekHigh) },
    { label: '52W Low', value: formatPrice(data.fiftyTwoWeekLow) },
    { label: 'ROE', value: data.returnOnEquity != null ? formatPercent(data.returnOnEquity * 100) : '—' },
    { label: 'Gross Margins', value: data.grossMargins != null ? formatPercent(data.grossMargins * 100) : '—' },
    { label: 'Profit Margins', value: data.profitMargins != null ? formatPercent(data.profitMargins * 100) : '—' },
  ]

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <h3 className="text-sm font-medium text-text-secondary mb-3 uppercase tracking-wider">Fundamentales</h3>
      <div>
        {items.map((item) => (
          <Row key={item.label} label={item.label} value={item.value} />
        ))}
      </div>
    </div>
  )
}
