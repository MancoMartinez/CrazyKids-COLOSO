/* ═══════════════════════════════════════════════════════════════════
   Contenido de la demo.

   Las etapas salen de ETAPAS_PIPELINE en crazykids-bot/app/crm_router.py.
   Las referencias salen de crazykids-bot/app/catalog_seed.py y son datos
   de muestra: Crazy Kids todavía no entrega el maestro real ni la
   fotografía. Las cifras que aparecen aquí describen el caso de ejemplo,
   no la operación de Crazy Kids.
   ═══════════════════════════════════════════════════════════════════ */

export const ETAPAS = [
  'Nuevo lead', 'Contactado', 'Interesado', 'Cotización enviada',
  'Pendiente de pago', 'Venta exitosa', 'Cliente recurrente',
]

/* ── El cine. Diez escenas de siete segundos ───────────────────────── */
export const ESCENAS = [
  {
    n: '01', corto: 'Contacto', forma: 0,
    titulo: 'Una tienda escribe',
    linea: 'El bot saluda, pregunta ciudad, tipo de compra y urgencia. Todo con botones.',
    chip: 'Responde a las 11:47 de la noche',
    dato: { valor: 0, sufijo: ' min', rotulo: 'de espera' },
    camara: { z: 4.3, y: 0, giro: -0.12 },
    quien: 'El bot', valida: 'Que sea compra al por mayor', registro: 'Ficha nueva en el tablero',
  },
  {
    n: '02', corto: 'Catálogo', forma: 1,
    titulo: 'El catálogo lleva su nombre',
    linea: 'Un enlace personal abre el catálogo con los precios de hoy. Sin contraseña.',
    chip: 'El precio nunca queda vencido',
    dato: { valor: 28, sufijo: '', rotulo: 'referencias vivas' },
    camara: { z: 4.0, y: 0.04, giro: 0.10 },
    quien: 'La asesora', valida: 'Que la tienda exista en el tablero', registro: 'Etapa contactado',
  },
  {
    n: '03', corto: 'Pedido', forma: 2,
    titulo: 'La curva se arma sola',
    linea: 'La tienda reparte cantidades por talla y color. El sistema avisa cuánto falta.',
    chip: 'Nadie transcribe una nota de voz',
    dato: { valor: 18, sufijo: '', rotulo: 'unidades por color' },
    camara: { z: 4.4, y: -0.05, giro: -0.08 },
    quien: 'La tienda', valida: 'La curva mínima de cada referencia', registro: 'Pedido guardado en el navegador',
  },
  {
    n: '04', corto: 'Cotización', forma: 3,
    titulo: 'El pedido entra al tablero',
    linea: 'Se crea el pedido con su código. El lead pasa a interesado sin que nadie lo mueva.',
    chip: 'La etapa se mueve sola',
    dato: { valor: 1, sufijo: '', rotulo: 'toque de la asesora' },
    camara: { z: 3.8, y: 0, giro: 0.14 },
    quien: 'El sistema', valida: 'Existencias y precio del momento', registro: 'Etapa interesado y aviso al asesor',
  },
  {
    n: '05', corto: 'Aceptación', forma: 4,
    titulo: 'La tienda acepta',
    linea: 'La asesora marca cotizado. La etapa avanza a cotización enviada y queda fechada.',
    chip: 'Nunca retrocede un cliente',
    dato: { texto: 'CK-D2048', rotulo: 'código del pedido' },
    camara: { z: 4.1, y: 0.06, giro: -0.16 },
    quien: 'La asesora', valida: 'Flete e impuestos antes de cobrar', registro: 'Movimiento fechado con el código',
  },
  {
    n: '06', corto: 'Pago', forma: 5,
    titulo: 'Una persona verifica el ingreso',
    linea: 'Aquí manda la persona. Un mensaje del cliente no acredita el pago.',
    chip: 'Validación humana obligatoria',
    dato: { valor: 578000, moneda: true, rotulo: 'del pedido de ejemplo' },
    camara: { z: 3.7, y: 0, giro: 0.06 },
    quien: 'La asesora', valida: 'El ingreso en la cuenta', registro: 'Etapa pendiente de pago',
  },
  {
    n: '07', corto: 'Preparación', forma: 6,
    titulo: 'Operaciones cuenta prenda por prenda',
    linea: 'Referencias, tallas, colores y cantidades. Se marca después de verificar.',
    chip: 'La lista no deja despachar incompleto',
    dato: { texto: '18 / 18', rotulo: 'prendas verificadas' },
    camara: { z: 4.2, y: -0.04, giro: 0.12 },
    quien: 'Operaciones', valida: 'Cada prenda contra el pedido', registro: 'Lista completa en el pedido',
  },
  {
    n: '08', corto: 'Despacho', forma: 7,
    titulo: 'Transportadora y guía',
    linea: 'El número de guía queda en el pedido. La tienda recibe el aviso al instante.',
    chip: 'La guía viaja con el pedido',
    dato: { valor: 1, sufijo: '', rotulo: 'aviso automático' },
    camara: { z: 4.4, y: 0.02, giro: -0.10 },
    quien: 'Operaciones', valida: 'Lista completa y datos de envío', registro: 'Evento de despacho',
  },
  {
    n: '09', corto: 'Entrega', forma: 8,
    titulo: 'El historial queda listo',
    linea: 'Quien atienda la próxima vez abre la ficha y lee todo lo que pasó.',
    chip: 'Nada vive en el celular del asesor',
    dato: { valor: 9, sufijo: '', rotulo: 'eventos fechados' },
    camara: { z: 3.9, y: 0, giro: 0.08 },
    quien: 'Operaciones', valida: 'La recepción del pedido', registro: 'Etapa venta exitosa',
  },
  {
    n: '10', corto: 'Recompra', forma: 9,
    titulo: 'La tienda vuelve',
    linea: 'Recupera su compra anterior y pide otra vez. Aquí crece un mayorista.',
    chip: 'El circuito cierra en la marca',
    dato: { texto: '2.ª compra', rotulo: 'sin volver a explicar nada' },
    camara: { z: 4.7, y: 0.08, giro: 0 },
    quien: 'La tienda', valida: 'Existencias y precios de hoy', registro: 'Etapa cliente recurrente',
  },
]

