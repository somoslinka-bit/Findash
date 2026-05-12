'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Newspaper, RefreshCw, ExternalLink, Clock } from 'lucide-react'
import Image from 'next/image'
import { cn, formatDateTime } from '@/lib/utils'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorMessage } from '@/components/ui/ErrorMessage'

type Category = 'general' | 'forex' | 'crypto' | 'merger'

const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'general', label: 'General' },
  { value: 'forex', label: 'Forex' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'merger', label: 'M&A' },
]

type NewsItem = {
  id: number
  headline: string
  summary: string
  source: string
  datetime: number
  url: string
  image: string
  category: string
}

export default function NewsPage() {
  const [category, setCategory] = useState<Category>('general')
  const [news, setNews] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchNews = useCallback(async (cat: Category) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/news/general?category=${cat}`)
      const d = await res.json() as { news?: NewsItem[]; error?: string }
      if (d.error) setError(d.error)
      else { setNews(d.news ?? []); setLastUpdate(new Date()) }
    } catch {
      setError('Error al cargar noticias')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNews(category)
    intervalRef.current = setInterval(() => fetchNews(category), 5 * 60 * 1000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [category, fetchNews])

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-3">
          <Newspaper className="w-6 h-6 text-accent" />
          <div>
            <h1 className="text-2xl font-semibold text-text-primary">Noticias financieras</h1>
            {lastUpdate && (
              <p className="text-text-secondary text-xs mt-0.5">
                Actualizado: {lastUpdate.toLocaleTimeString('es-AR')} · Auto-refresh cada 5 min
              </p>
            )}
          </div>
        </div>
        <button
          onClick={() => fetchNews(category)}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 text-sm text-text-secondary hover:text-text-primary border border-border rounded-lg hover:border-accent/30 transition-all duration-150 cursor-pointer"
        >
          <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          Actualizar
        </button>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setCategory(cat.value)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer',
              category === cat.value
                ? 'bg-accent text-white'
                : 'bg-card border border-border text-text-secondary hover:text-text-primary hover:border-accent/30'
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {error && <ErrorMessage message={error} />}

      {/* News grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-4 space-y-2">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : news.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-16 text-center">
          <Newspaper className="w-12 h-12 text-text-secondary mx-auto mb-4" />
          <p className="text-text-secondary text-sm">No hay noticias disponibles</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {news.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-card border border-border rounded-xl overflow-hidden hover:border-accent/30 hover:bg-card-hover transition-all duration-150 cursor-pointer group block"
            >
              {item.image && (
                <div className="relative w-full h-40 overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.headline}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    onError={(e) => {
                      const parent = (e.target as HTMLImageElement).closest('.relative')
                      if (parent) (parent as HTMLElement).style.display = 'none'
                    }}
                  />
                </div>
              )}
              <div className="p-4">
                <h3 className="text-sm font-medium text-text-primary line-clamp-2 group-hover:text-accent transition-colors duration-150 leading-snug mb-2">
                  {item.headline}
                </h3>
                {item.summary && (
                  <p className="text-xs text-text-secondary line-clamp-2 mb-3 leading-relaxed">
                    {item.summary}
                  </p>
                )}
                <div className="flex items-center justify-between text-xs text-muted">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-text-secondary">{item.source}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDateTime(item.datetime * 1000)}
                    </span>
                  </div>
                  <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity duration-150" />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
