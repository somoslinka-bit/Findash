import { NextRequest, NextResponse } from 'next/server'
import { getFundamentals } from '@/lib/yahoo'

export async function GET(req: NextRequest) {
  const ticker = req.nextUrl.searchParams.get('ticker')?.trim()
  if (!ticker) {
    return NextResponse.json({ error: 'ticker requerido' }, { status: 400 })
  }

  try {
    const data = await getFundamentals(ticker)
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 's-maxage=3600, stale-while-revalidate' },
    })
  } catch (err) {
    console.error('[api/fundamentals]', err)
    return NextResponse.json({ error: `No se pudo obtener fundamentales para ${ticker}` }, { status: 500 })
  }
}
