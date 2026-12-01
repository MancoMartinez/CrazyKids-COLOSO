import sys,re,json,time,os
from playwright.sync_api import sync_playwright, expect
html,out,dry=sys.argv[1],sys.argv[2],len(sys.argv)>3
base='file://'+html+'#/demo'
W,H=1440,900
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    ctx=b.new_context(viewport={'width':W,'height':H},record_video_dir=out,record_video_size={'width':W,'height':H},reduced_motion='reduce')
    t0=time.time();p=ctx.new_page();errors=[];events=[];checks=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    wait=lambda ms:p.wait_for_timeout(40 if dry else ms)
    p.goto(base+'/operations/mapa');wait(800)
    p.add_style_tag(content='.operations-tour,.wk-practice,.work-breadcrumb{display:none!important}html{scroll-behavior:smooth!important}')
    p.evaluate('''()=>{
      const c=document.createElement('div');c.id='film-cursor';c.style.cssText='position:fixed;left:700px;top:400px;width:28px;height:34px;z-index:999999;pointer-events:none;transition:left .6s ease-out,top .6s ease-out;filter:drop-shadow(0 2px 3px #0004)';
      c.innerHTML='<svg viewBox="0 0 28 34"><path d="M3 2 L3 26 L10 20 L16 31 L21 28 L15 18 L25 17 Z" fill="#523af0" stroke="white" stroke-width="2"/></svg>';document.body.append(c);
      const k=document.createElement('div');k.id='film-caption';k.style.cssText='position:fixed;left:50%;bottom:26px;transform:translateX(-50%);width:min(980px,92vw);z-index:999998;pointer-events:none;background:#17243af2;color:#fff;border-radius:16px;padding:16px 22px;font-family:Archivo,system-ui,sans-serif;box-shadow:0 12px 40px #0b12254d;display:grid;gap:4px';
      k.innerHTML='<small style="font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c9bdfc;font-weight:700"></small><strong style="font-size:22px;line-height:1.2"></strong><span style="font-size:16px;line-height:1.4;color:#e4e8f2"></span>';document.body.append(k);}''')
    def step(area,title,body,loc=None,action=None,hold=4300):
        if loc is not None:
            loc.first.evaluate("(e,dry)=>e.scrollIntoView({behavior:dry?'instant':'smooth',block:'center'})",dry);wait(500)
            r=loc.first.bounding_box()
        else: r=None
        x,y=(r['x']+r['width']/2,min(r['y']+r['height']/2,H-190)) if r else (W/2,H/2)
        events.append({'time':round(time.time()-t0,2),'area':area,'title':title,'body':body})
        p.evaluate("([a,t,b,x,y])=>{const k=document.getElementById('film-caption');k.children[0].textContent=a;k.children[1].textContent=t;k.children[2].textContent=b;const c=document.getElementById('film-cursor');c.style.left=x+'px';c.style.top=y+'px';}",[area,title,body,x,y])
        wait(1500)
        if action: action()
        wait(hold);print(len(events),area,'·',title,flush=True)
    btn=lambda name,exact=True:p.get_by_role('button',name=name,exact=exact)
    nav=lambda label:p.get_by_role('navigation').get_by_role('button',name=label,exact=True)
    def node(name):
        tomap();p.locator('.map-node',has_text=name).first.click();wait(350)
    openapp=lambda:p.get_by_role('button',name=re.compile('Abrir en la app')).click()
    def tomap(): p.evaluate("location.hash='/demo/operations/mapa'");wait(700)
    def go(path): p.evaluate("h=>location.hash='/demo/operations/'+h",path);wait(600)
    def ok(name,fn): fn();checks.append(name)

    step('Mapa del proceso','Todo conectado','Ventas y locales, Producción, Bodega y Administración trabajan sobre la misma información.',p.locator('.map-diagram'))
    step('Mapa del proceso','Tocar una etapa','Cada etapa muestra qué hace, cuántos cortes tiene y lo que falta por definir.',p.locator('.map-node',has_text='Bordado').first,lambda:p.locator('.map-node',has_text='Bordado').first.click())
    node('WhatsApp y catálogo')
    step('Canal comercial','WhatsApp y catálogo','La conversación con el cliente y el catálogo mayorista están en el mismo demo.',p.locator('.map-detail'),openapp)
    step('Canal comercial','Volver al mapa','Desde el espacio comercial se regresa al mapa o a la operación interna.',p.get_by_role('link',name='Mapa del proceso'),lambda:p.get_by_role('link',name='Mapa del proceso').click())
    node('Orden de pedido');openapp();wait(500)
    step('Ventas','Orden de pedido','Cliente, referencias, colores, tallas y cantidades, como en el talonario.',p.locator('.sales-line'))
    curva=p.get_by_label(re.compile('curva rápida')).first
    step('Ventas','Curva rápida','Se escribe como en el talonario: 6-8=1xt 10-16=2xt. Una por talla de la 6 a la 8 y dos de la 10 a la 16.',curva,lambda:curva.press_sequentially('6-8=1xt 10-16=2xt',delay=0 if dry else 70))
    node('Artículos y precios');openapp();wait(500)
    step('Locales','Artículos y precios','La ficha del artículo: código, referencia, nombre, costo y un precio por lista. Detal, Mayorista 1, Mayorista 2 y clientes puntuales.',p.locator('.wk-table').first)
    nav('Inventario de locales').click();wait(400)
    def entrada():
        p.get_by_label('Cantidad',exact=True).fill('30');p.get_by_label('Nota').fill('Conteo inicial');btn(re.compile('Registrar entrada'),False).click()
    step('Locales','Inventario de los tres locales','Cada local empieza en cero. La entrada carga el conteo real. También hay salidas y traslados entre locales.',p.get_by_label('Cantidad',exact=True),entrada)
    nav('Nueva remisión').click();wait(400)
    def linea():
        p.get_by_label('Vendedor o cajero').fill('Martha');c=p.get_by_label('Código o referencia');c.fill('23208');c.press('Enter');wait(350);c.fill('S6015');c.press('Enter')
    step('Locales','Remisión por código','Se escribe el código y la remisión carga la referencia, el nombre, el precio de la lista y el inventario del local.',p.get_by_label('Código o referencia'),linea)
    def tallas():
        p.get_by_label('Tallas de F6248').press_sequentially('6-8=1xt 10-16=2xt',delay=0 if dry else 60);p.get_by_label('Cantidad de S6015').fill('8')
    step('Locales','Tallas y cantidades','La curva del talonario calcula la cantidad: 10 prendas. También se puede escribir la cantidad directa.',p.get_by_label('Tallas de F6248'),tallas)
    step('Locales','Rebajas y descuento','Rebaja en pesos o porcentaje, manuales, según quien maneja la venta. Sin IVA.',p.get_by_label('Descuento %'),lambda:p.get_by_label('Descuento %').fill('5'))
    step('Locales','Aceptar y generar','La remisión toma su número y descuenta el inventario del local.',btn('Aceptar y generar remisión'),lambda:btn('Aceptar y generar remisión').click())
    ok('Remisión generada',lambda:expect(p.locator('.tirilla').first).to_contain_text('2281-000001'))
    step('Locales','La tirilla','Cliente, número de remisión, prendas y totales. Lista para imprimir.',p.locator('.tirilla').first)
    node('Trazo y corte')
    step('Corte y producción','Control de cortes','Aquí están los 737 cortes de 2026, cargados de CORTES y SEGUIMIENTO tal como están en el Excel.',p.locator('.map-detail'),openapp)
    ok('Datos reales cargados',lambda:expect(p.get_by_text(re.compile('737 cargados de CORTES y SEGUIMIENTO 2026'))).to_be_visible())
    step('Corte y producción','Buscar y filtrar','Se busca por número, prenda, código o satélite. Los filtros muestran dónde está cada corte y qué procesos lleva.',p.get_by_placeholder('Número, prenda, código o satélite'),lambda:p.get_by_placeholder('Número, prenda, código o satélite').press_sequentially('F6445',delay=0 if dry else 110))
    step('Corte y producción','Abrir un corte','El corte 734 es una falda short bordada de 420 prendas. Está esperando bordado.',btn('Abrir corte').first,lambda:btn('Abrir corte').first.click())
    ok('Corte 734 abierto',lambda:expect(p.get_by_role('heading',name='Corte 734',exact=True)).to_be_visible())
    step('Corte y producción','Datos y ruta del corte','Fecha, tela, consumo y cortador vienen del Excel. La ruta define por cuáles estaciones pasa.',p.get_by_role('heading',name='Ruta del corte'))
    step('Estaciones','Bordado: en espera','Cada estación muestra desde cuándo espera el corte. Se asigna el encargado y se inicia.',p.get_by_label('Encargado'),lambda:(p.get_by_label('Encargado').fill('Yazmín'),btn(re.compile('Iniciar bordado'),False).click()))
    def log():
        p.get_by_label('Prendas hechas hoy').fill('420');p.get_by_label('N.º de puntadas').fill('4937');p.get_by_label('Tallas u observaciones').fill('Tallas 6 a 16');btn('Registrar avance').click()
    step('Estaciones','Reporte diario de bordado','Prendas, operario, puntadas y tallas, igual que la planilla de la bordadora. El bordado es un costo interno.',p.get_by_label('Prendas hechas hoy'),log)
    step('Estaciones','Entregar a la siguiente estación','Al entregar, el corte queda libre para asignarse a un satélite.',btn(re.compile('Entregar a la siguiente'),False),lambda:btn(re.compile('Entregar a la siguiente'),False).click())
    def assign():
        p.get_by_label('Responsable').select_option(label='FABIAN MORA');btn('Cargar saldo sin asignar').click();btn(re.compile('Asignar 420 prendas'),False).click()
    step('Satélite','Asignar al satélite','Se elige uno de los 32 satélites reales y se asignan las cantidades por talla.',p.get_by_label('Responsable'),assign)
    def route():
        btn('Cambiar ruta').click();p.get_by_label('Tintorería').first.select_option('no');btn('Guardar ruta').click()
    step('Ruta','¿Lleva tintorería?','Si el Excel no lo dice, queda «por definir» y el corte no avanza. Aquí se marca que no lleva.',btn('Cambiar ruta'),route)
    def track():
        p.get_by_text(re.compile('^Remisiones y cantidades')).click();p.get_by_label('Remisión de salida al satélite').fill('8640');p.get_by_label('Cantidad que devolvió el satélite').fill('418');p.get_by_label('Remisión de entrada',exact=True).fill('19702');btn('Guardar seguimiento').click()
    step('Satélite','Remisiones y faltantes','Remisión de salida, cantidad devuelta y remisión de entrada. El faltante se calcula solo.',p.get_by_text(re.compile('^Remisiones y cantidades')),track)
    step('Satélite','Completar satélite','Sin tintorería, el corte pasa directo a terminación.',btn(re.compile('Completar Satélite'),False),lambda:btn(re.compile('Completar Satélite'),False).click())
    def receive():
        p.get_by_label('Prendas recibidas').fill('418');p.get_by_label('Dónde quedan mientras esperan').fill('Bodega 2');btn('Registrar recepción').click()
    step('Terminación','1. Recepción','Se registra lo recibido y dónde espera. Puede quedar en otra bodega, fuera del piso.',p.get_by_label('Prendas recibidas'),receive)
    nav('Terminación').click();wait(500)
    step('Terminación','La cola de terminación','Por recibir, en espera fuera del piso, en piso y listas. El corte 734 espera turno.',p.locator('.warehouse-legend'))
    step('Terminación','2. Pasar al piso','Cuando hay turno, las prendas pasan al piso de terminación.',btn(re.compile('Pasar al piso'),False),lambda:btn(re.compile('Pasar al piso'),False).first.click())
    def tasks():
        for t in ['Tache','Presilla','Botón interno','Tiquete','Embolsado','Conteo']:
            p.get_by_label(f'Encargado de {t}').first.fill('Ana');p.locator(f'tr:has(input[aria-label="Encargado de {t}"])').first.get_by_role('button',name='Marcar hecho').click();wait(450)
    step('Terminación','Siete labores sin orden fijo','Tache, presilla, termofijado, botón interno, tiquete, embolsado y conteo. Cada una con su encargado.',p.locator('.finishing-tasks').first,tasks,3000)
    step('Terminación','3. Pasa a Bodega','Con las labores hechas se definen las referencias finales.',btn(re.compile('Definir referencias finales'),False).first,lambda:btn(re.compile('Definir referencias finales'),False).first.click())
    go('admin/cuts/26-734')
    def refs():
        btn(re.compile('Cargar todo en una sola referencia'),False).click();p.get_by_label('Color').fill('Azul');p.get_by_label('Acabado / adorno').fill('Bordado');p.get_by_label('Tarifa por prenda · COP').fill('3600')
    step('Terminación','Referencia, color y tarifa','El código final F6445 ya viene del corte. Se indica color, acabado y la tarifa del satélite.',btn(re.compile('Cargar todo en una sola referencia'),False),refs)
    step('Terminación','Confirmar terminación','Las prendas quedan listas para que Bodega las reciba.',btn('Confirmar terminación'),lambda:btn('Confirmar terminación').click())
    ok('Referencia final definida',lambda:expect(p.get_by_text('F6445 · Azul · Bordado',exact=True)).to_be_visible())
    step('Resumen','Resumen del corte','Estación por estación: estado, encargado, fechas, remisiones e insumos entregados.',p.get_by_role('heading',name='Resumen del corte'))
    nav('Estaciones').click();wait(500)
    step('Estaciones','Qué hay en cada estación','El tablero cuenta los cortes por estación. La mayoría aparece en Satélite porque el Excel no trae su estado.',p.locator('.station-tabs'))
    step('Estaciones','Encontrar una prenda','En Estampado se ve qué cortes lo llevan, dónde están ahora y por qué no han llegado.',btn(re.compile('^Estampado'),False),lambda:btn(re.compile('^Estampado'),False).click())
    nav('Satélites').click();wait(400);p.get_by_label('Proveedor').select_option(label='FABIAN MORA')
    step('Satélites','Tarifas y trabajos del satélite','Tarifas por tipo de prenda cargadas del Excel y la lista de cortes a su cargo.',p.get_by_role('heading',name='FABIAN MORA').first)
    nav('Insumos').click();wait(400)
    step('Insumos','Inventario de insumos','31 categorías y 1.423 referencias con precio, remisión y cantidad. No hay ficha técnica por referencia.',p.locator('.reference-tabs'))
    def supply():
        p.get_by_label('Categoría').select_option(index=5);btn('Registrar salida').first.click();p.get_by_label('Cantidad',exact=True).fill('300');p.get_by_label('Corte o destino').fill('734');p.get_by_label('Entregado a').fill('Fabián Mora')
    step('Insumos','Salida por corte','La salida se registra contra el número de corte y descuenta el saldo.',p.get_by_label('Categoría'),supply)
    step('Insumos','Registrar la salida','El insumo queda enlazado al corte 734 y aparece en su resumen.',p.locator('form.production-panel').get_by_role('button',name='Registrar salida'),lambda:p.locator('form.production-panel').get_by_role('button',name='Registrar salida').click())
    step('Insumos','Remisiones por pagar','Consulta de las 213 remisiones de proveedores con su estado y responsable.',btn(re.compile('^Remisiones por pagar'),False),lambda:btn(re.compile('^Remisiones por pagar'),False).click())
    node('Cortes terminados')
    step('Bodega','Cortes terminados','Bodega recibe lo que terminación entregó.',p.locator('.map-detail'),openapp)
    def rec():
        btn(re.compile('Corte 734 · F6445'),False).click();btn('Cargar todas como aptas').click();p.get_by_label('Aptas talla 6',exact=True).fill('48');p.get_by_label('Corrección talla 6',exact=True).fill('2');p.get_by_label('Conté y revisé estas prendas').check()
    step('Bodega','Contar y clasificar','Aptas, corrección y promoción por talla. Solo las aptas entran al inventario.',btn(re.compile('Corte 734 · F6445'),False),rec)
    step('Bodega','Registrar la recepción','Dos prendas van a corrección. La cuenta del satélite espera a que regresen corregidas.',btn('Registrar recepción'),lambda:btn('Registrar recepción').click())
    nav('Inventario por color').click();wait(400)
    step('Bodega','Inventario','La referencia F6445 ya aparece en el inventario, por color y talla.',p.get_by_text('F6445 · recibida de producción'))
    ok('Inventario con referencia real',lambda:expect(p.get_by_text('F6445 · recibida de producción')).to_be_visible())
    node('Resumen general');openapp();wait(500)
    step('Administración','Visión general','Martha y contabilidad ven órdenes, remisiones, cortes por estación, inventario y cuentas. Solo consultan.',p.locator('.adm-tiles').first)
    nav('Costos').click();wait(400)
    step('Administración','Costos por corte','Confección e insumos del corte 734, con el costo por prenda. Se arma con lo que registraron las demás áreas.',p.get_by_role('heading',name='Costo por corte'))
    ok('Costo del corte 734 en Administración',lambda:expect(p.get_by_text('Corte 734').first).to_be_visible())
    nav('Permisos').click();wait(400)
    step('Administración','Quién ve qué','Cada área registra lo suyo. Bodega no ve precios ni costos.',p.locator('.wk-table').first)
    tomap()
    step('Mapa del proceso','Preguntas por área','Debajo del diagrama están las preguntas que definen lo que sigue. Demo local: los datos viven en este navegador.',p.get_by_role('heading',name=re.compile('Preguntas por área')),None,5000)
    end=round(time.time()-t0,2);v=p.video;ctx.close();v.save_as(out+'/recorrido.webm');b.close()
    json.dump({'duration':end,'events':events,'checks':checks,'errors':errors},open(out+'/events.json','w'),ensure_ascii=False,indent=1)
    print('DONE',len(events),'pasos',end,'s',len(checks),'comprobaciones','errores',errors)
