#!/usr/bin/env python3
"""Original textured isometric South American aggregate stone-and-thatch depot.
Native 1254px transparent raster; no external artwork. Pillow authoring source."""
from PIL import Image,ImageDraw,ImageFilter
import random,math,sys
R=random.Random(81024);N=1254
im=Image.new('RGBA',(N,N));d=ImageDraw.Draw(im)
def p(x,y,z=0):return (round(627+(x-y)*88),round(795+(x+y)*50-z*150))
def poly(v,c,outline=None,w=1):d.polygon([p(*q) for q in v],fill=c,outline=outline,width=w)
def line(v,c,w=1):d.line([p(*q) for q in v],fill=c,width=w)
def rgb(c,j=8):
 v=R.gauss(0,j);return tuple(max(0,min(255,int(k+v+R.gauss(0,max(1,j/5))))) for k in c)
def lerp(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
def quad(a,b,c,e,u,v):return lerp(lerp(a,b,u),lerp(e,c,u),v)
def shaded(v,base):
 poly(v,base)
 for _ in range(2000):
  q=quad(*v,R.uniform(.015,.985),R.uniform(.02,.98));x,y=p(*q);r=R.choices([1,2,3],[8,3,1])[0];d.ellipse((x-r,y-r,x+r,y+r),fill=rgb(base,11))
shadow=Image.new('RGBA',im.size);sd=ImageDraw.Draw(shadow);sd.polygon([p(-3.65,-2.72,-.03),p(3.72,-2.72,-.03),p(3.72,2.85,-.03),p(-3.65,2.85,-.03)],fill=(35,27,18,125));im.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)));d=ImageDraw.Draw(im)
poly([(-3.42,-2.58,0),(3.53,-2.58,0),(3.53,2.62,0),(-3.42,2.62,0)],(111,99,73))
for i in range(14):
 for j in range(11):
  x=-3.42+i*.495;y=-2.58+j*.474
  if x<-3.25 or x>2.9 or y<-2 or y>1.8:
   a=R.uniform(.015,.045);b=R.uniform(.015,.045);v=[(x+a,y+b,.015),(x+.495-a,y+b,.015),(x+.495-a,y+.474-b,.015),(x+a,y+.474-b,.015)]
   c=rgb((153,139,107),17);poly(v,c,(111,94,70))
   for _ in range(22):
    q=quad(*v,R.uniform(.08,.92),R.uniform(.08,.92));px,py=p(*q);d.line((px,py,px+R.randint(1,4),py+R.randint(-1,1)),fill=rgb(c,13),width=1)
   line([v[0],v[1],v[2]],rgb((198,180,139),10),2)
X=2.95;Y=1.98;H=1.65
def wallface(axis):
 if axis=='y':coord=lambda u,z:(u,Y,z);lo,hi=-X,X;shade=(158,140,106)
 else:coord=lambda u,z:(X,u,z);lo,hi=-Y,Y;shade=(135,119,91)
 shaded([coord(lo,.04),coord(hi,.04),coord(hi,H),coord(lo,H)],shade)
 for row in range(7):
  z=.055+row*.228;end=min(z+.208,H);u=lo-(.23 if row%2 else 0)
  while u<hi:
   length=R.uniform(.34,.62);a=max(lo,u+.017);b=min(hi,u+length-.015)
   if b-a>.07:
    v=[coord(a,z+.02),coord(b,z+.01),coord(b-.015,end-.02),coord(a+.012,end)];c=rgb(shade,17);poly(v,c,(106,90,65));line([v[3],v[2]],rgb(tuple(min(255,k+36) for k in shade),10),3);line([v[0],v[3]],rgb(tuple(max(0,k-24) for k in shade),10),2)
    for _ in range(30):
     q=coord(R.uniform(a,b),R.uniform(z+.035,max(z+.036,end-.025)));px,py=p(*q);d.line((px,py,px+R.randint(1,3),py+R.randint(-1,1)),fill=rgb(c,18),width=1)
   u+=length
 line([coord(lo,.13),coord(hi,.13)],(84,72,52),6);line([coord(lo,H-.06),coord(hi,H-.06)],rgb(shade,8),5);return coord
side=wallface('y');front=wallface('x')
poly([(X,-Y,H),(X,Y,H),(X,0,2.95)],(132,109,78),(80,60,41),3)
for k in range(-5,6):
 y=k*.34;top=H+(2.95-H)*(1-abs(y)/Y)
 if top>H+.08:
  for _ in range(28):
   z=R.uniform(H+.04,top-.02);line([(X,y+R.uniform(-.12,.12),z),(X,y+R.uniform(-.12,.12),z+.03)],rgb((154,129,88),16),1)
for u in [-1.95,1.4]:
 v=[side(u-.25,.85),side(u+.25,.85),side(u+.25,1.35),side(u-.25,1.35)];poly(v,(55,43,29),(91,68,44),6);line([side(u-.3,.82),side(u+.3,.82)],(182,160,113),7);line([side(u-.28,1.38),side(u+.28,1.38)],(205,180,133),5)
 for k in [-.1,.1]:line([side(u+k,.88),side(u+k,1.32)],(114,84,45),3)