export const SEG_POR_ESCENA = 7
export const DURACION = ESCENAS.length * SEG_POR_ESCENA

/* ── Catálogo de muestra ───────────────────────────────────────────── */
const T_BEBE = ['0-3M', '3-6M', '6-9M', '9-12M', '12-18M']
const T_INFANTIL = ['2', '4', '6', '8', '10']
const T_JUNIOR = ['8', '10', '12', '14', '16']

export const REFERENCIAS = [
  { ref: 'CK-1042', tipo: 'camiseta', nombre: 'Camiseta básica algodón peinado', linea: 'Básicos Todo el Año', genero: 'Unisex',
    tallas: T_INFANTIL, colores: ['Blanco', 'Negro', 'Azul rey'], precio: 11500, sugerido: 26000, curva: 6, stock: 'Disponible' },
  { ref: 'CK-1120', tipo: 'body', nombre: 'Body manga corta broche entrepierna', linea: 'Línea Bebé', genero: 'Bebé',
    tallas: T_BEBE, colores: ['Blanco', 'Celeste', 'Rosa'], precio: 9800, sugerido: 22000, curva: 12, stock: 'Disponible' },
  { ref: 'CK-1210', tipo: 'conjunto', nombre: 'Conjunto camiseta y short deportivo', linea: 'Primavera 26', genero: 'Niño',
    tallas: T_INFANTIL, colores: ['Marino', 'Negro', 'Verde'], precio: 28900, sugerido: 64000, curva: 6, stock: 'Disponible' },
  { ref: 'CK-1305', tipo: 'jean', nombre: 'Jean clásico cinco bolsillos', linea: 'Básicos Todo el Año', genero: 'Niño',
    tallas: T_INFANTIL, colores: ['Azul medio', 'Azul oscuro'], precio: 32000, sugerido: 72000, curva: 6, stock: 'Disponible' },
  { ref: 'CK-1401', tipo: 'vestido', nombre: 'Vestido flores manga corta', linea: 'Primavera 26', genero: 'Niña',
    tallas: T_INFANTIL, colores: ['Rosa flores', 'Azul flores'], precio: 27500, sugerido: 62000, curva: 6, stock: 'Disponible' },
  { ref: 'CK-1502', tipo: 'buzo', nombre: 'Buzo capota con bolsillo canguro', linea: 'Básicos Todo el Año', genero: 'Unisex',
    tallas: T_INFANTIL, colores: ['Gris jaspe', 'Negro', 'Marino'], precio: 31000, sugerido: 70000, curva: 6, stock: 'Bajo' },
  { ref: 'CK-1220', tipo: 'conjunto', nombre: 'Conjunto sudadera y buzo con cierre', linea: 'Colegial 26', genero: 'Unisex',
    tallas: T_JUNIOR, colores: ['Gris jaspe', 'Negro', 'Marino'], precio: 42000, sugerido: 92000, curva: 6, stock: 'Disponible' },
  { ref: 'CK-1405', tipo: 'vestido', nombre: 'Vestido fiesta tul y lentejuela', linea: 'Fiesta y Ocasión', genero: 'Niña',
    tallas: T_INFANTIL, colores: ['Rosa', 'Marfil', 'Vino'], precio: 52000, sugerido: 118000, curva: 4, stock: 'Bajo' },
]

