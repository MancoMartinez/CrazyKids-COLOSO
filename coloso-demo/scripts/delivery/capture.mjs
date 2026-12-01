import {chromium,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
await mkdir('output/entrega/visuales',{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const base='http://127.0.0.1:5274';
async function shot(name){await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`output/entrega/visuales/${name}.png`});}
async function enter(role){await p.goto(base+'/#/demo/operations');await p.getByRole('button',{name:new RegExp('^'+role)}).click();}
await p.goto(base+'/#/demo/operations');await shot('areas');
await enter('Ventas');await p.getByRole('button',{name:'Nuevo pedido',exact:true}).last().click();await shot('ventas');
await p.getByRole('button',{name:'Activar sonidos'}).or(p.getByRole('button',{name:'Silenciar sonidos'})).click();
await p.getByRole('button',{name:'Salir del área'}).click();
await enter('Corte y producción');await shot('produccion');
await p.getByRole('button',{name:'Salir del área'}).click();
await enter('Bodega');await shot('bodega');
await p.goto(base+'/#/demo/operations/warehouse/tasks/DEMO-402');await shot('empaque');
await p.getByRole('button',{name:'Inventario por color',exact:true}).click();await shot('inventario');
await p.getByRole('button',{name:'Cortes terminados',exact:true}).click();await shot('recepcion');
await p.setViewportSize({width:390,height:844});await shot('mobile');
if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('mobile overflow');
await p.getByRole('button',{name:'Salir del área'}).click();await p.setViewportSize({width:1440,height:1000});
await p.goto(base+'/#/demo/catalog');await p.waitForTimeout(1800);await shot('catalogo');
if(errors.length)throw new Error(errors.join('\n'));
await browser.close();console.log('Screens captured; no page errors or mobile overflow.');
