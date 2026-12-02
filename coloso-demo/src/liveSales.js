// Guion del en vivo de Ventas: un pedido de principio a fin, más el local y lo que viene del board.
// Cada paso abre la pantalla con el usuario correcto. «hecho» se calcula con lo registrado en COLOSO.
import { orderUnits, packedUnits } from './operationsModel.js';
export const liveOrder = (ops, live) =>
  ops.orders.find((o) => o.seller === 'Adiela' && !live?.baseline?.includes(o.id));
export const liveSteps = [
  {
    area: 'COLOSO',
    title: 'El mapa de COLOSO',
    href: '/demo/operations/mapa',
    show: 'Las cuatro áreas alrededor de la información compartida. Hoy seguimos un pedido de Ventas de principio a fin.',
    say: 'Cada área registra lo suyo y las demás lo ven. Nadie vuelve a digitar lo que otro ya escribió.',
  },
  {
    area: 'Canal comercial',
    title: 'El cliente escribe por WhatsApp',
    href: '/demo/inbox',
    show: 'Conversación, catálogo mayorista y cotización.',
    say: 'Esta parte es una simulación. Hoy el pedido de WhatsApp se pasa a mano a la orden de pedido: conectarlo es una pregunta para Ventas.',
  },
  {
    area: 'Administración',
    title: 'Martha fija el precio por mayor',
    user: 'martha',
    path: 'articles',
    show: 'Busca X6311, elige «Fijar precio» y escribe el precio de Mayorista 1 que indique Martha.',
    say: 'El precio base lo da Martha. De ahí hacia arriba Ventas fija las demás listas. Los locales ven el precio de venta, nunca el costo.',
    done: (ops) => !!ops.retail.articles.find((a) => a.ref === 'X6311')?.prices?.['Mayorista 1'],
  },
  {
    area: 'Ventas',
    title: 'Adiela crea el cliente',
    user: 'adiela',
    path: 'clients',
    show: 'Nombre comercial, razón social, NIT, ciudad, dirección y lista Mayorista 1.',
    say: 'El nombre comercial es el que ve Bodega. La razón social va en el documento. El cliente se crea una vez y se reutiliza.',
    done: (ops) => ops.retail.clients.length > 0,
  },
  {
    area: 'Ventas',
    title: 'Adiela toma la orden de pedido',
    user: 'adiela',
    path: 'new',
    show: 'Escribe el cliente guardado: se llenan ciudad, dirección y lista. En X6311 escribe el color «Azul» y la curva 6-8=1xt 10-16=2xt. Agrega la misma referencia en «Rosa». Muestra la copia y guarda para revisión.',
    say: 'Es el mismo talonario de papel. El precio sale de la lista del cliente y cada talla muestra cuántas hay disponibles en ese color.',
    done: (ops, live) => !!liveOrder(ops, live),
  },
  {
    area: 'Ventas',
    title: 'Revisión y envío a Bodega',
    user: 'adiela',
    path: 'review',
    show: 'Abre el pedido nuevo, confirma disponibilidad por color y destino, y envíalo a Bodega.',
    say: 'Enviar a Bodega reserva las prendas para este cliente. Todavía no las descuenta: eso pasa cuando Bodega empaca.',
    done: (ops, live) => ['En empaque', 'Incompleto', 'Despachado'].includes(liveOrder(ops, live)?.status),
  },
  {
    area: 'Bodega',
    title: 'Paola empaca y despacha',
    user: 'bodega',
    path: (ops, live) => (liveOrder(ops, live) ? `tasks/${liveOrder(ops, live).id}` : 'tasks'),
    show: 'Elige quién saca las referencias, completa cada talla de azul y de rosa, verifica destinatario y confirma el despacho con el número de lonas.',
    say: 'Paola ve cliente, color y talla, sin precios. Si falta algo, reporta la novedad y el pedido queda «Incompleto» para Ventas.',
    done: (ops, live) => liveOrder(ops, live)?.status === 'Despachado',
  },
  {
    area: 'Ventas',
    title: 'Adiela consulta el pedido despachado',
    user: 'adiela',
    path: (ops, live) => (liveOrder(ops, live) ? `orders/${liveOrder(ops, live).id}` : 'orders'),
    show: 'Estado, prendas enviadas, copia del pedido e historial.',
    say: 'Ventas sabe en qué va cada pedido sin llamar a Bodega. El historial dice quién hizo qué y cuándo.',
    done: (ops, live) => {
      const o = liveOrder(ops, live);
      return o?.status === 'Despachado' && orderUnits(o) === packedUnits(o);
    },
  },
  {
    area: 'Locales',
    title: 'Venta en el local con tirilla',
    user: 'local-2281',
    path: 'pos',
    show: 'Escribe 23208 o F6248, lista Mayorista 1, una rebaja o un porcentaje, y genera la remisión. Imprime la tirilla.',
    say: 'La tirilla dice solo Crazy Kids, sin NIT ni IVA. La remisión descuenta el inventario del local. La factura legal sigue en World Office.',
    done: (ops) => ops.retail.remissions.length > 0,
  },
  {
    area: 'Locales y Bodega',
    title: 'El local pide surtido y Bodega despacha',
    user: 'local-2281',
    path: 'restock',
    also: { user: 'bodega', path: 'restock', label: 'Abrir como Paola' },
    show: 'Karen pide desde el local lo que falta. Adiela o la administración de locales lo aprueba. Paola lo despacha en lonas y anota qué faltó. El local cuenta al recibir.',
    say: 'Esto reemplaza el pedido por WhatsApp a Bodega. Guía: 2 prendas por color de cada referencia, sin ser regla fija. Las tallas son opcionales y solo orientan a Bodega.',
    done: (ops) => ops.retail.restocks.some((x) => ['Despachado', 'Recibido'].includes(x.status)),
  },
  {
    area: 'Ventas',
    title: 'Indicadores de ventas',
    user: 'adiela',
    path: 'indicators',
    show: 'Pedidos por estado, ventas por referencia y por local, y días de envío a despacho.',
    say: 'Es el primer avance del tablero de indicadores propuesto en el board. Martha y contabilidad ven lo mismo en Administración.',
  },
  {
    area: 'Lo que viene',
    title: 'Propuestas del board y preguntas para Ventas',
    show: 'Repasa las propuestas del board y haz las preguntas a Ventas.',
    say: 'Lo que respondan hoy define lo siguiente que se construye.',
  },
];
// Propuestas del board relacionadas con Ventas, con su estado al 20 de noviembre de 2026.
export const boardItems = [
  ['Funciona', 'Ventas en caja de los locales: la remisión descuenta el inventario del local.'],
  [
    'En construcción',
    'Tablero de indicadores: ventas por referencia y por local, días de envío a despacho. Faltan cortes, imperfectos y tiempos por satélite.',
  ],
  ['Definido', 'Precio base por mayor: lo da Martha cuando tiene sus costos, entre terminación y Bodega.'],
  [
    'Propuesta',
    'Facturación electrónica: enviar los datos de la venta a World Office en vez de facturar dentro de COLOSO.',
  ],
  ['Falta aclarar', 'Cartera de mayoristas: quién debe, cuánto y desde cuándo, con alertas de vencimiento.'],
  [
    'Falta aclarar',
    'Insumos mínimos: alerta cuando una tela o insumo baja de un mínimo, y orden de compra al proveedor.',
  ],
];
export const liveQuestions = [
  '¿El pedido que llega por WhatsApp debe crear la orden de pedido, o la asesora lo digita aparte?',
  'Adiela: ¿qué clientes tienen lista de precios propia y quién la autoriza?',
  '¿El precio base de Martha es la lista Mayorista 1? ¿Las demás listas nunca bajan de ese precio?',
  'Cartera: ¿qué plazo de pago tiene cada mayorista y quién registra los abonos?',
  'Facturación electrónica: ¿en qué ventas se necesita y qué datos debe recibir World Office?',
  '¿El jefe de Ventas aprueba cada orden antes de enviarla a Bodega, o la asesora la envía directo?',
  '¿Ventas necesita ver el inventario disponible antes de tomar el pedido?',
  'La lista para correría o maleta: ¿quién la arma y con qué datos sale?',
];
