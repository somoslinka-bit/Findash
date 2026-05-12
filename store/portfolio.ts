import { create } from 'zustand'
import { createClient } from '@/lib/supabase'

export type Position = {
  id: string
  ticker: string
  name: string
  shares: number
  buyPrice: number
  buyDate: string
}

type PortfolioStore = {
  positions: Position[]
  loading: boolean
  loaded: boolean
  load: () => Promise<void>
  clear: () => void
  addPosition: (position: Omit<Position, 'id'>) => Promise<void>
  updatePosition: (id: string, updates: Partial<Omit<Position, 'id'>>) => Promise<void>
  removePosition: (id: string) => Promise<void>
}

export const usePortfolioStore = create<PortfolioStore>((set, get) => ({
  positions: [],
  loading: false,
  loaded: false,

  load: async () => {
    set({ loading: true })
    try {
      const supabase = createClient()
      const { data } = await supabase
        .from('positions')
        .select('*')
        .order('created_at', { ascending: true })
      set({
        positions: (data ?? []).map((r) => ({
          id: r.id,
          ticker: r.ticker,
          name: r.name,
          shares: Number(r.shares),
          buyPrice: Number(r.buy_price),
          buyDate: r.buy_date,
        })),
      })
    } finally {
      set({ loading: false, loaded: true })
    }
  },

  clear: () => set({ positions: [], loaded: false }),

  addPosition: async (position) => {
    const tempId = crypto.randomUUID()
    const newPos: Position = { ...position, id: tempId, ticker: position.ticker.toUpperCase() }
    set((s) => ({ positions: [...s.positions, newPos] }))
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data, error } = await supabase
        .from('positions')
        .insert({
          user_id: user.id,
          ticker: position.ticker.toUpperCase(),
          name: position.name,
          shares: position.shares,
          buy_price: position.buyPrice,
          buy_date: position.buyDate,
        })
        .select()
        .single()
      if (!error && data) {
        set((s) => ({
          positions: s.positions.map((p) => (p.id === tempId ? { ...p, id: data.id } : p)),
        }))
      }
    } catch {
      set((s) => ({ positions: s.positions.filter((p) => p.id !== tempId) }))
    }
  },

  updatePosition: async (id, updates) => {
    const prev = get().positions
    set((s) => ({ positions: s.positions.map((p) => (p.id === id ? { ...p, ...updates } : p)) }))
    try {
      const supabase = createClient()
      const dbUpdates: Record<string, unknown> = {}
      if (updates.shares !== undefined) dbUpdates.shares = updates.shares
      if (updates.buyPrice !== undefined) dbUpdates.buy_price = updates.buyPrice
      if (updates.buyDate !== undefined) dbUpdates.buy_date = updates.buyDate
      if (updates.name !== undefined) dbUpdates.name = updates.name
      await supabase.from('positions').update(dbUpdates).eq('id', id)
    } catch {
      set({ positions: prev })
    }
  },

  removePosition: async (id) => {
    const prev = get().positions
    set((s) => ({ positions: s.positions.filter((p) => p.id !== id) }))
    try {
      const supabase = createClient()
      await supabase.from('positions').delete().eq('id', id)
    } catch {
      set({ positions: prev })
    }
  },
}))
