import { NextRequest, NextResponse } from 'next/server'
import { getHistorical } from '@/lib/yahoo'

const REVALIDATE: Record<string, number> = {
  '1D': 60,
  '1W': 300,
  '1M': 600,
  '3M': 3600,
  '6M': 3600,
  '1Y': 3600,
  '5Y': 86400,
}

export async function GET(req: NextRequest) {
  const ticker = req.nextUrl.searchParams.get('ticker')?.trim()
  const period = req.nextUrl.searchParams.get('period')?.trim() ?? '1M'

  if (!ticker) {
    return NextResponse.json({ error: 'ticker requerido' }, { status: 400 })
  }

  try {
    const data = await getHistorical(ticker, period)
    const revalidate = REVALIDATE[period] ?? 3600
    return NextResponse.json(
      { ticker: ticker.toUpperCase(), period, data },
      { headers: { 'Cache-Control': `s-maxage=${revalidate}, stale-while-revalidate` } }
    )
  } catch (err) {
    console.error('[api/history]', err)
    return NextResponse.json({ error: `No se pudo obtener histórico para ${ticker}` }, { status: 500 })
  }
}
