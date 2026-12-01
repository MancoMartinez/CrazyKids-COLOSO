"""Generate the two editable HTML masters used for print PDFs."""
import json
from pathlib import Path
R=Path(__file__).resolve().parents[2];O=R/'output/entrega';O.mkdir(exist_ok=True)
def uri(p):return p.resolve().as_uri()
logo=uri(R/'src/assets/ck-icon.png');full=uri(R/'src/assets/ck-logo.png')
font=uri(R/'node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2')
css=f"""
@font-face{{font-family:Archivo;src:url('{font}') format('woff2');font-weight:100 900}}
@page{{size:A4 landscape;margin:0}}
*{{box-sizing:border-box}}body{{margin:0;color:#17243a;font-family:Archivo,sans-serif;font-size:15px;line-height:1.5}}
.page{{width:297mm;height:210mm;padding:35px 49px 46px;position:relative;overflow:hidden;break-after:page;background:#f8f9fc}}
.page:last-child{{break-after:auto}}header{{display:flex;align-items:center;gap:10px;border-bottom:1px solid #dce1eb;padding-bottom:14px;font-size:13px}}
header img{{width:24px;height:29px;object-fit:contain}}header strong{{font-weight:650}}header span{{margin-left:auto;color:#56667b}}
h1{{font-size:32px;line-height:1.12;letter-spacing:-.03em;margin:24px 0 10px;font-weight:650}}.intro{{font-size:16px;color:#53647b;max-width:850px;margin:0 0 21px}}
footer{{position:absolute;left:49px;right:49px;bottom:22px;display:flex;justify-content:space-between;font-size:11px;color:#53647b;border-top:1px solid #dce1eb;padding-top:12px}}
.cols{{display:grid;grid-template-columns:1.13fr 1fr;gap:40px;align-items:start}}.steps{{margin:0;padding:0;list-style:none;counter-reset:steps}}
.step{{padding:10px 0 12px;border-top:1px solid #dce1eb}}.step:first-child{{padding-top:0;border:0}}h2{{font-size:17px;font-weight:650;letter-spacing:-.02em;margin:0 0 7px}}.step p{{margin:0;font-size:13px;line-height:1.45;color:#43536b}}
.visual{{background:#ebe7f8;border-radius:20px;padding:23px;color:#2d2250;min-height:320px}}.visual h2{{font-size:23px;margin-bottom:20px}}.visual p{{font-size:14px;color:#514568}}.caption{{font-size:12px;color:#59687e;margin-top:12px}}
.notice{{position:absolute;bottom:65px;left:49px;right:49px;background:#edf3f1;color:#225b4d;border-radius:8px;padding:12px 17px;font-size:13px;line-height:1.4}}
.tile{{background:white;border:1px solid #d9d1ec;padding:12px 15px;margin:8px 0;border-radius:9px}}.tile b{{display:block;font-size:17px;color:#392574}}.tile small{{font-size:13px;color:#53647b}}
.row{{display:flex;gap:12px;align-items:center}}.row>*{{flex:1}}.flow{{display:flex;flex-direction:column;gap:6px}}.flow .tile{{margin:0}}.arrow{{text-align:center;color:#6b54ae;font-size:18px}}.good{{background:#e0f0e7;color:#205e40}}.warn{{background:#ffedcc;color:#754611}}.rose{{background:#fae4f3;color:#7b3266}}.state{{padding:5px 10px;border-radius:5px;font-size:12px;display:inline-block;font-weight:600}}
table{{border-collapse:collapse;width:100%;background:white;font-size:14px;border-radius:7px;overflow:hidden}}th,td{{padding:12px 10px;text-align:left;border-bottom:1px solid #e0d9ee}}th{{background:#ddd3f5;color:#392574}}td:first-child{{font-weight:600}}tr:last-child td{{border:0}}
.formlabel{{font-size:12px;color:#66567e;margin:12px 0 5px}}.field{{background:#fff;border:1px solid #cec4e2;border-radius:7px;padding:10px;color:#423057}}.button{{background:#523af0;color:#fff;border-radius:7px;padding:11px 17px;text-align:center;font-size:13px;font-weight:600;margin-top:17px}}
.cover{{display:grid;grid-template-columns:1.4fr 1fr;background:#f5f6fb;padding-top:60px}}.cover h1{{font-size:65px;line-height:1.03;margin:72px 0 25px;max-width:620px}}.cover .lead{{font-size:20px;max-width:510px;line-height:1.6;color:#53647b}}.cover .art{{background:#ebe5ff;border-radius:120px 120px 24px 24px;display:flex;flex-direction:column;align-items:center;justify-content:center;margin:25px 0 100px;padding:28px}}.cover .art img{{width:167px;height:257px;object-fit:contain}}.cover .art p{{color:#493876;font-size:15px;text-align:center;max-width:240px}}.index{{display:grid;grid-template-columns:1fr 1fr;gap:20px 38px}}.index a{{color:#38236f;text-decoration:none;display:flex;border-bottom:1px solid #d6ceea;padding:18px 0;justify-content:space-between;font-size:18px}}.index small{{font-size:13px;color:#53647b}}.map{{display:flex;align-items:center;gap:12px;margin:34px 0}}.map .tile{{flex:1;min-height:110px;background:white}}.map .arrow{{flex:0}}.quote{{font-size:20px;line-height:1.55;color:#3d2a67;margin:20px 0}}.screen{{width:100%;border:1px solid #dce1eb;border-radius:10px}}.timeline{{display:flex;gap:14px;margin-top:30px}}.timeline>div{{flex:1;border-top:3px solid #c2b2ed;padding-top:12px;font-size:14px}}.timeline b{{display:block;font-size:20px;color:#523af0}}.check{{display:flex;gap:12px;padding:14px 0;border-bottom:1px solid #ded9eb}}.check i{{width:18px;height:18px;border:1px solid #85749e;flex:none;margin-top:4px;border-radius:3px}}
"""
def header(label):return f'<header><img src="{logo}"><strong>Crazy Kids</strong><span>{label}</span></header>'
def footer(n,total,label='Manual de usuario'):return f'<footer><span>Crazy Kids · {label} · Noviembre 2026</span><span>{n:02} / {total:02}</span></footer>'
def tile(t,b):return f'<div class="tile"><b>{t}</b><small>{b}</small></div>'
def checks(items):return ''.join(f'<div class="check"><i></i><span>{s}</span></div>' for s in items)
def table(head,rows):return '<table><tr>'+''.join(f'<th>{v}</th>' for v in head)+'</tr>'+''.join('<tr>'+''.join(f'<td>{v}</td>' for v in row)+'</tr>' for row in rows)+'</table>'
def wrap(body,title):return f'<!doctype html><html lang="es"><meta charset="utf-8"><title>{title}</title><style>{css}</style><body>{body}</body></html>'
pages=json.loads((R/'scripts/delivery/manual-content.json').read_text())
visuals={
2:('<h2>Una línea por color</h2>'+table(['Referencia','Color','Talla','Cant.'],[['Prenda A','Azul','4','2'],['Prenda A','Rosa','4','1']])+'<p>Ejemplo ilustrativo: misma referencia, dos colores. Las cantidades se registran por separado.</p><div class="button">Guardar para revisión</div>'),
3:'<h2>Antes de enviar</h2>'+checks(['Cliente y destino completos','Referencia, color y talla correctos','Cantidad disponible confirmada'])+'<div class="button">Enviar a Bodega</div><p>La reserva compromete el saldo. El descuento físico ocurre durante el empaque.</p>',
4:'<h2>El recorrido de un corte</h2><div class="flow">'+tile('Trazo → Corte → Cortado','Preparación y confirmación del corte')+'<div class="arrow">↓</div>'+tile('Satélite → Tintorería → Fábrica','Responsables y etapas de la asignación')+'<div class="arrow">↓</div>'+tile('Terminación','Referencias, colores y acabados finales')+'</div>',
5:'<h2>Tres momentos distintos</h2>'+tile('Producción terminada','Referencias definidas para recibir')+tile('Recepción completa','Prendas revisadas y correcciones resueltas')+tile('Cuenta preparada','Documento pendiente de firma y pago'),
6:'<h2>Clasificar antes de ingresar</h2>'+table(['Condición','Destino'],[['<span class="state good">Aptas</span>','Inventario disponible'],['<span class="state warn">Corrección</span>','Pendiente de arreglo'],['<span class="state rose">Promoción</span>','Saldo separado']])+'<p>Por talla: aptas + corrección + promoción deben coincidir con las cantidades esperadas.</p><div class="button">Registrar recepción</div>',
7:'<h2>El destino siempre visible</h2>'+tile('Cliente / orden de pedido','Ciudad y dirección de entrega')+table(['Color / talla','Solicitadas','Empacadas'],[['Azul / 4','2','1 de 2'],['Rosa / 4','1','0 de 1']])+'<p>Ejemplo ilustrativo. Cada registro corresponde a un cliente, un color y una talla.</p><div class="button">Completar talla</div>',
8:'<h2>Qué significa cada saldo</h2>'+tile('Estantería','Prendas que aún no se han empacado')+tile('Reservado','Comprometidas con pedidos autorizados')+tile('Disponible','Estantería menos reserva')+'<p>Consulta siempre la misma referencia, el mismo color y la misma talla.</p>'
}
body=f'<section class="page cover"><div><img src="{logo}" width="45"><h1>Manual<br>de usuario.</h1><p class="lead">El trabajo de cada área, explicado paso a paso.</p><p>Ventas · Corte y producción · Bodega</p></div><div class="art"><img src="{full}"><p>Pedidos, prendas y personas.<br>Un recorrido compartido.</p></div>{footer(1,10)}</section>'
body+=f'<section class="page">{header("Primeros pasos")}<h1>Bienvenido a Crazy Kids.</h1><p class="intro">Esta guía explica cómo usar las funciones actuales del software. Busca tu área, sigue el orden de las tareas y revisa los datos antes de confirmar cada movimiento.</p><div class="map">{tile("Ventas","Registra y libera órdenes")}<div class="arrow">→</div>{tile("Inventario","Referencia, color y talla")}<div class="arrow">→</div>{tile("Bodega","Recibe, empaca y despacha")}</div><div class="cols"><div><h2>La producción abastece el inventario</h2><p>Un corte puede dar lugar a distintas referencias. Las prendas ingresan al inventario vendible cuando Bodega las recibe y clasifica como aptas.</p></div><div><h2>Antes de comenzar</h2><p>Selecciona tu área en «Áreas de trabajo». Usa el menú para abrir una tarea. El panel «Siguiente paso» indica qué falta y quién continúa.</p></div></div><div class="notice">Las confirmaciones deben corresponder a lo que ocurrió físicamente: contar, recibir, empacar o despachar.</div>{footer(2,10)}</section>'
for p in pages:
 n=p['n'];title=p['title']
 if n==1:
  content='<div class="index">'+''.join(f'<a href="#p{target}"><span>{label}<br><small>{desc}</small></span><b>{nums}</b></a>' for target,label,desc,nums in [(4,'Ventas','Crear, revisar y consultar órdenes','04–05'),(6,'Corte y producción','Cortes, asignaciones y proveedores','06–07'),(8,'Bodega','Recepción, corrección y empaque','08–09'),(10,'Consulta rápida','Estados y acciones bloqueadas','10')])+'</div><p class="quote">Cada área conserva su tarea. La información acompaña el proceso.</p>'
 elif n==8:
  content='<div class="index">'+''.join(f'<div class="step"><h2>{h}</h2><p>{t}</p></div>' for h,t in p['steps'])+'</div>'
 else:
  left='<ol class="steps">'+''.join(f'<li class="step"><h2>{title}</h2><p>{txt}</p></li>' for title,txt in p['steps'])+'</ol>'
  content='<div class="cols">'+left+'<div><div class="visual">'+visuals[n]+'</div><p class="caption">Esquema de uso · sin datos de clientes o proveedores.</p></div></div>'
 body+=f'<section class="page" id="p{n+2}">{header("Manual de usuario")}<h1>{title}</h1><p class="intro">{p["sub"]}</p>{content}<div class="notice">{p.get("note","")}</div>{footer(n+2,10)}</section>'
