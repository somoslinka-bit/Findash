import { NextRequest, NextResponse } from 'next/server'
import { getCompanyNews } from '@/lib/finnhub'

export async function GET(req: NextRequest) {
  const ticker = req.nextUrl.searchParams.get('ticker')?.trim()
  if (!ticker) {
    return NextResponse.json({ error: 'ticker requerido' }, { status: 400 })
  }

  const today = new Date()
  const from = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
  const toStr = today.toISOString().split('T')[0]
  const fromStr = from.toISOString().split('T')[0]

  try {
    const news = await getCompanyNews(ticker, fromStr, toStr)
    return NextResponse.json({ news }, {
      headers: { 'Cache-Control': 's-maxage=300, stale-while-revalidate' },
    })
  } catch (err) {
    console.error('[api/news]', err)
    return NextResponse.json({ error: 'Error al obtener noticias', news: [] }, { status: 500 })
  }
}
