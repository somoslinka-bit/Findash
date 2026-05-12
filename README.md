# FinDash — Dashboard Financiero Personal

App web de análisis financiero e inversiones construida con Next.js 14, TypeScript, Tailwind CSS y Recharts.

## Características

- **Dashboard**: watchlist personalizada, resumen de portfolio, noticias globales
- **Página de activo**: precio en tiempo real, gráfico histórico (1D-5Y), fundamentales, análisis IA con Claude, noticias
- **Portfolio Tracker**: CRUD completo de posiciones, gráfico de distribución (PieChart), métricas de retorno
- **Comparador**: hasta 4 activos con gráfico normalizado base 100 y tabla comparativa
- **Noticias**: feed categorizado (general, forex, crypto, M&A) con auto-refresh cada 5 min

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + IBM Plex Sans
- Recharts (gráficos)
- Zustand + localStorage (estado del portfolio y watchlist)
- yahoo-finance2 (datos de mercado — **gratuito**)
- Finnhub.io free tier (noticias)
- Anthropic API / Claude (análisis IA)

---

## 1. Obtener API Keys

### Finnhub (gratuito)
1. Ir a [finnhub.io/register](https://finnhub.io/register)
2. Crear cuenta gratuita
3. Copiar tu API key desde el dashboard

### Anthropic (Claude)
1. Ir a [console.anthropic.com](https://console.anthropic.com)
2. Crear cuenta y agregar créditos (mínimo $5)
3. Ir a API Keys → crear una nueva

---

## 2. Configuración local

```bash
# Clonar / abrir el proyecto
cd "App financiera"

# Instalar dependencias
npm install

# Crear archivo de variables de entorno
cp .env.local.example .env.local
```

Editar `.env.local`:
```env
FINNHUB_API_KEY=tu_api_key_de_finnhub
ANTHROPIC_API_KEY=tu_api_key_de_anthropic
```

```bash
# Iniciar servidor de desarrollo
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000)

---

## 3. Deploy en Vercel

```bash
# Con Vercel CLI
npx vercel

# Para producción
npx vercel --prod
```

O desde [vercel.com](https://vercel.com):
1. Importar el repositorio
2. Agregar las variables de entorno en Settings → Environment Variables:
   - `FINNHUB_API_KEY`
   - `ANTHROPIC_API_KEY`
3. Deploy

---

## Estructura del proyecto

```
/app
  /page.tsx                    → Dashboard principal
  /stock/[ticker]/page.tsx     → Página de activo
  /portfolio/page.tsx          → Portfolio tracker
  /compare/page.tsx            → Comparador de activos
  /news/page.tsx               → Feed de noticias
  /api/
    /search/route.ts
    /quote/route.ts
    /history/route.ts
    /fundamentals/route.ts
    /news/route.ts
    /news/general/route.ts
    /analyze/route.ts
/components
  /layout/    → Sidebar, SearchBar
  /ui/        → Skeleton, Badge, StatCard, WatchlistCard
  /stock/     → PriceChart, FundamentalsCard, NewsFeed, AIAnalysis
  /portfolio/ → PositionsTable, PortfolioPieChart, AddPositionForm
/lib
  /yahoo.ts   → Wrapper yahoo-finance2
  /finnhub.ts → Wrapper Finnhub API
  /utils.ts   → Formatters y utilidades
/store
  /portfolio.ts  → Zustand store (persistido en localStorage)
  /watchlist.ts  → Zustand store (persistido en localStorage)
```

---

## Notas

- Los datos de mercado son de yahoo-finance2, sin costo ni API key necesaria
- Las noticias requieren la API key gratuita de Finnhub
- El análisis IA es opcional (requiere Anthropic API key con créditos)
- El portfolio y watchlist se guardan en localStorage del navegador
