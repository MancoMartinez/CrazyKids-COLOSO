import { create } from 'zustand'
export const useDeck = create((set) => ({
  i: Math.max(0, (parseInt(location.hash.slice(1), 10) || 1) - 1), dir: 1, notas: false, paso: 0,
  ir: (n, total) => set((s) => {
    const i = Math.max(0, Math.min(total - 1, n))
    return i === s.i ? s : { i, dir: i > s.i ? 1 : -1, paso: 0 }
  }),
  setPaso: (paso) => set({ paso }),
  toggleNotas: () => set((s) => ({ notas: !s.notas })),
}))
