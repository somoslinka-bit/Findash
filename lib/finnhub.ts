const BASE_URL = 'https://finnhub.io/api/v1'

function getKey(): string {
  const key = process.env.FINNHUB_API_KEY
  if (!key) throw new Error('FINNHUB_API_KEY no configurada en .env.local')
  return key
}

export type FinnhubMetrics = {
  peTTM?: number
  peAnnual?: number
  epsTTM?: number
  epsAnnual?: number
  beta?: number
  dividendYieldIndicatedAnnual?: number
  pbAnnual?: number
  marketCapitalization?: number
  '52WeekHigh'?: number
  '52WeekLow'?: number
  roeTTM?: number
  grossMarginTTM?: number
  netProfitMarginTTM?: number
  revenueGrowth3Y?: number
  currentRatioAnnual?: number
}

export type FinnhubProfile = {
  name?: string
  finnhubIndustry?: string
  weburl?: string
  logo?: string
  currency?: string
  exchange?: string
  marketCapitalization?: number
}

export async function getStockMetrics(ticker: string): Promise<FinnhubMetrics | null> {
  try {
    const key = getKey()
    const res = await fetch(
      `${BASE_URL}/stock/metric?symbol=${ticker.toUpperCase()}&metric=all&token=${key}`,
      { next: { revalidate: 300 } }
    )
    if (!res.ok) return null
    const data = await res.json() as { metric?: FinnhubMetrics }
    return data?.metric ?? null
  } catch {
    return null
  }
}

export async function getStockProfile(ticker: string): Promise<FinnhubProfile | null> {
  try {
    const key = getKey()
    const res = await fetch(
      `${BASE_URL}/stock/profile2?symbol=${ticker.toUpperCase()}&token=${key}`,
      { next: { revalidate: 3600 } }
    )
    if (!res.ok) return null
    const data = await res.json() as FinnhubProfile
    return (data && data.name) ? data : null
  } catch {
    return null
  }
}

export type NewsItem = {
  id: number
  category: string
  datetime: number
  headline: string
  image: string
  related: string
  source: string
  summary: string
  url: string
}

export async function getCompanyNews(ticker: string, from: string, to: string): Promise<NewsItem[]> {
  const key = getKey()
  const url = `${BASE_URL}/company-news?symbol=${ticker.toUpperCase()}&from=${from}&to=${to}&token=${key}`
  const res = await fetch(url, { next: { revalidate: 300 } })
  if (!res.ok) throw new Error(`Finnhub error: ${res.status}`)
  const data = await res.json() as NewsItem[]
  return Array.isArray(data) ? data.slice(0, 10) : []
}

export async function getGeneralNews(category: string = 'general'): Promise<NewsItem[]> {
  const key = getKey()
  const url = `${BASE_URL}/news?category=${category}&minId=0&token=${key}`
  const res = await fetch(url, { next: { revalidate: 300 } })
  if (!res.ok) throw new Error(`Finnhub error: ${res.status}`)
  const data = await res.json() as NewsItem[]
  return Array.isArray(data) ? data.slice(0, 30) : []
}
