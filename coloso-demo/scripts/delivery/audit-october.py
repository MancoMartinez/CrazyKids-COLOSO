import json,re,html
from pathlib import Path
R=Path(__file__).resolve().parents[2];O=R/'output/entrega'
rows=[
('Colores en la orden y Bodega','Verificado en demo','Líneas separadas por referencia y color; el color llega al documento, la hoja de reparto y el empaque.'),
('Estado Incompleto','Verificado en demo','Bodega registra una novedad y Ventas encuentra el mismo pedido con el filtro Incompleto.'),
('Administración separada de Ventas','Verificado en demo','Ventas revisa y libera pedidos. Corte y producción dispone de sus propios menús y acciones.'),
('Sección de corte independiente','Verificado en demo','Control de cortes registra base, cantidades, origen y asignaciones sin depender de una venta.'),
('Trazo → Corte → Cortado → Satélite → Tintorería → Fábrica','Verificado en demo','Las etapas avanzan en ese orden. Después de Fábrica se define la terminación. No son accesos independientes por cada etapa.'),
('Asignaciones por nombre y referencias','Verificado en demo','Cada proveedor muestra sus cortes, referencias y pendientes. La cuenta se habilita al completar recepción y corrección.'),
('Datos y precios por referencia y satélite','Verificado en demo','Nombre, identificación, teléfono, dirección y tarifas por referencia. La terminación conserva la tarifa vigente.'),
('Maquila externa y Rodolfo Granados','Verificado en demo','Rodolfo tiene un proveedor y asignación de maquila externa. El modelo impide asignar un satélite normal a un corte externo.'),
('Orden de pedido en vez de factura','Verificado en demo','Listados, reparto, despacho y documento usan orden o pedido. La copia no se presenta como factura electrónica.'),
('Corte 28 sin referencia; J2530 × 100 / J20901 × 50','Verificado en demo','La terminación distribuye 150 prendas entre las dos referencias y valida la suma por talla.'),
('Imperfectos, promoción, arreglo y regreso','Representación parcial','Se clasifican, se separan del saldo vendible y se reciben corregidas. Falta seguimiento detallado del traslado, responsable y tiempos de reparación.'),
('«Cortes terminados → Corrección»','Nombre por confirmar','Hoy existen Cortes terminados e Imperfectos / corrección. Si la nota pedía renombrar el primer menú a Corrección, ese cambio literal no está aplicado.')
]
style=re.search(r'<style>(.*?)</style>',(O/'Manual-usuario.html').read_text(),re.S).group(1)
style+=' .audit-table{font-size:13px;table-layout:fixed}.audit-table th,.audit-table td{white-space:normal;vertical-align:top;padding:12px 13px;line-height:1.45}.audit-table th:nth-child(1){width:29%}.audit-table th:nth-child(2){width:20%}.audit-table td:first-child{font-weight:550}.audit-table .pass{color:#205e40}.audit-table .pending{color:#875213}.audit-table td{background:white}.audit-note{font-size:15px;color:#43536b;line-height:1.65;max-width:85ch}.audit-callout{padding:20px 24px;background:#eee9fb;border-radius:12px;margin:24px 0}'
logo=(R/'src/assets/ck-icon.png').as_uri()
def head():return f'<header><img src="{logo}"><strong>Crazy Kids</strong><span>Verificación de las notas del 22 de octubre</span></header>'
def foot(i):return f'<footer><span>Revisión funcional del demo · 4 de noviembre de 2026</span><span>{i} / 4</span></footer>'
def table(items):
 return '<table class="audit-table"><thead><tr><th>Solicitud</th><th>Estado</th><th>Qué está representado</th></tr></thead><tbody>'+''.join(f'<tr><td>{html.escape(a)}</td><td class="{"pass" if b.startswith("Verificado") else "pending"}">{b}</td><td>{html.escape(c)}</td></tr>' for a,b,c in items)+'</tbody></table>'
body=''
for i,(title,sub,items) in enumerate([
('Pedidos y estructura de trabajo.','Comparación contra las notas entregadas; no supone una reconstrucción de cada versión anterior.',rows[:4]),
('Producción y proveedores.','Los estados están disponibles en el demo; su uso multiusuario requiere la puesta en web.',rows[4:8]),
('Terminación y correcciones.','Lo comprobado y lo que aún necesita definición o desarrollo.',rows[8:])
],1):
 body+=f'<section class="page">{head()}<h1>{title}</h1><p class="intro">{sub}</p>{table(items)}{foot(i)}</section>'
body+=f'<section class="page">{head()}<h1>Conclusión y límites de la verificación.</h1><p class="intro">Diez puntos representados y comprobados en el demo; dos requieren aclaración o mayor alcance.</p><div class="cols"><div><h2>Qué se comprobó</h2><p class="audit-note">Pruebas de cantidades, reservas, separación por color, permisos por área, distribución del corte, recepción, promoción y bloqueo de cuenta. Se recorrió en navegador la orden y su empaque, además del corte 28, sus imperfectos y su cuenta de cobro.</p><h2>Qué significa «Verificado en demo»</h2><p class="audit-note">La función está implementada en la demostración local. No acredita una operación web compartida, acceso seguro de empleados ni transacciones reales de pago.</p></div><div class="visual"><h2>Antes de darlo por cerrado</h2><p>1. Confirmar si debe cambiar el nombre «Cortes terminados».</p><p>2. Definir si se requiere registrar salida a reparación, responsable, fecha y retorno físico.</p><p>3. Acordar el tratamiento y pago de prendas que permanecen en promoción.</p><p>4. Completar datos reales, catálogo y tarifas antes de operar.</p></div></div><div class="notice">Cuenta preparada no equivale a pago. Despachado no equivale a entrega al cliente. La regla confirmada es pagar los imperfectos después de corregirlos.</div>{foot(4)}</section>'
(O/'Verificacion-22-octubre.html').write_text(f'<!doctype html><html lang="es"><meta charset="utf-8"><title>Crazy Kids · Verificación 22 de octubre</title><style>{style}</style><body>{body}</body></html>')
md='# Verificación de las notas del 22 de octubre\n\nComparación contra la solicitud, no contra un historial versionado completo.\n\n'
for a,b,c in rows:md+=f'## {a}\n**{b}.** {c}\n\n'
md+='## Evidencia reproducible\n- npm test: pruebas del modelo y reglas operativas.\n- tests/production-browser.mjs: recorrido de producción, recepción, correcciones y cuenta.\n- scripts/delivery/record-complete.mjs: grabación y aserciones de catálogo, ventas, producción, maquila, satélites, recepción, novedades, empaque y despacho.\n- src/productionModel.js: etapas, tarifas, asignaciones, recepción y bloqueos.\n- src/operationsModel.js y src/colorInventory.js: órdenes, reservas e inventario por color.\n- src/Operations.jsx: menús y separación por área.\n\nLa regla de promoción sigue pendiente. El demo no incorpora traslado/reparación detallados, pago real ni base compartida en la web.\n'
(R/'docs/verificacion-22-octubre.md').write_text(md)
print('Audit source ready')
