import {readFile,writeFile} from 'node:fs/promises';
const root='output/entrega/';
const meta=JSON.parse(await readFile(root+'recorrido-capitulos.json','utf8'));
let html=await readFile(root+'index.html','utf8');
const mins=Math.floor(meta.duration/60),secs=meta.duration%60;
html=html.replaceAll('Crazy-Kids-Presentacion.mp4','Crazy-Kids-Recorrido-Explicado.mp4').replaceAll('30 segundos',mins+' min '+String(secs).padStart(2,'0')+' s');
html=html.replace('Música original. Usa los controles','32 pasos explicados por área. Música original. Usa los controles');
html=html.replace('<source src="Crazy-Kids-Recorrido-Explicado.mp4"', '<source src="Crazy-Kids-Recorrido-Explicado.webm" type="video/webm"><source src="Crazy-Kids-Recorrido-Explicado.mp4"');
html=html.replace('poster="visuales/film-1.jpg"','poster="visuales/recorrido-explicado.jpg"');
html=html.replace('<a href="Guia-presentacion-Crazy-Kids.pdf">Guía del presentador</a>','<a href="Guia-presentacion-Crazy-Kids.pdf">Guía del presentador</a><a href="Verificacion-22-octubre.pdf">Verificación del 22 de octubre</a>');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const chapters='<section class="chapters"><h2>Ir a un paso del recorrido</h2><p>Selecciona una explicación para reproducirla desde ese momento.</p><div>'+meta.events.map((e,i)=>'<button data-time="'+e.time+'" type="button"><small>'+String(i+1).padStart(2,'0')+' · '+esc(e.area)+'</small><strong>'+esc(e.title)+'</strong></button>').join('')+'</div></section>';
html=html.replace('<details><summary>Cómo preparar',chapters+'<details><summary>Cómo preparar');
html=html.replace('</style>', '.chapters h2{font-size:24px;margin:36px 0 8px}.chapters>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:30px}.chapters button{background:#fff;border:1px solid #d8deea;color:#17243a;padding:14px;text-align:left;font:inherit;border-radius:8px;cursor:pointer}.chapters small,.chapters strong{display:block}.chapters small{font-size:11px;color:#5b4a7d;margin-bottom:6px}.chapters strong{font-size:14px;font-weight:550}.chapters button[aria-current=true]{background:#eae3ff;border-color:#9d88df}.chapters button:focus-visible{outline:3px solid #9178da;outline-offset:2px}@media(max-width:650px){.chapters>div{grid-template-columns:1fr}} </style>');
html+='<script>const video=document.querySelector("video"),buttons=[...document.querySelectorAll("[data-time]")];for(const b of buttons)b.addEventListener("click",()=>{video.currentTime=Number(b.dataset.time);video.play().catch(()=>{});video.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"center"});});video.addEventListener("timeupdate",()=>{let current=buttons[0];for(const b of buttons)if(Number(b.dataset.time)<=video.currentTime)current=b;for(const b of buttons)b.setAttribute("aria-current",String(b===current));});</script>';
await writeFile(root+'index.html',html);
await writeFile(root+'LEEME.txt',`CRAZY KIDS · RECORRIDO EXPLICADO

Abre index.html en Chrome. El video principal dura ${mins} min ${secs} s,
en Full HD a 60 fps, con 32 avisos explicativos.
Debajo del reproductor puedes elegir un paso del proceso.

Incluye:
- Video explicado por áreas y ejemplos reales dentro del demo.
- Demo local autónoma.
- Manual de usuario.
- Guía del presentador.
- Verificación de las notas del 22 de octubre.

La verificación distingue lo implementado de lo pendiente:
nombre Cortes terminados / Corrección, seguimiento físico de reparación,
tratamiento de promoción y puesta en web.

Conserva los archivos juntos y extrae el ZIP antes de abrir index.html.
La guía del presentador y la verificación son material para conducir
la reunión. El manual de usuario está preparado para compartir con el equipo.
`);
console.log('Chapters and audit linked:',meta.events.length,meta.duration);
