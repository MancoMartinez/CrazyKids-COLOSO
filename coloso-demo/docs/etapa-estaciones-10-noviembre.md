# Crazy Kids · Estaciones, terminación e insumos

Etapa construida el 10 de noviembre de 2026 a partir de las notas de reunión y de los Excel de operación.

## Ruta de un corte

Programación (orden de corte) → trazo y corte → corte láser → bordado → estampado → satélite o maquila → tintorería → terminación → Bodega.

Láser, bordado, estampado y tintorería aplican solo a los cortes que los llevan. La ruta se define al registrar el corte y se ajusta en «Ruta del corte». Una estación iniciada no se puede quitar. Un corte con tintorería «por definir» no avanza desde satélite hasta que alguien lo decida.

Cada estación previa al satélite tiene tres estados: En espera, En proceso y Entregado, con encargado, fecha de inicio y de fin. Las estaciones corren en orden y el corte no se puede asignar a satélite hasta entregar la última.

- Bordado: reporte diario con prendas, operario, puntadas y observaciones. Es un costo interno de Crazy Kids; aún no se calcula.
- Estampado: revelado, estampado y lavado en ese orden; cantidad de tintas y manualidades (escarcha, flock).

## Satélite y tintorería

Cada asignación guarda remisión de salida, cantidad devuelta, remisión de entrada, faltante o sobrante, tintorería que procesa, cantidades y remisiones de tintorería, tintas y colores.

## Terminación

1. Recepción: prendas recibidas y lugar donde esperan (pueden quedar en otra bodega).
2. Paso al piso y labores sin orden fijo: tache, presilla, termofijado (solo si el corte lo lleva), botón interno, tiquete, embolsado y conteo. Cada labor tiene encargado y dos datos de texto libre.
3. Con todas las labores hechas se definen referencias finales y Bodega recibe.

El encargado es rotativo en la operación. Por ahora se guarda uno fijo por estación en «Encargados por estación».

## Datos reales cargados

`scripts/import/excel-2026.py` lee los cuatro Excel y genera `src/data/real2026.js`. Los valores se copian tal como están.

| Fuente | Contenido |
| --- | --- |
| CORTES 2026 y SEGUIMIENTO 2026 | 737 cortes con 18 tallas, tela, consumo, satélite, remisiones, tintorería y estado |
| SEGUIMIENTO 2026 · SATELITES | 32 satélites y 91 tarifas por tipo de prenda |
| INSUMOS CRAZY 2026 | 31 categorías, 1.423 referencias, 126 entregas Rollis, 1.056 salidas del kardex |
| REMISIONES 2026 | 213 remisiones por pagar y 27 proveedores |

Para actualizar: `python3 scripts/import/excel-2026.py <carpeta con los xlsx>`.

Reglas de lectura aplicadas al importar:

- Los cortes reales usan el identificador `26-<número>` porque la numeración reinicia cada año. Los cortes 28, 29, 31, M-30 y 592 del recorrido de práctica siguen siendo ejemplos.
- Forros de bolsillo: acompañan a su corte principal y no tienen ruta propia.
- Bordado, láser y estampado se marcan cuando el nombre del corte los menciona. El termofijado no aparece en el Excel; se activa a mano.
- Tintorería queda «por definir» cuando el Excel no trae tintorería.
- Un corte con satélite en el Excel aparece en Satélite, salvo que «Estado del corte» diga otra cosa. Solo 46 cortes traen ese estado.
- «EN BODEGA» en el Excel no suma al inventario de Ventas de la demo.
- Las fotos de INSUMOS no se cargan. Las cantidades escritas como texto («2 LB») no se pueden descontar.

## Respuestas de Martha (dueña) · 10 de noviembre

- Bordado: es un costo interno.
- Termofijado: se hace en terminación, al principio o al final según la carga de trabajo. Dejó de ser una estación antes del satélite y quedó como labor de terminación.
- Confección: se paga normal al satélite. Si una prenda sale dañada por el satélite, se negocia y queda en observaciones de pago. Por eso las prendas en promoción ya no bloquean la cuenta de cobro; las que están en corrección sí. La cuenta tiene un campo «Observaciones de pago».

## Mapa del proceso

`#/demo/operations/mapa` muestra Ventas, Corte y producción y Bodega como etapas. Cada una abre su pantalla, indica si funciona en la demo y lista las notas por definir. Un enlace directo a un área entra con ese perfil cuando no hay otro activo. El whiteboard del proyecto enlaza cada bloque a `http://127.0.0.1:5274`, que solo responde con `npm run dev` en marcha.

## Pendiente de confirmar con Martha

- Qué datos lleva la orden de programación para trazo y corte y quién la hace.
- Si el aplique también se hace en terminación.
- Valor por puntada, si se quiere calcular el costo del bordado.
- Significado de los dos datos de texto de cada labor de terminación.
- Destino de las prendas en promoción.
- Bultos de Yazmín: inventario de origen y registro.

