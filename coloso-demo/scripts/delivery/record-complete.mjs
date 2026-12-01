import {chromium,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const b=await chromium.launch({channel:'chrome'});
const ctx=await b.newContext({viewport:{width:1440,height:900},recordVideo:{dir:'tmp/video-completo',size:{width:1440,height:900}},reducedMotion:'reduce'});
const origin=Date.now(),p=await ctx.newPage(),events=[],checks=[],errors=[];
p.on('pageerror',e=>errors.push(e.message));
const base='http://127.0.0.1:5274/#/demo/operations';
const dry=process.env.DRY_RUN==='1';
const wait=ms=>p.waitForTimeout(dry?Math.min(ms,30):ms);
await p.goto('http://127.0.0.1:5274/#/demo/catalog');await wait(1000);
await p.addStyleTag({content:'.operations-tour,.wk-practice,.work-breadcrumb{display:none!important}html{scroll-behavior:smooth!important}'});
await p.evaluate(()=>{
 const c=document.createElement('div');c.id='film-cursor';c.setAttribute('aria-hidden','true');
 c.style.cssText='position:fixed;left:700px;top:400px;width:28px;height:34px;z-index:999999;pointer-events:none;transition:left .6s ease-out,top .6s ease-out;filter:drop-shadow(0 2px 3px #0004)';
 c.innerHTML='<svg viewBox="0 0 28 34"><path d="M3 2 L3 26 L10 20 L16 31 L21 28 L15 18 L25 17 Z" fill="#523af0" stroke="white" stroke-width="2"/></svg>';document.body.append(c);
});
const start=(Date.now()-origin)/1000;
async function step(area,title,body,result,loc,action=null,hold=4200,z=1.08){
 if(loc){await loc.evaluate((e,dry)=>e.scrollIntoView({behavior:dry?'instant':'smooth',block:'center'}),dry);await wait(450);}
 const r=loc?await loc.boundingBox():null;const x=r?r.x+r.width/2:720,y=r?r.y+r.height/2:450;
 events.push({time:(Date.now()-origin)/1000,area,title,body,result,x,y,zoom:z});
 await p.evaluate(({x,y})=>{const c=document.getElementById('film-cursor');if(c){c.style.left=x+'px';c.style.top=y+'px';}},{x,y});
 await wait(500);if(action)await action();await wait(hold);
 console.log(events.length,area,title);
}
const btn=name=>p.getByRole('button',{name,exact:true});
async function area(name){
 const exit=btn('Salir del área');if(await exit.count())await exit.click();else await p.evaluate(()=>location.hash='/demo/operations');
 await p.getByRole('button',{name:new RegExp('^'+name)}).click();
}
async function go(path){await p.evaluate(path=>location.hash='/demo/operations/'+path,path);await wait(350);}
async function pass(name,test){await test();checks.push({name,result:'PASS'});}
await step('Catálogo','Explorar la prenda','La ficha reúne fotografías y detalles del producto. La navegación permite revisar sus vistas.','Antes de tomar el pedido.',btn('Modo presentación'),()=>btn('Modo presentación').click());
await step('Catálogo','Cambiar de ángulo','Las fotografías muestran diferentes vistas. El catálogo es la entrada visual al producto.','La imagen acompaña la selección.',btn('Fotografía siguiente'),()=>btn('Fotografía siguiente').click());
await btn('Salir del modo presentación').click();
await p.evaluate(()=>location.hash='/demo/operations');await wait(400);
await p.addStyleTag({content:'.operations-tour{display:block!important}'});await btn('Iniciar práctica con respaldo').click();await p.addStyleTag({content:'.operations-tour{display:none!important}'});
await step('Ventas','Cliente, color y talla','La orden conserva el destino y separa los colores de una misma referencia. Aquí: azul y rosa.','24 prendas solicitadas.',p.locator('.sales-line').first());
await pass('Colores separados en el pedido',async()=>{await expect(p.getByLabel('Color',{exact:true}).first()).toHaveValue('Azul');await expect(p.getByLabel('Color',{exact:true}).nth(1)).toHaveValue('Rosa');});
await step('Ventas','Guardar la orden','Se guarda para revisión. Todavía no se envía a Bodega ni se descuenta inventario.','Estado: En revisión.',btn('Guardar para revisión'),()=>btn('Guardar para revisión').click());
await go('sales/orders/0625');
await step('Ventas','Copia del pedido','El documento conserva referencia, color, tallas y valores. Puede imprimirse o guardarse como PDF.','Documento: orden de pedido.',p.locator('.work-document'));
await pass('Documento orden de pedido',()=>expect(p.locator('.work-document h2')).toHaveText('Orden de pedido'));
await btn('Revisión y envío').click();await p.getByRole('button',{name:'Revisar pedido 0625 referencia X6311 color Azul'}).click();
await step('Ventas','Autorizar el empaque','Ventas comprueba cantidades y destino. Enviar a Bodega reserva las prendas de cada color.','Producción no revisa ventas.',btn('Enviar a Bodega'),()=>btn('Enviar a Bodega').click());
await area('Corte y producción');
await pass('Producción sin menú de ventas',()=>expect(btn('Revisión y envío')).toHaveCount(0));
await go('admin/cuts/29');
await step('Corte y producción','Del trazo al corte','El corte inicia con su base y cantidades. Aprobar el trazo permite pasar a la etapa de corte.','La referencia final puede definirse después.',btn('Aprobar trazo y pasar a corte'),()=>btn('Aprobar trazo y pasar a corte').click());
await step('Corte y producción','Confirmar que ya se cortó','La confirmación distingue el trabajo en proceso de las prendas listas para asignar.','Estado: Cortado.',btn('Confirmar que ya se cortó'),()=>btn('Confirmar que ya se cortó').click());
await p.locator('.production-panel form select').first().selectOption('sat-1');await btn('Cargar saldo sin asignar').click();
await step('Corte y producción','Asignar al satélite','Se elige el taller y se asignan cantidades por talla, sin superar el saldo del corte.','Responsable y cantidades identificados.',p.getByRole('button',{name:'Asignar 120 prendas'}),()=>p.getByRole('button',{name:'Asignar 120 prendas'}).click());
for(const stage of ['Satélite','Tintorería','Fábrica']){
 const next={Satélite:'Tintorería',Tintorería:'Fábrica',Fábrica:'Terminación'}[stage];
 await step('Corte y producción',stage+' → '+next,'Completar la etapa confirma que las prendas están listas para el siguiente responsable.','La asignación avanza a '+next+'.',btn('Completar '+stage),()=>btn('Completar '+stage).click(),3400);
}
await go('admin/cuts/28');
await step('Terminación','Un corte, varias referencias','El corte 28 contiene 150 prendas sin referencias finales. Los acabados definen su distribución.','J2530: 100 · J20901: 50.',p.getByRole('button',{name:/Cargar ejemplo · J2530/}),()=>p.getByRole('button',{name:/Cargar ejemplo · J2530/}).click());
await step('Terminación','Confirmar la distribución','Cada talla debe quedar distribuida exactamente. Se conservan color, acabado y tarifa por referencia.','Las referencias quedan listas para recibir.',btn('Confirmar terminación'),()=>btn('Confirmar terminación').click());
await pass('Corte 28 dividido en dos referencias',()=>expect(p.getByText('J2530 · Azul · Bordado',{exact:true})).toBeVisible());
await btn('Satélites').click();await btn('Editar datos y tarifas').click();
await p.getByLabel('Identificación',{exact:true}).fill('DEMO-123');
await step('Satélites','Datos y tarifas del taller','Cada proveedor tiene identificación y datos de contacto. Las tarifas se registran por referencia.','La cuenta usará la tarifa de terminación.',btn('Guardar proveedor'),()=>btn('Guardar proveedor').click());
await pass('Cuenta bloqueada antes de recepción',()=>expect(btn('Preparar cuenta de cobro').first()).toBeDisabled());
await btn('Maquila externa').click();
await step('Maquila externa','Trabajo contratado fuera de CK','Rodolfo Granados aparece como proveedor de maquila externa, separado de los satélites habituales.','Corte M-30 · asignación propia.',p.getByRole('heading',{name:'Rodolfo Granados',exact:true}));
await pass('Rodolfo en maquila externa',()=>expect(p.getByText('Corte M-30 · M-30-A1')).toBeVisible());
await area('Bodega');await btn('Cortes terminados').click();await p.getByRole('button',{name:/Corte 28 · J2530/}).click();
await btn('Cargar todas como aptas').click();await p.getByLabel('Aptas talla 4',{exact:true}).fill('48');await p.getByLabel('Corrección talla 4',{exact:true}).fill('2');await p.getByLabel('Conté y revisé estas prendas').check();
await step('Bodega · recepción','Contar y clasificar','De J2530 se reciben 98 aptas y 2 para corrección. Solo las aptas ingresan al inventario vendible.','Las dos imperfectas quedan separadas.',btn('Registrar recepción'),()=>btn('Registrar recepción').click());
await p.getByRole('button',{name:/Corte 28 · J20901/}).click();await btn('Cargar todas como aptas').click();await p.getByLabel('Conté y revisé estas prendas').check();
await step('Bodega · recepción','Recibir la segunda referencia','Las 50 prendas J20901 llegan aptas. Cada referencia y color mantiene su propio registro.','Corte 28: 148 aptas + 2 por corregir.',btn('Registrar recepción'),()=>btn('Registrar recepción').click());
await area('Corte y producción');await btn('Satélites').click();
await step('Satélites','Un bloqueo con motivo','La asignación del corte 28 aún tiene dos prendas por corregir. La cuenta no se puede preparar.','Se paga después de corregir.',p.locator('.production-panel').filter({hasText:'Corte 28 · 28-A1'}));
await pass('Imperfectos bloquean cuenta',()=>expect(btn('Preparar cuenta de cobro').first()).toBeDisabled());
await area('Bodega');await btn('Imperfectos / corrección').click();
await step('Bodega · corrección','Registrar el regreso corregido','Cuando las dos prendas regresan corregidas, Bodega confirma su recepción y aumenta el saldo apto.','Corte 28: 150 prendas aptas.',btn('Recibir 1 corregida'),async()=>{await btn('Recibir 1 corregida').click();await wait(500);await btn('Recibir 1 corregida').click();});
await btn('Cortes terminados').click();await p.getByRole('button',{name:/Corte 31 · F6161/}).click();await btn('Cargar todas como aptas').click();await p.getByLabel('Aptas talla 6',{exact:true}).fill('9');await p.getByLabel('Promoción talla 6',{exact:true}).fill('1');await p.getByLabel('Conté y revisé estas prendas').check();
await step('Bodega · promoción','Separar una prenda en promoción','En este otro corte, una unidad queda en promoción. No se suma automáticamente al inventario regular.','La regla de pago de promoción está pendiente.',btn('Registrar recepción'),()=>btn('Registrar recepción').click());
await btn('Imperfectos / corrección').click();
await step('Bodega · promoción','Enviar a corrección','Una unidad de promoción puede pasar a corrección. Seguirá separada hasta recibirse corregida.','El traslado físico no se registra en detalle.',btn('Enviar 1 a corrección'),()=>btn('Enviar 1 a corrección').click());
await area('Corte y producción');await btn('Satélites').click();
await pass('Cuenta habilitada tras corregir',()=>expect(btn('Preparar cuenta de cobro').first()).toBeEnabled());
await step('Satélites','Preparar la cuenta de cobro','El corte 28 está recibido y corregido. Se genera la cuenta con las referencias y tarifas guardadas.','Cuenta preparada no significa pagada.',btn('Preparar cuenta de cobro').first(),()=>btn('Preparar cuenta de cobro').first().click());
await p.getByText('Ver cuenta de cobro',{exact:true}).click();
await step('Satélites','Documento para revisión y firma','La cuenta resume el trabajo recibido. Puede imprimirse o guardarse como PDF para su firma.','Ejemplo: $560.000 · pago pendiente.',p.locator('.work-document'));
await pass('Cuenta ejemplo 560000',()=>expect(p.locator('.work-document')).toContainText('560.000'));
await area('Bodega');await go('warehouse/tasks/0625');await btn('Reportar faltante o novedad').click();await p.getByLabel('Describe qué necesita revisión').fill('Confirmar una prenda antes de cerrar el empaque.');
await step('Bodega · novedades','Marcar el pedido incompleto','La novedad queda en la orden para que Ventas pueda verla. La reserva se conserva.','Estado: Incompleto.',btn('Reportar a Ventas'),()=>btn('Reportar a Ventas').click());
await area('Ventas');await p.getByLabel('Estado del pedido',{exact:true}).selectOption('Incompleto');
await step('Ventas','Consultar la novedad de Bodega','El filtro Incompleto permite encontrar la orden y coordinar la solución antes del despacho.','La misma orden conecta las dos áreas.',p.locator('.wk-table'));
await pass('Filtro Incompleto en Ventas',()=>expect(p.locator('.wk-table')).toContainText('0625'));
await area('Bodega');await go('warehouse/tasks/0625');await btn('Marcar novedad resuelta').click();await p.getByRole('button',{name:/^Por empacar/}).click();await p.getByRole('button',{name:/^X6311 /}).click();
await step('Bodega · empaque','Una fila por orden y color','La hoja agrupa una referencia para distintos clientes. Cada columna representa una talla.','El número identifica la orden de pedido.',p.locator('.allocation-matrix'));
const blue=p.getByRole('button',{name:/Orden 0625, talla 4:.*color Azul/});await blue.click();
await step('Bodega · empaque','Contar sin mezclar colores','Se registra una unidad azul, talla 4, del cliente seleccionado. El saldo rosa no cambia.','1 de 2 empacadas para esta talla.',btn('Sumar una al empaque seleccionado'),()=>btn('Sumar una al empaque seleccionado').click());
await pass('Color intacto al empacar otro',()=>expect(p.getByRole('button',{name:/Orden 0625, talla 4: 0 empacadas de 1, color Rosa/})).toBeVisible());
await go('warehouse/tasks/0625');
await step('Bodega · empaque','Completar el pedido del cliente','Se repite el conteo por talla y color hasta completar todas las líneas del pedido.','24 prendas empacadas en este ejemplo.',p.locator('.packing-size-list'),async()=>{
 for(let i=0;i<2;i++){await p.locator('.packing-lines button').nth(i).click();while(await btn('Completar talla').count()){await btn('Completar talla').first().click();await wait(120);}}
},2800);
await p.getByLabel('Verifiqué el destinatario y el contenido de los paquetes').check();await p.getByLabel('Paquetes',{exact:true}).fill('2');
await step('Bodega · despacho','Verificar y confirmar salida','Con todas las prendas completas, se verifican destinatario, contenido y número de paquetes.','El despacho no vuelve a descontar inventario.',btn('Confirmar despacho'),()=>btn('Confirmar despacho').click());
await btn('Despachados').click();await p.getByPlaceholder('Buscar orden de pedido, cliente o ciudad').fill('Arcoíris');
await step('Bodega · despacho','Consultar a dónde fue','Despachados organiza los envíos por cliente y orden, con destino, paquetes y contenido.','Despachado indica salida, no entrega al cliente.',p.locator('.dispatch-table'));
await pass('Despacho por cliente',()=>expect(p.locator('.dispatch-table')).toContainText('Local Arcoíris'));
await btn('Inventario por color').click();
await step('Bodega · inventario','Consultar el saldo correcto','Cada referencia, color y talla muestra estantería, reservado y disponible. El empaque descuenta ese color.','Los colores no comparten el mismo saldo.',p.locator('.wk-stock-section').filter({hasText:'X6311'}));
checks.push({name:'Grabación completa sin errores de página',result:errors.length?'FAIL':'PASS'});
const end=(Date.now()-origin)/1000;const v=p.video();await ctx.close();await v.saveAs(dry?'tmp/video-completo/dry.webm':'tmp/video-completo/recorrido.webm');await b.close();
await writeFile(dry?'tmp/video-completo/dry.json':'tmp/video-completo/events.json',JSON.stringify({start,end,events,checks,errors},null,2));
if(errors.length)throw new Error(errors.join('\n'));
console.log('DONE',events.length,'chapters',Math.round(end-start),'seconds',checks.length,'checks');
