import { NextRequest, NextResponse } from 'next/server'
import { searchTickers } from '@/lib/yahoo'

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim()
  if (!q || q.length < 1) {
    return NextResponse.json({ results: [] })
  }

  try {
    const results = await searchTickers(q)
    return NextResponse.json({ results }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    console.error('[api/search]', err)
    return NextResponse.json({ error: 'Error al buscar tickers', results: [] }, { status: 500 })
  }
}
