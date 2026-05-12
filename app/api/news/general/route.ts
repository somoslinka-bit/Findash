import { NextRequest, NextResponse } from 'next/server'
import { getGeneralNews } from '@/lib/finnhub'

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get('category') ?? 'general'
  const allowed = ['general', 'forex', 'crypto', 'merger']
  const cat = allowed.includes(category) ? category : 'general'

  try {
    const news = await getGeneralNews(cat)
    return NextResponse.json({ news }, {
      headers: { 'Cache-Control': 's-maxage=300, stale-while-revalidate' },
    })
  } catch (err) {
    console.error('[api/news/general]', err)
    return NextResponse.json({ error: 'Error al obtener noticias generales', news: [] }, { status: 500 })
  }
}
