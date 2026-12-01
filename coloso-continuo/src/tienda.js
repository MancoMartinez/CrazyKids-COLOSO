import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { TIENDAS, REFERENCIAS } from './datos.js'

const hora = () => new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: false })
const inicial = () => ({
  tiendas: TIENDAS.map((t) => ({ ...t })),
  activa: 'pp',
  perfil: false,
  compartido: false,
  pedido: null,
  preparadas: [],
  bitacora: [{ hora: hora(), tienda: 'Pequeños Pasos', que: 'El bot creó la ficha y avisó a la asesora' }],
  precios: {},
  integraciones: { inventario: false, contabilidad: false },
})

export const useCK = create(persist((set, get) => ({
  tema: 'oscuro',
  alternarTema: () => set((s) => ({ tema: s.tema === 'oscuro' ? 'claro' : 'oscuro' })),
  ...inicial(),

  anotar: (tienda, que) => set((s) => ({
    bitacora: [{ hora: hora(), tienda, que }, ...s.bitacora].slice(0, 40),
  })),

  /* La etapa nunca retrocede. Un tablero que finge avance no sirve
     para pronosticar, y uno que retrocede solo tampoco. */
  avanzar: (id, etapa, que) => {
    const t = get().tiendas.find((x) => x.id === id)
    if (!t) return
    set((s) => ({
      tiendas: s.tiendas.map((x) => (x.id === id ? { ...x, etapa: Math.max(x.etapa, etapa) } : x)),
    }))
    if (que) get().anotar(t.tienda, que)
  },

  verTienda: (id) => set({ activa: id }),

  completarPerfil: () => {
    set({ perfil: true })
    get().avanzar('pp', 0, 'Perfil mayorista completo')
  },

  compartirCatalogo: () => {
    set({ compartido: true })
    get().avanzar('pp', 1, 'Enlace personal del catálogo compartido')
  },

  crearPedido: (ref, cant) => {
    const p = REFERENCIAS.find((r) => r.ref === ref)
    const precio = get().precios[ref] ?? p.precio
    const unidades = Object.values(cant).reduce((s, v) => s + v, 0)
    set({
      pedido: {
        codigo: 'CK-D2048', ref, nombre: p.nombre, cant, unidades,
        precio, total: unidades * precio, estado: 'enviado', guia: '',
      },
      preparadas: [],
    })
    get().avanzar('pp', 2, `Pedido CK-D2048 por ${unidades} unidades`)
  },

  cotizar: () => {
    set((s) => ({ pedido: { ...s.pedido, estado: 'cotizado' } }))
    get().avanzar('pp', 3, 'Cotización enviada')
  },

  confirmar: () => {
    set((s) => ({ pedido: { ...s.pedido, estado: 'confirmado' } }))
    get().avanzar('pp', 4, 'Pedido confirmado, pendiente de pago')
  },

  verificarPago: () => {
    set((s) => ({ pedido: { ...s.pedido, estado: 'pagado' } }))
    get().avanzar('pp', 5, 'Pago verificado por una persona')
  },

  marcarPrenda: (clave) => set((s) => ({
    preparadas: s.preparadas.includes(clave)
      ? s.preparadas.filter((k) => k !== clave)
      : [...s.preparadas, clave],
  })),

  despachar: (guia) => {
    set((s) => ({ pedido: { ...s.pedido, estado: 'despachado', guia } }))
    get().anotar('Pequeños Pasos', `Despachado con guía ${guia}`)
  },

  entregar: () => {
    set((s) => ({ pedido: { ...s.pedido, estado: 'entregado' } }))
    get().anotar('Pequeños Pasos', 'Entrega confirmada')
  },

  recomprar: () => {
    set((s) => ({ pedido: { ...s.pedido, estado: 'recompra' } }))
    get().avanzar('pp', 6, 'Nueva solicitud de compra por validar')
  },

  editarPrecio: (ref, precio) => set((s) => ({ precios: { ...s.precios, [ref]: precio } })),
  reasignar: (id, asesora) => set((s) => ({
    tiendas: s.tiendas.map((t) => (t.id === id ? { ...t, asesora } : t)),
  })),
  alternarIntegracion: (k) => set((s) => ({
    integraciones: { ...s.integraciones, [k]: !s.integraciones[k] },
  })),

  reiniciar: () => set({ ...inicial() }),
  vaciar: () => set({
    ...inicial(),
    tiendas: TIENDAS.map((t) => ({ ...t, etapa: 0 })),
    bitacora: [],
  }),
}), { name: 'ck-continuo', partialize: (s) => ({ ...s, tema: s.tema }) }))

export const precioDe = (r, precios) => precios[r.ref] ?? r.precio
