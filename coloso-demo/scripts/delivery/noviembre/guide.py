"""Guía del presentador por sección · noviembre 2026. Genera el HTML maestro con recursos embebidos."""
import base64,sys
from pathlib import Path
A=Path(sys.argv[1]);OUT=Path(sys.argv[2])
def data(p,mime):return f'data:{mime};base64,'+base64.b64encode((A/p).read_bytes()).decode()
logo=data('src/assets/ck-icon.png','image/png');full=data('src/assets/ck-logo.png','image/png');font=data('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2','font/woff2')
css=f"""
@font-face{{font-family:Archivo;src:url('{font}') format('woff2');font-weight:100 900}}
@page{{size:A4 landscape;margin:0}}*{{box-sizing:border-box}}body{{margin:0;color:#17243a;font-family:Archivo,sans-serif;font-size:15px;line-height:1.5}}
.page{{width:297mm;height:210mm;padding:35px 49px 46px;position:relative;overflow:hidden;break-after:page;background:#f8f9fc}}.page:last-child{{break-after:auto}}
header{{display:flex;align-items:center;gap:10px;border-bottom:1px solid #dce1eb;padding-bottom:14px;font-size:13px}}header img{{width:24px;height:29px;object-fit:contain}}header strong{{font-weight:650}}header span{{margin-left:auto;color:#56667b}}
h1{{font-size:31px;line-height:1.12;letter-spacing:-.03em;margin:22px 0 8px;font-weight:650}}.intro{{font-size:15.5px;color:#53647b;max-width:900px;margin:0 0 18px}}
footer{{position:absolute;left:49px;right:49px;bottom:22px;display:flex;justify-content:space-between;font-size:11px;color:#53647b;border-top:1px solid #dce1eb;padding-top:12px}}
.cols{{display:grid;grid-template-columns:1.2fr 1fr;gap:36px;align-items:start}}.step{{padding:9px 0 10px;border-top:1px solid #dce1eb}}.step:first-child{{padding-top:0;border:0}}
h2{{font-size:16.5px;font-weight:650;letter-spacing:-.02em;margin:0 0 5px}}.step p{{margin:0;font-size:13px;line-height:1.45;color:#43536b}}
.visual{{background:#ebe7f8;border-radius:20px;padding:20px 22px;color:#2d2250}}.visual h2{{font-size:20px;margin-bottom:12px}}.visual p{{font-size:13.5px;color:#514568;margin:8px 0 0}}
.tile{{background:white;border:1px solid #d9d1ec;padding:10px 14px;margin:7px 0;border-radius:9px}}.tile b{{display:block;font-size:15px;color:#392574}}.tile small{{font-size:12.5px;color:#53647b}}
.path{{font-size:12.5px;background:#fff;border:1px dashed #b9a9e6;border-radius:8px;padding:8px 12px;color:#392574;margin:0 0 10px;font-weight:600}}
.notice{{position:absolute;bottom:62px;left:49px;right:49px;background:#edf3f1;color:#225b4d;border-radius:8px;padding:10px 17px;font-size:13px;line-height:1.4}}
.check{{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid #ded9eb;font-size:13.5px}}.check i{{width:16px;height:16px;border:1px solid #85749e;flex:none;margin-top:3px;border-radius:3px}}
.cover{{display:grid;grid-template-columns:1.4fr 1fr;background:#f5f6fb;padding-top:60px}}.cover h1{{font-size:60px;line-height:1.03;margin:66px 0 22px;max-width:640px}}.cover .lead{{font-size:19px;max-width:520px;line-height:1.6;color:#53647b}}
.cover .art{{background:#ebe5ff;border-radius:120px 120px 24px 24px;display:flex;flex-direction:column;align-items:center;justify-content:center;margin:25px 0 100px;padding:28px}}.cover .art img{{width:160px;height:246px;object-fit:contain}}.cover .art p{{color:#493876;font-size:15px;text-align:center;max-width:240px}}
"""
tile=lambda t,b:f'<div class="tile"><b>{t}</b><small>{b}</small></div>'
checks=lambda items:''.join(f'<div class="check"><i></i><span>{s}</span></div>' for s in items)
S=[
('Antes de empezar.','Deja listo el demo, el video y el diagrama antes de compartir pantalla.','Inicio',
 [('Abre el demo','En la carpeta crazykids-astra ejecuta «npm run dev» y abre http://127.0.0.1:5274/#/demo/operations/mapa. Sin servidor, abre dist-single/index.html.'),
  ('Ten el video a mano','«Crazy-Kids-Recorrido-Noviembre.mp4» dura unos 6 minutos y muestra el recorrido completo con avisos. Úsalo de apertura o como respaldo.'),
  ('Abre el diagrama','El whiteboard muestra el flujo completo. Cada bloque abre su pantalla del demo mientras el servidor local esté corriendo.'),
  ('Explica el alcance','“Es un demo local con los datos reales de 2026. Aún no hay usuarios ni varias estaciones conectadas.”')],
 '<h2>Orden sugerido · 27 minutos</h2>'+tile('2 min · Mapa del proceso','La vista de todo y cómo navegar')+tile('3 min · Canal comercial y Ventas','WhatsApp, catálogo y orden de pedido')+tile('5 min · Locales','Artículos, remisión con tirilla e inventario')+tile('10 min · Corte y producción','Cortes reales, estaciones, satélite, terminación, insumos')+tile('7 min · Bodega, Administración y cierre','Recepción, costos, permisos y preguntas por área'),
 'Los datos del demo se guardan en el navegador. Para ensayar sin dañarlos usa «Iniciar práctica con respaldo» en Áreas de trabajo.'),
('El mapa del proceso.','El punto de partida. Desde aquí se llega a cualquier pantalla.','Mapa del proceso',
 [('Un diagrama, no una lista','Cuatro bloques alrededor de la información compartida: Ventas y locales, Corte y producción, Bodega y Administración. Las flechas moradas son el ciclo entre áreas.'),
  ('Tocar una etapa','Al tocarla, abajo aparece qué hace, cuántos cortes tiene y lo que falta por definir. El número rosa indica temas pendientes.'),
  ('Abrir en la app','El botón entra al área correcta y abre esa pantalla. No hace falta elegir perfil.'),
  ('Volver al mapa','Dentro de un área usa «Mapa» en la barra superior. «Salir del área» vuelve a Áreas de trabajo. En el espacio comercial está «Mapa del proceso».')],
 '<div class="path">Ruta: Operación interna → Ver mapa del proceso</div><h2>Qué decir</h2><p>“Todo lo que hace Crazy Kids está en esta pantalla. Lo azul ya se puede probar. Lo rosa es lo que vamos a definir con ustedes.”</p><h2 style="margin-top:16px">Qué comprobar</h2>'+checks(['Cada etapa muestra cuántos cortes hay ahora','El botón abre la pantalla correcta','El botón «Mapa» regresa','Debajo están las preguntas por área']),
 'El mapa del demo y el whiteboard tienen la misma arquitectura. El whiteboard sirve para que el equipo anote propuestas en el buzón.'),
('Canal comercial y Ventas.','La conversación con el cliente y la orden de pedido interna.','Canal comercial · Ventas',
 [('WhatsApp y catálogo','Abre «Conversaciones de WhatsApp» y luego «Catálogo mayorista». Muestra el perfil del cliente y la colección. La conversación es simulada.'),
  ('Orden de pedido','En Ventas abre «Nuevo pedido». En «Curva rápida» escribe 6-8=1xt 10-16=2xt, como en el talonario: llena las tallas solo. Guarda y muestra la copia para el cliente.'),
  ('Mis pedidos','Muestra los estados, incluido «Incompleto», que Bodega marca cuando hay una novedad.'),
  ('Revisión y envío','Al enviar a Bodega se reserva el inventario por color. El descuento ocurre al empacar.')],
 '<div class="path">Ruta: Mapa → Canal comercial / Ventas</div><h2>Por definir con Ventas</h2>'+checks(['Cargar el pedido con el nombre de la persona','Filtrar por órdenes y clientes en Mis pedidos','Base de clientes de Marce','Nombre comercial para Bodega y razón social para el documento','Que el pedido de WhatsApp cree la orden de pedido']),
 'El espacio comercial y la operación interna todavía no comparten datos: un pedido de WhatsApp no crea la orden de pedido.'),
('Locales.','La remisión que hoy hacen en FacturPOS, con artículos, listas de precios e inventario por local.','Locales',
 [('Artículos y precios','Muestra la ficha: código, referencia, nombre, costo promedio y un precio por lista. Detal, Mayorista 1, Mayorista 2 y listas de clientes puntuales.'),
  ('Inventario de locales','Registra una Entrada de 30 unidades de F6248 en el Local 2281. Explica que cada local empieza en cero y que hay salidas y traslados entre locales.'),
  ('Nueva remisión','Escribe el vendedor. En «Código o referencia» digita 23208 y Enter, luego S6015. En Tallas escribe 6-8=1xt 10-16=2xt: calcula 10 prendas. Pon 5 en Descuento %.'),
  ('Aceptar y tirilla','«Aceptar y generar remisión» asigna el número y descuenta el inventario. La tirilla trae cliente, número, prendas y totales, sin IVA.')],
 '<div class="path">Ruta: Mapa → Remisión en local · Artículos y precios · Inventario de locales</div><h2>Qué decir</h2><p>“Es lo mismo que hacen hoy, con el inventario al día y los tres locales en un solo lugar. La factura legal sigue en World Office.”</p><h2 style="margin-top:14px">Por definir con los locales</h2>'+checks(['Nombre y NIT que van en la tirilla','Vender sin existencias o impedirlo','Tope de descuento por vendedor','Inventario por talla o solo por referencia','Cargar el catálogo completo de FacturPOS']),
 'Hay 11 artículos cargados, leídos de las pantallas del 11 de noviembre. El inventario de locales aún no descuenta del inventario general de Bodega.'),
('Control de cortes.','Los cortes de 2026 cargados desde los Excel, con búsqueda y filtros.','Corte y producción',
 [('Muestra el volumen','737 cortes de CORTES y SEGUIMIENTO 2026, con 18 tallas, tela, consumo y cortador. Los valores están tal como en el Excel.'),
  ('Busca un corte','Escribe «F6445» o un satélite. Usa los filtros Tipo, Estación y Lleva para encontrar, por ejemplo, los cortes con bordado.'),
  ('Abre el corte 3','Trae satélite, remisiones y tintorería del Excel. El resumen al final muestra cada estación.'),
  ('Forros y retazos','Los forros de bolsillo acompañan a su corte principal. Se ven con el filtro «Forros y complementos».')],
 '<div class="path">Ruta: Corte y producción → Control de cortes</div><h2>Qué decir</h2><p>“Cada corte tiene su ruta. El sistema muestra dónde está y qué le falta.”</p><h2 style="margin-top:16px">Ten presente</h2>'+tile('Cortes 28, 29, 31 y M-30 «ejemplo»','Son del recorrido de práctica, distintos de los reales con ese número')+tile('Tintorería «por definir»','El Excel solo la trae en 39 cortes')+tile('Estado del corte','Solo 46 cortes lo traen; los demás aparecen en Satélite'),
 'Programación u orden de corte: hoy se resuelve con «Registrar corte». Falta definir qué datos lleva y quién la hace.'),
('Estaciones antes del satélite.','Corte láser, bordado y estampado, con espera, proceso y entrega.','Corte y producción · Estaciones',
 [('Abre el corte 734','Falda short bordada, 420 prendas. Aparece en Bordado «En espera» con los días que lleva.'),
  ('Inicia el bordado','Escribe el encargado y pulsa «Iniciar bordado». Registra un avance con prendas, puntadas (4937) y tallas, como en la planilla de la bordadora.'),
  ('Entrega','«Entregar a la siguiente estación» libera el corte para asignarlo a un satélite.'),
  ('Tablero de estaciones','En el menú «Estaciones» se ve cuántos cortes hay en cada una. En Estampado, «Por llegar» muestra dónde está cada prenda que falta.')],
 '<div class="path">Ruta: Control de cortes → corte 734 · menú Estaciones</div><h2>Estampado</h2>'+tile('Revelado → Estampado → Lavado','Tres pasos en orden, con fecha')+tile('Tintas y manualidades','Cantidad de tintas; escarcha, flock')+'<h2 style="margin-top:14px">Confirmado</h2><p>El bordado es un costo interno. El termofijado se hace en terminación.</p>',
 'El costo del bordado aún no se calcula: falta el valor por puntada. Los anexos de bordados y estampados están por definir.'),
('Satélite, tintorería y pago.','Asignación, remisiones, faltantes y cuenta de cobro por corte.','Corte y producción · Satélites',
 [('Asigna el corte','En el corte 734 elige el satélite, pulsa «Cargar saldo sin asignar» y asigna las 420 prendas.'),
  ('Define la tintorería','En «Cambiar ruta» marca si lleva tintorería. Mientras esté «por definir», el corte no avanza desde satélite.'),
  ('Remisiones y cantidades','Abre el panel y registra remisión de salida, cantidad devuelta y remisión de entrada. El faltante o sobrante se calcula.'),
  ('Menú Satélites','Elige un satélite: tarifas por tipo de prenda del Excel y sus trabajos. La cuenta de cobro se prepara por corte.')],
 '<div class="path">Ruta: corte 734 → Asignaciones · menú Satélites</div><h2>Regla de pago confirmada</h2>'+tile('La confección se paga normal','También las prendas en promoción')+tile('Prenda dañada por el satélite','Se negocia y se anota en «Observaciones de pago»')+tile('Prendas en corrección','La cuenta espera a que regresen corregidas'),
 'La cuenta preparada es un documento para firma. El demo no registra pagos.'),
('Terminación.','Recepción, paso al piso, siete labores y referencias finales.','Corte y producción · Terminación',
 [('1. Recepción','Registra cuántas prendas llegan y dónde esperan. Pueden quedar en otra bodega, fuera del piso.'),
  ('2. Pasar al piso','En el menú «Terminación» se ve la cola. «Pasar al piso de terminación» inicia el proceso.'),
  ('Siete labores','Tache, presilla, termofijado (si el corte lo lleva), botón interno, tiquete, embolsado y conteo. Sin orden fijo, cada una con su encargado.'),
  ('3. Pasa a Bodega','Con todas hechas, «Definir referencias finales». Indica referencia, color, acabado y tarifa, y confirma.')],
 '<div class="path">Ruta: menú Terminación · corte 734</div><h2>Qué comprobar</h2>'+checks(['El corte no avanza con labores pendientes','Termofijado aparece solo si la ruta lo marca','La suma por talla coincide al definir referencias','El corte pasa a «Por recibir en Bodega»'])+'<p>El encargado es rotativo. Por ahora se guarda uno fijo por labor en «Encargados por estación».</p>',
 'Los dos datos de texto de cada labor están como campos libres. Su significado queda por confirmar.'),
('Insumos.','Inventario, salidas por corte, entregas y remisiones por pagar.','Corte y producción · Insumos',
 [('Inventario','31 categorías y 1.423 referencias de INSUMOS CRAZY 2026 con precio, remisión y cantidad. Elige una categoría o busca.'),
  ('Registrar una salida','«Registrar salida»: cantidad, número de corte y a quién se entrega. El saldo se descuenta y la salida aparece en el resumen del corte.'),
  ('Salidas por corte','Las registradas en el demo y las 1.056 del kardex del Excel.'),
  ('Remisiones por pagar','213 remisiones de REMISIONES 2026 con estado y responsable. Solo consulta.')],
 '<div class="path">Ruta: Corte y producción → Insumos</div><h2>Qué decir</h2><p>“No hay ficha técnica por referencia. Cada salida se registra contra el corte que la usa.”</p><h2 style="margin-top:16px">Ten presente</h2>'+tile('Sin fotos','Las fotos del Excel no se cargaron')+tile('Cantidades en texto','«2 LB» o «1 PAQ» no se pueden descontar'),
 'El saldo parte de la cantidad del Excel y descuenta solo las salidas registradas en el demo.'),
('Bodega.','Recepción de producción, inventario, empaque y despacho.','Bodega',
 [('Cortes terminados','Elige «Corte 734 · F6445». Clasifica por talla en aptas, corrección y promoción. Marca el conteo y registra.'),
  ('Imperfectos y corrección','Las prendas en corrección quedan apartadas. Al regresar corregidas entran al inventario y liberan la cuenta del satélite.'),
  ('Inventario por color','La referencia recibida aparece con su color y tallas. Estantería, reservado y disponible.'),
  ('Por empacar y Despachados','Empaque por referencia separado por orden y cliente. Despachados se consulta por envío y destino.')],
 '<div class="path">Ruta: Mapa → Bodega</div><h2>Por definir con Bodega</h2>'+checks(['Empaque lona por lona, opcional','Inventario simplificado','Inventario en locales','Convertir o modificar una referencia terminada','Bultos que maneja Yazmín']),
 'Una referencia real recibida de producción aparece en inventario, pero Ventas aún no puede venderla: falta agregarla a su catálogo.'),
('Administración.','La visión general de Martha y contabilidad. Consulta todo y no registra movimientos.','Administración',
 [('Resumen general','Remisiones de locales, órdenes de pedido, cortes por estación, prendas disponibles, cuentas y remisiones por pagar.'),
  ('Costos','Costo por corte con confección e insumos, y por prenda. Muestra también lo que aún no tiene costo: tela, bordado, estampado y tintorería.'),
  ('Inventarios y cuentas','Prendas terminadas, producción en proceso e insumos. En Cuentas y remisiones: lo que se debe a satélites y proveedores.'),
  ('Permisos','La tabla dice qué registra, qué consulta y qué no ve cada área. Bodega no ve precios ni costos.')],
 '<div class="path">Ruta: Mapa → Administración</div><h2>Qué decir</h2><p>“Administración no digita nada. Todo lo que ve sale de lo que registran las otras áreas.”</p><h2 style="margin-top:14px">Por definir</h2>'+checks(['Qué costos se quieren ver por prenda','Si contabilidad registra pagos aquí','Si Producción debe ver tarifas y cuentas','Qué ve Martha que no vea contabilidad']),
 'Los permisos son reglas del demo con perfiles simulados. Usuarios con contraseña y jerarquías requieren servidor.'),
('Cierre.','Recoge respuestas y deja claro qué sigue.','Cierre',
 [('Repasa las preguntas por área','Están debajo del diagrama, en el demo y en el whiteboard: Ventas, Locales, Producción, Bodega y Administración.'),
  ('Usa el buzón del whiteboard','Quien ayude a levantar información agrega notas en «Buzón · propuestas y correcciones». Nada cambia en el software hasta revisarlo.'),
  ('Distingue lo hecho de lo siguiente','Funciona en el demo local con datos reales. Usuarios, varias estaciones y servidor son la etapa de implementación.'),
  ('Cuida los datos','Si usaste la práctica, termina con «Volver a mis datos».')],
 '<h2>Preguntas abiertas</h2>'+checks(['¿Qué datos lleva la orden para trazo y corte y quién la hace?','¿El aplique también se hace en terminación?','¿Cuál es el destino de las prendas en promoción?','¿De dónde salen los bultos y cómo se registran?','¿Se quiere calcular el costo del bordado por puntadas?','¿Qué son los dos datos de cada labor de terminación?']),
 'Frase de cierre: “Con sus respuestas ordenamos el diagrama y ampliamos el software sobre lo que ya funciona”.')]
