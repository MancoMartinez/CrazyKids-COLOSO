import {chromium,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const b=await chromium.launch({channel:'chrome'});
const ctx=await b.newContext({viewport:{width:1440,height:900},recordVideo:{dir:'tmp/video-v2',size:{width:1440,height:900}},reducedMotion:'reduce'});
const origin=Date.now();const p=await ctx.newPage();const events=[];const errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:5274/#/demo/operations');
await p.getByRole('button',{name:'Iniciar práctica con respaldo'}).click();
await p.addStyleTag({content:'.operations-tour,.wk-practice,.work-breadcrumb{display:none!important}html{scroll-behavior:smooth!important}'});
await p.evaluate(()=>{
 const cursor=document.createElement('div');cursor.id='film-cursor';cursor.setAttribute('aria-hidden','true');
 cursor.style.cssText='position:fixed;left:700px;top:400px;width:28px;height:34px;z-index:999999;pointer-events:none;transition:left .7s cubic-bezier(.22,1,.36,1),top .7s cubic-bezier(.22,1,.36,1);filter:drop-shadow(0 2px 3px #0004)';
 cursor.innerHTML='<svg viewBox="0 0 28 34"><path d="M3 2 L3 26 L10 20 L16 31 L21 28 L15 18 L25 17 Z" fill="#523af0" stroke="white" stroke-width="2"/></svg>';document.body.append(cursor);
});
const hold=ms=>p.waitForTimeout(ms);
const stamp=(label,x=720,y=430,zoom=1)=>events.push({time:(Date.now()-origin)/1000,label,x,y,zoom});
async function point(loc,label,click=false,zoom=1.22){
 await loc.evaluate(e=>e.scrollIntoView({behavior:'smooth',block:'center'}));await hold(550);
 const r=await loc.boundingBox();if(!r)throw new Error('target missing');
 const x=r.x+r.width/2,y=r.y+r.height/2;
 stamp(label,x,y,zoom);
 await p.evaluate(({x,y})=>{const c=document.getElementById('film-cursor');c.style.left=x+'px';c.style.top=y+'px';},{x,y});
 await hold(750);
 if(click){await loc.click();await p.evaluate(()=>document.getElementById('film-cursor')?.animate([{transform:'scale(1)'},{transform:'scale(.78)'},{transform:'scale(1)'}],{duration:260}));}
 await hold(650);
}
await hold(500);const start=(Date.now()-origin)/1000;
stamp('Un pedido. Todos sus detalles.',720,430,1);await hold(900);
await point(p.getByLabel('Cliente *',{exact:true}),'El cliente y su destino.',false,1.18);
await point(p.locator('.sales-line').first(),'Una referencia. Un color por línea.',false,1.12);
await point(p.getByRole('button',{name:'Guardar para revisión'}),'Guardar y continuar.',true,1.20);
await point(p.getByRole('button',{name:'Revisión y envío',exact:true}),'Ventas revisa la orden.',true,1.05);
await point(p.getByRole('button',{name:'Revisar pedido 0625 referencia X6311 color Azul'}),'Revisar cantidades y disponibilidad.',true,1.05);
await point(p.getByRole('button',{name:'Enviar a Bodega',exact:true}),'Reservar las prendas para este pedido.',true,1.20);
await point(p.getByRole('button',{name:'Salir del área'}),'Cada área recibe su tarea.',true,1);
await point(p.getByRole('button',{name:/^Bodega/}),'Continuar en Bodega.',true,1);
await point(p.getByRole('button',{name:/^X6311 /}),'Repartir por referencia y cliente.',true,1.13);
await point(p.getByRole('button',{name:/Orden 0625, talla 4:.*color Azul/}),'Azul · talla 4 · dos prendas.',true,1.25);
await point(p.getByRole('button',{name:'Sumar una al empaque seleccionado'}),'Una prenda empacada. Una pendiente.',true,1.30);
await expect(p.getByRole('button',{name:/Orden 0625, talla 4: 1 empacadas de 2, color Azul/})).toBeVisible();
await hold(900);stamp('Cliente, color y talla. Siempre visibles.',720,450,1);await hold(1600);
const end=(Date.now()-origin)/1000;const video=p.video();await ctx.close();await video.saveAs('tmp/video-v2/tour.webm');await b.close();
if(errors.length)throw new Error(errors.join('\n'));
await writeFile('tmp/video-v2/events.json',JSON.stringify({start,end,events},null,2));console.log({start,end,duration:end-start,actions:events.length});
