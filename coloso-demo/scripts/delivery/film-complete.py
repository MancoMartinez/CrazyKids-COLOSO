"""Guided multi-area video with timed explanation cards and smooth camera paths."""
import math,json,subprocess,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import film as brand
R=brand.ROOT;O=brand.OUT;T=R/'tmp/video-completo'
preview='--preview' in sys.argv
meta=json.loads((T/('dry.json' if preview else 'events.json')).read_text());start=meta['start'];main=meta['end']-start
D=math.ceil(main+5);FPS=60
events=[dict(e,time=e['time']-start) for e in meta['events']]
assert events and all(a['time']<b['time'] for a,b in zip(events,events[1:]))
assert not meta['errors'] and all(x['result']=='PASS' for x in meta['checks'])
F={s:brand.font(s,s>=32) for s in [22,24,26,28,32,36,42,60,76]}
def wrap(text,font,width):
 words=text.split();lines=['']
 for w in words:
  trial=(lines[-1]+' '+w).strip()
  if font.getlength(trial)>width and lines[-1]:lines.append(w)
  else:lines[-1]=trial
 return lines
def write(im,text,x,y,size=26,width=350,color='#17243A'):
 d=ImageDraw.Draw(im)
 for line in wrap(text,F[size],width):
  d.text((x,y),line,font=F[size],fill=color);y+=size*1.38
 return y
logo=brand.logo.copy();logo.thumbnail((36,46))
def card(e,idx):
 im=Image.new('RGBA',(1920,1080),(0,0,0,0));d=ImageDraw.Draw(im)
 im.paste(logo,(55,36),logo);write(im,e['area'],110,39,36,1250)
 write(im,'Crazy Kids · Recorrido explicado',1455,45,22,420,'#53647B')
 # A dedicated side panel leaves the application and its controls visible.
 d.rounded_rectangle((1450,178,1880,820),22,fill='#EEE9FB',outline='#D5CAE9',width=2)
 d.rounded_rectangle((1476,204,1585,242),9,fill='#523AF0')
 d.text((1490,209),f'{idx+1:02} / {len(events):02}',font=F[22],fill='white')
 y=write(im,e['title'],1476,270,36,375,'#312354')
 y=write(im,e['body'],1476,y+26,26,375,'#453858')
 assert y<660,(idx,e['title'],y)
 d.line((1476,686,1852,686),fill='#CEC1E3',width=2)
 write(im,e['result'],1476,709,24,375,'#4A2D91')
 write(im,'Demostración con datos ilustrativos',55,1030,22,900,'#53647B')
 return im
def ending():
 im=Image.new('RGBA',(1920,1080),'#F6F7FB')
 im.paste(logo,(90,70),logo)
 write(im,'Crazy Kids',145,76,28,700)
 write(im,'El recorrido está conectado.',90,275,76,1020)
 write(im,'Ventas · Producción · Bodega',94,490,36,1100,'#523AF0')
 write(im,'Base y demo navegable. Puesta en web y acceso compartido: siguiente etapa.',94,590,32,1100,'#53647B')
 brand.particles(im,4,True)
 return im
T.joinpath('cards').mkdir(exist_ok=True)
paths=[]
for i,e in enumerate(events):
 path=T/f'cards/{i:02}.png';card(e,i).save(path);paths.append(path)
endpath=T/'cards/end.png';ending().save(endpath)
lines=[]
for i,p in enumerate(paths):
 duration=(events[i+1]['time'] if i+1<len(events) else main)-(events[i]['time'] if i else 0)
 lines += ["file '"+str(p)+"'", "option framerate 1000", f'duration {duration:.6f}']
lines += ["file '"+str(endpath)+"'", "option framerate 1000", f'duration {D-main:.6f}',"file '"+str(endpath)+"'", "option framerate 1000"]
(T/'cards.txt').write_text('\n'.join(lines)+'\n')
# Interpolate each camera target over 0.85s; broad views recover context between tasks.
def expression(key,default):
 terms=str(default)
 for e in events:
  target=e.get(key,default);t=e['time'];u=f'clip((on/60-{t:.6f})/0.85,0,1)'
  smooth=f'({u}*{u}*(3-2*{u}))'
  terms=f'if(lt(on/60,{t:.6f}),{terms},{default}+({target-default})*{smooth})'
  default=target
 return terms
z=expression('zoom',1);fx=expression('x',720);fy=expression('y',450)
x=f'max(0,min(iw-iw/zoom,({fx})-iw/zoom/2))'
y=f'max(0,min(ih-ih/zoom,({fy})-ih/zoom/2))'
latest='0'
for e in events:latest=f"if(lt(t,{e['time']:.6f}),{latest},{e['time']:.6f})"
filters=f"[0:v]setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=7,fps=60,zoompan=z='{z}':x='{x}':y='{y}':d=1:s=1360x850:fps=60,pad=1920:1080:50:140:color=0xF6F7FB[screen];[1:v]fps=60,format=rgba[cards];[screen][cards]overlay=x='12*exp(-10*(t-({latest})))':y=0:shortest=1,scale=1920:1080,setsar=1,drawbox=x=0:y=1076:w=1920:h=4:color=0xF6F7FB:t=fill,format=yuv420p[out];[2:a]afade=t=in:st=0:d=1,afade=t=out:st={D-3}:d=3[a]"
(T/'filters.txt').write_text(filters)
out=T/'complete.mp4'
cmd=['ffmpeg','-y','-hide_banner','-loglevel','warning','-filter_complex_threads','1','-ss',str(start),'-i',str(T/('dry.webm' if preview else 'recorrido.webm')),'-f','concat','-safe','0','-i',str(T/'cards.txt'),'-stream_loop','-1','-i',str(O/'musica-original.wav'),'-filter_complex_script',str(T/'filters.txt'),'-map','[out]','-map','[a]','-t',str(D),'-r','60','-c:v','libx264','-preset','veryfast','-crf','19','-c:a','aac','-b:a','160k','-movflags','+faststart','-progress',str(T/'render-progress.txt'),str(out)]
print('Rendering',D,'seconds,',len(events),'explanation cards',flush=True)
subprocess.run(cmd,check=True)
assert out.stat().st_size>1000000
out.replace(T/'preview.mp4' if preview else O/'Crazy-Kids-Recorrido-Explicado.mp4')
(T/'preview-chapters.json' if preview else O/'recorrido-capitulos.json').write_text(json.dumps({'duration':D,'events':events,'checks':meta['checks']},ensure_ascii=False,indent=2))
print('DONE',D,flush=True)
