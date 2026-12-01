"""Deterministic 64s / 1080p brand film. Pillow motion + original synthesized audio."""
import math, subprocess, wave, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'output/entrega';OUT.mkdir(exist_ok=True,parents=True)
W,H,FPS,DUR=1920,1080,24,64
FONT=str(ROOT/'node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2')
INK='#17243A';PURPLE='#523AF0';MUTED='#5A6880'
def font(s,bold=False):
 f=ImageFont.truetype(FONT,s)
 try:f.set_variation_by_axes([650 if bold else 420,100])
 except:pass
 return f
fonts={s:font(s,s>=48) for s in [20,24,28,32,36,48,64,78,88,96]}
def ease(x):return 1-(1-max(0,min(1,x)))**4
def txt(im,s,xy,size=28,fill=INK):ImageDraw.Draw(im).text(xy,s,font=fonts[size],fill=fill,spacing=12)
logo=Image.open(ROOT/'src/assets/ck-icon.png').convert('RGBA')
full=Image.open(ROOT/'src/assets/ck-logo.png').convert('RGBA')
rng=np.random.default_rng(24)
thumb=logo.copy();thumb.thumbnail((320,380))
arr=np.asarray(thumb);ys,xs=np.where(arr[:,:,3]>150)
ix=rng.choice(len(xs),1000,replace=False)
points=list(zip(xs[ix]-thumb.width/2,ys[ix]-thumb.height/2,arr[ys[ix],xs[ix],:3].tolist()))
angles=rng.uniform(0,math.tau,1000);radii=rng.uniform(80,650,1000)
scenes=[
 ('Crazy Kids.\nCada prenda,\nuna historia.','Una base de software pensada para su operación.',None),
 ('La colección,\nen primer plano.','Fotografía, movimiento y detalle en el catálogo.','catalogo'),
 ('El pedido,\ncon sus detalles.','Cliente, referencia, color y talla en una misma orden.','ventas'),
 ('Cada corte,\ncon su recorrido.','Responsables, etapas y referencias finales.','produccion'),
 ('Empacar con\nel cliente claro.','Cantidades visibles. Destino confirmado.','empaque'),
 ('Cada color.\nCada talla.\nSu propio saldo.','Recibir, reservar y empacar con información consistente.','inventario'),
 ('Las áreas,\nconectadas.','Ventas, producción y Bodega comparten el recorrido.',None),
 ('La base está lista.','Recorramos el software de Crazy Kids.',None)
]
shots={}
for _,_,name in scenes:
 if name:
  im=Image.open(OUT/f'visuales/{name}.png').convert('RGB')
  # Cut away demo-tour scaffolding; preserve the real product screen.
  crop=(134,330,1410,950) if name=='catalogo' else (235,300,1410,960)
  if name=='empaque':crop=(235,280,1410,970)
  shots[name]=im.crop(crop)
def particles(im,t,closing=False):
 d=ImageDraw.Draw(im);settle=ease(t/2);spread=ease((t-5.8)/2) if not closing else 0
 for i,(x,y,col) in enumerate(points):
  r=(1-settle)*radii[i]+spread*radii[i]*.48
  xx=1390+x*1.7+math.cos(angles[i])*r
  yy=480+y*1.7+math.sin(angles[i])*r
  a=(.55+.45*settle)*(1-spread*.7)
  color=tuple(int(v*a+246*(1-a)) for v in col)
  d.ellipse((xx-2.2,yy-2.2,xx+2.2,yy+2.2),fill=color)
