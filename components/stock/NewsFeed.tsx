'use client'

import { useEffect, useState } from 'react'
import { ExternalLink, Clock } from 'lucide-react'
import Image from 'next/image'
import { formatDateTime } from '@/lib/utils'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorMessage } from '@/components/ui/ErrorMessage'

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

interface NewsFeedProps {
  ticker?: string
  generalCategory?: string
  limit?: number
}

export function NewsFeed({ ticker, generalCategory, limit = 10 }: NewsFeedProps) {
  const [news, setNews] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const url = ticker
      ? `/api/news?ticker=${ticker}`
      : `/api/news/general?category=${generalCategory ?? 'general'}`

    setLoading(true)
    setError('')
    fetch(url)
      .then((r) => r.json())
      .then((d: { news?: NewsItem[]; error?: string }) => {
        if (d.error) setError(d.error)
        else setNews((d.news ?? []).slice(0, limit))
      })
      .catch(() => setError('Error al cargar noticias'))
      .finally(() => setLoading(false))
  }, [ticker, generalCategory, limit])

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-card border border-border rounded-xl p-4 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        ))}
      </div>
    )
  }

  if (error) return <ErrorMessage message={error} />

  if (!news.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center text-text-secondary text-sm">
        No hay noticias disponibles
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {news.map((item) => (
        <a
          key={item.id}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block bg-card border border-border rounded-xl p-4 hover:border-accent/30 hover:bg-card-hover transition-all duration-150 cursor-pointer group"
        >
          <div className="flex gap-4">
            {item.image && (
              <div className="relative w-20 h-16 flex-shrink-0 rounded-lg overflow-hidden">
                <Image
                  src={item.image}
                  alt={item.headline}
                  fill
                  className="object-cover"
                  sizes="80px"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium text-text-primary line-clamp-2 group-hover:text-accent transition-colors duration-150">
                {item.headline}
              </h4>
              {item.summary && (
                <p className="text-xs text-text-secondary mt-1 line-clamp-2">{item.summary}</p>
              )}
              <div className="flex items-center gap-3 mt-2 text-xs text-muted">
                <span className="font-medium text-text-secondary">{item.source}</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDateTime(item.datetime * 1000)}
                </span>
                <ExternalLink className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity duration-150" />
              </div>
            </div>
          </div>
        </a>
      ))}
    </div>
  )
}
