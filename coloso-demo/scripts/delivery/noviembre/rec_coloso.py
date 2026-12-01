
import sys,re,json,time,os
from playwright.sync_api import sync_playwright, expect
html,out,dry=sys.argv[1],sys.argv[2],len(sys.argv)>3
base='file://'+html+'#/demo/operations'
W,H=1440,900
PDF='/home/claude/vid/Pedido-NAVANA.pdf'
CAP='''()=>{if(document.getElementById('film-caption'))return;
 const c=document.createElement('div');c.id='film-cursor';c.style.cssText='position:fixed;left:700px;top:400px;width:28px;height:34px;z-index:999999;pointer-events:none;transition:left .6s ease-out,top .6s ease-out;filter:drop-shadow(0 2px 3px #0004)';
 c.innerHTML='<svg viewBox="0 0 28 34"><path d="M3 2 L3 26 L10 20 L16 31 L21 28 L15 18 L25 17 Z" fill="#523af0" stroke="white" stroke-width="2"/></svg>';document.body.append(c);
 const k=document.createElement('div');k.id='film-caption';k.style.cssText='position:fixed;left:50%;bottom:22px;transform:translateX(-50%);width:min(1040px,92vw);z-index:999998;pointer-events:none;transition:opacity .25s;background:#17243af2;color:#fff;border-radius:16px;padding:14px 22px;font-family:Archivo,system-ui,sans-serif;box-shadow:0 12px 40px #0b12254d;display:grid;gap:4px';
 k.innerHTML='<small style="font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#c9bdfc;font-weight:700"></small><strong style="font-size:22px;line-height:1.2"></strong><span style="font-size:16px;line-height:1.4;color:#e4e8f2"></span>';document.body.append(k);}'''

