'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Gamepad2, DollarSign, TrendingUp, TrendingDown,
  RotateCcw, ArrowUpRight, ArrowDownRight, RefreshCw, AlertCircle, Loader2
} from 'lucide-react'
import { createClient } from '@/lib/supabase'
import { TickerInput, type TickerResult } from '@/components/ui/TickerInput'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn, formatPrice, formatPercent } from '@/lib/utils'

// ─── Types ────────────────────────────────────────────────────────────────────

type SimConfig = { id: string; cash: number; initialBalance: number }

type SimPosition = {
  id: string
  ticker: string
  name: string
  shares: number
  avgCost: number
  currentPrice: number | null
}

type SimTx = {
  id: string
  ticker: string
  name: string
  type: 'BUY' | 'SELL'
  shares: number
  price: number
  total: number
  executedAt: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const INITIAL_BALANCE = 100_000

function fmt(n: number | null) {
  if (n == null) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(n)
}

function SummaryCard({
  label, value, sub, positive, icon: Icon,
}: {
  label: string
  value: string
  sub?: string
  positive?: boolean | null
  icon: React.ElementType
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-text-secondary" />
        <span className="text-xs text-text-secondary uppercase tracking-wider font-medium">{label}</span>
      </div>
      <p className="text-2xl font-bold number-font text-text-primary">{value}</p>
      {sub && (
        <p className={cn('text-sm number-font mt-0.5',
          positive === true ? 'text-positive' : positive === false ? 'text-negative' : 'text-text-secondary'
        )}>
          {sub}
        </p>
      )}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SimulatorPage() {
  const [pageLoading, setPageLoading] = useState(true)
  const [config, setConfig] = useState<SimConfig | null>(null)
  const [positions, setPositions] = useState<SimPosition[]>([])
  const [transactions, setTransactions] = useState<SimTx[]>([])
  const [priceMap, setPriceMap] = useState<Record<string, number>>({})

  // Trade form state
  const [mode, setMode] = useState<'BUY' | 'SELL'>('BUY')
  const [tradeTicker, setTradeTicker] = useState('')
  const [tradeName, setTradeName] = useState('')
  const [tradePrice, setTradePrice] = useState<number | null>(null)
  const [priceFetching, setPriceFetching] = useState(false)
  const [sharesInput, setSharesInput] = useState('')
  const [tradeError, setTradeError] = useState('')
  const [tradeLoading, setTradeLoading] = useState(false)
  const [resetConfirm, setResetConfirm] = useState(false)

  // ── Load data ──────────────────────────────────────────────────────────────

  const fetchPrices = useCallback(async (tickers: string[]) => {
    if (!tickers.length) return
    const entries = await Promise.allSettled(
      tickers.map((t) =>
        fetch(`/api/quote?ticker=${t}`)
          .then((r) => r.json() as Promise<{ regularMarketPrice?: number }>)
          .then((d) => [t, d.regularMarketPrice ?? null] as const)
      )
    )
    const map: Record<string, number> = {}
    entries.forEach((e) => {
      if (e.status === 'fulfilled' && e.value[1] != null) map[e.value[0]] = e.value[1]
    })
    setPriceMap((prev) => ({ ...prev, ...map }))
  }, [])

  useEffect(() => {
    async function load() {
      setPageLoading(true)
      const supabase = createClient()

      const [cfgRes, posRes, txRes] = await Promise.all([
        supabase.from('sim_config').select('*').maybeSingle(),
        supabase.from('sim_positions').select('*').order('ticker'),
        supabase.from('sim_transactions').select('*').order('executed_at', { ascending: false }).limit(50),
      ])

      if (cfgRes.data) {
        setConfig({ id: cfgRes.data.id, cash: Number(cfgRes.data.cash), initialBalance: Number(cfgRes.data.initial_balance) })
      }

      const loadedPositions: SimPosition[] = (posRes.data ?? []).map((r) => ({
        id: r.id, ticker: r.ticker, name: r.name,
        shares: Number(r.shares), avgCost: Number(r.avg_cost), currentPrice: null,
      }))
      setPositions(loadedPositions)

      setTransactions((txRes.data ?? []).map((r) => ({
        id: r.id, ticker: r.ticker, name: r.name, type: r.type as 'BUY' | 'SELL',
        shares: Number(r.shares), price: Number(r.price), total: Number(r.total),
        executedAt: r.executed_at,
      })))

      setPageLoading(false)

      if (loadedPositions.length) {
        fetchPrices(loadedPositions.map((p) => p.ticker))
      }
    }
    load()
  }, [fetchPrices])

  // ── Start game ─────────────────────────────────────────────────────────────

  async function startSimulator() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('sim_config')
      .insert({ user_id: user.id, cash: INITIAL_BALANCE, initial_balance: INITIAL_BALANCE })
      .select().single()
    if (data) setConfig({ id: data.id, cash: INITIAL_BALANCE, initialBalance: INITIAL_BALANCE })
  }

  // ── Reset ──────────────────────────────────────────────────────────────────

  async function resetSimulator() {
    if (!config) return
    setResetConfirm(false)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await Promise.all([
      supabase.from('sim_positions').delete().eq('user_id', user.id),
      supabase.from('sim_transactions').delete().eq('user_id', user.id),
      supabase.from('sim_config').update({ cash: INITIAL_BALANCE, initial_balance: INITIAL_BALANCE }).eq('id', config.id),
    ])
    setConfig((c) => c ? { ...c, cash: INITIAL_BALANCE, initialBalance: INITIAL_BALANCE } : null)
    setPositions([])
    setTransactions([])
    setPriceMap({})
  }

  // ── Trade form helpers ─────────────────────────────────────────────────────

  async function fetchTradePrice(ticker: string) {
    if (!ticker.trim()) return
    setPriceFetching(true)
    setTradePrice(null)
    try {
      const res = await fetch(`/api/quote?ticker=${ticker}`)
      const d = await res.json() as { regularMarketPrice?: number; shortName?: string; longName?: string }
      setTradePrice(d.regularMarketPrice ?? null)
      if (!tradeName && (d.shortName || d.longName)) setTradeName(d.shortName ?? d.longName ?? ticker)
    } catch {
      setTradePrice(null)
    } finally {
      setPriceFetching(false)
    }
  }

  function handleTickerSelect(r: TickerResult) {
    setTradeTicker(r.symbol)
    setTradeName(r.shortName || r.longName || r.symbol)
    setTradeError('')
    fetchTradePrice(r.symbol)
  }

  // ── Execute trade ──────────────────────────────────────────────────────────

  async function executeTrade() {
    if (!config || !tradeTicker || !sharesInput || !tradePrice) return
    setTradeError('')
    const shares = parseFloat(sharesInput)
    if (isNaN(shares) || shares <= 0) { setTradeError('Cantidad inválida'); return }
    const total = shares * tradePrice
    setTradeLoading(true)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setTradeLoading(false); return }

    try {
      if (mode === 'BUY') {
        if (total > config.cash) { setTradeError(`Fondos insuficientes (disponible: ${fmt(config.cash)})`); return }

        const newCash = config.cash - total
        const existing = positions.find((p) => p.ticker === tradeTicker)

        if (existing) {
          const newShares = existing.shares + shares
          const newAvgCost = (existing.shares * existing.avgCost + shares * tradePrice) / newShares
          await supabase.from('sim_positions').update({ shares: newShares, avg_cost: newAvgCost }).eq('id', existing.id)
          setPositions((prev) => prev.map((p) => p.ticker === tradeTicker ? { ...p, shares: newShares, avgCost: newAvgCost } : p))
        } else {
          const { data } = await supabase.from('sim_positions')
            .insert({ user_id: user.id, ticker: tradeTicker, name: tradeName || tradeTicker, shares, avg_cost: tradePrice })
            .select().single()
          if (data) {
            setPositions((prev) => [...prev, { id: data.id, ticker: tradeTicker, name: tradeName || tradeTicker, shares, avgCost: tradePrice, currentPrice: tradePrice }])
            setPriceMap((prev) => ({ ...prev, [tradeTicker]: tradePrice }))
          }
        }

        await supabase.from('sim_config').update({ cash: newCash }).eq('id', config.id)
        setConfig((c) => c ? { ...c, cash: newCash } : null)

      } else {
        const existing = positions.find((p) => p.ticker === tradeTicker)
        if (!existing) { setTradeError('No tenés esa acción en tu portfolio'); return }
        if (shares > existing.shares) { setTradeError(`Solo tenés ${existing.shares.toFixed(4)} acciones de ${tradeTicker}`); return }

        const newCash = config.cash + total
        const newShares = existing.shares - shares

        if (newShares < 0.0001) {
          await supabase.from('sim_positions').delete().eq('id', existing.id)
          setPositions((prev) => prev.filter((p) => p.ticker !== tradeTicker))
        } else {
          await supabase.from('sim_positions').update({ shares: newShares }).eq('id', existing.id)
          setPositions((prev) => prev.map((p) => p.ticker === tradeTicker ? { ...p, shares: newShares } : p))
        }

        await supabase.from('sim_config').update({ cash: newCash }).eq('id', config.id)
        setConfig((c) => c ? { ...c, cash: newCash } : null)
      }

      const { data: txData } = await supabase.from('sim_transactions')
        .insert({ user_id: user.id, ticker: tradeTicker, name: tradeName || tradeTicker, type: mode, shares, price: tradePrice, total })
        .select().single()

      if (txData) {
        setTransactions((prev) => [{
          id: txData.id, ticker: txData.ticker, name: txData.name, type: txData.type as 'BUY' | 'SELL',
          shares: Number(txData.shares), price: Number(txData.price), total: Number(txData.total), executedAt: txData.executed_at,
        }, ...prev])
      }

      setTradeTicker('')
      setTradeName('')
      setTradePrice(null)
      setSharesInput('')
    } finally {
      setTradeLoading(false)
    }
  }

  // ── Derived values ─────────────────────────────────────────────────────────

  const portfolioValue = positions.reduce((sum, p) => {
    const price = priceMap[p.ticker] ?? p.currentPrice ?? p.avgCost
    return sum + price * p.shares
  }, 0)
  const totalAssets = (config?.cash ?? 0) + portfolioValue
  const totalPnL = config ? totalAssets - config.initialBalance : 0
  const returnPct = config ? (totalPnL / config.initialBalance) * 100 : 0

  const estimated = sharesInput && tradePrice ? parseFloat(sharesInput) * tradePrice : null
  const currentPosition = positions.find((p) => p.ticker === tradeTicker)

  // ── Render ─────────────────────────────────────────────────────────────────

  if (pageLoading) {
    return (
      <div className="space-y-6 pb-20 lg:pb-0">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    )
  }

  if (!config) {
    return (
      <div className="space-y-6 pb-20 lg:pb-0">
        <div className="flex items-center gap-3 pt-2">
          <Gamepad2 className="w-6 h-6 text-accent" />
          <div>
            <h1 className="text-2xl font-semibold text-text-primary">Simulador de Trading</h1>
            <p className="text-text-secondary text-sm">Paper trading con precios reales, sin riesgo</p>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-10 flex flex-col items-center text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-5">
            <Gamepad2 className="w-8 h-8 text-accent" />
          </div>
          <h2 className="text-xl font-semibold text-text-primary mb-2">Empezá a operar</h2>
          <p className="text-text-secondary text-sm mb-2">
            Recibís <span className="text-text-primary font-semibold">$100,000 virtuales</span> para comprar y vender acciones reales.
          </p>
          <p className="text-text-secondary text-sm mb-8">
            Practicá estrategias de inversión sin arriesgar dinero real. Los precios son en tiempo real.
          </p>
          <button
            onClick={startSimulator}
            className="px-8 py-3 bg-accent hover:bg-accent-hover text-white rounded-xl font-medium transition-colors cursor-pointer text-sm"
          >
            Empezar con $100,000
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-0">

      {/* Header */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-3">
          <Gamepad2 className="w-6 h-6 text-accent" />
          <div>
            <h1 className="text-2xl font-semibold text-text-primary">Simulador de Trading</h1>
            <p className="text-text-secondary text-sm">Paper trading · precios en tiempo real</p>
          </div>
        </div>
        {!resetConfirm ? (
          <button
            onClick={() => setResetConfirm(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-text-secondary hover:text-negative hover:bg-negative/10 border border-border transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reiniciar
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-secondary">¿Seguro?</span>
            <button onClick={resetSimulator} className="px-3 py-1.5 text-xs bg-negative text-white rounded-lg cursor-pointer">Sí, reiniciar</button>
            <button onClick={() => setResetConfirm(false)} className="px-3 py-1.5 text-xs border border-border rounded-lg text-text-secondary cursor-pointer">Cancelar</button>
          </div>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="Efectivo" value={fmt(config.cash)} icon={DollarSign} />
        <SummaryCard label="Valor portfolio" value={fmt(portfolioValue)} icon={TrendingUp} />
        <SummaryCard
          label="P&L total"
          value={fmt(totalPnL)}
          sub={fmt(totalAssets) + ' total'}
          positive={totalPnL >= 0 ? true : false}
          icon={totalPnL >= 0 ? ArrowUpRight : ArrowDownRight}
        />
        <SummaryCard
          label="Retorno"
          value={`${returnPct >= 0 ? '+' : ''}${returnPct.toFixed(2)}%`}
          sub={`de ${fmt(config.initialBalance)}`}
          positive={returnPct >= 0 ? true : false}
          icon={TrendingUp}
        />
      </div>

      {/* Trade + Positions */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* Trade form */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-medium text-text-secondary uppercase tracking-wider">Operar</h3>

          {/* BUY / SELL toggle */}
          <div className="flex gap-1 bg-bg rounded-lg p-1">
            {(['BUY', 'SELL'] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setTradeError('') }}
                className={cn(
                  'flex-1 py-2 rounded-md text-sm font-semibold transition-all duration-150 cursor-pointer',
                  mode === m
                    ? m === 'BUY' ? 'bg-positive text-white shadow' : 'bg-negative text-white shadow'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                {m === 'BUY' ? 'Comprar' : 'Vender'}
              </button>
            ))}
          </div>

          {/* Ticker */}
          <div>
            <label className="block text-xs text-text-secondary mb-1.5 font-medium">Activo</label>
            <TickerInput
              value={tradeTicker}
              onChange={(v) => { setTradeTicker(v); setTradePrice(null); setTradeName('') }}
              onSelect={handleTickerSelect}
              onEnter={() => tradeTicker && fetchTradePrice(tradeTicker)}
              placeholder="ej: AAPL, TSLA, MSFT..."
            />
          </div>

          {/* Price display */}
          {tradeTicker && (
            <div className="flex items-center justify-between bg-bg rounded-lg px-4 py-2.5">
              <span className="text-sm text-text-secondary">Precio actual</span>
              <div className="flex items-center gap-2">
                {priceFetching ? (
                  <Loader2 className="w-4 h-4 animate-spin text-muted" />
                ) : tradePrice != null ? (
                  <span className="text-sm font-semibold number-font text-text-primary">{fmt(tradePrice)}</span>
                ) : (
                  <button
                    onClick={() => fetchTradePrice(tradeTicker)}
                    className="flex items-center gap-1 text-xs text-accent hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Obtener precio
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Shares input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-text-secondary font-medium">Cantidad de acciones</label>
              {mode === 'SELL' && currentPosition && (
                <button
                  onClick={() => setSharesInput(currentPosition.shares.toString())}
                  className="text-xs text-accent hover:underline cursor-pointer"
                >
                  Máx: {currentPosition.shares.toFixed(4)}
                </button>
              )}
            </div>
            <input
              type="number"
              value={sharesInput}
              onChange={(e) => setSharesInput(e.target.value)}
              placeholder="10"
              min="0.001"
              step="any"
              className="w-full bg-bg border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-muted number-font"
            />
          </div>

          {/* Estimated total */}
          {estimated != null && tradePrice && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-secondary">Total estimado</span>
              <span className={cn('font-semibold number-font', estimated > (config?.cash ?? 0) && mode === 'BUY' ? 'text-negative' : 'text-text-primary')}>
                {fmt(estimated)}
              </span>
            </div>
          )}

          {tradeError && (
            <div className="flex items-start gap-2 text-negative text-xs bg-negative/10 border border-negative/20 rounded-lg px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              {tradeError}
            </div>
          )}

          <button
            onClick={executeTrade}
            disabled={tradeLoading || !tradeTicker || !sharesInput || !tradePrice}
            className={cn(
              'w-full py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2',
              mode === 'BUY'
                ? 'bg-positive hover:bg-green-500 text-white'
                : 'bg-negative hover:bg-red-500 text-white'
            )}
          >
            {tradeLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'BUY' ? 'Comprar' : 'Vender'}{tradeTicker ? ` ${tradeTicker}` : ''}
          </button>
        </div>

        {/* Positions */}
        <div className="lg:col-span-3 bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border">
            <h3 className="text-sm font-medium text-text-secondary uppercase tracking-wider">Posiciones abiertas</h3>
            {positions.length > 0 && (
              <button
                onClick={() => fetchPrices(positions.map((p) => p.ticker))}
                className="flex items-center gap-1 text-xs text-text-secondary hover:text-accent transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Actualizar
              </button>
            )}
          </div>
          {positions.length === 0 ? (
            <div className="px-5 py-12 text-center text-text-secondary text-sm">
              No tenés posiciones abiertas todavía.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-2.5 text-left text-xs text-text-secondary font-medium">Activo</th>
                    <th className="px-4 py-2.5 text-right text-xs text-text-secondary font-medium">Acciones</th>
                    <th className="px-4 py-2.5 text-right text-xs text-text-secondary font-medium">Costo prom.</th>
                    <th className="px-4 py-2.5 text-right text-xs text-text-secondary font-medium">Precio actual</th>
                    <th className="px-4 py-2.5 text-right text-xs text-text-secondary font-medium">P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((p) => {
                    const cur = priceMap[p.ticker] ?? null
                    const pnl = cur != null ? (cur - p.avgCost) * p.shares : null
                    const pnlPct = cur != null && p.avgCost > 0 ? ((cur - p.avgCost) / p.avgCost) * 100 : null
                    return (
                      <tr key={p.ticker} className="border-b border-border last:border-0 hover:bg-card-hover transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-accent">{p.ticker}</p>
                          <p className="text-xs text-text-secondary truncate max-w-[120px]">{p.name}</p>
                        </td>
                        <td className="px-4 py-3 text-right number-font">{p.shares.toFixed(p.shares % 1 === 0 ? 0 : 4)}</td>
                        <td className="px-4 py-3 text-right number-font text-text-secondary">{fmt(p.avgCost)}</td>
                        <td className="px-4 py-3 text-right number-font">
                          {cur != null ? fmt(cur) : <span className="text-muted">—</span>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {pnl != null ? (
                            <div className={cn('number-font font-medium', pnl >= 0 ? 'text-positive' : 'text-negative')}>
                              <p>{pnl >= 0 ? '+' : ''}{fmt(pnl)}</p>
                              <p className="text-xs">{pnlPct != null ? formatPercent(pnlPct) : ''}</p>
                            </div>
                          ) : <span className="text-muted">—</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Transaction history */}
      {transactions.length > 0 && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-border">
            <h3 className="text-sm font-medium text-text-secondary uppercase tracking-wider">Historial de operaciones</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-4 py-2.5 text-left text-xs text-text-secondary font-medium">Tipo</th>
                  <th className="px-4 py-2.5 text-left text-xs text-text-secondary font-medium">Activo</th>
                  <th className="px-4 py-2.5 text-right text-xs text-text-secondary font-medium">Acciones</th>
                  <th className="px-4 py-2.5 text-right text-xs text-text-secondary font-medium">Precio</th>
                  <th className="px-4 py-2.5 text-right text-xs text-text-secondary font-medium">Total</th>
                  <th className="px-4 py-2.5 text-right text-xs text-text-secondary font-medium">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-border last:border-0 hover:bg-card-hover transition-colors">
                    <td className="px-4 py-3">
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold',
                        tx.type === 'BUY' ? 'bg-positive/15 text-positive' : 'bg-negative/15 text-negative'
                      )}>
                        {tx.type === 'BUY' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {tx.type === 'BUY' ? 'Compra' : 'Venta'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-accent">{tx.ticker}</p>
                      <p className="text-xs text-text-secondary truncate max-w-[120px]">{tx.name}</p>
                    </td>
                    <td className="px-4 py-3 text-right number-font">{tx.shares.toFixed(tx.shares % 1 === 0 ? 0 : 4)}</td>
                    <td className="px-4 py-3 text-right number-font text-text-secondary">{fmt(tx.price)}</td>
                    <td className="px-4 py-3 text-right number-font font-medium">{fmt(tx.total)}</td>
                    <td className="px-4 py-3 text-right text-text-secondary text-xs">
                      {new Date(tx.executedAt).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
