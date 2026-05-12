'use client'

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { CHART_COLORS, formatPrice, formatPercent } from '@/lib/utils'

type Slice = { name: string; value: number; ticker: string }

interface PortfolioPieChartProps {
  data: Slice[]
}

function CustomLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent }: {
  cx: number; cy: number; midAngle: number; innerRadius: number; outerRadius: number; percent: number
}) {
  if (percent < 0.05) return null
  const RADIAN = Math.PI / 180
  const r = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + r * Math.cos(-midAngle * RADIAN)
  const y = cy + r * Math.sin(-midAngle * RADIAN)
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" className="text-xs font-medium" fontSize={11}>
      {`${(percent * 100).toFixed(1)}%`}
    </text>
  )
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { name: string; value: number; payload: Slice }[] }) {
  if (!active || !payload?.length) return null
  const item = payload[0]
  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-xl text-sm">
      <p className="font-semibold text-text-primary">{item.payload.ticker}</p>
      <p className="text-text-secondary">{formatPrice(item.value)}</p>
    </div>
  )
}

export function PortfolioPieChart({ data }: PortfolioPieChartProps) {
  if (!data.length) return null

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <h3 className="text-sm font-medium text-text-secondary uppercase tracking-wider mb-4">
        Distribución del portfolio
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            outerRadius={110}
            dataKey="value"
            labelLine={false}
            label={CustomLabel as unknown as boolean}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            formatter={(value) => <span className="text-xs text-text-secondary">{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
