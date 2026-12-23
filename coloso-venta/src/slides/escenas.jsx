import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Titulo, Aparece, Kicker, Contador, Ejemplo, useMundo, Icono, ICON, EASE } from '../ui/kit.jsx'
import { NODOS, ESTACIONES_X, ESTACIONES_Y, BINS, TRIANGULO, CAMINO } from '../field/formations.js'
import { HEX } from '../palette.js'

/* ───────────── Apertura ───────────── */

function Portada() {
  return (
    <div className="escena centro portada">
      <Aparece delay={0.2} className="portada-cliente">Reunión con <b>[Nombre de la empresa]</b></Aparece>
      <div className="portada-hueco" />
      <Titulo className="t-xl" delay={1.1}>Tu confección, conectada.</Titulo>
      <Aparece delay={1.8} className="lead">De la orden de pedido al despacho, en un solo lugar.</Aparece>
      <Aparece delay={2.3} className="portada-firma">Juan Cagua · Juan Martínez · Mancomen</Aparece>
    </div>
  )
}

function Acuerdo() {
  const pasos = [
    ['Entender cómo trabajan hoy', 'Ustedes hablan más que nosotros: pedido, corte, talleres, bodega y tiendas.'],
    ['Ver un pedido de principio a fin', 'En COLOSO, con las mismas áreas que tiene su fábrica.'],
    ['Decidir juntos si arrancamos', 'Si no tiene sentido para ustedes, nos lo dicen hoy.'],
  ]
  return (
    <div className="escena">
      <Kicker>Para qué es esta hora</Kicker>
      <Titulo className="t-l">Tres cosas, en este orden.</Titulo>
      <div className="acuerdo">
        <motion.div className="acuerdo-linea" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.4, ease: EASE, delay: 0.5 }} />
        {pasos.map(([t, d], i) => (
          <Aparece key={i} delay={0.7 + i * 0.25} className="acuerdo-paso">
            <span className="num-grande">{String(i + 1).padStart(2, '0')}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </Aparece>
        ))}
      </div>
      <Aparece delay={1.8} className="pie-pregunta">¿Les sirve este orden? ¿Hay algo que quieran ver sí o sí?</Aparece>
    </div>
  )
}

/* ───────────── Problema ───────────── */

const BURBUJAS = [
  ['¿En qué va el corte 1210?', 66, 8, 0.6],
  ['¿Ya volvió del taller?', 82, 15, 1.0],
  ['Pregúntale a producción, ellos saben', 67, 27, 1.5],
  ['¿Cuántas faltan en talla 6?', 82, 39, 1.9],
  ['El cliente dice que le llegó incompleto', 66, 52, 2.4],
  ['¿Le pagamos ya al taller?', 82, 63, 2.8],
  ['Mándame foto de la planilla', 68, 76, 3.2],
]

