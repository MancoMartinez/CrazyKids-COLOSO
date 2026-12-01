import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/* Estado que sobrevive a un recargue. Importa en una reunión: si el
   navegador se cae, las cifras que escribió el cliente siguen ahí.
   `recorridas` guarda las capas ya vistas. El núcleo lateral las usa
   para encender un rayo por capa y mostrar lo que se acumuló. */
export const useStore = create(
  persist(
    (set, get) => ({
      tema: 'oscuro',
      seccion: 0,
      recorridas: [],
      // Cifras de la calculadora de retorno
      leads: 40,
      ticket: 1200000,
      cierre: 20,
      mejora: 15,
      setTema: (tema) => set({ tema }),
      alternarTema: () => set((s) => ({ tema: s.tema === 'oscuro' ? 'claro' : 'oscuro' })),
      setSeccion: (seccion) => {
        const r = get().recorridas
        set({ seccion, recorridas: r.includes(seccion) ? r : [...r, seccion] })
      },
      reiniciarRecorrido: () => set({ recorridas: [] }),
      setCampo: (k, v) => set({ [k]: v }),
    }),
    { name: 'crazykids-deck' }
  )
)
