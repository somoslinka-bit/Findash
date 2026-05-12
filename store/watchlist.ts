import { create } from 'zustand'
import { createClient } from '@/lib/supabase'

type WatchlistStore = {
  tickers: string[]
  loading: boolean
  loaded: boolean
  load: () => Promise<void>
  clear: () => void
  add: (ticker: string) => Promise<void>
  remove: (ticker: string) => Promise<void>
  toggle: (ticker: string) => Promise<void>
  has: (ticker: string) => boolean
}

export const useWatchlistStore = create<WatchlistStore>((set, get) => ({
  tickers: [],
  loading: false,
  loaded: false,

  load: async () => {
    set({ loading: true })
    try {
      const supabase = createClient()
      const { data } = await supabase
        .from('watchlist')
        .select('ticker')
        .order('added_at', { ascending: true })
      set({ tickers: data?.map((r) => r.ticker) ?? [] })
    } finally {
      set({ loading: false, loaded: true })
    }
  },

  clear: () => set({ tickers: [], loaded: false }),

  add: async (ticker) => {
    const upper = ticker.toUpperCase()
    if (get().tickers.includes(upper)) return
    set((s) => ({ tickers: [...s.tickers, upper] }))
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('watchlist').insert({ user_id: user.id, ticker: upper })
      }
    } catch {
      set((s) => ({ tickers: s.tickers.filter((t) => t !== upper) }))
    }
  },

  remove: async (ticker) => {
    const upper = ticker.toUpperCase()
    const prev = get().tickers
    set((s) => ({ tickers: s.tickers.filter((t) => t !== upper) }))
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('watchlist').delete().eq('user_id', user.id).eq('ticker', upper)
      }
    } catch {
      set({ tickers: prev })
    }
  },

  toggle: async (ticker) => {
    const upper = ticker.toUpperCase()
    if (get().has(upper)) await get().remove(upper)
    else await get().add(upper)
  },

  has: (ticker) => get().tickers.includes(ticker.toUpperCase()),
}))
