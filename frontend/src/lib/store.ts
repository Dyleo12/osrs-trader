import { create } from 'zustand';
import type { Portfolio, ItemPrice } from '../types';

interface AppState {
  portfolio: Portfolio | null;
  prices: Record<number, ItemPrice>;
  selectedItemId: number | null;
  isConnected: boolean;
  setPortfolio: (p: Portfolio | null) => void;
  updatePrices: (updates: Array<{ id: number; high: number; low: number; mid: number }>) => void;
  setSelectedItem: (id: number | null) => void;
  setConnected: (v: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  portfolio: null,
  prices: {},
  selectedItemId: null,
  isConnected: false,

  setPortfolio: (portfolio) => set({ portfolio }),

  updatePrices: (updates) =>
    set((state) => {
      const next = { ...state.prices };
      for (const u of updates) {
        next[u.id] = { ...next[u.id], id: u.id, mid: u.mid, high: u.high, low: u.low };
      }
      return { prices: next };
    }),

  setSelectedItem: (id) => set({ selectedItemId: id }),
  setConnected: (isConnected) => set({ isConnected }),
}));
