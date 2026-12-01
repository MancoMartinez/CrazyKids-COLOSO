import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useCK } from '../tienda.js'
import { ETAPAS } from '../datos.js'
import { Cabecera, Embudo, Entra } from './piezas.jsx'
import Ico from '../Iconos.jsx'

export default function Conversaciones() {
  const { tiendas, activa, verTienda, perfil, compartido, completarPerfil, compartirCatalogo } = useCK()
  const t = tiendas.find((x) => x.id === activa) || tiendas[0]
  const suyo = t.id === 'pp'
  const hilo = useRef(null)

  const mensajes = [...t.mensajes]
  if (suyo && perfil) mensajes.push(['bot', 'Perfecto, Valentina. Ya tengo los datos de Pequeños Pasos.', '09:44'])
  if (suyo && compartido) mensajes.push(['bot', 'Te comparto el catálogo mayorista con los precios de hoy: ck.co/c/pequenos-pasos', '09:45'])

  useEffect(() => {
    if (hilo.current) hilo.current.scrollTop = hilo.current.scrollHeight
  }, [activa, perfil, compartido])

  return (
    <main className="lienzo"><div className="ancho">
      <Cabecera rotulo="Conversaciones" titulo={t.tienda}
        bajada={`${t.persona} · ${t.ciudad} · ${t.tipo}`}>
        <span className="sello"><b />WhatsApp simulado</span>
      </Cabecera>

      <Entra><div className="panel" style={{ marginBottom: 20 }}><Embudo etapa={t.etapa} /></div></Entra>

      <div className="rejilla" style={{ gridTemplateColumns: 'minmax(0,240px) minmax(0,1.7fr) minmax(0,1fr)' }}>
        <Entra>
          <section className="panel pegado">
            <div style={{ padding: '18px 20px 12px' }}><p className="rot">Bandeja</p></div>
            {tiendas.map((x) => (
              <button key={x.id} onClick={() => verTienda(x.id)}
                style={{
                  width: '100%', textAlign: 'left', padding: '13px 20px',
                  borderTop: '1px solid var(--canto-2)',
                  background: x.id === activa ? 'var(--vidrio-2)' : 'transparent',
                }}>
                <b style={{ fontSize: 14, fontWeight: 550 }}>{x.tienda}</b>
                <div className="menor" style={{ marginTop: 3 }}>{x.persona} · {x.ciudad}</div>
                <span className="marbete" style={{ marginTop: 9 }}>{ETAPAS[x.etapa]}</span>
              </button>
            ))}
          </section>
        </Entra>

        <Entra retraso={0.06}>
          <section className="panel pegado" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="charla" ref={hilo}>
              {mensajes.map(([quien, texto, hora], i) => (
                <div key={i} style={{ display: 'contents' }}>
                  <div className={`burbuja ${quien === 'bot' ? 'bot' : 'ella'}`}>{texto}</div>
                  <span className={`sello-hora ${quien === 'bot' ? 'der' : ''}`}>{hora}</span>
                </div>
              ))}
              <div className="nota"><Ico n="visto" s={13} />El bot creó la ficha y avisó a la asesora</div>
            </div>
            <div className="escribir">
              <input placeholder="Escribe un mensaje de ejemplo" aria-label="Mensaje de ejemplo" />
              <button className="boton fantasma chico" disabled>Enviar</button>
            </div>
          </section>
        </Entra>

        <Entra retraso={0.12}>
          <section className="panel">
            <h3 style={{ marginBottom: 18 }}>Ficha de la tienda</h3>
            <dl className="pares">
              <div><dt>Tienda</dt><dd>{t.tienda}</dd></div>
              <div><dt>Ciudad</dt><dd>{t.ciudad}</dd></div>
              <div><dt>Tipo de compra</dt><dd>{t.tipo}</dd></div>
              <div><dt>Urgencia</dt><dd>{t.urgencia}</dd></div>
              <div><dt>Teléfono</dt><dd style={{ fontFamily: 'var(--mono)', fontSize: 13 }}>{t.telefono}</dd></div>
              <div><dt>Perfil</dt><dd>{suyo && !perfil ? <span className="marbete vivo">Por completar</span> : <span className="marbete bien">Completo</span>}</dd></div>
            </dl>

            <div style={{ display: 'grid', gap: 12, marginTop: 22 }}>
              {suyo && !perfil && (
                <button className="boton" onClick={completarPerfil}>Completar el perfil<Ico n="flecha" s={16} /></button>
              )}
              {suyo && perfil && !compartido && (
                <button className="boton" onClick={compartirCatalogo}>Compartir el catálogo<Ico n="flecha" s={16} /></button>
              )}
              {suyo && compartido && (
                <Link className="boton" to="/app/catalogo">Abrir el catálogo<Ico n="flecha" s={16} /></Link>
              )}
              {!suyo && <p className="menor">Esta tienda es contexto del tablero. El recorrido de la demo avanza con Pequeños Pasos.</p>}
              <Link className="enlace" to="/cine">Ver el circuito completo en 1:10<Ico n="flecha" s={15} /></Link>
            </div>
          </section>
        </Entra>
      </div>
    </div></main>
  )
}
