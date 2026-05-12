import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

type AnalyzeRequest = {
  ticker: string
  name?: string
  price?: number
  changePercent?: number
  marketCap?: number
  pe?: number
  eps?: number
  beta?: number
  dividendYield?: number
  fiftyTwoWeekHigh?: number
  fiftyTwoWeekLow?: number
  sector?: string
  industry?: string
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as AnalyzeRequest
  const { ticker, name, price, changePercent, marketCap, pe, eps, beta, dividendYield,
    fiftyTwoWeekHigh, fiftyTwoWeekLow, sector, industry } = body

  if (!ticker) {
    return NextResponse.json({ error: 'ticker requerido' }, { status: 400 })
  }

  const metrics = [
    price != null && `Precio actual: $${price.toFixed(2)}`,
    changePercent != null && `Variación hoy: ${changePercent.toFixed(2)}%`,
    marketCap != null && `Market Cap: $${(marketCap / 1e9).toFixed(2)}B`,
    pe != null && `P/E Ratio: ${pe.toFixed(2)}`,
    eps != null && `EPS: $${eps.toFixed(2)}`,
    beta != null && `Beta: ${beta.toFixed(2)}`,
    dividendYield != null && `Dividend Yield: ${(dividendYield * 100).toFixed(2)}%`,
    fiftyTwoWeekHigh != null && `52-Week High: $${fiftyTwoWeekHigh.toFixed(2)}`,
    fiftyTwoWeekLow != null && `52-Week Low: $${fiftyTwoWeekLow.toFixed(2)}`,
    sector && `Sector: ${sector}`,
    industry && `Industria: ${industry}`,
  ].filter(Boolean).join('\n')

  const prompt = `Eres un analista financiero experto. Analiza el siguiente activo y proporciona un análisis conciso en español.

Activo: ${name ?? ticker} (${ticker})
${metrics}

Por favor proporciona:
1. **Resumen del negocio** (1 párrafo sobre qué hace la empresa y su posición en el mercado)
2. **Bull Case** (argumentos positivos para invertir, basado en las métricas)
3. **Bear Case** (riesgos y argumentos en contra)
4. **Conclusión** (perspectiva general y nivel de riesgo)

Sé directo, usa los datos proporcionados y evita especulaciones. Usa formato markdown con negrita para los títulos de sección.`

  try {
    const stream = await anthropic.messages.stream({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    })

    const readable = new ReadableStream({
      async start(controller) {
        for await (const chunk of stream) {
          if (
            chunk.type === 'content_block_delta' &&
            chunk.delta.type === 'text_delta'
          ) {
            controller.enqueue(new TextEncoder().encode(chunk.delta.text))
          }
        }
        controller.close()
      },
    })

    return new NextResponse(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    console.error('[api/analyze]', err)
    return NextResponse.json({ error: 'Error al generar análisis' }, { status: 500 })
  }
}