## Alcance

Demo local: los datos viven en el navegador, sin servidor, usuarios ni sincronización entre estaciones. Las remisiones por pagar son de consulta; no se registran pagos.

## Comprobación

- `npm test`: 34 pruebas, 6 nuevas en `tests/stations.test.js`.
- Recorrido en Chrome sobre `dist-single/index.html`: corte 28 de ejemplo, corte real, corte nuevo con bordado y estampado, satélite, terminación, referencias, recepción en Bodega con talla 12-18M, estaciones, satélites e insumos. Sin errores de consola ni desbordes a 1440 px y 390 px.

## Arquitectura por áreas · 11 de noviembre

El software se organiza como cuatro áreas alrededor de la misma información: Ventas y canal comercial, Corte y producción, Bodega y Administración. Cada área registra lo suyo y las demás lo leen.

- `src/processLayout.js` define áreas, etapas, flujos y enlaces. El mapa de la app y el whiteboard usan esas mismas posiciones.
- `src/ProcessMap.jsx` dibuja el diagrama. Tocar una etapa muestra qué hace, lo que falta por definir y el botón para abrirla.
- Nuevo perfil Administración (`direction`), de solo consulta: Resumen general, Costos, Inventarios, Cuentas y remisiones, Permisos. Todo se calcula con lo que ya registran las otras áreas; no guarda datos propios.
- El perfil de producción pasó a llamarse «Producción». Antes figuraba como «Administración».
- Costos es parcial: suma confección del satélite e insumos entregados por corte. Tela, bordado, estampado y tintorería no tienen costo registrado.
- Permisos describe las reglas que el demo ya aplica por perfil. No hay usuarios reales ni jerarquías: requieren servidor.

El video del 10 de noviembre y la guía del presentador muestran el mapa anterior en tarjetas. Hay que regrabar esa parte cuando se valide el diagrama.

## Locales · 12 de noviembre

Visita a los locales el 11 de noviembre. Hoy usan FacturPOS para la remisión y World Office para la factura legal ante la DIAN. El software nuevo reemplaza solo la remisión.

Construido en el área Locales (`src/retailModel.js`, `src/Retail.jsx`, `tests/retail.test.js`):

- Artículos y precios: código, referencia, nombre, costo promedio y un precio por lista. Detal (Lista 1), Mayorista 1 (Lista 2), Mayorista 2 (Lista 3) y listas de clientes puntuales. Hay 11 artículos, leídos de las fotos.
- Nueva remisión: local, lista, vendedor y cliente opcional. Se agrega cada prenda por código o referencia. Tallas opcionales con la notación del talonario. Rebaja en pesos y descuento en porcentaje, manuales. Sin IVA.
- Tirilla: local, número de remisión, cliente, prendas y totales. Dice «Remisión interna. No es factura de venta».
- Inventario de locales: tres locales, entradas, salidas y traslados. Todos empiezan en cero. La remisión descuenta y puede dejar el saldo en negativo, como hoy.
- Curva rápida en la orden de pedido de Ventas: `6-8=1xt 10-16=2xt` llena las tallas.

Reglas aplicadas que hay que confirmar:

- El descuento en porcentaje se calcula sobre el subtotal y la rebaja en pesos se resta después.
- La numeración es propia por local (`2281-000001`). No continúa el consecutivo de FacturPOS.
- El inventario de locales es por referencia, sin talla ni color, y no descuenta del inventario general de Bodega.
- La tirilla no imprime NIT de Crazy Kids: falta confirmar cuál va.

No se encontró documentación pública de FacturPOS. Todo sale de las pantallas fotografiadas.

Video y guía regenerados el 12 de noviembre: 5 min 23 s, 47 pasos, 6 comprobaciones; guía de 13 páginas.

## COLOSO · reunión del 12 de noviembre

El software se llama COLOSO. Fuentes: respuestas escritas de Juan y el audio de la reunión (`docs/reuniones/2026-11-12-reunion-transcripcion-automatica.txt`, transcripción automática con errores).

Construido el 12 de noviembre:

- Entrada con usuario y clave de demostración (`src/users.js`, `src/Login.jsx`). Ocho usuarios: Martha, Contabilidad, Adiela, Producción, Paola (Bodega) y uno por local. Clave 1234 para todos. Es una simulación: no hay servidor.
- Locales: los tres se llaman Crazy Kids (Gran San 2281, Gran San 2265, Visto). Cada local registra solo lo suyo.
- Artículos y precios: los crean Martha o Adiela. Los locales ven precios, no el costo promedio. 282 referencias del Excel CORTES 2026 cargadas sin precio.
- Clientes: creación de clientes con nombre comercial, razón social, NIT y lista. La orden de pedido y la remisión los reutilizan.
- Surtido de locales: el local pide (guía de 2 prendas por color, cantidades editables y colores opcionales), Bodega despacha, el local recibe. Documento de entrega imprimible con firmas.
- Remisión: tirilla con solo «Crazy Kids», sin NIT. Rebaja en pesos o porcentaje, una de las dos.
- Curva del corte visible en cada estación, en satélite, en terminación y en el tablero de estaciones.