os.makedirs('/home/claude/vshots',exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    opts=dict(viewport={'width':W,'height':H},reduced_motion='reduce')
    if not dry: opts.update(record_video_dir=out,record_video_size={'width':W,'height':H})
    ctx=b.new_context(**opts)
    t0=time.time();p=ctx.new_page();errors=[];events=[];checks=[]
    p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.dismiss())
    wait=lambda ms:p.wait_for_timeout(60 if dry else ms)
    p.goto(base);p.wait_for_timeout(1500)
    STYLE='.work-breadcrumb{display:none!important}html{scroll-behavior:smooth!important}.operations-tour.is-idle{display:none!important}'
    p.add_style_tag(content=STYLE);p.evaluate(CAP)
    def step(area,title,body,loc=None,action=None,hold=4200,top=False):
        if loc is not None and loc.count()==0: print('   (sin elemento)',title);loc=None
        if loc is not None:
            loc.first.evaluate("(e,[dry,top])=>{const r=e.getBoundingClientRect(),big=top||r.height>innerHeight*0.55;const y=big?scrollY+r.top-96:scrollY+r.top+r.height/2-(innerHeight-150)/2;window.scrollTo({top:Math.max(0,y),behavior:dry?'instant':'smooth'});}",[dry,top]);wait(900)
            r=loc.first.bounding_box()
        else: r=None
        x,y=(r['x']+min(r['width']/2,260),min(r['y']+min(r['height']/2,40),H-200)) if r else (W/2,H/2)
        events.append({'time':round(time.time()-t0,2),'area':area,'title':title,'body':body})
        p.evaluate(CAP)
        p.evaluate("([a,t,b,x,y])=>{const k=document.getElementById('film-caption');k.style.opacity=1;k.children[0].textContent=a;k.children[1].textContent=t;k.children[2].textContent=b;const c=document.getElementById('film-cursor');c.style.left=x+'px';c.style.top=y+'px';}",[area,title,body,x,y])
        wait(1600)
        if dry: p.screenshot(path=f'/home/claude/vshots/{len(events):03d}.jpg',type='jpeg',quality=55)
        if action: action()
        wait(hold);print(len(events),area,'·',title,flush=True)
    def ok(name,fn): fn();checks.append(name)
    btn=lambda name,exact=True:p.get_by_role('button',name=name,exact=exact)
    nav=lambda label:p.locator('.work-nav button',has_text=label).first
    typ=lambda loc,text:loc.press_sequentially(text,delay=0 if dry else 50)
    hide=lambda:p.evaluate("()=>{const k=document.getElementById('film-caption');if(k)k.style.opacity=0}")
    def go(h): hide();p.evaluate(f"location.hash='/demo/operations/{h}'");wait(900);p.add_style_tag(content=STYLE)
    def menu(label): hide();nav(label).click();wait(800)
    def login(name):
        hide();p.evaluate("location.hash='/demo/operations'");wait(500)
        if p.locator('button[aria-label="Cerrar sesión"]').count():p.locator('button[aria-label="Cerrar sesión"]').click();wait(600)
        if btn('Cerrar sesión',False).count():btn('Cerrar sesión',False).first.click();wait(600)
        p.get_by_role('radio',name=re.compile(name)).first.click();wait(250);typ(p.locator('.work-login-key input'),'1234');p.get_by_role('button',name=re.compile('Entrar')).click();wait(1000);p.add_style_tag(content=STYLE)
    sec=lambda text:p.locator('section, .production-panel',has_text=text)

    A='COLOSO · recorrido completo'
    # ---------- Inicio ----------
    step(A,'Todo COLOSO en un recorrido','Ventas, locales, Bodega, Corte y producción y Administración, con lo nuevo de noviembre. Demo local en este navegador; los datos de ejemplo son ilustrativos.',p.locator('.work-login'),hold=5600)
    step(A,'Seis áreas, once usuarios','Cada persona entra con su usuario y ve solo lo de su área. Clave de demostración: 1234.',p.get_by_role('radio').first,hold=5200)
    login('Martha')
    go('mapa')
    S='1 · Mapa'
    step(S,'Cómo se conecta todo','Ventas y locales, Corte y producción, Bodega y Administración alrededor de la información compartida. Lo que registra un área lo ven las demás.',p.locator('.map-diagram'),hold=5600)
    node=p.locator('.map-node',has_text='Orden de pedido')
    step(S,'Cada etapa muestra qué hace','Al tocar una etapa se ve qué hace, quién la usa y qué falta. El color dice si funciona, si funciona en parte o si falta construir.',node,lambda:node.first.click(),hold=4400)
    step(S,'Detalle de la etapa','Desde aquí se abre esa parte de COLOSO para comprobar que funciona.',p.locator('.map-detail'),hold=4400)

    # ---------- Canal comercial ----------
    hide();p.evaluate("location.hash='/demo/inbox'");wait(1200)
    S='2 · Canal comercial'
    step(S,'WhatsApp y catálogo','Así llega el cliente: conversación, catálogo y cotización. Esta parte es una simulación todavía.',p.locator('main').first,hold=5000)

    # ---------- Ventas ----------
    login('Adiela')
    S='3 · Ventas'
    menu('Mis pedidos')
    step(S,'Adiela entra a Ventas','Mis pedidos muestra cada orden con su estado, despacho inmediato, fecha de entrega y número de tiendas.',p.locator('.work-main h1'),hold=4600)
    step(S,'Orden de pedido en blanco','Imprime el formato del talonario, con sus campos y renglones, para escribir a mano cuando no hay equipo.',btn('Orden en blanco',False),hold=4200)
    menu('Pedido del cliente')
    step(S,'Pedido del cliente','Algunos clientes mandan su pedido en su propio formato. COLOSO lee el PDF o la tabla de Excel y arma la orden con una tienda por columna.',p.locator('.work-main h1'),hold=4800)
    step(S,'Subir el PDF del cliente','El archivo se lee en este navegador y no se sube a ningún lado. Aquí, el pedido de NAVANA para cuatro tiendas.',p.locator('.import-file'),lambda:(p.locator('.import-file input').set_input_files(PDF),p.wait_for_selector('.import-rows',timeout=60000)),hold=3000)
    ok('PDF leído',lambda:expect(p.locator('.import-rows tbody tr')).to_have_count(93))
    step(S,'Así lo leyó COLOSO','Cliente, fecha del documento y el tipo de formato reconocido.',p.locator('.import-result .wk-section-head'),hold=4400)
    rows=p.locator('.import-result tbody').first.locator('tr')
    def cities():
        for i,(c,a) in enumerate([('Bogotá','Bosa'),('Duitama','Centro'),('Soacha','Centro'),('Tunja','Centro')]):
            rows.nth(i).locator('input').nth(2).fill(c);rows.nth(i).locator('input').nth(3).fill(a);wait(250)
    step(S,'Una tienda por columna','Bosa, Duitama, Soacha y Tunja. Se completa ciudad y dirección; la próxima vez COLOSO las recuerda para este cliente.',p.locator('.import-result table').first,cities,hold=3600)
    step(S,'Referencias del documento','Cantidad por tienda, precio del documento frente al precio de la lista y observaciones como «poco rojo». Las casillas vacías no corren las demás.',p.locator('.import-rows'),hold=5600)
    step(S,'Lo que tiene inventario','En la demo, Bodega tiene inventario cargado de pocas referencias. Las demás quedan listadas «sin inventario» y anotadas en la orden.',p.locator('.import-rows tbody tr',has_text='X6311'),hold=5000)
    step(S,'Armar la orden de pedido','Las cantidades por tienda se reparten por talla según el inventario disponible.',btn(re.compile('Armar orden'),False),lambda:btn(re.compile('Armar orden'),False).click(),hold=2500)
    ok('Borrador armado',lambda:expect(p.locator('.sales-line')).to_have_count(7))
    step(S,'La orden quedó armada','Siete líneas: S6226 para tres tiendas y X6311 para cuatro. Viene marcada como documento del cliente.',p.locator('.sales-doc-title'),hold=4600)
    dd=p.locator('.sales-delivery input[type=date]')
    step(S,'Fecha de entrega al cliente','Es el tiempo de programación: la fecha que se le promete al cliente. Bodega ve cuántos días faltan.',dd,lambda:dd.fill('2026-12-05'),hold=3800)
    ur=p.locator('.sales-delivery .sales-urgent input')
    step(S,'Despacho inmediato','Ventas lo marca y Bodega prepara este pedido antes que los demás.',ur,lambda:ur.check(),hold=3800)
    step(S,'Varias tiendas, un solo pedido','Una sola orden y un solo cobro. Bodega empaca y despacha cada tienda por separado.',p.locator('.sales-branches'),hold=5200)
    l1=p.locator('.sales-line').first
    step(S,'Cada línea dice su tienda','Con «Copiar a otra tienda» o «Igual para todas» se repite la línea, como el «igual» del talonario.',l1.locator('.line-branch'),hold=4800)
    lu=l1.locator('.level-units')
    def level():
        typ(lu.locator('input').first,'24');lu.locator('select').nth(0).select_option('4');lu.locator('select').nth(1).select_option('16');wait(400);lu.get_by_role('button',name='Nivelar').click()
    step(S,'Pedir por unidades','Se escribe el total, 24 prendas de la talla 4 a la 16, y COLOSO las reparte según lo que hay en Bodega.',lu,level,hold=4400)
    step(S,'Tallas niveladas','El reparto queda en las casillas y se puede corregir a mano. Si no alcanza, COLOSO dice cuántas faltan.',l1.locator('.sales-sizes'),hold=4600)
    cq=p.locator('.sales-line').nth(3).locator('.curve-quick input')
    step(S,'La curva como en el talonario','«4-6=1xT 8-16=2xT»: una por talla de la 4 a la 6 y dos de la 8 a la 16. También lee «4=2», «10-16 2xT» y «4-8/2».',cq,lambda:typ(cq,'4-6=1xT 8-16=2xT'),hold=4600)
    sv=btn('Guardar para revisión')
    step(S,'Guardar para revisión','La orden pasa a revisión de Ventas antes de llegar a Bodega.',sv,lambda:sv.click(),hold=2500)
    m=re.search(r'(\d{4}) · NAVANA',p.content());oid=m.group(1)
    checks.append('Orden '+oid)
    go(f'sales/review/{oid}')
    step(S,'Revisión y envío','Ventas confirma tiendas, tallas, colores y disponibilidad antes de enviar.',p.locator('.work-main h1'),hold=4200)
    eb=btn(re.compile('Enviar a Bodega'),False).last
    step(S,'Enviar a Bodega','Reserva las prendas para este cliente. Se descuentan al empacar.',eb,lambda:eb.click(),hold=3000)
    go(f'sales/orders/{oid}')
    step(S,'El pedido por tienda','Cada tienda muestra cuánto lleva empacado y si ya salió. Despacho inmediato se puede activar o quitar mientras esté abierto.',p.locator('.branch-status'),hold=5000)
    pn=p.locator('.process-notes input')
    def note(): typ(pn,'Tunja puede salir en un segundo despacho');btn('Anotar').click()
    step(S,'Detalles del proceso','Lo que surge en el camino se anota en la orden. Ventas escribe y Bodega lo ve, y al revés.',p.locator('.process-notes'),note,hold=4400)

    # ---------- Bodega ----------
    login('Paola')
    S='4 · Bodega'
    step(S,'Paola entra a Bodega','Bodega no ve precios ni costos. «Pedidos por prioridad» pone primero el despacho inmediato y luego la entrega más cercana.',p.locator('.priority-orders'),hold=5400)
    step(S,'Repartir por referencia','Debajo, cada referencia se reparte entre órdenes, clientes y colores, talla por talla.',p.locator('.warehouse-guide'),hold=4600)
    pb=p.locator('.priority-orders button',has_text='NAVANA')
    step(S,'Abrir el pedido de NAVANA','Marcado como despacho inmediato y para cuatro tiendas.',pb,lambda:pb.first.click(),hold=2500)
    pk=p.locator('.packing-picker select')
    step(S,'Quién saca las referencias','Luz, Paola o Byron. Queda registrado y se pide antes de despachar.',pk,lambda:pk.select_option('Luz'),hold=4000)
    step(S,'Detalles del proceso','Paola ve la nota que dejó Ventas sin que nadie llame.',p.locator('.packing-context .process-notes'),hold=4400)
    step(S,'Referencias por tienda','La lista dice a qué tienda va cada línea.',p.locator('.packing-lines'),hold=4200)
    def packall():
        n=p.locator('.packing-lines button').count()
        for i in range(n):
            p.locator('.packing-lines button').nth(i).click();wait(500)
            for _ in range(12):
                loc=p.locator('.packing-size-list button.packing-complete:not([disabled])')
                if not loc.count():break
                loc.first.click();wait(220)
    step(S,'Empacar talla por talla','«Completar talla» registra todas las prendas de esa talla. Al empacar se descuentan de la estantería.',p.locator('.packing-size-list'),packall,hold=2500)
    ok('Todo empacado',lambda:expect(p.locator('.branch-dispatch > div')).to_have_count(4))
    step(S,'Despacho por tienda','Cada tienda sale cuando su empaque está completo. La orden se cierra con la última.',p.locator('.branch-dispatch'),hold=4600)
    def ship():
        for i in range(4):
            c=p.locator('.branch-dispatch > div').nth(i);c.locator('input[type=checkbox]').check();c.locator('input[type=number]').fill('2' if i==0 else '1');wait(300);c.get_by_role('button').click();wait(900)
    step(S,'En lonas','Se verifica tienda y contenido y se escribe cuántas lonas. Cada lona sale del inventario de insumos.',p.locator('.branch-dispatch'),ship,hold=3500)
    menu('Despachados')
    step(S,'Despachados','Cada envío con su destino, quién sacó las referencias y cuántas lonas.',p.locator('tbody tr',has_text='NAVANA'),lambda:p.locator('tbody tr',has_text='NAVANA').first.get_by_role('button').click(),hold=2500)
    step(S,'El envío por tienda','Bosa en dos lonas y las demás en una. Ventas ya lo ve así.',p.locator('.branch-status'),hold=4800)
    menu('Cortes terminados')
    step(S,'Cortes terminados','Lo que llega de Producción entra aquí con su curva por talla.',p.locator('.work-main h2').first,hold=4400)
    menu('Inventario por color')
    step(S,'Inventario por color y talla','Saldo de cada referencia por color y talla, con su ubicación en estantería.',p.locator('.work-main h2').first,hold=4600)

    # ---------- Locales ----------
    login('Gran San 2281')
    S='5 · Locales'
    step(S,'La caja del local','Cada local entra con su usuario: remisión, precios de venta, clientes, inventario y surtido. No ve costos.',p.locator('.work-person'),hold=4600)
    vin=p.locator('.production-panel input').first
    step(S,'Quién atiende','La caja escribe quién atiende y, si quiere, el cliente. Sin nombre, la tirilla dice «Cliente de mostrador».',vin,lambda:typ(vin,'Karen'),hold=3200)
    code=p.locator('.pos-entry input')
    step(S,'Remisión por código','Con el código 23208 carga la referencia F6248, su precio de la lista y el inventario del local.',code,lambda:(typ(code,'23208'),code.press('Enter')),hold=3800)
    tc=p.locator('input[aria-label="Tallas de F6248"]')
    step(S,'Tallas con la curva','La misma notación del talonario calcula la cantidad.',tc,lambda:typ(tc,'6-8=1xt 10-16=2xt'),hold=3800)
    step(S,'Rebaja o porcentaje','Son opciones separadas. Aquí, una rebaja de 10.000 pesos.',p.locator('.pos-total select'),lambda:(p.locator('.pos-total select').select_option('Rebaja en pesos'),typ(p.locator('.pos-total input'),'10000')),hold=3800)
    ga=btn('Aceptar y generar remisión')
    step(S,'Generar la remisión','Se numera y descuenta el inventario del local.',ga,lambda:ga.click(),hold=2500)
    step(S,'La tirilla','Dice solo Crazy Kids, sin NIT ni IVA. La factura legal sigue en World Office.',p.locator('.tirilla').first,hold=5200)
    menu('Surtido desde Bodega')
    st=p.locator('.production-panel').first
    step(S,'Pedido de surtido','El local pide lo que le falta dentro de COLOSO, sin WhatsApp. La cantidad sugerida completa 2 por referencia.',st,hold=4600,top=True)
    step(S,'Quién pide y si es inmediato','Pide Karen, Nana, Mariana, Sofía o Vanessa. Despacho inmediato pone el surtido primero en Bodega.',st.locator('.wk-form-grid').first,lambda:(st.locator('select').first.select_option('Karen'),st.locator('.sales-urgent input').check()),hold=4400)
    tf=p.locator('input[aria-label="Tallas de F6248"]')
    step(S,'Tallas, si se quieren','«4-8=1» llena la cantidad: una de la 4, la 6 y la 8. Orienta a Bodega; el inventario del local sigue por referencia.',tf,lambda:typ(tf,'4-8=1'),hold=4400)
    ps=btn('Pedir surtido')
    step(S,'Pedir surtido','Pasa a aprobación de la administración de locales.',ps,lambda:ps.click(),hold=3000)

    # ---------- Administración de locales ----------
    login('Johana')
    S='6 · Administración de locales'
    step(S,'Surtidos por aprobar','Johana, Erika, Adiela o Nana revisan lo que pide cada local antes de que llegue a Bodega.',p.locator('.work-main .production-panel').first,hold=5000,top=True)
    ap=btn('Aprobar para Bodega').first
    step(S,'Aprobar o devolver','Se aprueba para Bodega, o se devuelve al local con el motivo.',ap,lambda:ap.click(),hold=3200)

    # ---------- Bodega surtido ----------
    login('Paola')
    menu('Surtido de locales')
    S='7 · Surtido en Bodega'
    step(S,'Lo aprobado llega a Bodega','Referencias, colores, tallas y cantidades, sin precios.',p.locator('.work-main .production-panel').first,hold=4600,top=True)
    def lack():
        f=p.locator('input[aria-label="Despachar S6015"]');f.fill('');typ(f,'1');wait(300);typ(p.locator('input[aria-label="Qué faltó de S6015"]'),'Solo queda una en Bodega')
    step(S,'Qué faltó y por qué','Si Bodega despacha menos de lo pedido, anota el motivo en esa referencia.',p.locator('input[aria-label="Despachar S6015"]'),lack,hold=4400)
    panel=p.locator('.work-main .production-panel').first
    step(S,'Quién saca y cuántas lonas','Queda registrado quién sacó las referencias. Las lonas salen de insumos.',panel.locator('.wk-form-grid').last,lambda:panel.locator('.wk-form-grid').last.locator('select').select_option('Paola'),hold=4000)
    dl=btn('Despachar al local')
    step(S,'Despachar al local','Se imprime la entrega para que el local la firme al recibir.',dl,lambda:dl.click(),hold=3200)

    # ---------- Local recibe ----------
    login('Gran San 2281')
    menu('Surtido desde Bodega')
    S='8 · El local recibe'
    rf=p.locator('.receive-form')
    step(S,'Contar al recibir','El local cuenta lo que llegó. Si no coincide con lo despachado, deja una nota.',rf,hold=4400)
    def recv():
        f=p.locator('input[aria-label="Recibidas F6248"]');f.fill('');typ(f,'2');rf.locator('select').select_option('Mariana');wait(300);typ(rf.locator('input[placeholder*=menos]'),'Llegó una F6248 menos')
    step(S,'Una diferencia','Llegaron 2 de F6248 en vez de 3. Mariana recibe y anota la diferencia.',rf,recv,hold=4400)
    rb=btn('Recibir en el local')
    step(S,'Recibir en el local','Al inventario del local entra lo contado.',rb,lambda:rb.click(),hold=3000)
    menu('Inventario de locales')
    step(S,'Inventario de locales','Cada local ve su saldo y el de los otros dos.',p.locator('tbody tr',has_text='F6248'),hold=4600)

    # ---------- Producción ----------
    login('Producción')
    S='9 · Corte y producción'
    menu('Control de cortes')
    step(S,'Control de cortes','Los cortes reales del Excel de 2026: referencia, tela, curva por talla, satélite y estado.',p.locator('.work-main h1'),hold=5000)
    menu('Estaciones')
    step(S,'Estaciones','Corte láser, bordado, estampado, satélite, tintorería y terminación. La curva del corte se ve en cada etapa.',p.locator('.work-main h1'),hold=5000)
    menu('Terminación')
    step(S,'Terminación','Subetapas con su encargado: tache, presilla, termo, botón, tiquete, embolsado y conteo, antes de pasar a Bodega.',p.locator('.work-main h2').first,hold=5000)
    menu('Satélites')
    step(S,'Satélites','Qué se envió a cada taller, qué volvió, cuánto falta y los imperfectos.',p.locator('.work-main h2').first,hold=4800)
    menu('Insumos')
    step(S,'Insumos','Inventario de insumos del Excel: 1.423 referencias con su saldo, y salidas por corte.',p.locator('.work-main h1'),hold=4400)
    sal=p.locator('.work-main button',has_text='Salidas por corte')
    step(S,'Las lonas salen de insumos','Cada despacho de Bodega dejó su salida de lonas con destino y responsable.',sal,lambda:sal.first.click(),hold=1500)
    lon=p.locator('tr',has_text='LONAS')
    step(S,'Salidas de lonas','Pedido NAVANA por tienda y el surtido del local: quién las sacó y cuántas.',lon if lon.count() else p.locator('.work-main table').first,hold=5200)

    # ---------- Administración ----------
    login('Martha')
    S='10 · Administración'
    menu('Resumen general')
    step(S,'Resumen general','Martha y contabilidad ven todas las áreas: ventas, producción por estación e inventarios.',p.locator('.work-main h1'),hold=5000)
    menu('Costos')
    step(S,'Costos por corte','Tela, satélite, tintorería e insumos de cada corte, y lo que aún no tiene costo.',p.locator('.work-main h2').first,hold=5000)
    menu('Indicadores de ventas')
    step(S,'Indicadores de ventas','Pedidos por estado, ventas por referencia, por local y por cliente.',p.locator('.work-main h2').first,hold=5000)
    menu('Artículos y precios')
    step(S,'Artículos y precios','Martha o Adiela crean el artículo y fijan los precios por lista. Los locales ven el precio de venta, nunca el costo.',p.locator('.work-main h1'),hold=5000)
    menu('Cuentas y remisiones')
    step(S,'Cuentas y remisiones','Cuentas de cobro de satélites y remisiones de proveedores por pagar.',p.locator('.work-main h2').first,hold=4800)
    menu('Permisos')
    step(S,'Permisos','Qué ve y qué registra cada usuario. Bodega no ve precios; Producción no ve tarifas.',p.locator('.work-main h1'),hold=5000)

    # ---------- Cierre ----------
    go('mapa')
    S='Lo que sigue'
    step(S,'Próximos pasos','Subir el Excel del cliente, cargar las referencias del Excel de cortes en Bodega y mantener el catálogo al día con lo que se publica.',p.locator('.map-diagram'),hold=6200)
    step(A,'Fin del recorrido','Demo local en este navegador, sin servidor. Inventarios, clientes y pedidos de ejemplo son ilustrativos.',p.locator('.map-diagram'),hold=5000)
    end=round(time.time()-t0,2)
    if dry: ctx.close()
    else: v=p.video;ctx.close();v.save_as(out+'/coloso.webm')
    b.close()
    json.dump({'duration':end,'events':events,'checks':checks,'errors':errors},open(out+'/events.json','w'),ensure_ascii=False,indent=1)
    print('CHECKS',checks,'ERRORS',errors)
