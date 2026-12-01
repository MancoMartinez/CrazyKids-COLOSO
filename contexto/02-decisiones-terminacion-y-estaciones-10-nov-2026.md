# Decisiones para la etapa de Terminación y estaciones

Acordado con Juan el 10 de noviembre de 2026. Complementa `01-crazy-kids-software.md`.

Whiteboard del flujo: https://claude.ai/artifact/QBWxNgWLDqaAkXWfcRadWA

Martha es la dueña de Crazy Kids. Ella aclara las dudas del negocio y a ella se dirigen las preguntas.

## Confirmado

- Ruta del corte: Programación (orden para trazo y corte) → trazo y corte → corte láser → bordado → estampado → satélite o maquila → tintorería → recepción en terminación → terminación → Bodega. Láser, bordado, estampado y tintorería aplican solo a los cortes que los llevan.
- Estampado tiene tres pasos: revelado, estampado y lavado. Registra cantidad de tintas, manualidades (escarcha, flock) y fechas de inicio y fin.
- Terminación tiene 7 labores sin orden fijo: tache, presilla, termofijado (solo las prendas que lo llevan), botón interno, tiquete, embolsado y conteo. "Enchapado" se eliminó: era un error de las notas.
- El encargado de cada labor es rotativo en la operación. En esta etapa queda fijo por estación.
- Asignar referencias finales en terminación sigue vigente (caso corte 28), aunque en CORTES 2026 la mayoría de cortes ya trae código final.
- No existe ficha técnica por referencia. La salida de insumos se registra por corte.
- Tintas y colores también se registran en tintorería.
- "Yaaz" en las notas es Yazmín.
- La demo carga los datos reales de los Excel tal como están (CORTES, SEGUIMIENTO, REMISIONES, INSUMOS).

## Respuestas de Martha · 10 de noviembre (audio)

- Bordado: es un costo interno de Crazy Kids.
- Termofijado: se hace en terminación, al principio o al final según la carga de trabajo. No es una estación antes del satélite.
- Confección: se paga normal al satélite. Si una prenda sale dañada por el satélite, se negocia si se le cobra o no y queda en observaciones de pago.
- Regla aplicada en la demo: las prendas en promoción ya no bloquean la cuenta de cobro; las que están en corrección sí. La cuenta tiene "Observaciones de pago".

## Construido el 10 de noviembre (demo local, crazykids-astra → `coloso-demo/` en este repo)

- 737 cortes reales con 18 tallas, 32 satélites con 91 tarifas por tipo de prenda, 1.423 referencias de insumos, 1.056 salidas de kardex y 213 remisiones.
- Menús nuevos en Corte y producción: Estaciones, Terminación e Insumos. Control de cortes con búsqueda, filtros y resumen por corte.
- Mapa del proceso dentro de la app (`#/demo/operations/mapa`): cada etapa de Ventas, Producción y Bodega abre su pantalla y muestra las notas por definir. El whiteboard enlaza cada bloque a la app local.
- Detalle técnico y reglas de importación: `coloso-demo/docs/etapa-estaciones-10-noviembre.md`.

## Preguntas abiertas para Martha

- Programación: qué datos lleva la orden para trazo y corte y quién la hace.
- Aplique: si también se hace en terminación o va antes del satélite.
- Bordado: valor por puntada, si se quiere calcular el costo.
- Terminación: significado de las "2 variables en input de texto" de cada labor. Hoy son dos campos de texto libre.
- Promoción: destino de las prendas.
- Bultos de Yazmín: inventario de origen y forma de registro.
- Nombre del menú "Cortes terminados → Corrección" (pendiente anterior).

## Lista de pendientes anotada por Juan el 10 de noviembre (sin construir)

Requieren definición antes de implementarse. Están como notas rosa en el whiteboard y en el mapa del proceso.

Ventas
- Cargar el pedido con el nombre de la persona.
- Filtrar por órdenes y clientes en Mis pedidos.
- Cargar la base de datos de clientes (Marce). Nombre comercial para Bodega y razón social para el documento.

Bodega e inventario
- Empaque lona por lona, opcional.
- Inventario simplificado.
- Mirar inventario en locales.
- Modificar referencias después de terminadas o convertir una referencia.

Producción
- En asignar satélite, cambiar "Terminado - Bodega" (falta precisar el cambio).
- Pago: cada corte aparte.
- Pre-producción (René): telas y programación de corte.
- Anexos de estampados y bordados. Especificaciones de corte para bordado y para armado de satélites.
- Anexos de retazos para programar la tela sobrante.