/* ── Las tiendas del tablero ───────────────────────────────────────── */
export const TIENDAS = [
  {
    id: 'pp', tienda: 'Pequeños Pasos', persona: 'Valentina', ciudad: 'Medellín',
    tipo: 'Mayorista', telefono: '+57 3•• ••• ••42', etapa: 0, asesora: 'Ana María',
    urgencia: 'Esta semana', recurrente: false, activa: true,
    mensajes: [
      ['ella', 'Hola, quiero conocer el catálogo para mi tienda.', '09:41'],
      ['bot', 'Con gusto. ¿Compras al por mayor o al detal?', '09:41'],
      ['ella', 'Al por mayor. Tengo una tienda en Medellín.', '09:42'],
      ['bot', '¿Para cuándo necesitas el pedido?', '09:42'],
      ['ella', 'Esta semana si se puede.', '09:43'],
    ],
  },
  {
    id: 'ml', tienda: 'Mundo Lila', persona: 'Sandra', ciudad: 'Barranquilla',
    tipo: 'Mayorista', telefono: '+57 3•• ••• ••07', etapa: 3, asesora: 'Ana María',
    urgencia: 'Este mes', recurrente: true, activa: false,
    mensajes: [
      ['ella', 'Buenas, ¿ya llegó la línea de primavera?', '08:12'],
      ['bot', 'Sí. Te comparto el catálogo actualizado.', '08:12'],
    ],
  },
  {
    id: 'gc', tienda: 'Girasol Kids', persona: 'Marcela', ciudad: 'Cali',
    tipo: 'Mayorista', telefono: '+57 3•• ••• ••88', etapa: 5, asesora: 'Julián',
    urgencia: 'Sin prisa', recurrente: true, activa: false,
    mensajes: [
      ['ella', '¿Me confirman el despacho del pedido anterior?', '16:20'],
    ],
  },
]

export const NOTAS = [
  ['Etapas del embudo', 'ETAPAS_PIPELINE en crazykids-bot/app/crm_router.py. Siete etapas de avance más frío y perdido, que son salidas y no un paso adelante.'],
  ['Geometría de la marca', 'Medida sobre crazykids-bot/app/static/ck-logo.png. Cabeza por inundación desde el borde, quince rayos por barrido radial de 2.880 muestras.'],
  ['Referencias del catálogo', 'crazykids-bot/app/catalog_seed.py. Datos de muestra con curvas mínimas y precios plausibles del sector.'],
  ['Cifras del cine', 'Describen el pedido de ejemplo de Pequeños Pasos. No son cifras de operación de Crazy Kids.'],
  ['Cifras de operación', 'Crazy Kids no las ha entregado. Esta demo no las inventa y no las muestra.'],
]

export const PIEZAS = [
  ['El bot', 'WhatsApp Cloud API con una máquina de estados. Sin modelo de lenguaje y sin adivinar.'],
  ['El tablero', 'Nueve columnas, bitácora fechada y actualización en vivo por SSE.'],
  ['El catálogo', 'Enlace personal por tienda. Curva mínima validada del lado del servidor.'],
  ['El pedido', 'Código propio, copia del precio del momento y aviso al asesor.'],
]
