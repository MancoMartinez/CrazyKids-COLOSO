import { useEffect, useState, useMemo } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useNavigate } from 'react-router-dom'
import { SECCIONES } from '../data/secciones.js'
import { hexEn } from '../data/marca.js'

export default function Paleta({ abierta, setAbierta }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)

  const filtrado = useMemo(() => {
    const v = q.toLowerCase().trim()
    if (!v) return SECCIONES
    return SECCIONES.filter((s) => `${s.titulo} ${s.n} ${s.aporte}`.toLowerCase().includes(v))
  }, [q])

  useEffect(() => { setSel(0) }, [q])
  useEffect(() => { if (abierta) setQ('') }, [abierta])

  const elegir = (s) => { setAbierta(false); nav(s.ruta) }

  return (
    <Dialog.Root open={abierta} onOpenChange={setAbierta}>
      <Dialog.Portal>
        <Dialog.Overlay style={{
          position: 'fixed', inset: 0, zIndex: 80,
          background: 'rgb(7 6 15 / .55)', backdropFilter: 'blur(4px)',
        }} />
        <Dialog.Content
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel((i) => Math.min(i + 1, filtrado.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((i) => Math.max(i - 1, 0)) }
            else if (e.key === 'Enter') { e.preventDefault(); if (filtrado[sel]) elegir(filtrado[sel]) }
          }}
          style={{
            position: 'fixed', zIndex: 81, top: '12vh', left: '50%',
            transform: 'translateX(-50%)', width: 'min(520px, calc(100vw - 40px))',
            background: 'var(--sup)', border: '1px solid var(--linea)',
            borderRadius: 10, boxShadow: '0 30px 80px -30px rgb(0 0 0 / .7)',
            overflow: 'hidden',
          }}
        >
          <Dialog.Title style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
            Ir a una sección
          </Dialog.Title>
          <input
            autoFocus value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Ir a una sección…"
            style={{
              width: '100%', border: 0, borderBottom: '1px solid var(--linea)',
              background: 'transparent', color: 'var(--tinta)',
              fontFamily: 'var(--font-sans)', fontSize: 15, padding: '15px 18px', outline: 'none',
            }}
          />
          <ul style={{ listStyle: 'none', margin: 0, padding: 6, maxHeight: 320, overflowY: 'auto' }}>
            {filtrado.map((s, i) => {
              const idx = SECCIONES.indexOf(s)
              const h = Math.max(0, 1 - idx / (SECCIONES.length - 1))
              return (
                <li key={s.slug}
                    onMouseEnter={() => setSel(i)}
                    onClick={() => elegir(s)}
                    style={{
                      padding: '9px 12px', borderRadius: 5, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 11, fontSize: 14,
                      background: i === sel ? 'var(--sup-2)' : 'transparent',
                    }}>
                  <i style={{ width: 6, height: 6, borderRadius: '50%', background: hexEn(h), flex: 'none' }} />
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <span>{s.titulo}</span>
                    {s.aporte && (
                      <span style={{ fontSize: 11.5, color: 'var(--tinta-3)' }}>{s.aporte}</span>
                    )}
                  </span>
                  <span style={{
                    marginLeft: 'auto', fontFamily: 'var(--font-mono)',
                    fontSize: 10, color: 'var(--tinta-2)',
                  }}>{s.n || '·'}</span>
                </li>
              )
            })}
            {filtrado.length === 0 && (
              <li style={{ padding: '14px 12px', fontSize: 13.5, color: 'var(--tinta-2)' }}>
                Nada coincide con “{q}”.
              </li>
            )}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
