import sys,re,json,time,os
from playwright.sync_api import sync_playwright, expect
html,out,dry=sys.argv[1],sys.argv[2],len(sys.argv)>3
base='file://'+html+'#/demo/operations'
W,H=1440,900
CAP='''()=>{if(document.getElementById('film-caption'))return;
 const c=document.createElement('div');c.id='film-cursor';c.style.cssText='position:fixed;left:700px;top:400px;width:28px;height:34px;z-index:999999;pointer-events:none;transition:left .6s ease-out,top .6s ease-out;filter:drop-shadow(0 2px 3px #0004)';
 c.innerHTML='<svg viewBox="0 0 28 34"><path d="M3 2 L3 26 L10 20 L16 31 L21 28 L15 18 L25 17 Z" fill="#523af0" stroke="white" stroke-width="2"/></svg>';document.body.append(c);
 const k=document.createElement('div');k.id='film-caption';k.style.cssText='position:fixed;left:50%;bottom:22px;transform:translateX(-50%);width:min(1040px,92vw);z-index:999998;pointer-events:none;transition:opacity .25s;background:#17243af2;color:#fff;border-radius:16px;padding:14px 22px;font-family:Archivo,system-ui,sans-serif;box-shadow:0 12px 40px #0b12254d;display:grid;gap:4px';
 k.innerHTML='<small style="font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c9bdfc;font-weight:700"></small><strong style="font-size:22px;line-height:1.2"></strong><span style="font-size:16px;line-height:1.4;color:#e4e8f2"></span>';document.body.append(k);}'''
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    opts=dict(viewport={'width':W,'height':H},reduced_motion='reduce')
    if not dry: opts.update(record_video_dir=out,record_video_size={'width':W,'height':H})
    ctx=b.new_context(**opts)
    t0=time.time();p=ctx.new_page();errors=[];events=[];checks=[]
    p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.dismiss())
    wait=lambda ms:p.wait_for_timeout(60 if dry else ms)
    p.goto(base+'/envivo');p.wait_for_timeout(1500)
    p.add_style_tag(content='.work-breadcrumb{display:none!important}html{scroll-behavior:smooth!important}');p.evaluate(CAP)
    n=[0]
    def step(area,title,body,loc=None,action=None,hold=4200,top=False):
        if loc is not None:
            loc.first.evaluate("(e,[dry,top])=>{const r=e.getBoundingClientRect(),big=top||r.height>innerHeight*0.55;const y=big?scrollY+r.top-96:scrollY+r.top+r.height/2-(innerHeight-150)/2;window.scrollTo({top:Math.max(0,y),behavior:dry?'instant':'smooth'});}",[dry,top]);wait(900)
            r=loc.first.bounding_box()
        else: r=None
        x,y=(r['x']+min(r['width']/2,260),min(r['y']+min(r['height']/2,40),H-200)) if r else (W/2,H/2)
        events.append({'time':round(time.time()-t0,2),'area':area,'title':title,'body':body})
        p.evaluate(CAP)
        p.evaluate("([a,t,b,x,y])=>{const k=document.getElementById('film-caption');k.style.opacity=1;k.children[0].textContent=a;k.children[1].textContent=t;k.children[2].textContent=b;const c=document.getElementById('film-cursor');c.style.left=x+'px';c.style.top=y+'px';}",[area,title,body,x,y])
        wait(1600)
        if dry: p.screenshot(path=f'/home/claude/vshots/{len(events):02d}.jpg',type='jpeg',quality=70)
        if action: action()
        wait(hold);print(len(events),area,'·',title,flush=True)
    def ok(name,fn): fn();checks.append(name)
    btn=lambda name,exact=True:p.get_by_role('button',name=name,exact=exact)
    nav=lambda label:p.locator('.work-nav button',has_text=label).first
    typ=lambda loc,text:loc.press_sequentially(text,delay=0 if dry else 55)
    hide=lambda:p.evaluate("()=>{const k=document.getElementById('film-caption');if(k)k.style.opacity=0}")
    def guion(i,alt=False):
        hide();p.evaluate("location.hash='/demo/operations/envivo'");wait(800)
        li=p.locator('.live-steps>li').nth(i);li.locator('.live-actions button').nth(1 if alt else 0).click();wait(900)
    nextb=lambda:(hide(),p.locator('.live-banner button:has-text("Siguiente")').click())

    # ---------- Introducción ----------
    step('Demo en vivo · Ventas','Un pedido de principio a fin','Este video recorre el apartado de Ventas de COLOSO sin saltar pasos: precio, cliente, orden de pedido, revisión, empaque, despacho, local, surtido e indicadores.',p.locator('h1'),hold=5200)
    step('Demo en vivo · Ventas','El guion de la demo','Cada paso dice qué mostrar y qué decir, y entra con el usuario que corresponde. Se marca solo cuando queda registrado en COLOSO.',p.locator('.live-steps>li').first,hold=4800)
    step('Demo en vivo · Ventas','Preparar la demo','Respalda los datos de este navegador y carga datos limpios de demostración. «Volver a mis datos» los recupera al final.',btn(re.compile('Preparar demo en vivo'),False),lambda:btn(re.compile('Preparar demo en vivo'),False).click())
    ok('Demo preparada',lambda:expect(p.locator('.live-control')).to_contain_text('Demo en vivo activa'))
    step('Demo en vivo · Ventas','Avance de la demo','La barra muestra cuántos pasos van registrados. «Reiniciar demo» vuelve al inicio sin tocar los datos respaldados.',p.locator('.live-control'))

    # ---------- 1. Mapa ----------
    guion(0)
    step('Paso 1 de 12 · Mapa','Las cuatro áreas de COLOSO','Ventas y locales, Producción, Bodega y Administración alrededor de la información compartida. Lo que registra un área lo ven las demás.',p.locator('.map-diagram'),hold=5200)
    step('Paso 1 de 12 · Mapa','La etapa de la orden de pedido','Al tocar una etapa se ve qué hace y qué falta por definir. Hoy seguimos esta etapa hasta el despacho.',p.locator('.map-node',has_text='Orden de pedido'),lambda:p.locator('.map-node',has_text='Orden de pedido').first.click())
    step('Paso 1 de 12 · Mapa','Detalle de la etapa','Cliente guardado, lista de precios, referencias, colores, tallas y curva rápida, con copia para el cliente.',p.locator('.map-detail'))

    # ---------- 2. WhatsApp ----------
    guion(1);wait(600)
    step('Paso 2 de 12 · Canal comercial','El cliente escribe por WhatsApp','Conversación, catálogo mayorista y cotización. Esta parte es una simulación.',p.locator('main').first,hold=4800)
    step('Paso 2 de 12 · Canal comercial','Del WhatsApp a la orden de pedido','Hoy la asesora pasa el pedido a mano a la orden de pedido. Conectarlo es una de las preguntas para Ventas.',p.locator('main').first,lambda:p.mouse.wheel(0,500),hold=4200)

    # ---------- 3. Martha precio ----------
    guion(2)
    step('Paso 3 de 12 · Administración','Martha entra con su usuario','La franja morada recuerda el paso de la demo y lleva al siguiente. Martha ve artículos con costo y precio.',p.locator('.live-banner'),hold=4600)
    step('Paso 3 de 12 · Administración','Artículos sin precio','Las referencias de Bodega y del Excel de cortes llegan sin precio. Ningún local las puede vender hasta que se fije.',p.locator('.wk-toolbar select'),lambda:p.locator('.wk-toolbar select').select_option('Sin precio'))
    step('Paso 3 de 12 · Administración','Buscar la referencia','Martha busca X6311, la camiseta niño que vamos a vender.',p.locator('.wk-toolbar input').first,lambda:typ(p.locator('.wk-toolbar input').first,'X6311'))
    step('Paso 3 de 12 · Administración','Fijar el precio por mayor','El precio base por mayor lo da Martha. De ahí hacia arriba Ventas fija las demás listas.',btn('Fijar precio'),lambda:btn('Fijar precio').click())
    f=p.locator('form.production-panel label:has-text("Mayorista 1") input')
    step('Paso 3 de 12 · Administración','Precio de Mayorista 1','En el video usamos 25.000 como valor ilustrativo. En la reunión se escribe el que indique Martha.',f,lambda:typ(f,'25000'))
    step('Paso 3 de 12 · Administración','Guardar el artículo','Desde ahora la orden de pedido y los locales usan este precio. Los locales ven el precio de venta, nunca el costo.',btn('Guardar artículo'),lambda:(btn('Guardar artículo').click(),wait(400),p.locator('.wk-toolbar select').select_option('Con precio')))
    ok('Precio fijado',lambda:expect(p.locator('tbody tr',has_text='X6311')).to_contain_text('25.000'))
    step('Paso 3 de 12 · Administración','X6311 ya tiene precio','La referencia aparece entre los artículos con precio, lista para vender.',p.locator('tbody tr',has_text='X6311'))

    # ---------- 4. Cliente ----------
    nextb();wait(900)
    step('Paso 4 de 12 · Ventas','Adiela entra a Clientes','El cliente se crea una vez y se reutiliza en la orden de pedido y en la remisión del local.',p.locator('h1'))
    step('Paso 4 de 12 · Ventas','Crear cliente','Nombre comercial, razón social, NIT, teléfono, ciudad, dirección y lista de precios.',btn('Crear cliente'),lambda:btn('Crear cliente').click())
    ins=p.locator('form.production-panel input')
    step('Paso 4 de 12 · Ventas','Nombre comercial y razón social','El nombre comercial es el que ve Bodega. La razón social va en el documento. Datos de ejemplo.',ins.nth(0),lambda:(typ(ins.nth(0),'Boutique Arcoíris'),typ(ins.nth(1),'Arcoíris Moda Infantil SAS')))
    step('Paso 4 de 12 · Ventas','NIT, teléfono, ciudad y dirección','Estos datos llenan la orden de pedido automáticamente.',ins.nth(2),lambda:(typ(ins.nth(2),'900111222'),typ(ins.nth(3),'3001234567'),typ(ins.nth(4),'Montería'),typ(ins.nth(5),'Calle 30 # 4-12, local 3')))
    step('Paso 4 de 12 · Ventas','Lista de precios del cliente','Este cliente compra a precio Mayorista 1. Otro cliente puede tener Mayorista 2 o su propia lista.',p.locator('form.production-panel select'),lambda:p.locator('form.production-panel select').select_option('Mayorista 1'))
    step('Paso 4 de 12 · Ventas','Guardar el cliente','COLOSO no deja crear dos clientes con el mismo nombre o el mismo NIT.',btn('Guardar cliente'),lambda:btn('Guardar cliente').click())
    ok('Cliente creado',lambda:expect(p.locator('tbody tr',has_text='Boutique Arcoíris')).to_be_visible())
    step('Paso 4 de 12 · Ventas','Cliente guardado','Queda en la lista con su NIT, ciudad y lista de precios.',p.locator('tbody tr',has_text='Boutique Arcoíris'))

    # ---------- 5. Orden de pedido ----------
    nextb();wait(900)
    step('Paso 5 de 12 · Ventas','La orden de pedido','Conserva la estructura del talonario en papel: fecha, cliente, contacto, ciudad, dirección y prendas.',p.locator('.sales-doc-title'),hold=4400)
    cl=p.locator('label:has-text("Cliente *") input')
    step('Paso 5 de 12 · Ventas','Escribir el cliente guardado','Al escribir el nombre se llenan ciudad, dirección, NIT, teléfono y la lista de precios.',cl,lambda:(cl.fill(''),typ(cl,'Boutique Arcoíris')))
    ok('Cliente llena la orden',lambda:expect(p.locator('label:has-text("Ciudad") input')).to_have_value('Montería'))
    step('Paso 5 de 12 · Ventas','Lista de precios','La lista elegida decide el precio de cada prenda. Se puede cambiar si el cliente lo pide.',p.locator('label:has-text("Lista de precios") select'))
    step('Paso 5 de 12 · Ventas','El precio sale de la lista','X6311 toma 25.000, el precio Mayorista 1 que fijó Martha. Si una referencia no tiene precio, la orden lo avisa.',p.locator('.sales-unit-price').first)
    l1=p.locator('.sales-line').first
    step('Paso 5 de 12 · Ventas','Un color por línea','Se cambia «Por confirmar» por azul. Bodega empaca por color, así que cada color va en su propia línea.',l1.locator('.sales-line-foot input').first,lambda:(l1.locator('.sales-line-foot input').first.fill(''),typ(l1.locator('.sales-line-foot input').first,'Azul')))
    step('Paso 5 de 12 · Ventas','Disponibles por talla y color','Debajo de cada talla se ve cuántas hay en Bodega en ese color.',l1.locator('.sales-sizes'),hold=4400)
    cq=l1.locator('input[aria-label="X6311 curva rápida"]')
    step('Paso 5 de 12 · Ventas','Curva rápida del talonario','6-8=1xt 10-16=2xt: una por talla de la 6 a la 8 y dos de la 10 a la 16. Diez prendas.',cq,lambda:typ(cq,'6-8=1xt 10-16=2xt'))
    step('Paso 5 de 12 · Ventas','Las tallas se llenan solas','Cada casilla muestra la cantidad y se puede corregir a mano.',l1.locator('.sales-sizes'))
    step('Paso 5 de 12 · Ventas','La misma referencia en otro color','Se agrega una línea nueva para el rosa.',btn(re.compile('Agregar esta referencia en otro color'),False).first,lambda:btn(re.compile('Agregar esta referencia en otro color'),False).first.click())
    l2=p.locator('.sales-line').nth(1)
    step('Paso 5 de 12 · Ventas','Línea en rosa','Color rosa con la misma curva: otras diez prendas.',l2.locator('.sales-line-foot input').first,lambda:(typ(l2.locator('.sales-line-foot input').first,'Rosa'),typ(l2.locator('input[aria-label="X6311 curva rápida"]'),'6-8=1xt 10-16=2xt')))
    ob=p.locator('.sales-observations textarea')
    step('Paso 5 de 12 · Ventas','Observaciones del cliente','Lo que pida el cliente queda escrito en la orden y lo ve Bodega.',ob,lambda:typ(ob,'Empacar azul y rosa por separado.'))
    step('Paso 5 de 12 · Ventas','Total de la orden','20 prendas, 2 líneas, 500.000 pesos con el precio Mayorista 1.',p.locator('.sales-submit'))
    ok('Total 500.000',lambda:expect(p.locator('.sales-submit')).to_contain_text('500.000'))
    step('Paso 5 de 12 · Ventas','Copia para el cliente','La copia se imprime o se guarda en PDF para entregarla al cliente.',btn(re.compile('Ver copia del pedido'),False),lambda:btn(re.compile('Ver copia del pedido'),False).click())
    step('Paso 5 de 12 · Ventas','La copia de la orden','Cliente, ciudad, dirección, NIT, tallas, cantidades y valores, con espacio para firmas.',p.locator('.wk-document-preview .work-document'),hold=4800,top=True)
    step('Paso 5 de 12 · Ventas','Guardar para revisión','La orden pasa a revisión de Ventas. Todavía no reserva ni descuenta prendas.',btn(re.compile('Guardar para revisión'),False),lambda:btn(re.compile('Guardar para revisión'),False).click())
    ok('Orden guardada',lambda:expect(p.locator('tbody tr',has_text='Boutique Arcoíris')).to_contain_text('En revisión'))
    step('Paso 5 de 12 · Ventas','Mis pedidos','La orden aparece en revisión, junto a pedidos de ejemplo en otros estados: en empaque, incompleto, despachado y devuelto.',p.locator('tbody tr',has_text='Boutique Arcoíris'),hold=4600)

    # ---------- 6. Revisión ----------
    nextb();wait(900)
    step('Paso 6 de 12 · Ventas','Revisión de órdenes','Ventas revisa cada orden antes de pasarla a Bodega.',p.locator('h1'))
    row=p.locator('tr',has_text='Boutique Arcoíris')
    step('Paso 6 de 12 · Ventas','Abrir la orden nueva','Cada línea muestra referencia, color y tallas. La orden de Boutique Arcoíris está en revisión.',row,lambda:row.first.get_by_role('button',name='Revisar').click())
    step('Paso 6 de 12 · Ventas','Disponibilidad por color y destino','Ventas confirma que hay prendas en azul y en rosa para cada talla, y el destino del envío.',p.locator('main').first,lambda:p.mouse.wheel(0,350),hold=4800)
    step('Paso 6 de 12 · Ventas','Si algo no está bien','«Solicitar corrección» devuelve la orden a la asesora con el motivo. La orden queda en Devuelto.',btn('Solicitar corrección'),hold=4200)
    step('Paso 6 de 12 · Ventas','Enviar a Bodega','Reserva las 20 prendas para este cliente. Todavía no las descuenta: eso pasa al empacar.',btn('Enviar a Bodega'),lambda:btn('Enviar a Bodega').click())
    ok('Orden en empaque',lambda:expect(p.locator('main').first).to_contain_text('En empaque'))
    step('Paso 6 de 12 · Ventas','La orden está en empaque','Desde este momento aparece en la cola de Bodega.',p.locator('main .wk-status').first)

    # ---------- 7. Bodega ----------
    nextb();wait(1000)
    step('Paso 7 de 12 · Bodega','Paola abre el pedido','Ve cliente, destino, color y talla. Bodega no ve precios ni costos.',p.locator('.packing-recipient'),hold=4600)
    step('Paso 7 de 12 · Bodega','Los pasos del empaque','Prendas, destinatario, paquetes y salida. Cada uno se marca al completarse.',p.locator('.warehouse-guide'))
    step('Paso 7 de 12 · Bodega','Indicaciones del cliente','Las observaciones de la orden llegan a Bodega sin volver a escribirlas.',p.locator('.packing-customer-note'))
    plus=p.locator('button[aria-label="Sumar una talla 6"]')
    step('Paso 7 de 12 · Bodega','Empacar talla por talla','El botón + suma una prenda. Paola cuenta y registra: talla 6 en azul.',plus,lambda:plus.click())
    def comp():
        for _ in range(10):
            loc=p.locator('button.packing-complete:not([disabled])')
            if not loc.count():break
            loc.first.click();wait(350)
    step('Paso 7 de 12 · Bodega','Completar las tallas en azul','«Completar talla» registra todas las prendas de esa talla. Al empacar se descuentan de la estantería.',p.locator('.packing-size-list'),comp)
    step('Paso 7 de 12 · Bodega','Pasar al rosa','Cada color se empaca por separado.',p.locator('.packing-lines button').nth(1),lambda:p.locator('.packing-lines button').nth(1).click())
    step('Paso 7 de 12 · Bodega','Completar las tallas en rosa','Las 20 prendas del pedido quedan empacadas.',p.locator('.packing-size-list'),comp)
    ok('20 empacadas',lambda:expect(p.locator('.packing-total')).to_contain_text('20'))
    pn=p.locator('.packing-notes textarea')
    step('Paso 7 de 12 · Bodega','Organizar las lonas','La lona es el bulto del pedido. Paola anota cómo quedó armado.',pn,lambda:typ(pn,'Lona 1: azul. Lona 2: rosa. Rotuladas con el cliente.'))
    rep=btn(re.compile('Reportar faltante o novedad'),False)
    step('Paso 7 de 12 · Bodega','Si falta algo','Paola reporta la novedad y el pedido queda Incompleto para que Ventas lo vea. En este pedido no hace falta.',rep,hold=4400)
    step('Paso 7 de 12 · Bodega','Verificar destinatario y contenido','Antes de despachar, Paola confirma que el cliente y los paquetes son correctos.',p.locator('.packing-check input'),lambda:(p.locator('.packing-check input').check(),p.locator('.packing-packages input').fill('2')))
    step('Paso 7 de 12 · Bodega','Confirmar despacho','Dos paquetes. El pedido sale de Bodega sin un segundo descuento de inventario.',btn(re.compile('Confirmar despacho'),False),lambda:btn(re.compile('Confirmar despacho'),False).click())
    ok('Despachado',lambda:expect(p.locator('.dispatch-destination')).to_be_visible())
    step('Paso 7 de 12 · Bodega','Salida registrada','El pedido queda despachado con destino, paquetes y prendas. Ventas ya lo ve así.',p.locator('.dispatch-destination'))
    (hide(),nav('Despachados').click());wait(700)
    step('Paso 7 de 12 · Bodega','Pedidos despachados','Cada fila es un envío: cliente, ciudad, dirección, paquetes y prendas.',p.locator('tbody tr',has_text='Boutique Arcoíris'),lambda:p.locator('tbody tr',has_text='Boutique Arcoíris').get_by_role('button').click())
    step('Paso 7 de 12 · Bodega','Contenido del envío','Tallas enviadas por color y cómo se organizaron los paquetes.',p.locator('.dispatch-destination'),lambda:p.mouse.wheel(0,400),hold=4600)

    # ---------- 8. Adiela consulta ----------
    guion(7)
    step('Paso 8 de 12 · Ventas','Adiela consulta el pedido','Estado despachado, siguiente paso y prendas por talla, sin llamar a Bodega.',p.locator('.wk-handoff'),hold=4400)
    step('Paso 8 de 12 · Ventas','Prendas del pedido','Cada columna es una talla. Los números son prendas para Boutique Arcoíris.',p.locator('.sales-order-breakdown'))
    p.locator('details.wk-history summary').click();wait(300)
    step('Paso 8 de 12 · Ventas','Historial del pedido','Quién hizo qué y cuándo: Adiela lo envió, Ventas lo pasó a Bodega y Bodega lo cerró con 2 paquetes.',p.locator('details.wk-history'),hold=5500)

    # ---------- 9. Local ----------
    guion(8)
    step('Paso 9 de 12 · Locales','El local Gran San 2281','Cada local entra con su propio usuario y solo registra lo de su local.',p.locator('.work-person'),hold=3800)
    sel=p.locator('.production-panel select')
    step('Paso 9 de 12 · Locales','Lista, vendedor y cliente','La caja elige la lista de precios y quién atiende. El cliente guardado trae sus datos.',sel.first,lambda:(p.locator('.production-panel input').nth(0).fill(''),typ(p.locator('.production-panel input').nth(0),'Caja Gran San'),sel.nth(1).select_option('CL-1')))
    code=p.locator('.pos-entry input')
    step('Paso 9 de 12 · Locales','Remisión por código','Se escribe el código 23208 y la remisión carga la referencia F6248, el nombre, el precio de la lista y el inventario del local.',code,lambda:(typ(code,'23208'),code.press('Enter')))
    tc=p.locator('input[aria-label="Tallas de F6248"]')
    step('Paso 9 de 12 · Locales','Tallas con la curva','La misma curva del talonario calcula la cantidad: 10 prendas.',tc,lambda:typ(tc,'6-8=1xt 10-16=2xt'))
    step('Paso 9 de 12 · Locales','Vender sin existencias registradas','El local empieza en cero y la venta queda en negativo. Se permite mientras duran las pruebas.',p.locator('.pos-lines td.shortage').first,hold=4400)
    step('Paso 9 de 12 · Locales','Rebaja o porcentaje','Son opciones separadas: una u otra. Aquí, una rebaja de 10.000 pesos.',p.locator('.pos-total select'),lambda:(p.locator('.pos-total select').select_option('Rebaja en pesos'),typ(p.locator('.pos-total input'),'10000')))
    step('Paso 9 de 12 · Locales','Generar la remisión','Al aceptar se numera la remisión y se descuenta el inventario del local.',btn('Aceptar y generar remisión'),lambda:btn('Aceptar y generar remisión').click())
    ok('Tirilla',lambda:expect(p.locator('.tirilla').first).to_contain_text('2281-000001'))
    step('Paso 9 de 12 · Locales','La tirilla','Dice solo Crazy Kids, sin NIT ni IVA. Remisión interna: la factura legal sigue en World Office.',p.locator('.tirilla').first,hold=5200)
    (hide(),nav('Remisiones').click());wait(600)
    step('Paso 9 de 12 · Locales','Remisiones del local','Cada local ve solo sus remisiones, con fecha, cliente, lista y total.',p.locator('tbody tr').first)
    (hide(),nav('Inventario de locales').click());wait(600)
    step('Paso 9 de 12 · Locales','Inventario del local','F6248 quedó en -10: se vendió sin haber registrado la entrada. El local también ve el saldo de los otros dos.',p.locator('tbody tr',has_text='F6248'),hold=4800)

    # ---------- 10. Surtido ----------
    (hide(),nav('Surtido desde Bodega').click());wait(700)
    step('Paso 10 de 12 · Locales','Pedido de surtido','El local pide lo que le falta dentro de COLOSO, sin WhatsApp. La cantidad sugerida completa 2 por referencia.',p.locator('.production-panel').first,hold=4600,top=True)
    fq=p.locator('input[aria-label="Pedir F6248"]')
    step('Paso 10 de 12 · Locales','Ajustar cantidades y colores','La guía es 2 prendas por color y no es regla fija. F6248 pide 12 para reponer lo vendido.',fq,lambda:(fq.fill(''),typ(fq,'12'),typ(p.locator('input[aria-label="Colores de F6248"]'),'azul claro')))
    step('Paso 10 de 12 · Locales','Pedir surtido a Bodega','El pedido queda en estado «Pedido» y Bodega lo ve de inmediato.',btn('Pedir surtido a Bodega'),lambda:btn('Pedir surtido a Bodega').click())
    guion(9,alt=True)
    step('Paso 10 de 12 · Bodega','Paola ve el pedido del local','Referencias, colores y cantidades, sin precios.',p.locator('.production-panel').first,hold=4400,top=True)
    step('Paso 10 de 12 · Bodega','Despachar al local','Paola despacha lo que hay y puede imprimir el documento de entrega para que el local lo firme.',btn('Despachar al local'),lambda:btn('Despachar al local').click())
    step('Paso 10 de 12 · Bodega','Documento de entrega','Queda en Despachados con el botón para imprimir la entrega.',btn(re.compile('Imprimir entrega'),False))
    guion(9)
    step('Paso 10 de 12 · Locales','Recibir en el local','El local cuenta, firma el documento y registra la recepción. Las prendas entran a su inventario.',btn('Recibir en el local'),lambda:btn('Recibir en el local').click())
    (hide(),nav('Inventario de locales').click());wait(600)
    step('Paso 10 de 12 · Locales','Inventario actualizado','F6248 pasó de -10 a 2 con el surtido recibido.',p.locator('tbody tr',has_text='F6248'),hold=4600)

    # ---------- 11. Indicadores ----------
    guion(10)
    step('Paso 11 de 12 · Ventas','Indicadores de ventas','Pedidos en curso, despachados, remisiones de locales y tiempo de envío a despacho.',p.locator('.adm-tiles'),hold=5000)
    step('Paso 11 de 12 · Ventas','Ventas por referencia','Prendas en órdenes de pedido, ya despachadas y vendidas en locales, con su valor.',p.locator('section.production-panel',has_text='Ventas por referencia'),hold=4600)
    step('Paso 11 de 12 · Ventas','Ventas por local y por cliente','Remisiones de cada local y pedidos de cada cliente. Los pedidos de ejemplo son ilustrativos.',p.locator('section.production-panel',has_text='Ventas por local'),hold=4600)

    # ---------- Administración con login ----------
    hide();p.evaluate("location.hash='/demo/operations'");wait(500)
    if p.locator('button[aria-label="Cerrar sesión"]').count():p.locator('button[aria-label="Cerrar sesión"]').click();wait(600)
    step('Administración','Cada persona entra con su usuario','Ocho usuarios de demostración. Cada uno ve solo lo de su área. Clave de demostración: 1234.',p.locator('.work-login'),hold=4600)
    step('Administración','Entrar como Martha','Martha y contabilidad ven la información general de todas las áreas.',p.locator('.work-login [role=radio]',has_text='Martha'),lambda:(p.locator('.work-login [role=radio]',has_text='Martha').first.click(),typ(p.locator('.work-login-key input'),'1234'),p.locator('.work-login-key button').click()))
    (hide(),nav('Indicadores de ventas').click());wait(700)
    step('Administración','Los mismos indicadores','Administración ve los indicadores de ventas junto a costos, inventarios y cuentas.',p.locator('.adm-tiles'),hold=4400)

    # ---------- 12. Lo que viene ----------
    hide();p.evaluate("location.hash='/demo/operations/envivo'");wait(800)
    step('Demo en vivo · Ventas','Pasos registrados','Los pasos con verificación quedaron registrados en COLOSO.',p.locator('.live-control'),hold=4200)
    last=p.locator('.live-steps>li').last
    step('Paso 12 de 12 · Lo que viene','Propuestas del board','Lo que funciona, lo que está en construcción y lo que falta aclarar, con el color de su estado.',last.locator('.live-next ul'),hold=6000)
    step('Paso 12 de 12 · Lo que viene','Preguntas para Ventas','Lo que respondan define lo siguiente que se construye.',last.locator('.live-next ol'),hold=6500)
    step('Demo en vivo · Ventas','Volver a mis datos','Al terminar la reunión, este botón restaura los datos que había antes de la demo.',btn(re.compile('Volver a mis datos'),False),hold=4200)
    step('COLOSO · Crazy Kids','Fin del recorrido de Ventas','Demo local en este navegador, sin servidor. Los inventarios, clientes y pedidos de ejemplo son ilustrativos.',p.locator('h1'),hold=4500)
    end=round(time.time()-t0,2)
    if dry: ctx.close()
    else: v=p.video;ctx.close();v.save_as(out+'/ventas.webm')
    b.close()
    json.dump({'duration':end,'events':events,'checks':checks,'errors':errors},open(out+'/events.json','w'),ensure_ascii=False,indent=1)
    print('DONE',len(events),'pasos',end,'s',len(checks),'comprobaciones','errores',errors)
