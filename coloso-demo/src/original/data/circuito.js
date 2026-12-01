/* El circuito, paso por paso, contra el pipeline real del CRM.
   `etapa` apunta a ETAPAS en marca.js y sale de leer el código del bot:
   el pedido enviado desde el catálogo mueve el lead a interesado
   (catalog_router.py), marcar cotizado lo mueve a cotización enviada y
   marcar confirmado lo pasa a pendiente de pago (crm_router.py).
   `mueve` en falso significa que ese paso no cambia la etapa. Decirlo
   importa: un tablero que finge avance no sirve para pronosticar. */
export const PASOS = [
  {
    quien: 'cli', rol: 'Cliente', etapa: 0, mueve: true, motor: 'El bot',
    titulo: 'Una tienda escribe al WhatsApp de Crazy Kids',
    texto: 'El bot saluda, pide el nombre, pregunta si compra al por mayor, de qué ciudad escribe, si ya compró antes y qué tan pronto necesita el pedido. Todo con botones.',
  },
  {
    quien: 'bot', rol: 'Automático', etapa: 0, mueve: false, motor: 'El sistema',
    titulo: 'La ficha llega al tablero y el asesor recibe el aviso',
    texto: 'Nombre, teléfono, ciudad, si es recurrente y su urgencia. El asesor recibe un WhatsApp con esos datos y un enlace para responder de inmediato. La etapa no se mueve todavía. Nadie ha hablado con la tienda.',
  },
  {
    quien: 'eq', rol: 'Equipo', etapa: 1, mueve: true, motor: 'El asesor',
    titulo: 'El asesor responde y genera el enlace del catálogo',
    texto: 'Un botón en la ficha crea un enlace personalizado que abre el catálogo con el nombre de la tienda arriba. Sin contraseñas y sin registro. El asesor arrastra la tarjeta a contactado.',
  },
  {
    quien: 'cli', rol: 'Cliente', etapa: 1, mueve: false, motor: 'El catálogo',
    titulo: 'La tienda arma su pedido en la cuadrícula de tallas',
    texto: 'Escoge referencia, color y cantidad por talla. El sistema le avisa si no alcanza la curva mínima y le dice cuántas unidades le faltan. El pedido queda guardado si cierra el navegador.',
  },
  {
    quien: 'bot', rol: 'Automático', etapa: 2, mueve: true, motor: 'El sistema',
    titulo: 'El pedido entra al tablero y mueve al cliente de etapa',
    texto: 'Se crea el pedido con su código. El lead pasa a interesado solo, queda registro fechado en la bitácora y el asesor recibe el resumen por WhatsApp.',
  },
  {
    quien: 'eq', rol: 'Equipo', etapa: 3, mueve: true, motor: 'El sistema',
    titulo: 'El asesor marca el pedido como cotizado',
    texto: 'La etapa del lead se mueve sola a cotización enviada. El asesor marca una vez y no toca el tablero. Nunca retrocede un cliente que ya iba más adelante.',
  },
  {
    quien: 'eq', rol: 'Equipo', etapa: 4, mueve: true, motor: 'El sistema',
    titulo: 'El asesor marca el pedido como confirmado',
    texto: 'El lead pasa a pendiente de pago sin que nadie mueva la tarjeta. Queda un movimiento fechado con el código del pedido y el cambio de estado.',
  },
  {
    quien: 'eq', rol: 'Equipo', etapa: 5, mueve: true, motor: 'El asesor',
    titulo: 'Entra el pago y la venta se cierra',
    texto: 'Aquí manda la persona, no el sistema. El asesor arrastra la tarjeta a venta exitosa y esa fecha queda como el cierre real del negocio.',
  },
  {
    quien: 'cli', rol: 'Cliente', etapa: 6, mueve: true, motor: 'El asesor',
    titulo: 'La tienda vuelve a pedir',
    texto: 'Aquí está el crecimiento de un mayorista. La tarjeta pasa a cliente recurrente y el historial completo queda a la vista de quien la atienda la próxima vez.',
  },
]

export const COMPARACION = [
  ['Llega un cliente nuevo a medianoche',
   'Lee el mensaje al día siguiente. A veces ya compró en otro lado',
   'El bot lo atiende, lo califica y deja la ficha lista para la mañana'],
  ['El cliente pide el catálogo',
   'Se manda un PDF con precios que pueden estar vencidos',
   'Se manda un enlace con su nombre, precios vigentes y pedido incluido'],
  ['El cliente arma el pedido',
   'Nota de voz o lista suelta. Alguien la transcribe y suma a mano',
   'Lo arma él mismo por talla y color. El total se calcula solo'],
  ['Cambia un precio',
   'Rediseñar el PDF y volver a mandarlo a toda la base',
   'Se edita una vez. Todos los enlaces quedan actualizados'],
  ['Alguien pregunta por un cliente viejo',
   'Buscar en el historial del chat del celular del asesor',
   'Abrir su ficha y leer la bitácora fechada'],
  ['Un asesor sale de vacaciones',
   'Sus conversaciones quedan en su teléfono',
   'Sus clientes siguen en el tablero, visibles para el resto'],
]

export const PENDIENTES = [
  { de: 'cli', titulo: 'Entregar el maestro de productos real',
    texto: 'Referencias, tallas, colores, precio mayorista y curva mínima de cada prenda. Hoy hay 28 referencias de muestra en su lugar.' },
  { de: 'cli', titulo: 'Definir quién carga y actualiza el catálogo',
    texto: 'El rol de marca y contenido es el candidato natural. La pantalla ya existe y no requiere conocimiento técnico.' },
  { de: 'cli', titulo: 'Fotografía de producto',
    texto: 'El catálogo funciona hoy con siluetas dibujadas por categoría. El espacio de la foto real ya está reservado y su llegada no obliga a rehacer nada.' },
  { de: 'yo', titulo: 'Cambiar el enlace que manda el bot',
    texto: 'El flujo automático todavía envía el PDF de Publuu. Debe pasar a enviar el enlace personalizado del catálogo nuevo.' },
  { de: 'yo', titulo: 'Publicar la aplicación ante Meta',
    texto: 'Último trámite para que el bot responda a cualquier número y no solo a los de prueba.' },
]
