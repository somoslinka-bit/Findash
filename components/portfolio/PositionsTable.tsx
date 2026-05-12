'use client'

import { useState } from 'react'
import { Trash2, Edit3, Check, X } from 'lucide-react'
import { cn, formatPrice, formatPercent, getPriceColorClass } from '@/lib/utils'
import type { Position } from '@/store/portfolio'

type QuoteMap = Record<string, { price: number | null; changePercent: number | null }>

interface PositionsTableProps {
  positions: Position[]
  quotes: QuoteMap
  totalValue: number
  onRemove: (id: string) => void
  onUpdate: (id: string, updates: Partial<Omit<Position, 'id'>>) => void
}

export function PositionsTable({ positions, quotes, totalValue, onRemove, onUpdate }: PositionsTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<{ shares: string; buyPrice: string }>({ shares: '', buyPrice: '' })

  function startEdit(p: Position) {
    setEditingId(p.id)
    setEditValues({ shares: String(p.shares), buyPrice: String(p.buyPrice) })
  }

  function saveEdit(id: string) {
    const shares = parseFloat(editValues.shares)
    const buyPrice = parseFloat(editValues.buyPrice)
    if (!isNaN(shares) && !isNaN(buyPrice) && shares > 0 && buyPrice > 0) {
      onUpdate(id, { shares, buyPrice })
    }
    setEditingId(null)
  }

  if (!positions.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-12 text-center">
        <p className="text-text-secondary text-sm">No tenés posiciones en tu portfolio.</p>
        <p className="text-muted text-xs mt-1">Agregá una posición para comenzar.</p>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {['Activo', 'Precio actual', 'Variación', 'Cant.', 'Precio compra', 'Costo total', 'Valor actual', 'G/P $', 'G/P %', 'Peso', ''].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs text-text-secondary font-medium uppercase tracking-wider whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {positions.map((p) => {
              const q = quotes[p.ticker]
              const currentPrice = q?.price ?? null
              const costTotal = p.shares * p.buyPrice
              const currentValue = currentPrice != null ? p.shares * currentPrice : null
              const gainLoss = currentValue != null ? currentValue - costTotal : null
              const gainPct = gainLoss != null && costTotal > 0 ? (gainLoss / costTotal) * 100 : null
              const weight = currentValue != null && totalValue > 0 ? (currentValue / totalValue) * 100 : null
              const isEditing = editingId === p.id

              return (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-card-hover transition-colors duration-100">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-semibold text-accent">{p.ticker}</p>
                      <p className="text-xs text-text-secondary truncate max-w-[120px]">{p.name}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 number-font whitespace-nowrap">
                    {currentPrice != null ? formatPrice(currentPrice) : <span className="text-muted">—</span>}
                  </td>
                  <td className={cn('px-4 py-3 number-font whitespace-nowrap', getPriceColorClass(q?.changePercent))}>
                    {q?.changePercent != null ? formatPercent(q.changePercent) : '—'}
                  </td>
                  <td className="px-4 py-3 number-font">
                    {isEditing ? (
                      <input
                        value={editValues.shares}
                        onChange={(e) => setEditValues((v) => ({ ...v, shares: e.target.value }))}
                        className="w-20 bg-bg border border-border rounded px-2 py-1 text-sm"
                      />
                    ) : p.shares}
                  </td>
                  <td className="px-4 py-3 number-font">
                    {isEditing ? (
                      <input
                        value={editValues.buyPrice}
                        onChange={(e) => setEditValues((v) => ({ ...v, buyPrice: e.target.value }))}
                        className="w-24 bg-bg border border-border rounded px-2 py-1 text-sm"
                      />
                    ) : formatPrice(p.buyPrice)}
                  </td>
                  <td className="px-4 py-3 number-font whitespace-nowrap">{formatPrice(costTotal)}</td>
                  <td className="px-4 py-3 number-font whitespace-nowrap">
                    {currentValue != null ? formatPrice(currentValue) : '—'}
                  </td>
                  <td className={cn('px-4 py-3 number-font whitespace-nowrap', getPriceColorClass(gainLoss))}>
                    {gainLoss != null ? formatPrice(gainLoss) : '—'}
                  </td>
                  <td className={cn('px-4 py-3 number-font whitespace-nowrap', getPriceColorClass(gainPct))}>
                    {gainPct != null ? formatPercent(gainPct) : '—'}
                  </td>
                  <td className="px-4 py-3 number-font text-text-secondary">
                    {weight != null ? `${weight.toFixed(1)}%` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {isEditing ? (
                        <>
                          <button onClick={() => saveEdit(p.id)} className="p-1.5 rounded hover:bg-positive/10 text-positive transition-colors cursor-pointer" aria-label="Guardar">
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setEditingId(null)} className="p-1.5 rounded hover:bg-negative/10 text-negative transition-colors cursor-pointer" aria-label="Cancelar">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEdit(p)} className="p-1.5 rounded hover:bg-card text-text-secondary hover:text-text-primary transition-colors cursor-pointer" aria-label="Editar">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => onRemove(p.id)} className="p-1.5 rounded hover:bg-negative/10 text-text-secondary hover:text-negative transition-colors cursor-pointer" aria-label="Eliminar">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