poly([front(-.76,.04),front(.76,.04),front(.76,1.34),front(-.76,1.34)],(43,34,22),(75,55,32),10)
for u in [-.85,.85]:
 line([front(u,.05),front(u,1.42)],(193,169,123),13);line([front(u-.035,.06),front(u-.035,1.42)],(113,91,60),3)
line([front(-.94,1.43),front(.94,1.43)],(203,176,128),13);line([front(-.94,1.47),front(.94,1.47)],(236,210,157),3)
for i in range(6):
 u=.35+i*.11;poly([(X+.055,u,.06),(X+.055,u+.1,.06),(X+.055,u+.1,1.27),(X+.055,u,1.27)],rgb((133,87,43),13),(74,47,24),2);line([(X+.06,u+.025,.12),(X+.06,u+.025,1.19)],rgb((175,119,61),10),2)
for z in [.35,1.04]:line([(X+.07,.34,z),(X+.07,.99,z)],(75,51,26),8)
roofH=3.06;eave=1.58;E=2.25;RX=3.24
def roof(u,v,sign=1):return (-RX+2*RX*u,sign*E*v,roofH+(eave-roofH)*v)
for sign,base in [(-1,(123,92,53)),(1,(171,128,69))]:
 poly([roof(0,0,sign),roof(1,0,sign),roof(1,1,sign),roof(0,1,sign)],base,(91,65,33),6)
 for band in range(13):
  v0=band/13;v1=(band+1)/13
  for i in range(850):
   u=R.random();du=R.uniform(-.003,.003);a=max(0,v0-R.uniform(0,.045));b=min(1.012,v1+R.uniform(.014,.075))
   if band==12:b=R.uniform(.985,1.025)
   tone=R.choices([-.25,-.12,.02,.20,.37],[1,4,5,4,1])[0]+.06*(1-v0);c=rgb(tuple(k*(1+tone) for k in base),12)
   q1=roof(u,a,sign);q2=roof(max(0,min(1,u+du)),b,sign);mid=lerp(q1,q2,.55);mid=(mid[0]+R.uniform(-.008,.008),mid[1],mid[2]);line([q1,mid,q2],c,R.choice([1,1,2,2,3]))
  if band>0:
   for i in range(90):
    u=i/90;v=v0+R.uniform(-.024,.024);line([roof(u,v,sign),roof(min(1,u+.007),v+.01,sign)],rgb(tuple(k*.7 for k in base),12),2)
 for i in range(350):
  u=i/349;line([roof(u,.96,sign),roof(u,1.025+R.uniform(-.02,.028),sign)],rgb(base,22),R.choice([1,1,2,3]))
line([roof(0,0),roof(1,0)],(88,59,31),12);line([roof(0,0),roof(1,0)],(198,150,82),6)
for i in range(9):
 x=-RX+i*(RX*2/8);line([(x,-.12,roofH-.08),(x,0,roofH+.025),(x,.18,roofH-.11)],(93,64,32),6);line([(x-.025,-.12,roofH-.08),(x-.025,0,roofH+.025),(x-.025,.18,roofH-.11)],(210,162,91),2)
for sign in [-1,1]:
 line([roof(1,0,sign),roof(1,1,sign)],(87,55,30),9);line([roof(1,0,sign),roof(1,1,sign)],(174,122,56),4)
 for f in range(35):
  v=f/35;line([roof(.997,v,sign),roof(1.006,min(1,v+.018),sign)],rgb((218,160,81),20),2)
# Blue team-tint textile, gold original diamond motif.
poly([(X+.08,-.29,2.13),(X+.08,.29,2.13),(X+.08,.29,1.54),(X+.08,0,1.44),(X+.08,-.29,1.54)],(29,82,159),(85,57,28),4)
for j in range(22):
 z=1.53+j*.027;line([(X+.09,-.26,z),(X+.09,.26,z)],rgb((33,81,143),12),1)
line([(X+.1,-.24,1.56),(X+.1,-.24,2.1),(X+.1,.24,2.1),(X+.1,.24,1.56)],(213,172,76),5)
poly([(X+.1,0,2.02),(X+.1,.12,1.85),(X+.1,0,1.68),(X+.1,-.12,1.85)],(223,181,64),(117,81,39),2)
# Side lean-to supply work porch.
for xx in [-2.8,-.85]:
 line([(xx,2.62,.03),(xx,2.62,1.12)],(80,54,28),12);line([(xx-.025,2.62,.06),(xx-.025,2.62,1.10)],(182,126,62),4)
