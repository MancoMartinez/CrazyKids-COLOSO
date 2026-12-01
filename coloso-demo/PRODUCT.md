# Crazy Kids Conectado

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

La asesora comercial es la usuaria principal de la demo. El cliente de la propuesta evalúa cómo operaría el SaaS. Dirección y operaciones conservan sus módulos secundarios.

## Product Purpose

Demostrar un recorrido mayorista conectado desde la conversación de WhatsApp hasta la recompra. Permitir explicar y repetir el caso de Valentina sin backend.

## Operating Context

Valentina representa a Pequeños Pasos en Medellín. Ana María atiende el caso. El flujo comprende perfil, catálogo, curva de tallas y colores, pedido, cotización, aceptación, verificación humana del pago, preparación, despacho, entrega y solicitud de recompra.

## Capabilities and Constraints

Preservar las validaciones, persistencia, reinicio y limpieza de la demo. No enviar mensajes reales, procesar pagos ni cambiar el CRM conectado. Conservar React, Vite, Three, React Three Fiber, Drei, React Spring, Framer Motion, D3, Zustand y Radix ya instalados. Mantener entrega HTML autónoma.

## Brand Commitments

Conservar el logo y colores Crazy Kids. Separar la identidad visual de la demo de la presentación. La presentación queda intacta. Crear una interfaz de producto guiada con controles reconocibles, profundidad, hover, sonido y animación 3D. Incluir una sección de motion graphics del flujo completo con controles de reproducción y etapas.

## Evidence on Hand

src/model.js contiene datos sintéticos, precios y reglas de la demo. src/assets contiene el logo. src/original conserva geometría y partículas. README.md describe alcance y pruebas. No inventar clientes adicionales ni métricas comerciales.

## Product Principles

- Priorizar la siguiente acción de la asesora.
- Conservar contexto entre conversación y pedido.
- Distinguir simulación y operación real.
- Mantener accesibilidad y controles de movimiento y sonido.

## Internal operations · 2026-10-21

Adiela creates multi-reference orders retaining the fields of paper order 7043. Administration reviews the shared order using a size allocation table and sends it to Warehouse. Warehouse alone defines storage locations and packaging, records packing, reports issues and confirms dispatch. Reservation happens at administrative release; shelf stock is deducted at packing and is not deducted twice on dispatch. Warehouse receives satellite cuts; Administration prepares the printable account from received garments. The demo separates role navigation and guards actions locally; production authentication and a central server database remain outside this local prototype.