N=len(S)+1
foot=lambda n:f'<footer><span>Crazy Kids · Guía del presentador · Noviembre 2026</span><span>{n:02} / {N:02}</span></footer>'
body=f'<section class="page cover"><div><img src="{logo}" width="45"><h1>Guía para<br>presentar.</h1><p class="lead">Recorrido por sección del demo con las integraciones de noviembre: qué abrir, qué decir y qué comprobar.</p><p>Mapa · Ventas y Locales · Producción · Bodega · Administración</p></div><div class="art"><img src="{full}"><p>Estaciones, terminación,<br>insumos y datos reales 2026.</p></div>{foot(1)}</section>'
for i,(t,sub,label,steps,vis,note) in enumerate(S,2):
 body+=f'<section class="page"><header><img src="{logo}"><strong>Crazy Kids</strong><span>{label}</span></header><h1>{t}</h1><p class="intro">{sub}</p><div class="cols"><div>'+''.join(f'<div class="step"><h2>{h}</h2><p>{x}</p></div>' for h,x in steps)+f'</div><div class="visual">{vis}</div></div><div class="notice">{note}</div>{foot(i)}</section>'
OUT.write_text(f'<!doctype html><html lang="es"><meta charset="utf-8"><title>Crazy Kids · Guía del presentador</title><style>{css}</style><body>{body}</body></html>',encoding='utf-8')
print('paginas',N)
