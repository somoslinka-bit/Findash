'use client'

import { useState } from 'react'
import { Sparkles, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FundamentalsResult } from '@/lib/yahoo'

interface AIAnalysisProps {
  ticker: string
  fundamentals: FundamentalsResult | null
}

export function AIAnalysis({ ticker, fundamentals }: AIAnalysisProps) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  async function generate() {
    setLoading(true)
    setDone(false)
    setError('')
    setText('')

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticker,
          name: fundamentals?.longName ?? ticker,
          price: null,
          marketCap: fundamentals?.marketCap,
          pe: fundamentals?.trailingPE,
          eps: fundamentals?.eps,
          beta: fundamentals?.beta,
          dividendYield: fundamentals?.dividendYield,
          fiftyTwoWeekHigh: fundamentals?.fiftyTwoWeekHigh,
          fiftyTwoWeekLow: fundamentals?.fiftyTwoWeekLow,
          sector: fundamentals?.sector,
          industry: fundamentals?.industry,
        }),
      })

      if (!res.ok) {
        const d = await res.json() as { error?: string }
        setError(d.error ?? 'Error al generar análisis')
        return
      }

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      if (!reader) { setError('Error al leer respuesta'); return }

      while (true) {
        const { done: streamDone, value } = await reader.read()
        if (streamDone) break
        setText((prev) => prev + decoder.decode(value, { stream: true }))
      }
      setDone(true)
    } catch {
      setError('Error de conexión al generar análisis')
    } finally {
      setLoading(false)
    }
  }

  function renderMarkdown(raw: string) {
    return raw
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n\n/g, '</p><p class="mt-3">')
      .replace(/\n/g, '<br />')
  }

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-medium text-text-secondary uppercase tracking-wider">
            Análisis IA
          </h3>
          <span className="text-xs text-muted bg-border px-2 py-0.5 rounded">Claude Sonnet</span>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer',
            loading
              ? 'bg-accent/50 text-white cursor-not-allowed'
              : 'bg-accent hover:bg-accent-hover text-white'
          )}
        >
          <RefreshCw className={cn('w-3 h-3', loading && 'animate-spin')} />
          {done ? 'Regenerar' : 'Generar análisis'}
        </button>
      </div>

      {!text && !loading && !error && (
        <div className="py-8 text-center text-text-secondary text-sm">
          Hacé click en &quot;Generar análisis&quot; para obtener un análisis inteligente de {ticker} usando IA.
        </div>
      )}

      {error && (
        <div className="text-negative text-sm bg-negative/10 rounded-lg p-3">{error}</div>
      )}

      {text && (
        <div
          className="text-sm text-text-primary leading-relaxed"
          dangerouslySetInnerHTML={{
            __html: `<p>${renderMarkdown(text)}</p>`,
          }}
        />
      )}

      {loading && !text && (
        <div className="flex items-center gap-2 text-sm text-text-secondary py-4">
          <RefreshCw className="w-4 h-4 animate-spin text-accent" />
          Analizando {ticker}...
        </div>
      )}
    </div>
  )
}
