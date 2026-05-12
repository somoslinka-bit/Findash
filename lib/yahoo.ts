import { getStockMetrics, getStockProfile } from '@/lib/finnhub'

const YF_BASE = 'https://query1.finance.yahoo.com'

export type QuoteResult = {
  symbol: string
  shortName: string | null
  longName: string | null
  regularMarketPrice: number | null
  regularMarketChange: number | null
  regularMarketChangePercent: number | null
  regularMarketVolume: number | null
  marketCap: number | null
  regularMarketDayHigh: number | null
  regularMarketDayLow: number | null
  regularMarketOpen: number | null
  regularMarketPreviousClose: number | null
  fiftyTwoWeekHigh: number | null
  fiftyTwoWeekLow: number | null
  trailingPE: number | null
  forwardPE: number | null
  epsTrailingTwelveMonths: number | null
  dividendYield: number | null
  beta: number | null
  currency: string | null
  exchange: string | null
}

export type HistoricalPrice = {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export type FundamentalsResult = {
  symbol: string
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
  returnOnAssets: number | null
  revenueGrowth: number | null
  grossMargins: number | null
  profitMargins: number | null
  totalDebt: number | null
  totalCash: number | null
  longName: string | null
  sector: string | null
  industry: string | null
  website: string | null
  description: string | null
}

async function yfFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      Accept: 'application/json',
    },
    next: { revalidate: 60 },
  })
  if (!res.ok) throw new Error(`Yahoo Finance error: ${res.status}`)
  return res.json() as Promise<T>
}

export async function getQuote(ticker: string): Promise<QuoteResult> {
  const upper = ticker.toUpperCase()

  type ChartMeta = {
    regularMarketPrice?: number; chartPreviousClose?: number
    regularMarketDayHigh?: number; regularMarketDayLow?: number; regularMarketVolume?: number
    fiftyTwoWeekHigh?: number; fiftyTwoWeekLow?: number
    shortName?: string; longName?: string; currency?: string
    fullExchangeName?: string; exchangeName?: string
  }
  type ChartResponse = {
    chart: { result?: { meta?: ChartMeta; indicators?: { quote?: { open?: (number | null)[] }[] } }[] }
  }

  const [chartRes, metricsRes] = await Promise.allSettled([
    yfFetch<ChartResponse>(`${YF_BASE}/v8/finance/chart/${upper}?range=1d&interval=5m`),
    getStockMetrics(upper),
  ])

  const result = chartRes.status === 'fulfilled' ? chartRes.value?.chart?.result?.[0] : null
  const meta = result?.meta
  if (!meta || meta.regularMarketPrice == null) throw new Error(`Ticker no encontrado: ${upper}`)

  const fm = metricsRes.status === 'fulfilled' ? metricsRes.value : null
  const price = meta.regularMarketPrice ?? null
  const prevClose = meta.chartPreviousClose ?? null
  const change = price != null && prevClose != null ? price - prevClose : null
  const changePercent = price != null && prevClose != null ? ((price - prevClose) / prevClose) * 100 : null
  const firstOpen = result?.indicators?.quote?.[0]?.open?.find((v) => v != null) ?? null

  return {
    symbol: upper,
    shortName: meta.shortName ?? null,
    longName: meta.longName ?? null,
    regularMarketPrice: price,
    regularMarketChange: change,
    regularMarketChangePercent: changePercent,
    regularMarketVolume: meta.regularMarketVolume ?? null,
    marketCap: fm?.marketCapitalization != null ? fm.marketCapitalization * 1e6 : null,
    regularMarketDayHigh: meta.regularMarketDayHigh ?? null,
    regularMarketDayLow: meta.regularMarketDayLow ?? null,
    regularMarketOpen: firstOpen ?? null,
    regularMarketPreviousClose: prevClose,
    fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh ?? fm?.['52WeekHigh'] ?? null,
    fiftyTwoWeekLow: meta.fiftyTwoWeekLow ?? fm?.['52WeekLow'] ?? null,
    trailingPE: fm?.peTTM ?? null,
    forwardPE: null,
    epsTrailingTwelveMonths: fm?.epsTTM ?? null,
    dividendYield: fm?.dividendYieldIndicatedAnnual != null ? fm.dividendYieldIndicatedAnnual / 100 : null,
    beta: fm?.beta ?? null,
    currency: meta.currency ?? null,
    exchange: meta.fullExchangeName ?? meta.exchangeName ?? null,
  }
}

