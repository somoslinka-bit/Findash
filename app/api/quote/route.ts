import { NextRequest, NextResponse } from 'next/server'
import { getQuote } from '@/lib/yahoo'

export async function GET(req: NextRequest) {
  const ticker = req.nextUrl.searchParams.get('ticker')?.trim()
  if (!ticker) {
    return NextResponse.json({ error: 'ticker requerido' }, { status: 400 })
  }

  try {
    const quote = await getQuote(ticker)
    return NextResponse.json(quote, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (err) {
    console.error('[api/quote]', err)
    return NextResponse.json({ error: `No se pudo obtener datos para ${ticker}` }, { status: 500 })
  }
}