def frame(t):
 idx=min(7,int(t//8));local=t-idx*8
 im=Image.new('RGB',(W,H),'#F6F7FB');d=ImageDraw.Draw(im)
 # Quiet orbital lines unify the scenes, moving independently from text.
 for j in range(3):
  x=1500+math.sin(t*.15+j)*90;y=550+math.cos(t*.12+j)*70;r=400+j*105
  d.ellipse((x-r,y-r,x+r,y+r),outline=['#E5DEF6','#EBE7F5','#EFEAF7'][j],width=2)
 ic=logo.copy();ic.thumbnail((44,54));im.paste(ic,(88,63),ic);txt(im,'Crazy Kids',(148,72),28)
 txt(im,'Base de software · Demo navegable',(1300,78),24,MUTED)
 shift=int((1-ease(local/1.2))*65)
 title,sub,name=scenes[idx]
 txt(im,title,(90,245+shift),78 if idx!=7 else 88)
 # Deliberately short, wrapped commercial copy.
 words=sub.split();lines=['']
 for word in words:
  if len(lines[-1]+' '+word)>43:lines.append(word)
  else:lines[-1]+=(' ' if lines[-1] else '')+word
 txt(im,'\n'.join(lines),(94,580+shift if idx not in [0,5] else 630+shift),28,MUTED)
 if name:
  w=int(950+ease(local/2)*65+local*1.2);shot=shots[name];h=int(w*shot.height/shot.width)
  x=int(825+(1-ease(local/1.4))*180);y=278+int(math.sin(local*.38)*9)
  sh=Image.new('RGBA',(W,H));sd=ImageDraw.Draw(sh);sd.rounded_rectangle((x-8,y+10,x+w+8,y+h+26),24,fill=(35,28,70,32));sh=sh.filter(ImageFilter.GaussianBlur(20));im=Image.alpha_composite(im.convert('RGBA'),sh).convert('RGB')
  d=ImageDraw.Draw(im);d.rounded_rectangle((x-9,y-36,x+w+9,y+h+9),18,fill='white',outline='#D8DBE9',width=2)
  for j,color in enumerate(['#D9D4EB','#D9D4EB','#B9ACEF']):d.ellipse((x+12+j*18,y-23,x+20+j*18,y-15),fill=color)
  im.paste(shot.resize((w,h),Image.Resampling.LANCZOS),(x,y))
  txt(im,'Vista del software · datos ilustrativos',(x,y+h+32),20,MUTED)
 elif idx in [0,7]:
  particles(im,local,idx==7)
  if idx==7:
   txt(im,'Entrega de base funcional para demostración.',(94,744),28,PURPLE)
   txt(im,'Puesta en web: siguiente etapa.',(94,791),28,MUTED)
 elif idx==6:
  labels=['Ventas','Inventario','Bodega']
  for j,label in enumerate(labels):
   xx=865+j*320;yy=400+int((1-ease((local-j*.2)/1.2))*80)
   d=ImageDraw.Draw(im);d.rounded_rectangle((xx,yy,xx+270,yy+150),18,fill='#FFFFFF',outline='#D6CDEA',width=2)
   txt(im,label,(xx+28,yy+50),36,PURPLE)
   if j<2:
    d.line((xx+270,yy+75,xx+320,yy+75),fill='#B7A4EE',width=3)
    q=((local*.23)%1);cx=xx+270+q*50;d.ellipse((cx-5,yy+70,cx+5,yy+80),fill=PURPLE)
  txt(im,'Producción',(1210,655),36,INK);d.line((1315,625,1315,565),fill='#8EB9AB',width=3)
  txt(im,'Prendas aptas al inventario',(1110,722),24,MUTED)
 d=ImageDraw.Draw(im)
 d.line((90,960,1830,960),fill='#DCDFEA',width=2)
 for j in range(8):
  x=90+j*218
  d.line((x,960,x+198,960),fill=PURPLE if j<=idx else '#DCDFEA',width=4)
 txt(im,['Marca','Catálogo','Ventas','Producción','Bodega','Inventario','Conexión','Entrega'][idx],(90,990),24,MUTED)
 # Soft dissolve to the next chapter rather than an abrupt cut.
 if local>7.55 and idx<7:
  white=Image.new('RGB',im.size,'#F6F7FB');im=Image.blend(im,white,ease((local-7.55)/.45)*.94)
 if t<.6:im=Image.blend(Image.new('RGB',im.size,'#F6F7FB'),im,ease(t/.6))
 return im
def audio():
 sr=48000;n=sr*DUR;mix=np.zeros((n,2),np.float32)
 # Original slow pad harmony plus sparse soft bell notes; no sampled recordings.
 for chord_i,chord in enumerate([[130.81,164.81,196],[110,130.81,164.81],[87.31,130.81,174.61],[98,146.83,196]]*2):
  start=chord_i*8;length=min(10,DUR-start);tt=np.arange(int(sr*length))/sr
  env=np.minimum(tt/1.8,1)*np.minimum((length-tt)/2,1)
  signal=sum(np.sin(2*np.pi*f*tt+.1*np.sin(tt*.8))*.018+np.sin(2*np.pi*f*2*tt)*.004 for f in chord)*env
  for ch in range(2):mix[start*sr:start*sr+len(tt),ch]+=signal*(.94 if ch else 1)
  for j,f in enumerate([chord[0]*4,chord[2]*4]):
   st=start+2+j*3;dur=min(2.2,DUR-st);u=np.arange(int(sr*dur))/sr
   bell=np.sin(2*np.pi*f*u)*np.exp(-u*2.7)*np.minimum(u/.025,1)*.055
   mix[int(st*sr):int(st*sr)+len(u),j]+=bell
 fade=np.minimum(np.arange(n)/sr/2,1)*np.minimum((n-np.arange(n))/sr/3,1);mix*=fade[:,None]
 assert np.max(np.abs(mix))<.8
 with wave.open(str(OUT/'musica-original.wav'),'wb') as w:
  w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((mix*32767).astype('<i2').tobytes())
if __name__=='__main__':
 for i in range(8):frame(i*8+3).save(OUT/f'visuales/film-{i+1}.jpg',quality=92)
 if '--stills' in sys.argv:sys.exit()
 audio()
 cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(OUT/'musica-original.wav'),'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',str(OUT/'Crazy-Kids-Presentacion.mp4')]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(FPS*DUR):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%(FPS*8)==0:print(f'Render {i//FPS}/{DUR}s',flush=True)
 p.stdin.close();assert p.wait()==0
 print('Video listo',flush=True)
