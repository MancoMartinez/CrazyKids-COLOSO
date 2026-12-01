# Respuestas del 23 de noviembre de 2026 · implementado en COLOSO

Juan respondió las 15 preguntas de la evaluación de "Propuesto" y pidió implementar antes de mover el board. Todo vive en la demo local (`demo.html` generado desde `coloso-demo/`), con datos en el navegador y sin servidor.

## Decisiones
- Sacar referencia = alistar, empacar y despachar. Personas de Bodega: Luz y Paola principalmente (Byron aparece en el board, por confirmar).
- Piden surtido desde los locales: Karen, Nana, Mariana, Sofía, Vanessa. Aprueban: Johana, Erika, Adiela, Nana.
- Despacho inmediato: lo marcan Ventas (órdenes) y los locales (surtidos). Ejemplos reales: Barranquilla y Lorica, Costa Atlántica con 17 pedidos.
- Detalles a Bodega: los que surgen en el proceso.
- Varias tiendas del mismo cliente: una orden, una copia y un cobro; empaque y despacho por tienda.
- Pedir por unidades: se nivela según el inventario disponible.
- "1C x T" = 1 color por talla (falta un ejemplo para implementarlo).
- Orden en blanco: mismo formato del talonario.
- Tiempo de programación = fecha de entrega al cliente.
- Tallas en surtidos: opcionales; el inventario del local sigue por referencia.
- Lonas: se descuentan de insumos (VARIOS · LONAS del Excel).
- Madrugón y eventos (ferias): a futuro.
- Documentos de clientes: algunos mandan su propio formato a partir del catálogo; COLOSO debe interpretarlos.
- Yazmín y el alcance del 70/30: aún sin respuesta.

## Lo que quedó en COLOSO
**Ventas**
- Orden de pedido con fecha de entrega al cliente y "Despacho inmediato".
- Pedido para varias tiendas: tabla de tiendas (nombre, ciudad, dirección), tienda por línea, "Copiar a otra tienda" e "Igual para todas".
- "Pedir por unidades" en cada línea: total y rango de tallas; reparte una prenda por talla en cada vuelta según lo disponible y avisa si falta.
- Curva rápida que lee los talonarios: "2xT", "2x talla", "4=2", "10-16 2xT", "4-8/2".
- Orden en blanco imprimible con los campos, 28 renglones, firmas y pie del talonario.
- "Detalles del proceso" en la orden: Ventas y Bodega escriben y ambos ven.
- "Pedido del cliente": sube el PDF (se lee en el navegador con pdf.js), pega desde Excel o PDF, o transcribe una hoja escaneada viendo sus páginas. Lee la tabla por tiendas (NAVANA), la programación por tiendas con fecha de entrega inicial y final (SIG-COM-FO-04) y la hoja de dos tiendas por tallas. Arma la orden con una tienda por columna y recuerda las tiendas de cada cliente.

**Bodega**
- "Pedidos por prioridad": despacho inmediato primero y luego la entrega más cercana.
- "Quién saca las referencias" (obligatorio antes de despachar).
- Despacho en lonas; cada lona queda como salida de insumos con destino y responsable.
- Con varias tiendas, cada una sale por separado y la orden se cierra con la última.

**Surtidos**
- Rol nuevo "Administración de locales" (Johana, Erika, Nana) y Adiela con permiso de aprobar.
- Flujo: el local pide (quién pide, despacho inmediato, tallas opcionales) → aprobación → Bodega despacha (quién saca, lonas, qué faltó y por qué) → el local cuenta al recibir y anota diferencias.

## Cómo se comprobó
- 55 pruebas automáticas pasan (9 nuevas sobre varias tiendas, nivelación, prioridad, documentos de clientes y surtido con aprobación).
- Recorrido en navegador sobre la demo construida, sin errores de consola: pedido NAVANA desde el ejemplo, 4 tiendas, despacho inmediato, nota de Ventas visible en Bodega, empaque y despacho por tienda con 5 lonas; surtido pedido por Karen, aprobado por Johana, despachado con faltante y recibido con diferencia; PDF NAVANA (93 referencias), programación (13 tiendas, entrega final 12 nov) y PDF escaneado de 13 páginas.

## Pendiente
- Notación de colores "1C x T".
- Confirmar si "LONAS 20000" del Excel es cantidad o precio.
- Local de cada persona que pide surtido; si Byron saca referencias.
- El despacho de surtido aún no descuenta el inventario de Bodega.
- En la demo, Bodega solo tiene inventario de 7 referencias; el resto del documento del cliente queda listado "sin inventario".
- Las hojas escaneadas no se leen solas: se transcriben.
- Pendientes del 12 nov: insumos asignados por Martha, insumos por grupo, 70/30, programación de René, Producción sin tarifas.
