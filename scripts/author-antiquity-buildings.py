#!/usr/bin/env python3
"""Original shared Antiquity building bases. Native 1254px RGBA, no external art.
Usage: python scripts/author-antiquity-buildings.py OUTPUT_DIRECTORY
Architectural motifs are original fictional designs and intentionally shared
across the early preview factions; not copied historical-game assets.
"""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import math, random, sys

N=1254
OUT=Path(sys.argv[1] if len(sys.argv)>1 else '.')
OUT.mkdir(parents=True,exist_ok=True)

def author(kind):
 R=random.Random(540198 if kind=='rorAcademy' else 294403)
 im=Image.new('RGBA',(N,N)); d=ImageDraw.Draw(im)
 academy=kind=='rorAcademy'
 def p(q):
  x,y,z=q
  return round(627+(x-y)*87),round(790+(x+y)*49-z*143)
 def col(c,noise=8):
  v=R.gauss(0,noise)
  return tuple(max(0,min(255,round(k+v+R.gauss(0,max(1,noise/5))))) for k in c)
 def tint(c,s):return tuple(max(0,min(255,round(k*s))) for k in c)
 def poly(v,c,edge=None,w=1):d.polygon([p(q) for q in v],fill=c,outline=edge,width=w)
 def line(v,c,w=1):d.line([p(q) for q in v],fill=c,width=w,joint='curve')
 def lerp(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
 def quad(v,u,w):return lerp(lerp(v[0],v[1],u),lerp(v[3],v[2],u),w)
 def surface(v,c,density=1250):
  poly(v,c)
  for _ in range(density):
   q=quad(v,R.uniform(.018,.982),R.uniform(.02,.98));x,y=p(q);r=R.choices([1,2,3],[10,3,1])[0]
   d.line((x,y,x+r*R.choice([1,2]),y+R.choice([-1,0,1])),fill=col(c,11),width=r)
 def flat(x0,x1,y0,y1,z,c):
  v=[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)]
  surface(v,c,250);line(v+[v[0]],tint(c,.6),2)
 def block(x0,x1,y0,y1,z0,z1,c):
  # Draw visible eastern and southern faces, then upper stone.
  v=[(x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1)]
  surface(v,tint(c,.89),300)
  v2=[(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)]
  surface(v2,tint(c,.69),250)
  flat(x0,x1,y0,y1,z1,c)
  line([v[3],v[2],v2[3]],tint(c,1.10),3)
 def face(axis,u0,u1,z0,z1,k,c,course=.25,stone=.54):
  q=lambda u,z:(k,u,z) if axis=='x' else (u,k,z)
  surface([q(u0,z0),q(u1,z0),q(u1,z1),q(u0,z1)],c,2200)
  row=0;z=z0
  while z<z1-.04:
   zz=min(z1,z+course);u=u0-(stone*.5 if row%2 else 0)
   while u<u1:
    t=R.uniform(stone*.78,stone*1.18);lo=max(u0,u+.015);hi=min(u1,u+t-.015)
    if hi-lo>.04:
     v=[q(lo,z+.012),q(hi,z+.012),q(hi,zz-.012),q(lo,zz-.012)]
     stonecol=col(c,10);surface(v,stonecol,45)
     line([v[0],v[1]],tint(c,.66),2)
     line([v[3],v[2]],col(tint(c,1.14),4),2)
     line([v[0],v[3]],tint(c,.82),1)
     if R.random()<.13:
      a=R.uniform(.25,.8);s=quad(v,a,.22);e=quad(v,min(.96,a+.10),.48)
      line([s,e],tint(stonecol,.77),1)
    u+=t
   z=zz;row+=1
  return q
 def column(x,y,z,h=.95,r=.16):
  # Fluted cylindrical stone column on shaped plinth and capital.
  base=(209,190,145)
  block(x-r*1.45,x+r*1.45,y-r*1.45,y+r*1.45,z,z+.10,base)
  c0,t0=p((x,y,z+.08));c1,t1=p((x,y,z+h-.10))
  radius=round(r*101)
  for n in range(-radius,radius+1):
   k=n/radius;lighting=.65+.36*math.sqrt(max(0,1-k*k))-.15*k
   if (n+radius)%6 in (0,1):lighting*=.87
   d.line((c0+n,t0,c1+round(n*.83),t1),fill=col(tint(base,lighting),3),width=2)
  for z1,wide in [(z+.1,1.03),(z+h-.12,1.04),(z+h-.06,1.28)]:
   cx,cy=p((x,y,z1));rx=round(radius*wide);ry=max(3,round(rx*.43))
   d.ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=col(base,5),outline=tint(base,.57),width=2)
   d.arc((cx-rx+2,cy-ry+2,cx+rx-2,cy+ry-2),190,330,fill=tint(base,1.13),width=3)
  block(x-r*1.45,x+r*1.45,y-r*1.45,y+r*1.45,z+h-.035,z+h+.055,base)
 def window(axis,q,u,z,w=.26,h=.5):
  v=[q(u-w/2,z),q(u+w/2,z),q(u+w/2,z+h),q(u-w/2,z+h)]
  poly(v,(44,37,30),(98,74,42),5)
  line([q(u-w*.64,z),q(u+w*.64,z)],(216,195,147),8)
  line([q(u-w*.63,z+h+.02),q(u+w*.63,z+h+.02)],(225,205,160),7)
  line([q(u,z+.02),q(u,z+h)],(111,81,49),4)
 def door(q,u,z,w=.85,h=1.06):
  v=[q(u-w/2,z),q(u+w/2,z),q(u+w/2,z+h),q(u-w/2,z+h)]
  poly(v,(48,35,24),(86,66,45),8)
  for i in range(8):
   a=u-w*.48+i*w*.12;b=a+w*.105
   poly([q(a,z+.015),q(b,z+.015),q(b,z+h-.07),q(a,z+h-.07)],col((119,76,42),12),(72,49,29),2)
   line([q(a+.025,z+.05),q(a+.025,z+h-.10)],col((169,117,72),10),2)
  for v in [z+.2,z+h-.23]:line([q(u-w*.47,v),q(u+w*.47,v)],(59,45,34),8)
  for n in [-1,1]:line([q(u+n*w*.62,z),q(u+n*w*.62,z+h+.10)],(199,180,133),12)
  line([q(u-w*.66,z+h+.13),q(u+w*.66,z+h+.13)],(224,200,151),11)
  cx,cy=p(q(u+w*.15,z+.47));d.ellipse((cx-5,cy-5,cx+5,cy+5),fill=(211,163,75),outline=(79,53,28),width=2)
 def tile_roof(x0,x1,y0,y1,eave,ridge,hip):
  # Clay tiles with staggered laps, curved highlights, shadows and ridge caps.
  mid=(y0+y1)*.5
  ridge0=x0+hip;ridge1=x1-hip
  for y,base in [(y0,(135,77,49)),(y1,(177,98,52))]:
   q=lambda u,v:lerp((ridge0+(ridge1-ridge0)*u,mid,ridge),(x0+(x1-x0)*u,y,eave),v)
   surface([q(0,0),q(1,0),q(1,1),q(0,1)],base,1600)
   n=20;m=13
   for row in range(m):
    lo=row/m;hi=(row+1)/m
    for j in range(n+1):
     u0=max(0,(j-(.5 if row%2 else 0))/n);u1=min(1,u0+1/n-.003)
     if u1-u0<.009:continue
     v=[q(u0,lo),q(u1,lo),q(u1,hi),q(u0,hi)];c=col(base,13)
     poly(v,c)
     line([v[0],v[3]],tint(c,.60),3)
     line([quad(v,.24,.07),quad(v,.24,.91)],tint(c,1.23),4)
     line([v[3],v[2]],tint(c,.66),2)
     for _ in range(7):
      a=R.random();b=R.random();line([quad(v,a,b),quad(v,min(.98,a+.06),min(.98,b+.10))],col(c,15),1)
   line([q(0,1),q(1,1)],tint(base,.60),10)
   line([q(0,1),q(1,1)],tint(base,1.12),4)
  if hip:
   for x,ridgeX,base in [(x0,ridge0,(142,80,48)),(x1,ridge1,(127,71,44))]:
    q=lambda u,v:lerp((ridgeX,mid,ridge),(x,y0+(y1-y0)*u,eave),v)
    poly([q(0,0),q(0,1),q(1,1)],base,tint(base,.58),4)
    for row in range(13):
     lo=row/13;hi=(row+1)/13;n=max(2,round(20*hi))
     for j in range(n):
      a=j/n;b=(j+1)/n
      v=[q(a,lo),q(b,lo),q(b,hi),q(a,hi)];c=col(base,13);poly(v,c)
      line([v[0],v[3]],tint(c,.64),2);line([quad(v,.3,0),quad(v,.3,1)],tint(c,1.22),3)
      line([v[3],v[2]],tint(c,.7),2)
    for u in [0,1]:
     line([q(u,0),q(u,1)],tint(base,.60),9);line([q(u,0),q(u,1)],tint(base,1.15),4)
  for j in range(22):
   a=ridge0+(ridge1-ridge0)*j/22;b=ridge0+(ridge1-ridge0)*(j+1)/22
   line([(a,mid,ridge+.04),(b,mid,ridge+.04)],col((103,59,35),8),12)
   line([(a,mid,ridge+.05),(b,mid,ridge+.05)],col((196,123,66),8),6)
 def banner(x,y,z,w=.54,h=.8,diamond=False):
  # Saturated royal blue areas retain the shared runtime team recolouring.
  q=lambda u,v:(x,y+u,z+v)
  v=[q(-w/2,0),q(w/2,0),q(w/2,-h*.80),q(0,-h),q(-w/2,-h*.80)]
  poly(v,(26,76,174),(81,53,30),4)
  for j in range(25):
   a=-w/2+.015+j*(w-.03)/24
   b=-h*(.8+.20*(1-abs(a)*2/w))
   line([q(a,-.025),q(a,b+.028)],col((30,76,158),10),2)
  line([q(-w/2+.055,-.04),q(-w/2+.055,-h*.80),q(0,-h+.065),q(w/2-.055,-h*.80),q(w/2-.055,-.04)],(225,176,67),4)
  a=.13
  if diamond:poly([q(0,-h*.23),q(a,-h*.46),q(0,-h*.70),q(-a,-h*.46)],(222,184,77),(109,75,32),2)
  else:
   # Geometric civic seal, not an historical imperial emblem.
   poly([q(0,-h*.26),q(a,-h*.35),q(a,-h*.56),q(0,-h*.67),q(-a,-h*.56),q(-a,-h*.35)],(224,181,70),(105,70,29),3)
   line([q(-a*.6,-h*.48),q(a*.6,-h*.48)],(38,76,153),3)
  line([q(-w*.72,.02),q(w*.72,.02)],(84,61,38),10)
  line([q(-w*.73,.033),q(w*.73,.033)],(203,154,77),4)
 def urn(x,y,z=.15,r=.16,h=.38):
  cx,cy=p((x,y,z));rx=round(r*100);hh=round(h*143)
  c=(156,86,45);d.ellipse((cx-rx-4,cy-5,cx+rx+4,cy+5),fill=(82,63,43))
  d.polygon([(cx-rx*.52,cy),(cx-rx,cy-hh*.35),(cx-rx*.73,cy-hh*.75),(cx-rx*.43,cy-hh*.81),(cx-rx*.43,cy-hh),(cx+rx*.43,cy-hh),(cx+rx*.43,cy-hh*.81),(cx+rx*.73,cy-hh*.75),(cx+rx,cy-hh*.35),(cx+rx*.52,cy)],fill=c,outline=(91,53,30))
  for i in range(-rx,rx):
   k=i/rx; shade=.74+.27*math.sqrt(max(0,1-k*k))-.19*k
   if abs(i)<rx*.80:d.line((cx+i,cy-hh*.7,cx+i*.65,cy-4),fill=col(tint(c,shade),3),width=3)
  d.ellipse((cx-rx*.56,cy-hh-4,cx+rx*.56,cy-hh+5),fill=(66,42,26),outline=(198,116,64),width=3)
  d.arc((cx-rx*.95,cy-hh*.85,cx+rx*.95,cy-hh*.20),0,180,fill=(106,61,31),width=3)
 # Base / fine paving on stone-faced plinth with a slight contact shadow.
 shade=Image.new('RGBA',im.size);sd=ImageDraw.Draw(shade)
 sd.polygon([p((-3.19,-2.82,-.03)),p((3.42,-2.82,-.03)),p((3.42,2.82,-.03)),p((-3.19,2.82,-.03))],fill=(36,29,19,118))
 im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(13)));d=ImageDraw.Draw(im)
 block(-3.15,3.24,-2.75,2.75,.00,.15,(166,150,116))
 for i in range(13):
  for j in range(11):
   x=-3.12+i*.485;y=-2.72+j*.486
   a=R.uniform(.012,.024);b=R.uniform(.012,.025)
   v=[(x+a,y+b,.16),(x+.481-a,y+b,.16),(x+.481-a,y+.481-b,.16),(x+a,y+.481-b,.16)]
   c=col((174,158,122) if academy else (194,177,138),12)
   surface(v,c,38);line([v[3],v[2]],tint(c,.78),2);line([v[0],v[1]],tint(c,1.14),2)
 # The rear hall rests on stepped limestone foundations. Side walls use
 # hand-drawn chipped ashlar, with darker east faces.
 x0=-2.78;x1=.26 if academy else 1.04;y0=-2.04;y1=2.04
 z0=.34;top=1.82 if academy else 2.16
 block(x0-.15,x1+.22,y0-.15,y1+.15,.16,.31,(213,194,151))
 block(x0-.07,x1+.12,y0-.05,y1+.05,.31,z0,(219,199,154))
 side=face('y',x0,x1,z0,top,y1,(192,177,141),.31,.59)
 front=face('x',y0,y1,z0,top,x1,(161,145,114),.31,.55)
 for x in [-2.21,-1.21,-.22]:
  if x<x1-.3:window('y',side,x,z0+.60,.32,.53)
 for u in [-1.41,1.41]:window('x',front,u,z0+.40,.34,.57)
 door(front,0,z0,.91,1.14)
 # Distinct martial academy and civic centre silhouettes.
 if academy:
  # Rectangular gable with shallow training portico and ceramic roof.
  poly([(x1,y0,top),(x1,y1,top),(x1,0,top+.75)],(180,163,124),(94,75,47),3)
  line([(x1,y0+.12,top+.02),(x1,0,top+.68),(x1,y1-.12,top+.02)],(218,195,151),11)
  tile_roof(x0-.16,x1+.12,y0-.15,y1+.15,top+.04,top+.86,0)
  porchX=x1+.78
  for y in [-1.65,-.6,.6,1.65]:column(porchX,y,.33,1.38,.14)
  block(x1-.04,porchX+.22,-1.94,1.94,1.71,1.84,(213,193,151))
  # Dark red awning/tiles, slender stone cap; no spurious second roof ridge.
  surface([(x1-.06,-2.0,2.02),(porchX+.28,-2.0,1.85),(porchX+.28,2.0,1.85),(x1-.06,2.0,2.02)],(153,83,46),1200)
  for y in range(-18,19):
   t=y/10
   line([(x1-.06,t,2.02),(porchX+.28,t,1.85)],col((192,110,60),14),3)
  banner(porchX+.25,0,1.82,.59,.64,True)
  # Open practice yard: distinct equipment rack, ringed shields, pale sand.
  flat(1.5,2.91,-2.3,.52,.17,(184,157,104))
  for _ in range(600):
   x=R.uniform(1.56,2.85);y=R.uniform(-2.25,.47);cx,cy=p((x,y,.18));d.ellipse((cx,cy,cx+2,cy+1),fill=col((176,142,88),18))
  # A low timber weapon rack and two round hoplite shields.
  for y in [-2.1,-.91]:line([(2.55,y,.18),(2.55,y,.96)],(89,59,30),13)
  line([(2.55,-2.18,.77),(2.55,-.83,.77)],(119,78,38),13)
  line([(2.55,-2.12,.81),(2.55,-.86,.81)],(191,139,70),4)
  for i in range(5):
   y=-2.02+i*.21
   line([(2.58,y,.22),(2.6,y+.05,1.39)],(110,78,43),4)
   line([(2.6,y+.05,1.39),(2.62,y+.055,1.59)],(198,199,183),4)
  for j,y in enumerate([.98,1.75]):
   cx,cy=p((2.51,y,.52));colors=[(153,99,50),(133,96,45)]
   d.ellipse((cx-29,cy-36,cx+29,cy+36),fill=colors[j],outline=(83,62,36),width=5)
   d.ellipse((cx-22,cy-27,cx+22,cy+27),fill=(27,78,162),outline=(207,164,76),width=5)
   d.ellipse((cx-8,cy-9,cx+8,cy+9),fill=(211,180,103),outline=(99,65,34),width=3)
  for x,y in [(1.25,2.31),(1.63,2.31),(2.9,2.17)]:urn(x,y,r=.19,h=.38)
 else:
  # Civic hall: taller chamber, limestone tiered podium, grand columnade,
  # rust-red hip roof, independent blue civic seal and broad stone steps.
  for z in [top-.32,top-.17]:
   line([side(x0,z),side(x1,z)],(222,199,149),13)
   line([front(y0,z),front(y1,z)],(193,169,122),11)
  tile_roof(x0-.20,x1+.18,y0-.19,y1+.19,top+.03,top+1.02,.68)
  porchX=x1+.89
  for y in [-1.58,-.53,.53,1.58]:column(porchX,y,.34,1.75,.19)
  block(x1-.08,porchX+.3,-1.97,1.97,2.06,2.23,(220,200,156))
  block(x1-.13,porchX+.34,-2.04,2.04,2.23,2.30,(233,214,174))
  # Triangular portico pediment, carved frieze and gilded civic medallion.
  poly([(porchX+.34,-2.04,2.30),(porchX+.34,2.04,2.30),(porchX+.34,0,2.86)],(183,163,120),(108,87,51),5)
  line([(porchX+.35,-2.04,2.32),(porchX+.35,0,2.90),(porchX+.35,2.04,2.32)],(239,222,180),13)
  line([(porchX+.37,-1.83,2.35),(porchX+.37,1.83,2.35)],(216,188,132),7)
  cx,cy=p((porchX+.36,0,2.57));d.ellipse((cx-17,cy-21,cx+17,cy+21),fill=(211,166,74),outline=(108,76,35),width=5)
  d.ellipse((cx-8,cy-10,cx+8,cy+10),fill=(70,94,126),outline=(233,186,81),width=2)
  for u in [-1.72,1.72]:banner(porchX+.36,u,2.05,.46,.72)
  for i in range(4):
   xx=porchX+.17+i*.23
   block(xx,xx+.24,-1.44-i*.055,1.44+i*.055,.16,.35-i*.050,(202,181,135))
  for x,y in [(2.63,2.18),(2.92,2.38),(2.63,-2.18),(2.95,-2.34)]:
   urn(x,y,r=.20,h=.43)
  # Two decorative flag poles near the back roof, visible team control at play scale.
  px=-.71;py=-2.26
  line([(px,py,top+.03),(px,py,3.50)],(91,63,34),7)
  line([(px-.018,py,top+.04),(px-.018,py,3.49)],(211,167,83),3)
  poly([(px,py,3.45),(px+.59,py,3.39),(px+.43,py,3.16),(px,py,3.27)],(28,77,168),(76,54,33),3)
 # Sparse irregular ground texture at front edge; no external ground plane.
 for _ in range(135):
  x=R.uniform(-2.95,3.13);y=R.choice([-2.64,2.64]);cx,cy=p((x,y,.16))
  if R.random()<.40:
   d.line((cx,cy,cx+R.randint(-5,5),cy-R.randint(2,10)),fill=col((113,117,67),15),width=1)
  else:d.point((cx,cy),fill=col((152,132,99),13))
 pix=im.load()
 for y in range(N):
  for x in range(N):
   r,g,b,a=pix[x,y]
   if a>245:
    v=R.randint(-4,4);pix[x,y]=(max(0,min(255,r+v)),max(0,min(255,g+v)),max(0,min(255,b+v)),a)
 im.save(OUT/(kind+'.png'))
 print(kind,im.getbbox())

for kind in ('rorAcademy','rorGovernment'):author(kind)