function Pregunta() {
  return (
    <div className="escena">
      {BURBUJAS.map(([txt, x, y, d], i) => (
        <motion.div key={i} className={`burbuja ${i % 2 ? 'b-der' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}
          initial={{ opacity: 0, scale: 0.6, y: 30 }}
          animate={{ opacity: [0, 1, 1, 0.55], scale: 1, y: [30, 0, -6, -12] }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 3.2, delay: d, times: [0, 0.15, 0.6, 1], ease: 'easeOut' }}
        >{txt}<span className="burbuja-hora">{`${9 + i}:${(i * 7 + 12) % 60}`.padEnd(5, '0')}</span></motion.div>
      ))}
      <div className="pregunta-centro">
        <Kicker delay={0.1}>La pregunta de todos los días</Kicker>
        <Titulo className="t-xxl" delay={0.3} stagger={0.12}>¿En qué va el corte?</Titulo>
        <Aparece delay={1.2} className="lead">Se pregunta por chat, por teléfono y en el pasillo. La respuesta casi siempre depende de una persona que se acuerda.</Aparece>
        <Aparece delay={3.8} className="dato">
          <span className="dato-num"><Contador to={64} delay={3.9} />%</span>
          <span className="dato-txt">de las empresas de Bogotá y la región venden por WhatsApp.<small>Cámara de Comercio de Bogotá, Gran Encuesta del Empresariado 2022</small></span>
        </Aparece>
      </div>
    </div>
  )
}

function Costo() {
  const m = useMundo()
  const fugas = [
    [[1.6, 1.6], ICON.copia, 'El pedido se escribe más de una vez', 'Cada copia es una oportunidad de error en talla o color.'],
    [[5.2, 1.6], ICON.ruta, 'Nadie ve dónde va cada corte', 'Entre trazo, bordado, estampado, talleres y terminación, la ruta vive en la memoria de alguien.'],
    [[1.6, -1.6], ICON.pago, 'Al taller se le paga antes de revisar', 'Lo que llegó mal vuelve al taller ya pagado.'],
    [[5.2, -1.6], ICON.caja, 'Bodega empaca de memoria', 'Lo que faltó se descubre cuando el cliente reclama.'],
  ]
  return (
    <div className="escena">
      <div className="col-izq">
        <Kicker color={HEX.coral}>Lo que vemos en la industria</Kicker>
        <Titulo className="t-l">El dinero se pierde entre las áreas.</Titulo>
        <Aparece delay={0.8} className="lead">No aparece en ninguna factura. Aparece en reprocesos, llamadas, devoluciones y clientes que esperan.</Aparece>
        <Aparece delay={2.6} className="pie-pregunta">¿Cuál de estas cuatro les duele más?</Aparece>
      </div>
      {fugas.map(([p, ic, t, d], i) => (
        <motion.div key={i} className="fuga" style={m(p)}
          initial={{ opacity: 0, scale: 0.85, filter: 'blur(12px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.9, ease: EASE, delay: 1 + i * 0.3 }}>
          <span className="fuga-ic"><Icono d={ic} /></span>
          <h3>{t}</h3>
          <p>{d}</p>
        </motion.div>
      ))}
    </div>
  )
}

function Descubrimiento({ paso }) {
  const qs = [
    'Cuando entra un pedido, ¿cuántas personas lo vuelven a escribir?',
    'Si les pregunto ahora por un corte, ¿cuánto se demoran en saber dónde va?',
    'Cuando un taller externo entrega, ¿qué revisan antes de pagar?',
    '¿Qué pasaría si esto sigue igual el próximo año, con más pedidos?',
  ]
  return (
    <div className="escena">
      <Kicker>Su turno</Kicker>
      <Titulo className="t-l">Cuéntennos cómo es hoy.</Titulo>
      <div className="preguntas">
        {qs.map((q, i) => (
          <motion.div key={i} className={`preg ${i === paso ? 'activa' : ''} ${i < paso ? 'hecha' : ''}`}
            initial={{ opacity: 0, x: -30 }} animate={{ opacity: i <= paso ? 1 : 0.28, x: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.5 + i * 0.12 }}>
            <span className="preg-n">{i + 1}</span><span>{q}</span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* ───────────── Solución ───────────── */

function Promesa({ paso }) {
  const m = useMundo()
  const nodos = [
    ['ventas', 'Ventas', 'Escribe la orden de pedido una vez', HEX.iris, 'abajo'],
    ['produccion', 'Corte y producción', 'Lleva cada corte por sus estaciones', HEX.coral, 'abajo'],
    ['bodega', 'Bodega', 'Recibe, revisa, empaca y despacha', HEX.menta, 'abajo'],
    ['tiendas', 'Tiendas', 'Venden y piden surtido', HEX.ambar, 'abajo'],
    ['direccion', 'Dirección', 'Costos, pagos a talleres, ventas e inventarios', HEX.lila, 'arriba'],
  ]
  return (
    <div className="escena">
      <div className="col-izq">
        <Kicker color={HEX.menta}>El cambio</Kicker>
        <Titulo className="t-l">Una sola información. De la orden de pedido al despacho.</Titulo>
        <Aparece delay={0.9} className="lead">Cada área hace su parte y le pasa a la siguiente lo que necesita. Sin volver a escribir, sin perseguir a nadie.</Aparece>
        <AnimatePresence>
          {paso >= 1 && (
            <Aparece className="sello" key="sello"><Icono d={ICON.candado} size={18} /> Cada persona entra con su usuario y ve solo lo de su área.</Aparece>
          )}
        </AnimatePresence>
      </div>
      {nodos.map(([k, t, d, c, pos], i) => (
        <Aparece key={k} delay={1.2 + i * 0.18} className={`nodo nodo-${pos}`} style={{ ...m(NODOS[k]), '--c': c }}>
          <b>{t}</b><span>{d}</span>
        </Aparece>
      ))}
    </div>
  )
}

function Ventas() {
  const m = useMundo()
  const tallas = [['2', 6], ['4', 12], ['6', 12], ['8', 6]]
  return (
    <div className="escena">
      <div className="col-izq">
        <Kicker color={HEX.iris}>Ventas</Kicker>
        <Titulo className="t-l">Ventas escribe el pedido una vez.</Titulo>
        <ul className="beneficios">
          <Aparece as="li" delay={0.8}><b>Una sola orden de pedido.</b> Referencias, colores y tallas en un mismo lugar. De ahí sale lo que necesita cada área.</Aparece>
          <Aparece as="li" delay={1.0}><b>El pedido del cliente, como llegue.</b> Si lo mandan en PDF o Excel, la orden se arma con el archivo a la vista.</Aparece>
          <Aparece as="li" delay={1.2}><b>Clientes, precios y abonos.</b> Listas por tipo de cliente y el seguimiento de los pagos de cada pedido.</Aparece>
        </ul>
      </div>
      <motion.div className="orden" style={m([2.45, 0.1])}
        initial={{ opacity: 0, rotateX: 25, y: 40 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 1.1, ease: EASE, delay: 0.9 }}>
        <div className="orden-cab"><span>Orden de pedido</span><Ejemplo>Ejemplo</Ejemplo></div>
        <div className="orden-ref"><b>Ref. 1210</b><span className="pastilla" style={{ '--c': HEX.iris }}>Azul</span></div>
        {tallas.map(([t, n], i) => (
          <motion.div key={t} className="orden-fila" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.5 + i * 0.15, duration: 0.6, ease: EASE }}>
            <span>Talla {t}</span><b><Contador to={n} delay={1.6 + i * 0.15} dur={0.9} /></b>
          </motion.div>
        ))}
        <div className="orden-total"><span>Total</span><b><Contador to={36} delay={2.3} dur={1} /> prendas</b></div>
      </motion.div>
      <Aparece delay={2.6} className="destino" style={{ ...m([7.0, 2.65]), '--c': HEX.menta }}>Va a Bodega: qué empacar</Aparece>
      <Aparece delay={2.8} className="destino" style={{ ...m([7.0, -2.45]), '--c': HEX.coral }}>Va a Producción: qué cortar y para cuándo</Aparece>
    </div>
  )
}

const ESTACIONES = ['Programación', 'Trazo y corte', 'Bordado', 'Estampado', 'Taller externo', 'Terminación', 'Bodega']

function Produccion() {
  const m = useMundo()
  const [k, setK] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setK((x) => (x + 1) % (ESTACIONES.length + 2)), 1300)
    return () => clearInterval(id)
  }, [])
  const actual = Math.min(k, ESTACIONES.length - 1)
  return (
    <div className="escena">
      <div className="col-ancha">
        <Kicker color={HEX.coral}>Corte y producción</Kicker>
        <Titulo className="t-l">Cada corte dice dónde va.</Titulo>
        <div className="tres">
          <Aparece delay={0.8}><b>Se programa antes de cortar.</b> Fecha, tela y tallas. Si cambia, se reprograma y queda el historial.</Aparece>
          <Aparece delay={1.0}><b>Se ve en qué estación va.</b> Y qué etapas ya pasó, sin llamar a nadie.</Aparece>
          <Aparece delay={1.2}><b>Talleres externos bajo control.</b> Qué se envió, qué volvió y qué falta, taller por taller.</Aparece>
        </div>
      </div>
      {ESTACIONES.map((e, i) => (
        <Aparece key={e} delay={0.6 + i * 0.1} className={`estacion ${i < actual ? 'ok' : ''} ${i === actual ? 'aqui' : ''}`} style={m([ESTACIONES_X[i], ESTACIONES_Y])}>
          <span className="estacion-punto">{i < actual ? <Icono d={ICON.check} size={14} /> : null}</span>
          <span className="estacion-nom">{e}</span>
        </Aparece>
      ))}
      <motion.div className="ficha-corte" animate={m([ESTACIONES_X[actual], ESTACIONES_Y + 0.85])} transition={{ duration: 0.9, ease: EASE }}>
        Corte 1210 <Ejemplo>Ejemplo</Ejemplo>
      </motion.div>
    </div>
  )
}

function Talleres({ paso }) {
  const m = useMundo()
  const bins = [
    ['aptas', 'Aptas', 'Entran al inventario, listas para vender.', HEX.menta],
    ['correccion', 'Corrección', 'Vuelven al taller, sin salir de la cuenta.', HEX.ambar],
    ['promocion', 'Promoción', 'Quedan aparte, a la vista de todos.', HEX.lila],
  ]
  return (
    <div className="escena">
      <div className="col-izq">
        <Kicker color={HEX.ambar}>Talleres externos</Kicker>
        <div className="flip">
          <motion.div className="flip-a" animate={{ opacity: paso ? 0.35 : 1, scale: paso ? 0.92 : 1 }} transition={{ duration: 0.7, ease: EASE }}>
            <small>Sin un sistema</small>
            <Titulo className="t-m">Pagas y luego revisas.</Titulo>
            <motion.span className="tachon" initial={{ scaleX: 0 }} animate={{ scaleX: paso ? 1 : 0 }} transition={{ duration: 0.6, ease: EASE }} />
          </motion.div>
          <AnimatePresence>
            {paso >= 1 && (
              <motion.div key="b" className="flip-b" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.3 }}>
                <small>Con COLOSO</small>
                <h2 className="titulo t-l grad">Revisas y luego pagas.</h2>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <Aparece delay={1} className="lead">Bodega recibe lo que entrega el taller talla por talla y lo separa en tres. La cuenta de cobro del taller se prepara cuando vuelve la última prenda corregida.</Aparece>
      </div>
      {bins.map(([k, t, d, c], i) => (
        <Aparece key={k} delay={1.4 + i * 0.2} className="bin" style={{ ...m([BINS[k][0] + 0.7, BINS[k][1]]), '--c': c }}>
          <b>{t}</b><span>{d}</span>
        </Aparece>
      ))}
    </div>
  )
}

function Bodega({ paso }) {
  const inc = paso >= 1
  return (
    <div className="escena">
      <div className="col-izq">
        <Kicker color={HEX.menta}>Bodega</Kicker>
        <Titulo className="t-l">Bodega empaca sin adivinar.</Titulo>
        <div className="contador-bodega">
          <span className="cb-num"><Contador to={inc ? 30 : 36} from={inc ? 36 : 0} dur={inc ? 0.9 : 2} delay={inc ? 0 : 0.6} /></span>
          <span className="cb-de">de 36 prendas</span>
          <AnimatePresence mode="wait">
            <motion.span key={inc ? 'i' : 'd'} className={`estado ${inc ? 'e-inc' : 'e-ok'}`}
              initial={{ opacity: 0, y: 12, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5, ease: EASE, delay: inc ? 0.6 : 2.4 }}>
              {inc ? 'Incompleto' : 'Despachado'}
            </motion.span>
          </AnimatePresence>
          <Ejemplo>Pedido de ejemplo</Ejemplo>
        </div>
        <ul className="beneficios">
          <Aparece as="li" delay={1.0}><b>Guiada, talla por talla.</b> Por referencia, color y talla, con cantidades grandes y fáciles de leer.</Aparece>
          <Aparece as="li" delay={1.2}><b>Lo que faltó queda a la vista.</b> Si falta algo, el pedido queda Incompleto y Ventas lo ve antes de que el cliente reclame.</Aparece>
          <Aparece as="li" delay={1.4}><b>Inventario por color y talla.</b> Se mueve con lo que entra de producción y con cada despacho.</Aparece>
        </ul>
      </div>
    </div>
  )
}

function Tiendas() {
  const m = useMundo()
  const pasos = [
    ['tienda', '1', 'La tienda pide', 'Lo que le falta, desde COLOSO y no por chat.', HEX.ambar, [0, -0.6]],
    ['admin', '2', 'Alguien aprueba', 'Quien administra las tiendas revisa antes de mover mercancía.', HEX.lila, [0, 0.6]],
    ['bodega', '3', 'Bodega despacha', 'Solo lo aprobado. El inventario de la tienda se actualiza.', HEX.menta, [0, -0.6]],
  ]
  return (
    <div className="escena">
      <div className="col-izq">
        <Kicker color={HEX.ambar}>Tiendas</Kicker>
        <Titulo className="t-l">El surtido deja de pedirse por chat.</Titulo>
        <Aparece delay={0.9} className="lead">En la tienda también: remisión de venta con tirilla, precios de venta por tienda e inventario propio.</Aparece>
      </div>
      {pasos.map(([k, n, t, d, c, off], i) => (
        <Aparece key={k} delay={1.1 + i * 0.25} className={`paso-tri ${k === 'admin' ? 'sube' : ''}`} style={{ ...m([TRIANGULO[k][0] + off[0], TRIANGULO[k][1] + off[1]]), '--c': c }}>
          <span className="paso-n">{n}</span><b>{t}</b><span>{d}</span>
        </Aparece>
      ))}
    </div>
  )
}

function Direccion() {
  const items = [
    [ICON.pago, 'Costo por prenda', 'Tela, partes de confección y ganancia, con el precio redondeado.'],
    [ICON.ruta, 'Pagos a talleres', 'Anticipo y saldo. La cuenta espera a que vuelva lo corregido.'],
    [ICON.ojo, 'Ventas e inventarios', 'Indicadores por día, semana, mes o año. Inventario de prendas e insumos.'],
    [ICON.llave, 'Una llave para lo delicado', 'Rebajas, cambios de precio y anulaciones piden autorización de la dirección.'],
  ]
  return (
    <div className="escena">
      <div className="col-izq ancha">
        <Kicker color={HEX.lila}>Dirección</Kicker>
        <Titulo className="t-l">Usted lo ve todo. Cada quien ve lo suyo.</Titulo>
        <div className="grid2">
          {items.map(([ic, t, d], i) => (
            <Aparece key={t} delay={0.8 + i * 0.15} className="mini">
              <span className="mini-ic"><Icono d={ic} size={20} /></span><b>{t}</b><span>{d}</span>
            </Aparece>
          ))}
        </div>
        <Aparece delay={1.6} className="roles">
          <span><Icono d={ICON.candado} size={15} /> Bodega no ve precios</span>
          <span><Icono d={ICON.candado} size={15} /> Producción no ve tarifas de talleres</span>
        </Aparece>
      </div>
      <Aparece delay={2} className="nota-barras"><Ejemplo>Gráfica ilustrativa</Ejemplo></Aparece>
    </div>
  )
}

/* ───────────── Por qué COLOSO ───────────── */

const LLENO = 2, MEDIO = 1, NADA = 0
const FILAS = [
  ['Orden de pedido por referencia, color y talla', [MEDIO, MEDIO, MEDIO, LLENO]],
  ['Ruta de cada corte por sus estaciones', [MEDIO, NADA, MEDIO, LLENO]],
  ['Talleres externos: qué se envió, qué volvió, qué falta', [MEDIO, NADA, NADA, LLENO]],
  ['Revisar talla por talla antes de pagar al taller', [MEDIO, NADA, NADA, LLENO]],
  ['Bodega guiada, pedido Despachado o Incompleto', [NADA, NADA, NADA, LLENO]],
  ['Surtido de tiendas con aprobación', [MEDIO, MEDIO, MEDIO, LLENO]],
  ['Cada persona ve solo lo de su área', [MEDIO, LLENO, LLENO, LLENO]],
  ['Venta en mostrador y factura electrónica', [NADA, LLENO, LLENO, MEDIO]],
  ['Hecho con y para una fábrica de confección', [NADA, NADA, NADA, LLENO]],
]
const COLS = ['Excel y WhatsApp', 'Un POS', 'Programa contable con inventario', 'COLOSO']

function Marca({ v, coloso }) {
  if (v === LLENO) return <span className={`mk lleno ${coloso ? 'k' : ''}`}><Icono d={ICON.check} size={16} /></span>
  if (v === MEDIO) return <span className="mk medio" />
  return <span className="mk nada">—</span>
}

function Comparativa({ paso }) {
  return (
    <div className="escena">
      <Kicker>¿Por qué no otra opción?</Kicker>
      <Titulo className="t-m">Las otras opciones resuelven una parte. COLOSO conecta la fábrica completa.</Titulo>
      <div className="matriz">
        <div className="m-fila m-cab">
          <span />
          {COLS.map((c, j) => <Aparece key={c} delay={0.4 + j * 0.1} className={`m-col ${j === 3 ? 'm-coloso' : ''}`}>{c}</Aparece>)}
        </div>
        {FILAS.map(([t, vs], i) => (
          <motion.div key={t} className={`m-fila ${i === 7 ? 'm-honesta' : ''}`}
            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.8 + i * 0.12 }}>
            <span className="m-t">{t}</span>
            {vs.map((v, j) => (
              <motion.span key={j} className={`m-celda ${j === 3 ? 'm-coloso' : ''}`}
                initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 1 + i * 0.12 + j * 0.05 }}>
                <Marca v={v} coloso={j === 3} />
              </motion.span>
            ))}
          </motion.div>
        ))}
        <motion.div className="m-halo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4, duration: 1.2 }} />
      </div>
      <div className="m-pie">
        <span className="leyenda"><Marca v={LLENO} /> Lo trae <Marca v={MEDIO} /> A mano o con ajustes <Marca v={NADA} /> No lo trae como función</span>
        <span>Comparación por tipo de herramienta, según lo que publican los proveedores en sus páginas (diciembre de 2026). Cada producto varía.</span>
      </div>
      <AnimatePresence>
        {paso >= 1 && (
          <Aparece key="rem" className="remate">Su programa contable sigue facturando. COLOSO organiza la fábrica.</Aparece>
        )}
      </AnimatePresence>
    </div>
  )
}

function Camara() {
  const ofrece = ['Cursos y escuela de transformación digital', 'Asesorías y acompañamiento', 'Software de aliados en condiciones favorables: facturación electrónica, ERP, nómina, tiendas virtuales y pagos digitales']
  const agrega = ['Cortes programados y su ruta por estaciones', 'Talleres externos: envíos, regresos y pagos', 'Recepción talla por talla antes de pagar', 'Empaque guiado y surtido de tiendas']
  return (
    <div className="escena">
      <Kicker>¿Y las herramientas de la Cámara de Comercio?</Kicker>
      <Titulo className="t-m">La Cámara ayuda a digitalizar lo general. COLOSO se encarga de lo propio de la confección.</Titulo>
      <div className="dos-col">
        <Aparece delay={0.8} className="panel">
          <h3>Lo que ofrece la Cámara</h3>
          <ul>{ofrece.map((x, i) => <Aparece as="li" key={i} delay={1 + i * 0.12}>{x}</Aparece>)}</ul>
          <small>Sirve a cualquier empresa: una tienda, un restaurante o una fábrica.</small>
        </Aparece>
        <motion.div className="puente" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1, ease: EASE, delay: 1.2 }}><Icono d={ICON.flecha} size={28} /></motion.div>
        <Aparece delay={1.3} className="panel panel-coloso">
          <h3>Lo que agrega COLOSO</h3>
          <ul>{agrega.map((x, i) => <Aparece as="li" key={i} delay={1.5 + i * 0.12}><Icono d={ICON.check} size={15} /> {x}</Aparece>)}</ul>
          <small>Hecho para una fábrica de confección y sus áreas.</small>
        </Aparece>
      </div>
      <Aparece delay={2.3} className="remate suave">Se usan juntos: lo que ya tienen para facturar y llevar la contabilidad sigue igual.</Aparece>
      <Aparece delay={2.5} className="fuente">Fuente: Cámara de Comercio de Bogotá, Escuela de Transformación Digital y programas de aliados tecnológicos.</Aparece>
    </div>
  )
}

function Origen() {
  const idioma = ['cortes', 'tallas', 'talleres', 'terminación', 'surtido']
  return (
    <div className="escena">
      <div className="col-izq ancha">
        <Kicker color={HEX.coral}>De dónde sale COLOSO</Kicker>
        <Titulo className="t-l">Nació dentro de una fábrica, no en una oficina.</Titulo>
        <ul className="beneficios">
          <Aparece as="li" delay={0.9}><b>Una marca de ropa infantil.</b> Con fábrica propia, talleres externos, venta al por mayor y tres tiendas.</Aparece>
          <Aparece as="li" delay={1.1}><b>Su operación real.</b> Construido a partir de sus registros de cortes, remisiones e insumos, y de las estaciones por las que pasa cada prenda.</Aparece>
          <Aparece as="li" delay={1.3}><b>Revisado área por área.</b> Con la dueña, Ventas, Bodega, Producción y las tiendas, en reuniones y visitas.</Aparece>
        </ul>
        <Aparece delay={1.7} className="idioma">Habla el idioma de la confección:
          <span className="idioma-chips">{idioma.map((w, i) => (
            <motion.span key={w} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9 + i * 0.12, ease: EASE, duration: 0.6 }}>{w}</motion.span>
          ))}</span>
        </Aparece>
      </div>
    </div>
  )
}

function Demo() {
  return (
    <div className="escena centro">
      <Kicker>Demo en vivo</Kicker>
      <Titulo className="t-xl">Véanlo funcionando.</Titulo>
      <Aparece delay={0.9} className="lead">Un pedido, de Ventas a Bodega, con el usuario de cada área.</Aparece>
    </div>
  )
}

/* ───────────── Cierre ───────────── */

function Arranque() {
  const m = useMundo()
  const pasos = [
    [CAMINO[0], 'Recorrido por su planta', 'Vemos cómo se mueve un pedido, de Ventas a Bodega, y medimos con ustedes dónde se pierde tiempo.', HEX.iris],
    [CAMINO[1], 'COLOSO con su operación', 'Sus áreas, sus estaciones, sus referencias y un usuario para cada persona.', HEX.lila],
    [CAMINO[2], 'Su equipo arranca acompañado', 'Empezamos por el área que más les duele y sumamos las demás.', HEX.menta],
  ]
  return (
    <div className="escena">
      <div className="col-izq">
        <Kicker>Plan de arranque</Kicker>
        <Titulo className="t-l">Así arrancamos, juntos.</Titulo>
        <Aparece delay={2} className="lead">Después del recorrido les enviamos la propuesta con alcance, fechas y valor.</Aparece>
      </div>
      {pasos.map(([p, t, d, c], i) => (
        <Aparece key={t} delay={0.9 + i * 0.3} className="paso-camino" style={{ ...m([p[0], p[1] + 0.62]), '--c': c }}>
          <span className="paso-n">{i + 1}</span><b>{t}</b><span>{d}</span>
        </Aparece>
      ))}
    </div>
  )
}

function Cierre() {
  return (
    <div className="escena centro cierre">
      <Kicker delay={0.3}>La decisión de hoy</Kicker>
      <Titulo className="t-xl" delay={0.5} stagger={0.09}>¿Arrancamos con el recorrido por su planta?</Titulo>
      <Aparece delay={1.6} className="lead">Elijamos la fecha antes de despedirnos.</Aparece>
      <Aparece delay={2.1} className="fechas"><span>[Día 1]</span><span>[Día 2]</span></Aparece>
    </div>
  )
}

/* ───────────── Guion (notas del presentador) ───────────── */

export const ESCENAS = [
  { id: 'portada', t: 'Portada', sec: 'Apertura', f: 'palabra', C: Portada,
    notas: `HABLA JUAN C. (1 min)
Saludo y agradecimiento por el tiempo. Presenta a Juan M. como quien construyó COLOSO.
«Antes de mostrarles nada, queremos entender cómo trabajan ustedes. Si lo que vemos no les sirve, se los decimos.»
Técnica: rapport corto. Mira a quien decide. Todavía no hables de COLOSO.` },
  { id: 'acuerdo', t: 'Para qué es esta hora', sec: 'Apertura', f: 'calma', C: Acuerdo,
    notas: `HABLA JUAN C. (2 min) · Acuerdo inicial
«Les proponemos tres cosas: entender cómo trabajan hoy, ver un pedido de principio a fin y decidir juntos si tiene sentido arrancar. Si al final no les sirve, nos lo dicen con toda confianza. ¿Les parece?»
Espera el sí. Pregunta qué quieren ver sí o sí y anótalo. Pregunta con naturalidad quién más participa en la decisión (socio, contador, jefe de producción).` },
  { id: 'pregunta', t: '¿En qué va el corte?', sec: 'Problema', f: 'caos', C: Pregunta,
    notas: `HABLA JUAN M. (1 min)
Deja que las burbujas aparezcan solas. Lee la pregunta y haz una pausa de tres segundos.
«En una fábrica esa pregunta se hace todos los días. Por chat, por teléfono, en el pasillo. Y la respuesta depende de una persona que se acuerda.»
Dato: 64 % de las empresas de Bogotá y la región venden por WhatsApp (Gran Encuesta del Empresariado 2022, Cámara de Comercio de Bogotá).
Pregunta: «¿Les pasa?» No sigas hasta que respondan.` },
  { id: 'costo', t: 'El dinero se pierde entre las áreas', sec: 'Problema', f: 'fugas', C: Costo,
    notas: `HABLA JUAN M. (2 min) · Reencuadre
«El costo no está en una factura. Está entre las áreas: el pedido se escribe más de una vez, la ruta del corte vive en la cabeza de alguien, al taller se le paga antes de revisar y Bodega empaca de memoria.»
No des cifras: no tenemos estudios propios. Si preguntan cuánto se pierde: «Eso lo calculamos con ustedes en el recorrido por su planta.»
Cierra con: «¿Cuál de estas cuatro les duele más?» Anota la respuesta: es el eje de la reunión.` },
  { id: 'descubrimiento', t: 'Cuéntennos cómo es hoy', sec: 'Problema', f: 'calma', C: Descubrimiento, pasos: 4,
    notas: `HABLAN LOS DOS, JUAN M. ANOTA (8 a 10 min) · La parte más importante
Avanza con → una pregunta a la vez. Después de cada respuesta, repregunta: «¿Y eso qué les genera?», «¿Cada cuánto pasa?», «¿Quién lo resuelve?».
La 4 hace que digan en voz alta el costo de no cambiar. No vendas en esta parte.
Anota palabras y cifras exactas del cliente: son suyas y se usan en la demo («ustedes dijeron que…»).
Cierre: «Si les entendí bien, lo que más les pesa es [X] y [Y]. ¿Es así?»` },
  { id: 'promesa', t: 'Una sola información', sec: 'Solución', f: 'red', C: Promesa, pasos: 2,
    notas: `HABLA JUAN M. (2 min) · Un solo dibujo para toda la conversación
Señala de izquierda a derecha. «Ventas escribe la orden de pedido una vez. Corte y producción la lleva por sus estaciones. Bodega recibe, revisa, empaca y despacha. Las tiendas piden surtido. Y arriba, la dirección lo ve todo junto.»
→ para el sello: «Cada persona entra con su usuario y ve solo lo suyo. Bodega, por ejemplo, no ve precios.»
Si no tienen tiendas propias: «Esa parte simplemente no la usan.»` },
  { id: 'ventas', t: 'Ventas', sec: 'Solución', f: 'orden', C: Ventas,
    notas: `HABLA JUAN M. (2 min)
Conecta con el descubrimiento: «Ustedes nos contaron que el pedido lo vuelven a escribir [N] personas.»
«En COLOSO, Ventas escribe la orden una vez. De esa misma orden sale lo que Bodega empaca y lo que Producción necesita cortar. Si el cliente manda su pedido en PDF o Excel, la orden se arma con el archivo al lado.»
Pregunta: «¿Esto le quitaría trabajo a su equipo de ventas?»
No digas que el PDF se lee solo: hoy se arma con el archivo a la vista.` },
  { id: 'produccion', t: 'Corte y producción', sec: 'Solución', f: 'estaciones', C: Produccion,
    notas: `HABLA JUAN M. (2 min)
«¿En qué va el corte? Esta es la respuesta.» Deja que la ficha recorra las estaciones.
«Cada corte se programa antes de cortar, y si cambia queda el historial. Después recorre sus estaciones y en cualquier momento ven en cuál va. Con los talleres externos saben qué se envió, qué volvió y qué falta.»
Si nombraron sus estaciones, úsalas. Si tienen una que no está, anótala para el recorrido; no prometas cambios hoy.
No digas «en tiempo real»: se ve lo que el equipo registra en cada estación.` },
  { id: 'talleres', t: 'Talleres externos', sec: 'Solución', f: 'clasificar', C: Talleres, pasos: 2,
    notas: `HABLA JUAN M. (2 min) · Si la pregunta 3 dolió, aquí se gana la reunión
Lee «Pagas y luego revisas». Pausa. → y aparece «Revisas y luego pagas».
«Cuando el taller entrega, Bodega recibe talla por talla y separa en tres: aptas entran al inventario, corrección vuelve al taller y promoción queda aparte. La cuenta de cobro del taller se prepara cuando vuelve la última prenda corregida.»
Pregunta: «¿Cuánto les ha costado pagar prendas que después volvieron?» No respondas por ellos.
Si preguntan: el pago al taller se lleva en anticipo y saldo. No des porcentajes: dependen de lo que acuerdan con sus talleres.` },
  { id: 'bodega', t: 'Bodega', sec: 'Solución', f: 'prendas', C: Bodega, pasos: 2,
    extra: (p) => ({ faltan: p >= 1 ? 6 : 0 }),
    notas: `HABLA JUAN M. (2 min)
Primero el pedido completo: 36 de 36, Despachado. → y seis cajas se apagan: 30 de 36, Incompleto.
«Bodega empaca guiada, por referencia, color y talla, con las cantidades en grande. Si faltó algo, el pedido queda Incompleto y lo que falta lo ve Ventas antes de que el cliente reclame.»
Pregunta: «Hoy, ¿quién se entera primero de un faltante: ustedes o su cliente?»` },
  { id: 'tiendas', t: 'Tiendas', sec: 'Solución', f: 'triangulo', C: Tiendas,
    notas: `HABLA JUAN M. (1 min) · Si no tienen tiendas, salta con →
«La tienda pide lo que le falta desde COLOSO, quien administra las tiendas lo aprueba y Bodega despacha solo lo aprobado. En la tienda también hacen la remisión de venta con su tirilla.»
Si preguntan por factura electrónica: COLOSO hace la remisión; la factura electrónica la siguen haciendo en su programa contable.` },
  { id: 'direccion', t: 'Dirección', sec: 'Solución', f: 'barras', C: Direccion,
    notas: `HABLA JUAN C. (2 min) · Mírale a quien decide
«COLOSO junta lo que hoy está regado: el costo de cada prenda con tela, partes y ganancia; los pagos a talleres con anticipo y saldo; ventas e inventarios. Lo delicado, como rebajas o anulaciones, pide su autorización. Y cada persona ve solo lo de su área.»
Pregunta de valor: «¿Qué decisión tomaría distinto si tuviera esto a la mano cada semana?» Anota: es el argumento del cierre.
No digas «costo completo de la prenda»: es una ficha de costo con tela, partes y ganancia.` },
  { id: 'comparativa', t: 'Comparativa', sec: 'Por qué COLOSO', f: 'calma', C: Comparativa, pasos: 2,
    notas: `HABLA JUAN C. (2 min) · Comparar por tipo de herramienta, sin atacar marcas
«Muchas fábricas ya tienen algo: Excel y WhatsApp, un POS para vender o un programa contable con inventario. Todos sirven para lo que fueron hechos. Ninguno fue hecho para seguir un corte por sus estaciones ni para separar lo que devuelve un taller antes de pagarle.»
→ para el remate: «Su programa contable sigue facturando. COLOSO organiza la fábrica.»
Respaldo si preguntan (dic 2026):
· POS: la página de Siigo POS habla de ventas, factura electrónica, inventario y reportes; no menciona producción, talleres ni cortes.
· Alegra recomendó en su blog usarlo para productos terminados porque no tiene módulo de producción (comentario de hace unos años; puede haber cambiado).
· Existen programas especializados en confección (por ejemplo, con órdenes de producción y corte). Si los nombran: «¿Qué les falta del que tienen o vieron?» y escucha. No hables mal de ninguno.
La fila de factura electrónica está a propósito: muestra que somos honestos con lo que COLOSO no hace.` },
  { id: 'camara', t: 'Cámara de Comercio', sec: 'Por qué COLOSO', f: 'calma', C: Camara,
    notas: `HABLA JUAN C. (1 min)
«La Cámara de Comercio tiene buena oferta para digitalizar: cursos, asesorías y programas de aliados con buenas condiciones para facturar, llevar nómina o vender en línea. Sirve a cualquier empresa. Lo que no trae es lo propio de una fábrica de confección: cortes, estaciones, talleres, tallas y terminación. Ahí entra COLOSO, y se usa junto con lo que ya tengan.»
Si ya usan un programa que recibieron por la Cámara, pregúntales cuál y para qué lo usan. No prometas integraciones: no las tenemos hoy.` },
  { id: 'origen', t: 'De dónde sale COLOSO', sec: 'Por qué COLOSO', f: 'carrete', C: Origen,
    notas: `HABLA JUAN C. (1 min) · Prueba social sin exagerar
«COLOSO no nació en una oficina. Lo construimos dentro de una marca de ropa infantil con fábrica propia, talleres externos, venta al por mayor y tres tiendas, con sus registros reales, y lo revisamos área por área con la dueña y cada equipo.»
Si preguntan quién es: «Por confidencialidad no damos su nombre sin su permiso.»
Si preguntan por resultados: «Todavía no publicamos cifras. Con ustedes medimos el antes en el recorrido y comparamos después.»` },
  { id: 'demo', t: 'Demo en vivo', sec: 'Demo', f: 'marco', C: Demo,
    notas: `HABLA JUAN M. (8 a 10 min)
ANTES DE LA REUNIÓN: la demo lleva la marca, el logo y nombres de personas de nuestro primer cliente. Pidan permiso para mostrarla como caso o muestren solo pantallas donde no aparezcan.
Tres momentos, según lo que dijeron en el descubrimiento:
1. Ventas crea una orden de pedido.
2. En qué estación va un corte.
3. Bodega recibe talla por talla y empaca guiada (Despachado o Incompleto).
4. Dirección: costos y pagos a talleres.
Al cambiar de usuario: «Ahora soy Bodega: fíjense que no veo precios.»
Si algo falla: «Esto es la demo; lo vemos en el recorrido», y sigue.
No digas que está en la nube ni que varias personas trabajan al tiempo: hoy corre en este computador.` },
  { id: 'arranque', t: 'Plan de arranque', sec: 'Cierre', f: 'camino', C: Arranque,
    notas: `HABLA JUAN C. (2 min) · Plan de acción mutuo
«Primero, un recorrido por su planta para medir con ustedes dónde se pierde tiempo. Segundo, ponemos COLOSO con su operación: sus áreas, sus estaciones, sus referencias y un usuario para cada persona. Tercero, su equipo arranca acompañado, empezando por [el área que más les duele].»
Pregunta: «¿Quién de su equipo debería estar en el recorrido?»
Si preguntan precio: «Depende de cuántas áreas, personas y tiendas arrancan; por eso primero el recorrido. Les enviamos la propuesta en [N] días.»` },
  { id: 'cierre', t: 'La decisión de hoy', sec: 'Cierre', f: 'convergir', C: Cierre,
    notas: `HABLA JUAN C. (3 a 5 min) · Juan M. no habla hasta que el cliente responda
Resumen con sus palabras: «Nos dijeron que lo que más les pesa es [X] y [Y]. Vieron cómo COLOSO lo resuelve. El siguiente paso es pequeño: un recorrido por su planta.»
«¿Arrancamos con el recorrido? ¿Les sirve [día 1] o [día 2]?» Después, silencio.
Si dicen sí: agenda con nombres de quién va y confírmalo por escrito el mismo día.
Si dudan: «¿Qué tendría que pasar para que esto tenga sentido para ustedes?»
Si piden pensarlo: «¿Qué van a revisar? Así les mandamos justo eso.» Y deja una fecha de llamada.` },
]
