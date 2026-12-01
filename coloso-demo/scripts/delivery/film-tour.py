"""30s 60fps camera edit around a real isolated browser workflow."""
import json,math,subprocess,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import film as brand
R=brand.ROOT;O=brand.OUT;W,H,FPS=1920,1080,60
meta=json.loads((R/'tmp/video-v2/events.json').read_text())
START=meta['start'];INTRO=2.2;MAIN=25.4;DURATION=30
events=[dict(e,time=max(0,e['time']-START)) for e in meta['events']]
video=R/'tmp/video-v2/tour.webm'
read=subprocess.Popen(['ffmpeg','-loglevel','error','-ss',str(START),'-i',str(video),'-vf','tpad=stop_mode=clone:stop_duration=1,fps=60','-t',str(MAIN),'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
out=R/'tmp/video-v2/new.mp4'
audio=R/'tmp/video-v2/audio.wav'
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(O/'musica-original.wav'),'-t','30','-af','afade=t=out:st=28:d=2',str(audio)],check=True)
writer=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','60','-i','-','-i',str(audio),'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-t','30',str(out)],stdin=subprocess.PIPE)
cx,cy,z=720.,450.,1.
small=brand.logo.copy();small.thumbnail((32,42))
def title(im,s,x,y,size=36,fill=brand.INK):ImageDraw.Draw(im).text((x,y),s,font=brand.font(size,True),fill=fill)
def opening(t,closing=False):
 im=Image.new('RGB',(W,H),'#F6F7FB');brand.particles(im,min(t*1.7,4),closing)
 im.paste(small,(90,62),small);title(im,'Crazy Kids',140,65,26)
 u=brand.ease(t/.9);x=90+int((1-u)*55)
 title(im,'Del pedido',x,310,86);title(im,'al empaque.',x,410,86)
 if closing:
  title(im,'Cada paso, más claro.',x,590,36,brand.PURPLE)
  title(im,'Demo navegable · Puesta en web: siguiente etapa.',x,680,26,brand.MUTED)
 else:title(im,'Un recorrido real por el demo.',x,590,32,brand.MUTED)
 return im
last=None
for i in range(DURATION*FPS):
 t=i/FPS
 if t<INTRO:im=opening(t)
 elif t<INTRO+MAIN:
  raw=read.stdout.read(1440*900*3)
  u=t-INTRO
  if len(raw)==1440*900*3:src=Image.frombytes('RGB',(1440,900),raw)
  elif u<MAIN-.1:raise RuntimeError('Browser recording ended early')
  # Retain the final frame across decoder timestamp rounding at the cut.
  e=events[0]
  for item in events:
   if item['time']<=u:e=item
  # Continuous damped camera: zoom out between task changes, move to the next control.
  gain=1-math.exp(-4.2/FPS)
  cx+=(e['x']-cx)*gain;cy+=(e['y']-cy)*gain;z+=(e['zoom']-z)*gain
  cw,ch=1440/z,900/z;left=max(0,min(1440-cw,cx-cw/2));top=max(0,min(900-ch,cy-ch/2))
  screen=src.transform((1392,870),Image.Transform.EXTENT,(left,top,left+cw,top+ch),Image.Resampling.BICUBIC)
  im=Image.new('RGB',(W,H),'#F6F7FB');d=ImageDraw.Draw(im)
  d.rounded_rectangle((254,129,1666,1019),18,fill='#E4E0ED')
  im.paste(screen,(264,136))
  im.paste(small,(70,37),small);title(im,e['label'],120,37,36)
  title(im,'Ejemplo en el software',1480,47,22,brand.MUTED)
  d=ImageDraw.Draw(im);d.line((80,1041,1840,1041),fill='#DDD8ED',width=3);d.line((80,1041,80+int(1760*t/DURATION),1041),fill=brand.PURPLE,width=4)
  last=im.copy()
  if u<.3:im=Image.blend(opening(INTRO),im,brand.ease(u/.3))
 else:
  im=opening(t-INTRO-MAIN,True)
  f=min(1,(t-INTRO-MAIN)/.3)
  if f<1:im=Image.blend(last,im,brand.ease(f))
 if i in [120,360,780,1200,1500,1710]:im.save(O/f'visuales/tour-{i}.jpg',quality=95)
 writer.stdin.write(im.tobytes())
 if i%(5*FPS)==0:print(f'{int(t)}/30s',flush=True)
writer.stdin.close();assert writer.wait()==0
read.stdout.close();read.wait()
assert out.stat().st_size>1000000
out.replace(O/'Crazy-Kids-Presentacion.mp4')
print('30 seconds / 60 fps ready',flush=True)
