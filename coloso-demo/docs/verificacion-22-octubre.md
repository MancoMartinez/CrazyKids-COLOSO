# Verificación de las notas del 22 de octubre

Comparación contra la solicitud, no contra un historial versionado completo.

## Colores en la orden y Bodega
**Verificado en demo.** Líneas separadas por referencia y color; el color llega al documento, la hoja de reparto y el empaque.

## Estado Incompleto
**Verificado en demo.** Bodega registra una novedad y Ventas encuentra el mismo pedido con el filtro Incompleto.

## Administración separada de Ventas
**Verificado en demo.** Ventas revisa y libera pedidos. Corte y producción dispone de sus propios menús y acciones.

## Sección de corte independiente
**Verificado en demo.** Control de cortes registra base, cantidades, origen y asignaciones sin depender de una venta.

## Trazo → Corte → Cortado → Satélite → Tintorería → Fábrica
**Verificado en demo.** Las etapas avanzan en ese orden. Después de Fábrica se define la terminación. No son accesos independientes por cada etapa.

## Asignaciones por nombre y referencias
**Verificado en demo.** Cada proveedor muestra sus cortes, referencias y pendientes. La cuenta se habilita al completar recepción y corrección.

## Datos y precios por referencia y satélite
**Verificado en demo.** Nombre, identificación, teléfono, dirección y tarifas por referencia. La terminación conserva la tarifa vigente.

## Maquila externa y Rodolfo Granados
**Verificado en demo.** Rodolfo tiene un proveedor y asignación de maquila externa. El modelo impide asignar un satélite normal a un corte externo.

## Orden de pedido en vez de factura
**Verificado en demo.** Listados, reparto, despacho y documento usan orden o pedido. La copia no se presenta como factura electrónica.

## Corte 28 sin referencia; J2530 × 100 / J20901 × 50
**Verificado en demo.** La terminación distribuye 150 prendas entre las dos referencias y valida la suma por talla.

## Imperfectos, promoción, arreglo y regreso
**Representación parcial.** Se clasifican, se separan del saldo vendible y se reciben corregidas. Falta seguimiento detallado del traslado, responsable y tiempos de reparación.

## «Cortes terminados → Corrección»
**Nombre por confirmar.** Hoy existen Cortes terminados e Imperfectos / corrección. Si la nota pedía renombrar el primer menú a Corrección, ese cambio literal no está aplicado.

## Evidencia reproducible
- npm test: pruebas del modelo y reglas operativas.
- tests/production-browser.mjs: recorrido de producción, recepción, correcciones y cuenta.
- scripts/delivery/record-complete.mjs: grabación y aserciones de catálogo, ventas, producción, maquila, satélites, recepción, novedades, empaque y despacho.
- src/productionModel.js: etapas, tarifas, asignaciones, recepción y bloqueos.
- src/operationsModel.js y src/colorInventory.js: órdenes, reservas e inventario por color.
- src/Operations.jsx: menús y separación por área.

La regla de promoción sigue pendiente. El demo no incorpora traslado/reparación detallados, pago real ni base compartida en la web.
