# Locales, Administración y arquitectura por áreas

Registro del 11 y 12 de noviembre de 2026. Complementa `01-crazy-kids-software.md` y `02-decisiones-terminacion-y-estaciones-10-nov-2026.md`.

Whiteboard: https://claude.ai/artifact/QBWxNgWLDqaAkXWfcRadWA

## Arquitectura

Cuatro bloques alrededor de la información compartida: Ventas, locales y canal comercial; Corte y producción; Bodega; Administración. Cada área registra lo suyo y las demás lo leen. El mapa de la app y el whiteboard salen de `coloso-demo/src/processLayout.js`.

## Administración (confirmado por Juan)

- La usan Martha y contabilidad.
- Tiene la visión general de todo. Las demás áreas solo ven lo necesario. Bodega no ve precios ni costos.
- En Ventas hay un solo jefe.
- En la demo es un área de consulta: Resumen general, Costos, Inventarios, Cuentas y remisiones, Permisos.

## Visita a los locales · 11 de noviembre

- Son 3 locales. En las fotos aparecen Local 2281 y Local 2265, C.C. Gran San Victorino, Cra. 10 No. 9-37, Bogotá. El tercero está por confirmar.
- Usan FacturPOS para la remisión y World Office para la factura legal ante la DIAN. La factura legal no se construye. Solo la remisión.
- Remisión en FacturPOS: se digita el código y carga referencia, nombre, stock, cantidad, valor unitario y total. El stock no es confiable y muestra negativos.
- La remisión nueva se imprime en tirilla, sin IVA, con nombre, NIT, número, datos, prendas y totales.
- Los descuentos son manuales (rebaja en pesos o porcentaje) y dependen de quien maneja la venta.
- Ficha del artículo: código, referencia, nombre, costo promedio y precios por lista. Lista 1 es Detal, Lista 2 es Mayorista 1 y Lista 3 es Mayorista 2.
- En World Office hay listas con nombre para clientes puntuales: Unidad, Por mayor, Surtidor, Héctor Gómez, Medellín, Lista 3, Panty Jeans.
- Talonario de orden de pedido: "6-8=1xt 10-16=2xt" es una por talla de la 6 a la 8 y dos por talla de la 10 a la 16, 10 prendas.
- Se necesita inventario por tienda, con entradas y salidas entre locales, que descuente del inventario general.

## Construido el 12 de noviembre (demo local)

- Área Locales: Nueva remisión, Remisiones con tirilla, Artículos y precios, Inventario de locales.
- 11 artículos con los precios leídos de las fotos.
- Curva rápida del talonario en la orden de pedido de Ventas y en la remisión.
- Mapa del proceso como diagrama, con preguntas por área debajo.
- Video nuevo de 5 min 23 s y guía del presentador de 13 páginas (los PDF están en `coloso-demo/entregables/`; los videos pesados quedan fuera del repo).

## Por confirmar (reemplazado por el documento 04)

- Nombres de los tres locales.
- Nombre y NIT que van en la tirilla.
- Si se puede vender sin existencias registradas.
- Si rebaja y porcentaje se aplican juntos y si hay tope por vendedor.
- Si el inventario de locales va por talla y color o solo por referencia.
- Quién crea artículos y fija precios, y si los locales ven el costo.
- Cómo llega la mercancía al local desde Bodega.
- Si se puede exportar el catálogo y los clientes de FacturPOS.
- Si Producción debe ver tarifas y cuentas de satélites.
- Si el jefe de Ventas aprueba cada orden.
- Qué ve Martha que no deba ver contabilidad.

## Board compartido

El whiteboard tiene un "Buzón · propuestas y correcciones" para que otra persona agregue notas. Compartirlo lo hace Juan desde claude.ai. El aviso diario automático de cambios no quedó creado: la tarea programada fue rechazada por permisos. Mientras tanto, Juan pide en el chat "revisa el board" y Claude lista lo nuevo por fecha de cambio.
