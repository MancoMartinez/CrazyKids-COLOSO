# Reunión del 12 de noviembre de 2026 · respuestas, COLOSO y pendientes

Fuentes: respuestas escritas de Juan y audio de la reunión (44 min, transcripción automática guardada en `coloso-demo/docs/reuniones`). Este documento reemplaza la lista "Por confirmar" de `03-locales-y-arquitectura-por-areas-12-nov-2026.md`.

El software se llama **COLOSO**. Whiteboard: https://claude.ai/artifact/QBWxNgWLDqaAkXWfcRadWA

## Personas

- Martha: dueña. Da el precio base, asigna insumos y aplique, convierte referencias.
- Adiela: Ventas. Crea artículos y precios junto con Martha. Pendiente con ella: clientes con lista propia.
- René: programación de corte. Define con Martha qué se corta y asigna la ruta desde el trazo.
- Yazmín: entrega cortes al satélite, fija tarifas según el satélite, registra pagos de cuentas y remisiones, da el costo de tintorería.
- Paola: encargada de Bodega. Arma las lonas (bultos del pedido).
- Claudia: valor de la tela.
- Contabilidad: ve lo mismo que Martha.

## Respuestas

Locales
- Los tres locales se llaman Crazy Kids: dos en el C.C. Gran San y uno en el C.C. Visto.
- Inventario de cada local: solo por referencia.
- Guía de surtido: 2 prendas por color (4 colores, 8 prendas). No es regla fija.
- La mercancía llega igual a todos. Al vender, el local pide a Bodega lo que falta. Antes por WhatsApp, ahora dentro de COLOSO.
- Documento de entrega de surtido firmado por el local: no existía, hay que tenerlo.
- Venta sin existencias: permitida mientras duran las pruebas.
- Rebaja en pesos y porcentaje: opciones separadas.
- Tirilla: solo "Crazy Kids", sin NIT. Para Visto, "Crazy Kids Visto".
- FacturPOS no deja exportar. Se usa el Excel disponible y la creación de clientes nuevos.

Precios
- Martha da el precio base por mayor cuando ya tiene sus costos, entre terminación y Bodega. Es la lista origen que habilita la venta.
- Ventas fija las demás listas de ahí hacia arriba (detal, lista 3) y arma la lista para correría o maleta.
- Los locales ven precios de venta, no costos. El costo promedio lo ven Martha y Adiela.

Bodega
- Inventario simplificado: por referencia, con casillas opcionales de color en algunas prendas.
- Conversión de referencias: depende de las ventas, sin regla. La hace Martha.
- Promoción: va a una tienda o a cualquier punto.

Corte y producción
- Flujo: programación, corte, satélite, terminado, bodega.
- Programación (René): similar al cuadro de corte, por tallas, referencia de tela, descripción, código base de la foto y fecha de programación. Termina cuando el corte queda disponible para Yazmín o pasa a bordado. Verificar si se reprograma.
- Tela: está en Excel. Retazos: se retazan y se suman a prendas.
- Satélite: arma con muestra previa. El sistema debe generar el número de salida y una orden imprimible; ese mismo número sirve para liquidar.
- Tarifas distintas por satélite, editables.
- Pago con tintorería: 70 % cuando el satélite entrega a tintorería y 30 % cuando entrega los arreglos.
- Todas las etapas necesitan ver la curva del corte (número, referencia, prendas por talla), solo de consulta.
- Insumos: Martha los asigna al corte, igual que el aplique. Selección por grupo y número. Sin fotos por ahora. Deben descontar del inventario de insumos. Se quiere visibilidad desde la programación para conocer el costo desde el inicio.
- Bordado: no se costea por puntadas. Las puntadas quedan opcionales para medir el trabajo del operario.
- Anexos de bordado y estampado, y el cambio "Terminado - Bodega": pendientes.

Administración
- Costos por prenda: valor de tela (Claudia), promedio de tela (René), tintorería (Yazmín), confección, insumos, bordado y estampado.
- Producción no ve tarifas ni cuentas de satélites: solo Administración.
- Permisos por usuario con usuario y contraseña cifrada. Martha tiene un tablero general.
- Fotos: enlazar la referencia final con el servicio de catálogo que ya pagan. Prueba prevista para la próxima reunión.
- Ventas necesita a veces factura electrónica. Hoy no hay conexión.

## Construido el 12 de noviembre (demo local, simulación de un solo navegador)

- Entrada con usuario y clave de demostración: Martha, Contabilidad, Adiela, Producción, Paola y un usuario por local. Clave 1234.
- Locales con sus nombres reales; cada local registra solo lo suyo.
- Artículos y precios: los editan Martha o Adiela. 282 referencias del Excel CORTES 2026 cargadas sin precio.
- Clientes: creación y reutilización en orden de pedido y remisión.
- Surtido de locales: pedido del local, despacho de Bodega, recepción del local y documento de entrega con firmas.
- Remisión: tirilla sin NIT y descuento de un solo tipo.
- Curva del corte visible en estaciones, satélite, terminación y tablero.
- Whiteboard actualizado: mapa, preguntas abiertas, hallazgos y buzón con tres columnas (Notas nuevas, Recibidas, Ya están en COLOSO).

## Pendiente de construir

1. Precio base por mayor de Martha entre terminación y Bodega.
2. Asignación de insumos y aplique por Martha, con lista de chequeo en terminación.
3. Insumos por grupo y número.
4. Pago 70 % y 30 %.
5. Número de salida al satélite automático con orden imprimible.
6. Programación de corte de René.
7. Tarifas y cuentas fuera de Producción; pagos registrados por Yazmín.
8. Inventario simplificado de Bodega y descuento del surtido.
9. Costos completos por prenda.
10. Fotos del catálogo.
11. Usuarios reales con servidor.
12. Video, guía y manual actualizados.

## Preguntas abiertas

Están en el whiteboard, por área. Las que deciden lo siguiente: en qué área entra Yazmín; si el precio base es la Lista 2 y las demás nunca bajan de él; a qué cortes aplica el 70 % y 30 %; si un corte se reprograma; qué plataforma de catálogo usan.

## Avisos del board

La tarea programada que avisaría a Juan de los cambios del board fue rechazada dos veces por el sistema de permisos. Juan puede crearla él mismo o pedir "revisa el board" en el chat.
