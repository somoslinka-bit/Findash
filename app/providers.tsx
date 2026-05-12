'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { usePortfolioStore } from '@/store/portfolio'
import { useWatchlistStore } from '@/store/watchlist'

export function Providers({ children }: { children: React.ReactNode }) {
  const loadPortfolio = usePortfolioStore((s) => s.load)
  const clearPortfolio = usePortfolioStore((s) => s.clear)
  const loadWatchlist = useWatchlistStore((s) => s.load)
  const clearWatchlist = useWatchlistStore((s) => s.clear)

  useEffect(() => {
    const supabase = createClient()

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        loadPortfolio()
        loadWatchlist()
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        loadPortfolio()
        loadWatchlist()
      }
      if (event === 'SIGNED_OUT') {
        clearPortfolio()
        clearWatchlist()
      }
    })

    return () => subscription.unsubscribe()
  }, [loadPortfolio, clearPortfolio, loadWatchlist, clearWatchlist])

  return <>{children}</>
}