line([(-2.86,2.64,1.12),(-.79,2.64,1.12)],(97,67,34),11);line([(-2.86,2.64,1.16),(-.79,2.64,1.16)],(188,136,69),4)
poly([(-2.95,1.98,1.42),(-.72,1.98,1.42),(-.72,2.82,1.13),(-2.95,2.82,1.13)],(138,99,49),(89,60,30),3)
for i in range(800):
 xx=R.uniform(-2.95,-.72);u=R.uniform(0,.86);v=min(1.03,u+R.uniform(.12,.32));line([(xx,1.98+.84*u,1.42-.29*u),(xx+R.uniform(-.012,.012),1.98+.84*v,1.42-.29*v)],rgb((168,125,62),24),R.choice([1,2,3]))
line([(-2.94,2.84,1.12),(-.73,2.84,1.12)],(92,63,31),3)
line([(-2.7,2.17,.4),(-1.03,2.17,.4)],(96,62,30),11);line([(-2.7,2.17,.44),(-1.03,2.17,.44)],(169,119,57),4)
for j in range(3):
 for i in range(4):
  x=-2.45+i*.11;z=.47+j*.085;line([(x,2.12,z),(x,2.5,z)],rgb((104,74,40),13),5);cx,cy=p(x,2.5,z);d.ellipse((cx-3,cy-3,cx+3,cy+3),fill=rgb((185,141,79),10),outline=(89,59,29))
def basket(x,y,rad=.24,h=.3):
 cx,cy=p(x,y,0);rx=int(rad*98*1.3);ry=int(rad*54*1.3);t=int(h*155)
 d.ellipse((cx-rx-5,cy-ry-3,cx+rx+5,cy+ry+4),fill=(74,55,30,135))
 d.rounded_rectangle((cx-rx,cy-t,cx+rx,cy+ry//2),radius=rx//3,fill=(146,98,47),outline=(79,51,27),width=3)
 for i in range(8):
  y0=cy-t+int(i*(t+ry//2)/8);d.arc((cx-rx,y0-ry//2,cx+rx,y0+ry//2),0,180,fill=rgb((196,141,73),10),width=2)
 d.ellipse((cx-rx,cy-t-ry//2,cx+rx,cy-t+ry//2),fill=(98,62,31),outline=(203,153,85),width=4)
 for _ in range(90):
  dx=R.uniform(-.85,.85)*rx;dy=R.uniform(-.7,.7)*ry/2
  if (dx/rx)**2+(dy/(ry/2))**2<.8:d.ellipse((cx+dx-2,cy-t+dy-1,cx+dx+2,cy-t+dy+1),fill=rgb((222,175,96),18))
def sack(x,y,r=.24,h=.43):
 cx,cy=p(x,y,0);rx=int(r*100);height=int(h*155);d.ellipse((cx-rx-3,cy-4,cx+rx+3,cy+8),fill=(67,52,32,130))
 d.polygon([(cx-rx*.7,cy),(cx-rx,cy-height*.3),(cx-rx*.7,cy-height*.78),(cx-rx*.22,cy-height),(cx+rx*.24,cy-height),(cx+rx*.78,cy-height*.76),(cx+rx,cy-height*.23),(cx+rx*.65,cy)],fill=(161,133,82),outline=(87,63,39),width=3)
 d.ellipse((cx-rx*.72,cy-height+9,cx+rx*.25,cy-8),fill=(188,159,105));d.line((cx-rx*.6,cy-9,cx-rx*.18,cy-15,cx+rx*.22,cy-9),fill=(121,95,56),width=2);d.line((cx-rx*.18,cy-height+2,cx+rx*.18,cy-height+2),fill=(74,51,29),width=4)
 for _ in range(85):
  dx=R.uniform(-rx*.65,rx*.65);dy=R.uniform(-height*.75,-8)
  if abs(dx)/rx+abs(dy+height/2)/height<1:d.point((cx+dx,cy+dy),fill=rgb((183,153,101),22))
for x,y,r,h in [(3.25,1.63,.24,.31),(3.28,2.04,.22,.29),(2.46,2.24,.28,.31),(-2.35,2.27,.26,.36),(-2.72,2.22,.21,.27)]:basket(x,y,r,h)
for x,y,r,h in [(3.1,-1.57,.21,.48),(3.2,-1.22,.23,.39),(3.24,1.08,.19,.42),(1.98,2.32,.24,.42),(-1.57,2.19,.21,.43)]:sack(x,y,r,h)
for _ in range(100):
 x=R.uniform(-3.2,3.36);y=R.choice([-2.5,2.53]);cx,cy=p(x,y,.025);d.line((cx,cy,cx+R.randint(-4,4),cy-R.randint(2,10)),fill=rgb((105,112,57),15),width=1)
pix=im.load()
for y in range(N):
 for x in range(N):
  r,g,b,a=pix[x,y]
  if a>245:
   delta=R.randint(-5,5);pix[x,y]=(max(0,min(255,r+delta)),max(0,min(255,g+delta)),max(0,min(255,b+delta)),a)
im.save(sys.argv[1] if len(sys.argv)>1 else 'settlement-original.png')
