'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePortfolioStore } from '@/store/portfolio'
import { TickerInput, type TickerResult } from '@/components/ui/TickerInput'

export function AddPositionForm() {
  const addPosition = usePortfolioStore((s) => s.addPosition)
  const [open, setOpen] = useState(false)
  const [ticker, setTicker] = useState('')
  const [name, setName] = useState('')
  const [shares, setShares] = useState('')
  const [buyPrice, setBuyPrice] = useState('')
  const [buyDate, setBuyDate] = useState(new Date().toISOString().split('T')[0])
  const [submitting, setSubmitting] = useState(false)

  function handleTickerSelect(r: TickerResult) {
    setTicker(r.symbol)
    setName(r.shortName || r.longName || r.symbol)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!ticker || !shares || !buyPrice) return
    setSubmitting(true)

    if (!name) {
      try {
        const res = await fetch(`/api/quote?ticker=${ticker}`)
        const d = await res.json() as { shortName?: string; longName?: string }
        setName(d.shortName ?? d.longName ?? ticker)
      } catch { /* usa ticker como nombre */ }
    }

    addPosition({
      ticker: ticker.toUpperCase(),
      name: name || ticker.toUpperCase(),
      shares: parseFloat(shares),
      buyPrice: parseFloat(buyPrice),
      buyDate,
    })
    setOpen(false)
    setTicker(''); setName(''); setShares(''); setBuyPrice('')
    setBuyDate(new Date().toISOString().split('T')[0])
    setSubmitting(false)
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Agregar posición
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="font-semibold text-text-primary">Nueva posición</h2>
              <button onClick={() => setOpen(false)} className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Ticker search */}
              <div>
                <label className="block text-xs text-text-secondary mb-1.5 font-medium">Ticker / Empresa *</label>
                <TickerInput
                  value={ticker}
                  onChange={setTicker}
                  onSelect={handleTickerSelect}
                  placeholder="ej: AAPL, Tesla, MSFT..."
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-1.5 font-medium">Nombre (opcional)</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ej: Apple Inc."
                  className="w-full bg-bg border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-text-secondary mb-1.5 font-medium">Cantidad *</label>
                  <input
                    type="number"
                    value={shares}
                    onChange={(e) => setShares(e.target.value)}
                    placeholder="10"
                    min="0.001"
                    step="any"
                    required
                    className="w-full bg-bg border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs text-text-secondary mb-1.5 font-medium">Precio compra (USD) *</label>
                  <input
                    type="number"
                    value={buyPrice}
                    onChange={(e) => setBuyPrice(e.target.value)}
                    placeholder="150.00"
                    min="0.01"
                    step="any"
                    required
                    className="w-full bg-bg border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-1.5 font-medium">Fecha de compra</label>
                <input
                  type="date"
                  value={buyDate}
                  onChange={(e) => setBuyDate(e.target.value)}
                  className="w-full bg-bg border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent transition-colors"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 bg-border hover:bg-card-hover text-text-secondary py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={cn(
                    'flex-1 bg-accent hover:bg-accent-hover text-white py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer',
                    submitting && 'opacity-70 cursor-not-allowed'
                  )}
                >
                  {submitting ? 'Guardando...' : 'Agregar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