Definido en la reunión y pendiente de construir:

- Precio base por mayor: lo da solo Martha cuando tiene sus costos, entre terminación y Bodega. Ventas fija las demás listas de ahí hacia arriba.
- Martha asigna insumos y aplique al corte. Terminación los ve como lista de chequeo. Los adornos de la referencia final se enlazan con el inventario de insumos.
- Insumos por grupo y número (botones, taches, correas, apliques). Sin fotos por ahora.
- Pago al satélite con tintorería: 70 % al entregar a tintorería y 30 % al entregar los arreglos.
- Número de salida al satélite generado por el sistema, con orden imprimible.
- Programación de corte de René antes del trazo: tallas, referencia de tela, descripción, código base de la foto, fecha. Confirmar si se reprograma.
- Producción no ve tarifas ni cuentas. Yazmín fija tarifas y registra pagos.
- Inventario simplificado de Bodega: por referencia, con colores opcionales. El surtido de locales lo descontará cuando exista.
- Costos por prenda: valor de tela (Claudia), promedio (René), tintorería (Yazmín), confección, insumos, bordado y estampado. El bordado no se costea por puntadas; las puntadas quedan opcionales para medir al operario.
- Fotos del catálogo enlazadas a la referencia final mediante el servicio de catálogo que ya pagan. Prueba prevista para la próxima reunión.
- Factura electrónica en algunas ventas: hoy sin conexión.
- Usuarios reales con contraseña cifrada: requiere servidor.

El video y la guía del 12 de noviembre por la mañana no muestran la entrada con usuario, el surtido ni la curva por etapa.

## Demo en vivo de Ventas · 20 de noviembre

- Ruta `#/demo/operations/envivo`, también desde la entrada de COLOSO y el mapa. El lanzador `Iniciar demo Crazy Kids.command` abre ahí.
- «Preparar demo en vivo» respalda los datos del navegador y carga datos limpios (`liveSalesOperations`): X6311 clasificada en azul y rosa, sin clientes ni remisiones. «Volver a mis datos» restaura el respaldo.
- Doce pasos (`src/liveSales.js`): mapa, WhatsApp, Martha fija el precio de X6311, Adiela crea el cliente, orden de pedido con curva rápida en azul y rosa, revisión y envío a Bodega, Paola empaca y despacha, Adiela consulta el despacho, remisión en el local, surtido desde Bodega, indicadores, propuestas del board y preguntas para Ventas. Cada paso entra con el usuario que corresponde y se marca cuando queda registrado.
- La orden de pedido toma el precio de Artículos y precios en la lista del cliente (Mayorista 1 por defecto). Sin precio fijado conserva el valor ilustrativo del catálogo y lo dice.
- Las referencias de Bodega (X6311, X6312, J2530, J20901) aparecen en Artículos y precios sin precio.
- Indicadores de ventas (`src/salesMetrics.js`) en Ventas y Administración: pedidos por estado, ventas por referencia y por local, pedidos por cliente y tiempo de envío a despacho.
- Pruebas: 46 pasan (`tests/live-sales.test.js` recorre el pedido completo).

## Respuestas del 23 de noviembre de 2026 (reunión de Ventas)

- Orden de pedido: fecha de entrega al cliente, «Despacho inmediato», pedido para varias tiendas del mismo cliente (una orden y un cobro, empaque y despacho por tienda), «Pedir por unidades» nivelado según inventario, curva que lee «2xT», «2x talla», «4=2», «10-16 2xT» y «4-8/2», orden en blanco imprimible y «Detalles del proceso» compartidos con Bodega.
- Pedido del cliente: lee el PDF o el Excel del cliente con una columna por tienda (pdf.js en el navegador, sin subir el archivo) y transcribe hojas escaneadas viendo la página. Recuerda las tiendas de cada cliente.
- Bodega: pedidos por prioridad, quién saca las referencias (Luz, Paola, Byron por confirmar), despacho en lonas que salen de insumos (VARIOS · LONAS).
- Surtidos: rol «Administración de locales» (Johana, Erika, Nana; Adiela también aprueba). Pide Karen, Nana, Mariana, Sofía o Vanessa con tallas opcionales y despacho inmediato; Bodega anota qué faltó y por qué; el local cuenta al recibir.
- Pendiente: «1C x T» con colores, si «LONAS 20000» es cantidad o precio, local de cada persona, descontar el surtido del inventario de Bodega.
- Pruebas: `node --test tests/*.test.js` → 55 pasan.