(O/'Manual-usuario.html').write_text(wrap(body,'Crazy Kids · Manual de usuario'))
# Presenter guide, separate audience: concrete actions, exact quantities, timing.
body=f'<section class="page cover"><div><img src="{logo}" width="45"><h1>Guía para<br>presentar.</h1><p class="lead">Un recorrido de 15 minutos por la base del software de Crazy Kids.</p><p>Video de apertura · Demo en vivo · Cierre</p></div><div class="art"><img src="{full}"><p>Qué mostrar.<br>Qué explicar.<br>Qué comprobar.</p></div>{footer(1,6,"Guía del presentador")}</section>'
sections=[
('Prepara la reunión.','Antes de compartir pantalla.',[
('Abre con el video','Reproduce «Crazy-Kids-Presentacion.mp4». Dura 30 segundos. Ajusta el volumen antes de que comience la reunión.'),
('Deja la demo lista','Comprueba que abre la dirección local del demo. Usa «Iniciar práctica con respaldo»; si ya ensayaste, «Reiniciar solo práctica».'),
('Explica el alcance','“Hoy presentamos la base del software y su recorrido navegable. La puesta en web y el uso compartido son la siguiente etapa.”'),
('Avanza con intención','«Siguiente paso» cambia de pantalla, pero no ejecuta las tareas. Completa cada acción antes de continuar.')],
'<h2>Orden de la exposición</h2>'+tile('1 minuto · apertura','Video y alcance de la entrega')+tile('3 minutos · ventas','Orden y reserva')+tile('6 minutos · producción','Corte, recepción y corrección')+tile('4 minutos · Bodega','Empaque, despacho y cierre'),
'Ten el video y los PDF descargados. Si la demo no abre, usa la guía visual mientras restableces el servidor local.'),
('Del pedido al corte.','Pasos 1 a 5 del recorrido.',[
('Ventas: la misma prenda, dos colores','Guarda el borrador de Local Arcoíris: X6311, 2 azules y 1 rosa en cada talla de la 2 a la 16. Total: 24 prendas. Muestra la copia del pedido.'),
('Revisión y envío','Revisa el destino y envía a Bodega. Explica: “La orden reserva las prendas; todavía no las descuenta de estantería”.'),
('Corte y producción','En el corte 29, aprueba trazo, confirma corte y asigna el saldo. En el corte 28, confirma terminación de 150 prendas en dos referencias.'),
('Maquila externa','Muestra el trabajo contratado fuera de CK. Explica que su proveedor y asignaciones se distinguen de los satélites habituales.')],
'<h2>Corte 28 · 150 prendas</h2>'+table(['Referencia','Talla','Cantidad'],[['J2530','4','50'],['J2530','6','50'],['J20901','8','50']])+'<p class="quote">“Un corte puede convertirse en varias referencias según sus acabados.”</p>',
'El pedido X6311 y el corte 28 son casos separados. Se relacionan mediante el concepto de inventario, no como una misma orden.'),
('Un pendiente que sí se ve.','Pasos 6 a 9: recepción, corrección y cuenta.',[
('Recibe y clasifica','J2530 talla 4: 48 aptas y 2 en corrección. Talla 6: 50 aptas. J20901 talla 8: 50 aptas. Confirma la recepción.'),
('Muestra por qué se bloquea','Abre la asignación del corte 28 en Gonzalo Rodríguez. La cuenta no se puede preparar mientras falten las dos correcciones.'),
('Recibe las dos corregidas','En Imperfectos / corrección, registra el regreso de ambas prendas. El inventario apto de la asignación llega a 150.'),
('Prepara la cuenta','Completa una identificación de ejemplo y prepara la cuenta de $560.000. Explica que firma y pago todavía están pendientes.')],
'<h2>La cuenta del ejemplo</h2>'+tile('148 aptas','Ingresan al inventario en la recepción')+tile('2 en corrección','Separadas hasta que regresen corregidas')+tile('150 aptas al completar','Se resuelve el bloqueo de la cuenta'),
'No confundas producción terminada, recepción completa y cuenta preparada. Son tres hitos diferentes.'),
('Empacar para la persona correcta.','Pasos 10 y 11: vuelve al pedido de Local Arcoíris.',[
('Selecciona X6311','En Por empacar, localiza la orden del cliente. Muestra que hay una fila para azul y otra para rosa.'),
('Registra una talla','Cuenta y registra una unidad. Explica el contador “empacadas de solicitadas”. Completa las tallas de ambos colores.'),
('Verifica y despacha','Abre el pedido completo. Comprueba destino, contenido y paquetes. Resuelve cualquier novedad y confirma despacho.'),
('Consulta el envío','En Despachados, abre la orden y muestra cliente, ciudad, dirección y contenido. La salida no descuenta el inventario por segunda vez.')],
'<h2>Antes de confirmar</h2>'+checks(['24 prendas completas','Colores y tallas correctos','Destinatario y contenido verificados','Paquetes registrados','Sin novedad pendiente']),
'Si no hay tiempo de completar todas las tallas, muestra un despacho ya terminado y aclara que es otro ejemplo.'),
('Cierra con una validación concreta.','Recoge ajustes de las personas que usarán el sistema.',[
('Pregunta por cada puesto','“¿Qué dato falta para que puedas hacer tu tarea sin consultar otra hoja?” Escucha a Ventas, Producción y Bodega.'),
('Entrega el material adecuado','Comparte el manual de usuario. Conserva esta guía para conducir la reunión; contiene datos del ensayo.'),
('Distingue lo entregado de lo siguiente','La base, los flujos y la demo están disponibles. La puesta en web, cuentas de acceso y datos compartidos requieren la etapa de implementación.'),
('Termina sin perder tus datos','Usa «Volver a mis datos» al finalizar el ensayo. El respaldo está en el mismo navegador; no borres su almacenamiento.')],
'<h2>Última revisión</h2>'+checks(['Video y audio comprobados','Demo abierta y práctica preparada','Manual de usuario disponible','Alcance de la entrega explicado','Ajustes del equipo anotados']),
'Frase de cierre: “Esta es la base sobre la que vamos a ajustar el trabajo real de Crazy Kids con cada área”.')
]
for i,(title,sub,steps,v,note) in enumerate(sections,2):
 body+=f'<section class="page">{header("Guía del presentador")}<h1>{title}</h1><p class="intro">{sub}</p><div class="cols"><div class="steps">'+''.join(f'<div class="step"><h2>{h}</h2><p>{t}</p></div>' for h,t in steps)+f'</div><div class="visual">{v}</div></div><div class="notice">{note}</div>{footer(i,6,"Guía del presentador")}</section>'
(O/'Guia-presentador.html').write_text(wrap(body,'Crazy Kids · Guía del presentador'))
print('HTML masters ready')
