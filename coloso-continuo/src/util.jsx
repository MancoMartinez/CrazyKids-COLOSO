import { useEffect, useRef, useState } from 'react'

const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
export const plata = (v) => pesos.format(v)
export const numero = (v) => new Intl.NumberFormat('es-CO').format(v)
export const tope = (v, a, b) => Math.min(b, Math.max(a, v))
export const reloj = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Cuenta hasta un número cuando entra en pantalla. */
export function Contador({ hasta, moneda = false, duracion = 1100 }) {
  const [v, setV] = useState(0)
  const caja = useRef(null)
  useEffect(() => {
    const ojo = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      ojo.disconnect()
      const t0 = performance.now()
      const paso = (ahora) => {
        const t = Math.min(1, (ahora - t0) / duracion)
        setV(Math.round(hasta * (1 - Math.pow(1 - t, 3))))
        if (t < 1) requestAnimationFrame(paso)
      }
      requestAnimationFrame(paso)
    }, { threshold: 0.4 })
    if (caja.current) ojo.observe(caja.current)
    return () => ojo.disconnect()
  }, [hasta])
  return <span ref={caja}>{moneda ? plata(v) : numero(v)}</span>
}
