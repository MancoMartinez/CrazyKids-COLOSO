# Crazy Kids · Flujo operativo actualizado

Notas del 22 de octubre, integradas al demo el 28 de octubre de 2026.

## Ventas

Adiela registra una orden de pedido con cliente, destino, referencias, colores, tallas y cantidades. La copia imprimible conserva el color. Ventas revisa y libera la orden hacia Bodega; al liberar se reserva inventario. La reserva no equivale a salida física.

Bodega puede marcar una novedad: el pedido pasa a Incompleto, conserva su reserva y sigue disponible para empacar. Resolver la novedad devuelve el estado En empaque. El despacho exige cantidades completas, verificación y ausencia de novedades.

## Corte y producción

Es un flujo independiente de las órdenes comerciales. El perfil antes llamado Administración ahora presenta Corte y producción: Control de cortes, Satélites y Maquila externa.

Trazo → Corte → Cortado → asignaciones a satélites → Tintorería → Fábrica → Terminación → Terminado.

Un corte tiene base y cantidades por talla, sin obligación de tener referencia final. Puede dividirse entre varios responsables. Las asignaciones conservan su progreso independiente y nunca pueden superar el saldo por talla del corte.

En terminación se distribuyen las cantidades entre referencias finales, colores y acabados. La suma debe coincidir con la asignación en cada talla. Ejemplo: corte 28, 150 prendas, se convierte en J2530 (100) y J20901 (50).

## Satélites y maquila

Cada proveedor tiene nombre, identificación, teléfono, dirección y tarifas por referencia. La tarifa vigente queda fijada al confirmar terminación y no cambia retroactivamente si se edita el proveedor.

Maquila externa es una categoría distinta. Rodolfo Granados figura como ejemplo solicitado. Sus trabajos se registran dentro de CK, pero omiten las etapas de trazo y corte interno. Solo se asignan a proveedores de maquila; los cortes CK se asignan a satélites normales.

## Bodega

Cortes terminados muestra las referencias listas para recibir. Por talla se clasifican en aptas, corrección y promoción. Las categorías deben sumar la cantidad esperada; se exige verificar el conteo y cada recepción solo ingresa una vez.

- Aptas: aumentan el inventario regular.
- Corrección: se apartan, regresan a fábrica y se reciben cuando están corregidas.
- Promoción: saldo separado del inventario regular. Pueden enviarse a corrección si se decide repararlas.

La devolución corregida aumenta el stock una sola vez por unidad. La sección Imperfectos / corrección conserva el corte, referencia, color y responsable.

Las salidas comerciales continúan por referencia para facilitar empaque, con cantidades separadas por orden y cliente. Despachados se consulta por envío y destino.

## Cuentas

La cuenta se prepara por asignación y proveedor, con el detalle de sus referencias y tarifas. Se habilita únicamente cuando toda la asignación está recibida sin correcciones ni promoción pendientes. Esto aplica la decisión confirmada de pagar los imperfectos después de corregirlos. Preparar el documento no registra firma ni pago efectivo.

## Recorrido sugerido

1. Corte y producción → abrir corte 28 → cargar ejemplo → confirmar terminación.
2. Bodega → Cortes terminados → J2530: talla 4 con 48 aptas y 2 en corrección; talla 6 con 50 aptas. Verificar y registrar.
3. Recibir J20901: 50 aptas en talla 8.
4. Satélites → Gonzalo Rodríguez: la cuenta sigue bloqueada por las dos prendas pendientes.
5. Bodega → Imperfectos / corrección → recibir las dos corregidas.
6. Satélites → completar identificación de demostración → preparar cuenta. Con tarifas de ejemplo: 100 × $3.500 + 50 × $4.200 = $560.000.
7. Maquila externa → Rodolfo Granados: consultar corte M-30 y avanzar sus etapas desde Control de cortes.
8. Corte 29 permite probar el flujo desde Trazo y repartir las cantidades entre satélites.

## Alcance del demo

Datos y tarifas ilustrativos; se conservan los pedidos y saldos existentes. La recepción anterior del corte 592 migra sin duplicar inventario. Estado compartido entre áreas dentro de este navegador, sin servidor multiusuario ni autenticación real. El inventario, las reservas y el empaque se separan por referencia, color y talla. Una orden admite varios colores de la misma referencia. Los saldos anteriores sin color quedan en «Por confirmar»; Bodega puede identificar las unidades libres sin alterar el total. Referencias de terminación disponibles en este demo: J2530, J20901, S6226 y F6161. Las cuentas son borradores imprimibles para revisión contable.


## Correcciones del 4 de noviembre

Cada orden y asignación muestra el responsable y su siguiente paso. Producción terminada, recepción completa y cuenta preparada son estados distintos. Los bloqueos indican las cantidades pendientes; promoción conserva la política de pago pendiente de acuerdo.

En «Recorrido de presentación», pulsa «Iniciar práctica con respaldo». Los 11 pasos guían ventas, producción, maquila, recepción, corrección, cuenta y despacho. «Reiniciar solo práctica» conserva el respaldo; «Volver a mis datos» restaura pedidos, producción e inventario anteriores. El respaldo es local al navegador, no una copia externa.