export async function getHistorical(ticker: string, period: string): Promise<HistoricalPrice[]> {
  const upper = ticker.toUpperCase()
  const now = Math.floor(Date.now() / 1000)
  let period1: number
  let interval: string

  switch (period) {
    case '1D': period1 = now - 1 * 24 * 3600; interval = '5m'; break
    case '1W': period1 = now - 7 * 24 * 3600; interval = '1h'; break
    case '1M': period1 = now - 30 * 24 * 3600; interval = '1d'; break
    case '3M': period1 = now - 90 * 24 * 3600; interval = '1d'; break
    case '6M': period1 = now - 180 * 24 * 3600; interval = '1d'; break
    case '1Y': period1 = now - 365 * 24 * 3600; interval = '1wk'; break
    case '5Y': period1 = now - 5 * 365 * 24 * 3600; interval = '1wk'; break
    default: period1 = now - 30 * 24 * 3600; interval = '1d'
  }

  type ChartResponse = { chart: { result?: { timestamp?: number[]; indicators?: { quote?: { open?: number[]; high?: number[]; low?: number[]; close?: number[]; volume?: number[] }[] } }[] } }
  const data = await yfFetch<ChartResponse>(
    `${YF_BASE}/v8/finance/chart/${upper}?period1=${period1}&period2=${now}&interval=${interval}`
  )
  const result = data?.chart?.result?.[0]
  if (!result) return []

  const timestamps = result.timestamp ?? []
  const ohlcv = result.indicators?.quote?.[0] ?? {}
  const opens = ohlcv.open ?? []
  const highs = ohlcv.high ?? []
  const lows = ohlcv.low ?? []
  const closes = ohlcv.close ?? []
  const volumes = ohlcv.volume ?? []

  return timestamps
    .map((ts, i) => ({
      date: new Date(ts * 1000).toISOString(),
      open: opens[i] ?? 0,
      high: highs[i] ?? 0,
      low: lows[i] ?? 0,
      close: closes[i] ?? 0,
      volume: volumes[i] ?? 0,
    }))
    .filter((p) => p.close > 0)
}

export async function getFundamentals(ticker: string): Promise<FundamentalsResult> {
  const upper = ticker.toUpperCase()

  const [metricsRes, profileRes] = await Promise.allSettled([
    getStockMetrics(upper),
    getStockProfile(upper),
  ])

  const fm = metricsRes.status === 'fulfilled' ? metricsRes.value : null
  const fp = profileRes.status === 'fulfilled' ? profileRes.value : null
  const marketCapRaw = fp?.marketCapitalization ?? fm?.marketCapitalization ?? null

  return {
    symbol: upper,
    trailingPE: fm?.peTTM ?? null,
    forwardPE: null,
    eps: fm?.epsTTM ?? null,
    dividendYield: fm?.dividendYieldIndicatedAnnual != null ? fm.dividendYieldIndicatedAnnual / 100 : null,
    beta: fm?.beta ?? null,
    fiftyTwoWeekHigh: fm?.['52WeekHigh'] ?? null,
    fiftyTwoWeekLow: fm?.['52WeekLow'] ?? null,
    marketCap: marketCapRaw != null ? marketCapRaw * 1e6 : null,
    priceToBook: fm?.pbAnnual ?? null,
    returnOnEquity: fm?.roeTTM != null ? fm.roeTTM / 100 : null,
    returnOnAssets: null,
    revenueGrowth: fm?.revenueGrowth3Y != null ? fm.revenueGrowth3Y / 100 : null,
    grossMargins: fm?.grossMarginTTM != null ? fm.grossMarginTTM / 100 : null,
    profitMargins: fm?.netProfitMarginTTM != null ? fm.netProfitMarginTTM / 100 : null,
    totalDebt: null,
    totalCash: null,
    longName: fp?.name ?? null,
    sector: fp?.finnhubIndustry ?? null,
    industry: fp?.finnhubIndustry ?? null,
    website: fp?.weburl ?? null,
    description: null,
  }
}

export async function searchTickers(query: string) {
  type SearchResponse = { quotes?: { symbol?: string; shortname?: string; longname?: string; exchange?: string; quoteType?: string }[] }
  const data = await yfFetch<SearchResponse>(
    `${YF_BASE}/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=8&newsCount=0`
  )
  return (data?.quotes ?? []).slice(0, 8).map((r) => ({
    symbol: r.symbol ?? '',
    shortName: r.shortname ?? '',
    longName: r.longname ?? '',
    exchange: r.exchange ?? '',
    type: r.quoteType ?? '',
  }))
}
