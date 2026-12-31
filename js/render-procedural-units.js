/* Original procedural unit, siege and ship fallback sprites; source moved unchanged. */
const MP={vil:{cloth:'#b99a62',pant:'#6a4a2a',helm:'hat',wpn:'pick'},mil:{cloth:'#8e939c',pant:'#4a4a52',helm:'helm',wpn:'sword',shield:'round',mail:1,tab:1},spear:{cloth:'#9a8a6a',pant:'#4a4034',helm:'cone',wpn:'spear',shield:'kite',tab:1},arc:{cloth:'#4f7a3a',pant:'#4a3a24',helm:'hood',wpn:'bow',quiv:1},xbow:{cloth:'#6a5a46',pant:'#3a3a40',helm:'kettle',wpn:'xbow',mail:1,tab:1},skirm:{cloth:'#9ccf7a',pant:'#5a4a30',helm:'band',wpn:'jav'},hcan:{cloth:'#4a3a3a',pant:'#2a2a30',helm:'tall',wpn:'gun'},mon:{cloth:'#7a4aa0',pant:'#7a4aa0',helm:'cowl',wpn:'staff',robe:1},king:{cloth:'#8a3fb0',pant:'#4a2a60',helm:'crown',wpn:'scepter',cape:'#a02020',robe:1},axe:{cloth:'#a07040',pant:'#5a4030',helm:'helm',wpn:'axe',shield:'round'},lbow:{cloth:'#2f5a2a',pant:'#3a3020',helm:'feather',wpn:'lbow',quiv:1},tk:{cloth:'#d0d0d8',pant:'#8a8a92',helm:'great',wpn:'sword',shield:'kite',mail:1,tab:1,cape:'#f2f2f2'},woad:{cloth:'#4a7ab0',pant:'#6a4a2a',helm:'band',wpn:'axe'},bers:{cloth:'#a05a3a',pant:'#4a3a2a',helm:'helm',wpn:'axe',shield:'round'},jan:{cloth:'#3a5a9a',pant:'#2a2a30',helm:'tall',wpn:'gun'},chuko:{cloth:'#a04a3a',pant:'#3a3030',helm:'kettle',wpn:'xbow'},saml:{cloth:'#a03030',pant:'#2a2a30',helm:'helm',wpn:'sword',mail:1}};
// Original classical preview silhouettes: round aspis shields, spear and bow
// Immortals, bronze-clad commanders and red-cloaked Spartan infantry.
Object.assign(MP,{
 hoplite:{cloth:'#bd9b5b',pant:'#6e4e34',helm:'cone',wpn:'spear',shield:'round',mail:1,tab:1},
 immortal:{cloth:'#719077',pant:'#565d47',helm:'band',wpn:'spear',shield:'round',tab:1},
 immortalBow:{cloth:'#719077',pant:'#565d47',helm:'band',wpn:'bow',quiv:1,tab:1},
 strategos:{cloth:'#557fa2',pant:'#66513b',helm:'helm',wpn:'sword',shield:'round',cape:'#c6b68d',mail:1,tab:1},
 hippeus:{cloth:'#b48b4f',pant:'#66513b',helm:'great',wpn:'spear',shield:'round',cape:'#a33e36',mail:1,tab:1},
 polemarch:{cloth:'#b0935c',pant:'#5d4d3a',helm:'cone',wpn:'sword',shield:'round',cape:'#8c2d2c',mail:1,tab:1},
 phalangite:{cloth:'#b8a165',pant:'#6e5639',helm:'cone',wpn:'spear',shield:'round',mail:1,tab:1},
 rhomphaia:{cloth:'#a37857',pant:'#4d3c2f',helm:'band',wpn:'sword',cape:'#7d5439',tab:1},
 pattiyodha:{cloth:'#719569',pant:'#615237',helm:'band',wpn:'lbow',quiv:1,tab:1}
});
function man(g,k,tc,st,fr,sit){const o=MP[k]||MP.mil,ph=fr/4*6.2832,mv=st===1,lg=mv?Math.sin(ph)*4.5:0,bob=mv?Math.abs(Math.sin(ph))*1.4:0,hy=-28-bob,sw=st===2?(fr?1:0):0,wk=st===3?(fr?1:-1):0,E='#1a1410';
if(o.cape)pg(g,[[-5,hy+4],[5,hy+4],[7,-6],[-7-lg*.3,-6]],shd(o.cape,.8),E,.6);
if(o.robe)pg(g,[[-5.5,-18-bob],[5.5,-18-bob],[8,-1],[-8,-1]],lin(g,-8,0,8,0,shd(o.cloth,.7),shd(o.cloth,1.1)),E,.8);
else if(!sit)for(const s of[-1,1]){const l=s*lg;g.strokeStyle='#241a12';g.lineWidth=4.2;g.beginPath();g.moveTo(s*2.5,-15-bob);g.lineTo(s*2.5+l*.4,-7);g.lineTo(s*2.8+l,-1.5);g.stroke();g.strokeStyle=o.pant;g.lineWidth=3;g.beginPath();g.moveTo(s*2.5,-15-bob);g.lineTo(s*2.5+l*.4,-7);g.lineTo(s*2.8+l,-2);g.stroke();g.fillStyle='#2e2016';g.beginPath();g.ellipse(s*2.8+l+1,-1,3.2,1.7,0,0,7);g.fill()}
if(o.quiv){pg(g,[[-6,hy+6],[-3,hy+4],[-1,-14],[-4,-12]],'#6a4a2a',E,.6);g.fillStyle='#d8d8d8';for(const x of[-5,-4,-3])g.fillRect(x,hy+2,.8,3)}
pg(g,[[-5.5,-15-bob],[5.5,-15-bob],[6.3,hy+6],[0,hy+4],[-6.3,hy+6]],lin(g,-6,0,6,0,shd(o.cloth,.78),shd(o.cloth,1.15)),E,.8);
if(o.mail){g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=.6;for(let y=hy+8;y<-16-bob;y+=2.2){g.beginPath();g.moveTo(-5.2,y);g.lineTo(5.2,y);g.stroke()}}
if(o.tab)pg(g,[[-3.6,hy+6],[3.6,hy+6],[4,-9-bob],[-4,-9-bob]],tc,E,.6);
g.fillStyle='#4a3420';g.fillRect(-5.6,-17.5-bob,11.2,1.8);g.fillStyle='#c9a24a';g.fillRect(-1,-17.5-bob,2,1.8);/* Small cloth construction details improve unit readability without changing gameplay. */g.strokeStyle='rgba(255,232,180,.38)';g.lineWidth=.65;g.beginPath();g.moveTo(-3.8,-14-bob);g.lineTo(-3.8,hy+3);g.moveTo(3.8,-14-bob);g.lineTo(3.8,hy+3);g.stroke();g.strokeStyle='rgba(30,20,12,.48)';g.lineWidth=.7;g.beginPath();g.moveTo(-5.2,-3.1);g.lineTo(5.2,-3.1);g.stroke();if(o.mail||o.tab){g.fillStyle='#d6c28b';for(const rx of[-3.8,3.8]){g.beginPath();g.arc(rx,-14-bob,0.65,0,6.2832);g.fill()}}
const hg=g.createRadialGradient(-1.2,hy-6.5,.8,0,hy-5,6);hg.addColorStop(0,'#f8d6b6');hg.addColorStop(1,'#c4926c');g.fillStyle=hg;g.beginPath();g.arc(0,hy-5,4.5,0,7);g.fill();g.strokeStyle=E;g.lineWidth=.7;g.stroke();g.fillStyle='#2a1a10';g.fillRect(1.4,hy-5.8,1,1.1);
switch(o.helm){case'hat':g.fillStyle='#dcc680';g.beginPath();g.ellipse(0,hy-8,8.2,2.6,0,0,7);g.fill();g.strokeStyle=E;g.lineWidth=.7;g.stroke();g.beginPath();g.arc(0,hy-9,4.6,Math.PI,0);g.fill();g.stroke();break;
case'helm':case'great':case'kettle':{const gr=lin(g,-5,0,5,0,'#6a6e78','#e2e4ea');g.fillStyle=gr;g.beginPath();g.arc(0,hy-6,5.2,Math.PI,0);g.fill();g.strokeStyle=E;g.lineWidth=.8;g.stroke();if(o.helm==='great'){g.fillRect(-5.2,hy-12,10.4,9);g.strokeRect(-5.2,hy-12,10.4,9);g.fillStyle='#111';g.fillRect(-4,hy-8,8,1.2)}else if(o.helm==='kettle'){g.beginPath();g.ellipse(0,hy-6.5,7.4,1.8,0,0,7);g.fill();g.stroke()}else{g.fillStyle='#8a8e98';g.fillRect(2,hy-6,1.4,4)}break}
case'cone':pg(g,[[-5,hy-6],[5,hy-6],[0,hy-16]],lin(g,-5,0,5,0,'#7a7e88','#d0d2d8'),E,.8);break;
case'hood':g.fillStyle='#3f6a2a';g.beginPath();g.arc(0,hy-6,5.4,Math.PI,0);g.fill();g.strokeStyle=E;g.lineWidth=.8;g.stroke();pg(g,[[-5,hy-6],[0,hy-14],[5,hy-6]],'#3f6a2a',E,.7);break;
case'band':g.fillStyle='#4a3020';g.beginPath();g.arc(0,hy-6,4.8,Math.PI,0);g.fill();g.fillStyle=tc;g.fillRect(-4.6,hy-8,9.2,2);break;
case'tall':g.fillStyle='#2a2a30';g.fillRect(-4,hy-14,8,9);g.fillRect(-6,hy-6,12,1.6);break;
case'cowl':g.fillStyle='#6a3a90';g.beginPath();g.arc(0,hy-5,5.6,Math.PI*.9,Math.PI*2.1);g.fill();g.strokeStyle=E;g.lineWidth=.8;g.stroke();break;
case'crown':pg(g,[[-4,hy-9],[-3.4,hy-14],[-1.4,hy-11],[0,hy-15],[1.4,hy-11],[3.4,hy-14],[4,hy-9]],'#f2c14e',E,.6);break;
case'feather':g.fillStyle='#3a5a2a';g.beginPath();g.arc(0,hy-7,4.6,Math.PI,0);g.fill();g.strokeStyle='#e8e8d0';g.lineWidth=1.4;g.beginPath();g.moveTo(2,hy-10);g.lineTo(6,hy-16);g.stroke();break}
if(o.shield){g.save();g.translate(-6.5,-19-bob);if(o.shield==='round'){g.fillStyle=lin(g,-6,0,6,0,shd(tc,.8),shd(tc,1.2));g.beginPath();g.arc(0,0,6,0,7);g.fill();g.strokeStyle=E;g.lineWidth=.9;g.stroke();g.fillStyle='#d8d8de';g.beginPath();g.arc(0,0,1.8,0,7);g.fill()}else{pg(g,[[-4.5,-8],[4.5,-8],[4.5,2],[0,9],[-4.5,2]],lin(g,-4,0,4,0,shd(tc,.8),shd(tc,1.2)),E,.9);g.strokeStyle='rgba(255,255,255,.62)';g.lineWidth=.9;g.beginPath();g.moveTo(0,-7);g.lineTo(0,7);g.stroke();g.strokeStyle='rgba(30,20,12,.38)';g.lineWidth=.7;g.beginPath();g.moveTo(-3.5,-2);g.lineTo(3.5,-2);g.stroke();g.fillStyle='#d8c28a';g.beginPath();g.arc(0,-2,1.15,0,6.2832);g.fill()}/* Tiny heraldic marks make team shields read as crafted equipment at game scale. */if(o.shield==='round'){g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=.8;g.beginPath();g.moveTo(-4.2,0);g.lineTo(4.2,0);g.moveTo(0,-4.2);g.lineTo(0,4.2);g.stroke()}g.restore()}
let hx=7,hyv=-18-bob;if(st===2){hx=sw?11:4;hyv=sw?-20:-26}if(st===3){hx=8+wk*2;hyv=-20+wk*4}
g.strokeStyle=E;g.lineWidth=3.6;g.beginPath();g.moveTo(5,hy+7);g.lineTo(hx,hyv);g.stroke();g.strokeStyle=shd(o.cloth,1);g.lineWidth=2.4;g.beginPath();g.moveTo(5,hy+7);g.lineTo(hx,hyv);g.stroke();g.fillStyle='#e0b08c';g.beginPath();g.arc(hx,hyv,1.8,0,7);g.fill();
switch(o.wpn){case'sling':{
 const release=st===2&&sw,tipX=hx+(release?17:4),tipY=hyv-(st===2?(release?6:20):2);
 g.strokeStyle='#d2ad77';g.lineWidth=1.5;g.beginPath();g.moveTo(hx,hyv);
 g.quadraticCurveTo(hx+10,hyv+(release?-6:8),tipX,tipY);g.stroke();
 g.fillStyle='#746650';g.beginPath();g.arc(tipX,tipY,2,0,Math.PI*2);g.fill();break;
}
case'kit':{
 const x=hx+2,y=hyv-1;
 pg(g,[[x-7,y-6],[x+4,y-7],[x+8,y-3],[x+7,y+5],[x-6,y+6]],'#825f3b',E,.9);
 g.fillStyle='#c1a071';g.fillRect(x-5,y-5,10,2);
 g.fillStyle=tc;g.fillRect(x-4,y+1,8,3);
 g.strokeStyle='#d6c29d';g.lineWidth=1;g.beginPath();g.moveTo(x-3,y-6);g.lineTo(x-2,y+5);g.moveTo(x+4,y-6);g.lineTo(x+3,y+5);g.stroke();
 break;
}
case'torch':{
 const reach=st===2&&sw?12:4,rise=st===2&&sw?3:12;
 g.save();g.translate(hx,hyv);g.strokeStyle='#663515';g.lineWidth=2.5;
 g.beginPath();g.moveTo(0,0);g.lineTo(reach,-rise);g.stroke();g.translate(reach,-rise);
 pg(g,[[-3,0],[-4,-5],[0,-3],[1+Math.sin(ph)*2,-10],[4,-4],[3,0]],'#f05618',E,.65);
 pg(g,[[-2,0],[0,-5],[2,0]],'#ffea72',null);
 g.restore();break}
case'macuahuitl':{
 g.save();g.translate(hx,hyv);g.rotate(st===2?(sw?.35:-1.45):-.65);
 pg(g,[[-1,-1],[4,-1],[5,-2.6],[16,-2.6],[16,2.6],[5,2.6],[4,1],[-1,1]],'#b67036',E,.9);
 g.fillStyle='#182129';
 for(let i=5;i<16;i+=3){g.fillRect(i,-3.6,2.5,2);g.fillRect(i,1.6,2.5,2)}
 g.fillStyle='#4dd1b5';g.fillRect(6,-.7,8,1.4);
 g.restore();break}
case'blade':{
 if(!sw){
  g.save();g.translate(hx,hyv);g.rotate(st===2?-1.8:-.6);
  g.fillStyle='#60361f';g.fillRect(-3,-1,9,2);
  pg(g,[[4,-1],[7,-6],[8,-2],[15,-4],[11,1],[12,5],[4,1]],'#c8e5e9',E,.9);
  g.restore();
 }
 break}
case'fireLance':{
 g.save();g.translate(hx,hyv);g.rotate(st===2&&sw?-.14:-.94);
 g.fillStyle='#634125';g.fillRect(-12,-1,35,2);
 g.fillStyle='#292833';g.fillRect(11,-2.5,10,5);
 g.fillStyle='#d99a43';for(const x of [12,18])g.fillRect(x,-3,1.5,6);
 pg(g,[[21,-2],[29,0],[21,2]],'#d3e1ed',E,.6);
 g.restore();break}
case'karambit':{
 g.save();g.translate(hx,hyv);g.rotate(st===2?(sw?-.6:1.2):.45);
 g.fillStyle='#dcebef';g.strokeStyle=E;g.lineWidth=.85;
 g.beginPath();g.moveTo(1,0);g.quadraticCurveTo(12,1,9,10);
 g.quadraticCurveTo(8,5,1,3);g.closePath();g.fill();g.stroke();
 g.fillStyle='#deac58';g.fillRect(-1,-1,3,5);g.restore();break}
case'shotel':{
 g.save();g.translate(hx,hyv);g.rotate(st===2?(sw?.35:-1.25):-.6);
 g.fillStyle=lin(g,3,-8,15,2,'#fff9de','#8897a4');g.strokeStyle=E;g.lineWidth=.8;
 g.beginPath();g.moveTo(2,-1);g.quadraticCurveTo(15,-2,14,-12);
 g.quadraticCurveTo(20,2,2,2);g.closePath();g.fill();g.stroke();
 g.fillStyle='#deb564';g.fillRect(0,-2,3,5);g.restore();break}
case'liaoBlade':{g.save();g.translate(hx,hyv);g.rotate(st===2?(sw?.5:-1.55):-.7);g.fillStyle='#835437';g.fillRect(-4,-1.5,8,3);pg(g,[[3,-2],[15,-3],[23,-1],[19,3],[5,2]],lin(g,4,-4,20,4,'#e3dfd2','#7f929a'),E,.7);g.strokeStyle='#e9cb81';g.lineWidth=2;g.beginPath();g.moveTo(3,-4);g.lineTo(3,4);g.stroke();g.restore();break;}
case'sword':{const a=st===2?(sw?.4:-1.5):-.45;g.save();g.translate(hx,hyv);g.rotate(a);pg(g,[[0,-1.1],[14,-.8],[16.5,0],[14,.8],[0,1.1]],lin(g,0,-1,0,1,'#f4f4f8','#9a9aa6'),E,.5);g.fillStyle='#c9a24a';g.fillRect(-1.2,-3.2,2.4,6.4);g.restore();break}
case'axe':{if(k==='varangian'){
 // Long bearded axe with a hooked lower edge and copper socket.
 g.save();g.translate(hx,hyv);g.rotate(st===2?(sw?.48:-1.72):-.85);
 g.strokeStyle='#482b21';g.lineWidth=2.5;g.beginPath();g.moveTo(-5,0);g.lineTo(13,0);g.stroke();
 g.fillStyle='#b77941';g.fillRect(10,-2,3,4);
 pg(g,[[10,-1],[9,-4],[15,-5],[16,-1],[15,4],[9,6],[11,2]],'#889eaa',E,.8);
 pg(g,[[15,-5],[17,-1],[16,4],[9,6],[14,3],[15,0]],'#e5f4fa',E,.4);
 g.restore();break
}
const a=st===2?(sw?.6:-1.6):-.5;g.save();g.translate(hx,hyv);g.rotate(a);g.strokeStyle='#6a4a2a';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(12,0);g.stroke();pg(g,[[9,-1],[14,-5],[15,4],[9,1]],'#aab0ba',E,.6);g.restore();break}
case'spear':{const t=st===2&&sw?7:0;g.strokeStyle='#8a6a3a';g.lineWidth=1.8;g.beginPath();g.moveTo(hx-2-t*.2,hyv+9);g.lineTo(hx+2+t,hyv-24);g.stroke();pg(g,[[hx+1+t,hyv-24],[hx+3+t,hyv-24],[hx+2+t,hyv-31]],'#d8dae0',E,.6);break}
case'jav':{if(k==='arambai'&&sw)break;const t=st===2&&sw?6:0;g.strokeStyle='#8a6a3a';g.lineWidth=1.5;g.beginPath();g.moveTo(hx-3,hyv+6);g.lineTo(hx+3+t,hyv-16);g.stroke();pg(g,[[hx+2+t,hyv-16],[hx+4+t,hyv-16],[hx+3+t,hyv-21]],'#d0d2d8',E,.5);break}
case'bow':case'lbow':{const tall=o.wpn==='lbow'?15:11,pull=st===2?(sw?-3:3):0;g.strokeStyle='#6a4a22';g.lineWidth=1.8;g.beginPath();g.moveTo(hx+2,hyv-tall);g.quadraticCurveTo(hx+7-pull*.3,hyv,hx+2,hyv+tall);g.stroke();g.strokeStyle='#eee';g.lineWidth=.6;g.beginPath();g.moveTo(hx+2,hyv-tall);g.lineTo(hx+pull,hyv);g.lineTo(hx+2,hyv+tall);g.stroke();if(st===2&&!sw){g.strokeStyle='#d8c890';g.lineWidth=1;g.beginPath();g.moveTo(hx+pull,hyv);g.lineTo(hx+14,hyv);g.stroke()}break}
case'ibiraClub':{
 const angle=st===2&&sw?.5:-.9;
 g.save();g.translate(hx,hyv);g.rotate(angle);
 g.strokeStyle='#55402a';g.lineWidth=3;g.beginPath();g.moveTo(-6,0);g.lineTo(16,0);g.stroke();
 pg(g,[[8,-2],[17,-5],[21,0],[17,5],[8,2]],'#744637','#3c291d',.9);
 g.restore();break}
case'templePick':{
 const angle=st===2&&sw?.45:-.75;
 g.save();g.translate(hx,hyv);g.rotate(angle);
 g.strokeStyle='#584128';g.lineWidth=2.4;g.beginPath();g.moveTo(-5,0);g.lineTo(15,0);g.stroke();
 pg(g,[[12,-5],[18,-4],[20,0],[17,4],[12,3]],'#b89a4b','#5d4327',.9);
 g.restore();break}
case'bolas':{
 const swing=st===2&&sw?1:-.5;
 g.save();g.translate(hx,hyv);g.rotate(swing);
 g.strokeStyle='#c8a36b';g.lineWidth=1.2;
 for(const [ex,ey] of [[9,-5],[12,2],[7,8]]){
  g.beginPath();g.moveTo(0,0);g.lineTo(ex,ey);g.stroke();
  g.fillStyle='#665649';g.beginPath();g.arc(ex,ey,2.2,0,7);g.fill();
 }
 g.restore();break}
case'mountedXbow':{
 // A recurved steel prod, brass lock and sliding string on a walnut tiller.
 const fired=st===2&&sw;
 g.save();g.translate(hx,hyv);g.rotate(st===2?0:-.28);
 pg(g,[[-7,-1],[14,-1],[14,1],[-2,1],[-7,3]],'#99532d',E,.8);
 g.strokeStyle='#f2ddb4';g.lineWidth=.8;g.beginPath();
 g.moveTo(8,-8);g.lineTo(fired?11:1,0);g.lineTo(8,8);g.stroke();
 g.strokeStyle='#b8ced8';g.lineWidth=2;g.beginPath();
 g.moveTo(8,-8);g.quadraticCurveTo(15,0,8,8);g.stroke();
 g.fillStyle='#e8b551';g.fillRect(0,-1,3,3);
 if(!fired){g.fillStyle='#ebdbba';g.fillRect(2,-2,14,1)}
 g.restore();break}
case'xbow':g.fillStyle='#6a4a2a';g.fillRect(hx-3,hyv-1.2,13,2.4);g.strokeStyle='#3a2a18';g.lineWidth=1.6;g.beginPath();g.moveTo(hx+6,hyv-7);g.lineTo(hx+8,hyv);g.lineTo(hx+6,hyv+7);g.stroke();break;
case'gun':g.fillStyle='#3a3a40';g.fillRect(hx-3,hyv-2,15,3.6);g.fillStyle='#6a4a2a';g.fillRect(hx-6,hyv-1.5,5,3);if(st===2&&sw){g.fillStyle='#ffd24a';g.beginPath();g.arc(hx+16,hyv-.5,3,0,7);g.fill()}break;
case'mace':{
 const swing=st===2?(sw?.65:-1.15):-.55;
 g.save();g.translate(hx,hyv);g.rotate(swing);
 g.strokeStyle='#493722';g.lineWidth=2.5;g.beginPath();g.moveTo(0,0);g.lineTo(13,0);g.stroke();
 g.strokeStyle='#caa769';g.lineWidth=1;g.beginPath();g.moveTo(0,-.6);g.lineTo(12,-.6);g.stroke();
 pg(g,[[10,-4],[14,-5],[17,-2],[17,2],[14,5],[10,4]],lin(g,10,-4,17,5,'#d9dfe5','#747d87'),E,.7);
 for(const x of[11,15]){g.strokeStyle='#e2e4df';g.lineWidth=.9;g.beginPath();g.moveTo(x,-4);g.lineTo(x+1,4);g.stroke()}
 g.restore();break}
case'chakram':{
 const angle=st===2?fr*.9:-.3;
 g.save();g.translate(hx+4,hyv);g.rotate(angle);
 g.strokeStyle='#41494c';g.lineWidth=4.3;g.beginPath();g.arc(7,0,7,0,Math.PI*2);g.stroke();
 g.strokeStyle='#dce3e4';g.lineWidth=2;g.beginPath();g.arc(7,0,7.1,0,Math.PI*2);g.stroke();
 g.strokeStyle='#f2e6b6';g.lineWidth=.9;g.beginPath();g.arc(7,0,5.2,.2,3);g.stroke();
 g.restore();break}
case'urumi':{
 const lunge=st===2?(sw?6:-3):0;
 g.save();g.translate(hx,hyv);
 g.strokeStyle='#70512d';g.lineWidth=2.5;g.beginPath();g.moveTo(0,0);g.lineTo(5,0);g.stroke();
 g.strokeStyle='#dce2e3';g.lineWidth=1.8;g.beginPath();g.moveTo(5,0);
 g.quadraticCurveTo(15+lunge,-11,21+lunge,-2);
 g.quadraticCurveTo(27+lunge,7,31+lunge,-5);g.stroke();
 g.strokeStyle='rgba(255,255,255,.65)';g.lineWidth=.7;g.beginPath();g.moveTo(7,-1);
 g.quadraticCurveTo(16+lunge,-9,21+lunge,-1);g.stroke();
 g.restore();break}
case'staff':g.strokeStyle='#8a6a3a';g.lineWidth=2;g.beginPath();g.moveTo(hx,hyv+9);g.lineTo(hx+1,hyv-26);g.stroke();g.strokeStyle='#f2c14e';g.lineWidth=1.6;g.beginPath();g.moveTo(hx-3,hyv-22);g.lineTo(hx+5,hyv-22);g.moveTo(hx+1,hyv-27);g.lineTo(hx+1,hyv-17);g.stroke();break;
case'scepter':g.strokeStyle='#f2c14e';g.lineWidth=1.8;g.beginPath();g.moveTo(hx,hyv+5);g.lineTo(hx+1,hyv-14);g.stroke();g.fillStyle='#e04040';g.beginPath();g.arc(hx+1,hyv-15,2.4,0,7);g.fill();break;
case'pick':{const a=st===3?(wk>0?-1.2:.3):-.7;g.save();g.translate(hx,hyv);g.rotate(a);g.strokeStyle='#7a5a2a';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(11,0);g.stroke();g.strokeStyle='#9aa0aa';g.lineWidth=2.4;g.beginPath();g.moveTo(9,-4);g.lineTo(11,0);g.lineTo(9,4);g.stroke();g.restore();break}}}
function mnt(g,k,tc,st,fr){const sourceKind=k;k=U[k].lk||k;const ph=fr/4*6.2832,mv=st===1,lg=mv?Math.sin(ph)*5:0,bob=mv?Math.abs(Math.sin(ph))*1.6:0,E='#1a1410',ele=k==='ele'||k==='eled'||sourceKind==='ballistaEle',cam=k==='camel'||k==='mamel'||sourceKind==='flamecamel'||sourceKind==='mountedTreb',arm=k==='knight'||k==='cata'||k==='ironPagoda'||k==='heiGuang',bc=ele?'#8a8a90':cam?'#c9a46a':k==='knight'?'#cfd0d6':k==='cata'?'#b8b8c4':k==='mgd'?'#8a5a34':'#7a5230',sc=ele?1.5:1;
g.save();g.scale(sc,sc);for(const q of[[-9,-1],[-4,1],[4,-1],[9,1]]){g.strokeStyle=shd(bc,.55);g.lineWidth=ele?5:3.4;g.beginPath();g.moveTo(q[0],-12-bob);g.lineTo(q[0]+q[1]*lg*.5,-6);g.lineTo(q[0]+q[1]*lg,-1);g.stroke();g.fillStyle='#2a1c10';g.beginPath();g.ellipse(q[0]+q[1]*lg+1,-.8,2.6,1.4,0,0,7);g.fill()}
g.strokeStyle=shd(bc,.6);g.lineWidth=2;g.beginPath();g.moveTo(-13,-17-bob);g.quadraticCurveTo(-18,-12,-17,-6);g.stroke();
g.fillStyle=lin(g,0,-24,0,-8,shd(bc,1.2),shd(bc,.7));g.beginPath();g.ellipse(0,-15-bob,14,6.5,0,0,7);g.fill();g.strokeStyle=E;g.lineWidth=.8;g.stroke();
if(cam){g.fillStyle=shd(bc,1.05);g.beginPath();g.arc(-2,-22-bob,4,Math.PI,0);g.fill();g.stroke()}
pg(g,[[9,-19-bob],[14,-26-bob],[18,-25-bob],[15,-17-bob]],shd(bc,1),E,.8);g.fillStyle=shd(bc,.95);g.beginPath();g.ellipse(18,-24-bob,4,2.6,.5,0,7);g.fill();g.stroke();
if(ele){g.strokeStyle=shd(bc,.8);g.lineWidth=3;g.beginPath();g.moveTo(21,-24-bob);g.quadraticCurveTo(24,-14,21,-8+Math.sin(ph)*2);g.stroke();g.strokeStyle='#f2ecd8';g.lineWidth=1.8;g.beginPath();g.moveTo(19,-21-bob);g.lineTo(25,-17-bob);g.stroke();g.fillStyle=shd(bc,.85);g.beginPath();g.ellipse(11,-22-bob,4,5,.2,0,7);g.fill();g.stroke()}
else{g.strokeStyle=shd(bc,.5);g.lineWidth=2;g.beginPath();g.moveTo(10,-22-bob);g.quadraticCurveTo(14,-28-bob,16,-26-bob);g.stroke()}
pg(g,[[-8,-20-bob],[8,-20-bob],[9,-11-bob],[-9,-11-bob]],tc,E,.7);if(sourceKind==='tigerCav'){g.strokeStyle='#533826';g.lineWidth=1.4;for(const x of [-7,-2,3]){g.beginPath();g.moveTo(x,-19-bob);g.lineTo(x+2,-15-bob);g.lineTo(x,-12-bob);g.stroke();}}if(arm){g.strokeStyle='#f2f2f2';g.lineWidth=1;g.beginPath();g.moveTo(-8,-15-bob);g.lineTo(9,-15-bob);g.stroke()}if(!ele){/* Saddle stitching and rivets add readable tack at normal gameplay zoom. */g.strokeStyle='rgba(35,22,12,.72)';g.lineWidth=.85;g.beginPath();g.moveTo(-7,-19-bob);g.lineTo(-7,-12-bob);g.lineTo(7,-12-bob);g.lineTo(7,-19-bob);g.stroke();g.strokeStyle='rgba(245,220,160,.78)';g.lineWidth=.7;for(const sx of[-5,0,5]){g.beginPath();g.arc(sx,-13-bob,.7,0,6.2832);g.stroke()}if(arm){pg(g,[[-11,-19-bob],[-7,-24-bob],[1,-23-bob],[5,-18-bob],[1,-13-bob],[-8,-14-bob]],lin(g,-10,0,5,0,'#656b76','#c8ccd4'),E,.7);g.strokeStyle='rgba(245,245,250,.75)';g.lineWidth=.65;g.beginPath();g.moveTo(-8,-18-bob);g.lineTo(1,-18-bob);g.moveTo(-5,-22-bob);g.lineTo(-2,-15-bob);g.stroke()}}
if(sourceKind==='ballistaEle'){
 // Bolt thrower replaces the covered howdah and rider.
 const y=-31-bob,recoil=st===2&&fr?2:0;
 pg(g,[[-8,y+10],[-7,y+4],[6,y+4],[8,y+10]],'#805129',E,1);
 g.translate(-recoil,y);
 pg(g,[[-10,-2],[13,-2],[13,2],[-10,2]],'#a26b38',E,1);
 g.strokeStyle='#392716';g.lineWidth=2;g.beginPath();
 g.moveTo(2,-7);g.quadraticCurveTo(17,0,2,7);g.stroke();
 g.strokeStyle='#efe4b1';g.lineWidth=.8;g.beginPath();
 g.moveTo(2,-7);g.lineTo(recoil?8:-8,0);g.lineTo(2,7);g.stroke();
 if(!recoil){
  g.fillStyle='#eec276';g.fillRect(-8,-.7,24,1.4);
  pg(g,[[14,-2.5],[20,0],[14,2.5]],'#dce3ea',E,.7);
 }
 g.restore();return;
}
if(ele){pg(g,[[-8,-30-bob],[8,-30-bob],[9,-21-bob],[-9,-21-bob]],'#7a5a2a',E,.8);pg(g,[[-8,-30-bob],[0,-36-bob],[8,-30-bob]],tc,E,.8)}
// Distinct original fallback equipment: winged cavalry plumes and a camel's
// flammable payload. Derived solely from unit kind and pose, never simulation RNG.
if(sourceKind==='winged'){
 for(const side of[-1,1]){
  g.strokeStyle='#c4a06d';g.lineWidth=2.2;g.beginPath();
  g.moveTo(side*4,-18-bob);g.lineTo(side*13,-39-bob);g.stroke();
  for(let i=0;i<5;i++){
   const y=-22-i*3.2-bob,x=side*(6+i*1.2);
   pg(g,[[x,y],[x+side*7,y-2],[x+side*2,y+4]],i%2?'#e5dcc6':'#c2b9a2',E,.45);
  }
 }
}
if(sourceKind==='mountedTreb'){
 const y=-28-bob;pg(g,[[-10,y+8],[10,y+8],[8,y+3],[-8,y+3]],'#986339',E,1);
 pg(g,[[-5,y+3],[0,y-12],[6,y+3]],'#b99362',E,1);g.strokeStyle='#654329';g.lineWidth=3;g.beginPath();g.moveTo(0,y-8);g.lineTo(15,y+(st===2&&fr?0:-14));g.stroke();
 g.strokeStyle='#d2ae7a';g.lineWidth=1;g.beginPath();g.moveTo(-6,y+5);g.lineTo(0,y-9);g.lineTo(6,y+5);g.stroke();
 g.fillStyle=tc;g.fillRect(-7,y+5,14,3);g.restore();return;
}
if(sourceKind==='flamecamel'){
 const flicker=st===1?Math.sin(ph)*2:st===2?fr:0;
 pg(g,[[-9,-20-bob],[-5,-33-bob-flicker],[0,-24-bob],[4,-35-bob+flicker],[9,-19-bob]],
  '#e5712e',E,.55);
 pg(g,[[-6,-20-bob],[-2,-29-bob-flicker*.5],[1,-21-bob],[4,-30-bob],[6,-19-bob]],
  '#ffd16c',null);
}
g.restore();const rk=['sunJian','tigerCav','xianbei','caoCao'].includes(sourceKind)||sourceKind==='heiGuang'||sourceKind==='jarl'||sourceKind==='ironPagoda'||sourceKind==='kona'||sourceKind==='bolas'||sourceKind==='genitour'||sourceKind==='camelArcher'||sourceKind==='mountedXbow'||sourceKind==='conq'||sourceKind==='tarkan'||sourceKind==='huszar'||sourceKind==='arambai'?sourceKind:k==='cavarch'?'cavarch':k==='mgd'||k==='eled'?'arc':k==='cata'?'tk':k==='ele'?'arc':k==='camel'||k==='mamel'?'spear':k==='knight'?'tk':'spear';g.save();g.translate(-1,(ele?-33:-12));g.scale(.88,.88);man(g,rk,tc,st===2?2:0,fr,true);g.restore()}
function sgp(g,k,tc,st,fr,packed=false){const E='#1a1410',ph=fr/4*6.2832,mv=st===1,wood=lin(g,0,-16,0,-6,'#8a6232','#4a3018'),at=st===2&&fr;const wheel=(x,y,r)=>{g.fillStyle='#3a2a18';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='#7a5a2a';g.lineWidth=1.2;for(let i=0;i<4;i++){const a=i*1.57+(mv?ph:0);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9);g.stroke()}g.beginPath();g.arc(x,y,r,0,7);g.stroke()};
if(k==='orgun'){
 pg(g,[[-18,-11],[18,-11],[16,-5],[-16,-5]],wood,E,1);
 pg(g,[[-15,-20],[-8,-33],[8,-33],[15,-20]],'#7f715d',E,1);
 // Fan the barrels vertically and let the carriage absorb the recoil.
 for(const barrel of [-6,-3,0,3,6]){
  g.strokeStyle='#333a3b';g.lineWidth=3.2;g.beginPath();
  const x=20+barrel*.55-(at?3:0),y=-25+barrel;
  g.moveTo(-5,-24+barrel*.65);g.lineTo(x,y);g.stroke();
  g.fillStyle='#daa55c';g.fillRect(x-4,y-1.5,2,3);
  if(at===1){
   g.fillStyle='#ffe886';g.beginPath();g.moveTo(x,y-1.5);
   g.lineTo(x+7,y+barrel*.18);g.lineTo(x,y+1.5);g.closePath();g.fill();
  }
 }
 g.fillStyle=tc;g.fillRect(-8,-13,15,4);wheel(-10,-5,5);wheel(10,-5,5);
}
else if(k==='ram'){const o=at?6:0;pg(g,[[-18,-16],[18,-16],[16,-6],[-16,-6]],wood,E,.9);pg(g,[[-20,-16],[0,-30],[20,-16]],lin(g,0,-30,0,-16,shd('#8a6a3a',1.1),shd('#8a6a3a',.7)),E,.9);g.fillStyle=tc;g.fillRect(-4,-26,8,6);g.fillStyle='#4a2a14';g.fillRect(-4,-12,30+o,4);pg(g,[[26+o,-12],[33+o,-10],[26+o,-8]],'#9a9ea6',E,.6);wheel(-12,-5,5);wheel(12,-5,5)}
else if(k==='mang'){pg(g,[[-16,-10],[16,-10],[14,-5],[-14,-5]],wood,E,.9);g.strokeStyle='#6a4a22';g.lineWidth=3;const a=at?-1.9:-1.1;g.beginPath();g.moveTo(-4,-12);g.lineTo(-4+Math.cos(a)*22,-12+Math.sin(a)*22);g.stroke();g.fillStyle='#6a6a70';g.beginPath();g.arc(-4+Math.cos(a)*22,-12+Math.sin(a)*22,4.2,0,7);g.fill();g.strokeStyle=E;g.lineWidth=.8;g.stroke();g.fillStyle=tc;g.fillRect(-12,-18,6,5);wheel(-10,-4,5);wheel(10,-4,5)}
else if(k==='treb'&&packed){
 pg(g,[[-23,-11],[22,-11],[20,-4],[-20,-4]],wood,E,.9);
 pg(g,[[-18,-12],[-12,-19],[13,-19],[19,-12]],'#9b7542',E,.8);
 pg(g,[[-25,-20],[27,-24],[27,-20],[-25,-16]],'#b59360',E,.9);
 g.fillStyle='#3a3a40';g.fillRect(-12,-17,9,6);
 g.strokeStyle='#ccb68e';g.lineWidth=1.4;
 for(const x of [-1,11]){g.beginPath();g.moveTo(x,-21);g.lineTo(x+3,-11);g.stroke()}
 g.fillStyle=tc;g.fillRect(-19,-12,12,4);
 wheel(-14,-4,5.4);wheel(14,-4,5.4);
}
else if(k==='treb'){pg(g,[[-22,-8],[22,-8],[20,-3],[-20,-3]],wood,E,.9);g.strokeStyle='#6a4a22';g.lineWidth=3;g.beginPath();g.moveTo(-8,-8);g.lineTo(-2,-36);g.moveTo(8,-8);g.lineTo(2,-36);g.stroke();const a=at?-2.4:-1.2;g.lineWidth=3.4;g.beginPath();g.moveTo(0,-34);g.lineTo(Math.cos(a)*30,-34+Math.sin(a)*30);g.stroke();g.fillStyle='#555';g.beginPath();g.arc(Math.cos(a)*30,-34+Math.sin(a)*30,4.6,0,7);g.fill();g.fillStyle='#3a3a40';g.fillRect(-9,-28,8,10);g.fillStyle=tc;g.fillRect(-18,-16,6,5);wheel(-14,-3,4.6);wheel(14,-3,4.6)}
else if(k==='wagon'){
 // Enclosed wooden fighting platform with a roof and three bolt ports.
 pg(g,[[-19,-27],[18,-27],[20,-7],[-20,-7]],wood,E,1);
 pg(g,[[-23,-27],[-15,-34],[13,-34],[22,-27]],'#41585d',E,1);
 g.fillStyle=tc;g.fillRect(-19,-27,37,3);
 for(const x of [-10,0,10]){
  g.fillStyle='#1b2022';g.fillRect(x-3,-22,6,4);
  g.fillStyle='#b99961';g.fillRect(x-4,-15,8,1.5);
 }
 if(!at){
  g.fillStyle='#e7cc8a';g.fillRect(16,-21,13,2);
  pg(g,[[27,-23],[33,-20],[27,-17]],'#d6e4e9',E,.8);
 }
 wheel(-13,-5,6);wheel(13,-5,6);
}
else if(k==='husswagon'){
 pg(g,[[-20,-10],[20,-10],[18,-3],[-18,-3]],wood,E,1);
 pg(g,[[-20,-11],[-17,-29],[-9,-36],[10,-36],[18,-29],[20,-11]],
  lin(g,0,-35,0,-10,'#879185','#484b4a'),E,1.2);
 for(const z of [-12,-4,4,12]){g.strokeStyle='#c9bc94';g.lineWidth=1.3;g.beginPath();g.moveTo(z,-31);g.lineTo(z,-15);g.stroke()}
 g.fillStyle=tc;g.fillRect(-16,-32,32,3);
 g.fillStyle='#24282a';g.fillRect(11,-24,13+(at?3:0),4);
 if(at){g.fillStyle='#ffd76a';g.beginPath();g.arc(29,-22,5,0,7);g.fill()}
 wheel(-13,-3,5);wheel(13,-3,5);
}
else if(k==='bomb'||k==='houfnice'){pg(g,[[-18,-8],[18,-8],[16,-3],[-16,-3]],wood,E,.9);g.save();g.translate(0,-14);g.rotate(-.25);g.fillStyle=lin(g,0,-6,0,6,'#9a8a5a','#4a3a1a');g.fillRect(-14,-5,32,10);g.strokeStyle=E;g.lineWidth=.9;g.strokeRect(-14,-5,32,10);g.fillStyle='#222';g.beginPath();g.ellipse(18,0,2,4.4,0,0,7);g.fill();g.restore();if(at){g.fillStyle='#ffd24a';g.beginPath();g.arc(24,-18,6,0,7);g.fill()}g.fillStyle=tc;g.fillRect(-14,-18,5,5);if(k==='houfnice'){g.fillStyle='#d1c29c';g.fillRect(2,-23,9,2);g.fillRect(-13,-19,4,3)}wheel(-11,-3,5);wheel(11,-3,5)}
else{pg(g,[[-14,-9],[14,-9],[12,-4],[-12,-4]],wood,E,.9);g.strokeStyle='#6a4a22';g.lineWidth=3;g.beginPath();g.moveTo(-6,-12);g.quadraticCurveTo(10,-20+(at?6:0),-6,-30);g.stroke();g.strokeStyle='#ddd';g.lineWidth=.8;g.beginPath();g.moveTo(-6,-12);g.lineTo(-8+(at?-4:0),-21);g.lineTo(-6,-30);g.stroke();g.strokeStyle='#8a6a3a';g.lineWidth=2;g.beginPath();g.moveTo(-10,-21);g.lineTo(20,-21);g.stroke();pg(g,[[20,-21],[26,-21],[20,-24]],'#c9ccd2',E,.5);g.fillStyle=tc;g.fillRect(-4,-17,6,5);wheel(-9,-3,4.6);wheel(9,-3,4.6)}}
function shp(g,k,tc,st,fr,elite=false){const E='#1a1410',r=k==='trn'?20:['gal','fire','cgal','catapultGalleon','louChuan'].includes(k)?19:k==='demo'?17:15,ph=fr/4*6.2832;g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.ellipse(0,0,r+10,(r+10)/2.4,0,0,7);g.fill();
pg(g,[[-r*1.5,-10],[r*1.5,-10],[r*1.2,-2],[r*.9,2],[-r*.9,2],[-r*1.2,-2]],lin(g,0,-14,0,0,'#9a6a3a','#4a2a14'),E,1);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.7;for(let y=-8;y<0;y+=3){g.beginPath();g.moveTo(-r*1.3,y);g.lineTo(r*1.3,y);g.stroke()}g.fillStyle='#c9a24a';g.fillRect(-r*1.5,-11,r*3,2.2);
if(k==='turtle'){
 // Original procedural armoured turtle roof and cannon, kept distinct from
 // the Galleon silhouette and usable without any commercial asset pack.
 pg(g,[[-20,-13],[-13,-29],[13,-29],[20,-13],[15,-6],[-15,-6]],
  lin(g,0,-29,0,-6,'#6d8b7e','#39594e'),E,1.1);
 g.strokeStyle='#bbd3ac';g.lineWidth=1.4;
 for(const x of[-10,0,10]){g.beginPath();g.moveTo(x,-24);g.lineTo(x,-10);g.stroke()}
 g.fillStyle=tc;g.fillRect(-13,-27,26,3);
 g.fillStyle='#2b3032';g.fillRect(13,-20,11,4);
 if(st===2&&fr){g.fillStyle='#ffcc69';g.beginPath();g.arc(27,-18,4,0,7);g.fill()}
}
else if(k==='fire'&&Number(elite)===3){
 // Original Chinese dragon-prowed oar vessel. Rank 3 is presentation only.
 pg(g,[[-28,-12],[-21,-21],[17,-21],[25,-13],[20,-5],[-21,-5]],lin(g,0,-23,0,-6,'#993b34','#5b321d'),E,1);
 g.fillStyle=tc;g.fillRect(-20,-17,40,3);
 g.strokeStyle='#d0ac59';g.lineWidth=2;g.beginPath();g.moveTo(-22,-19);g.lineTo(-20,-32);g.moveTo(0,-19);g.lineTo(0,-38);g.stroke();
 pg(g,[[0,-37],[12,-31],[14,-19],[0,-22]],'#e9d5a4',E,.8);
 for(const x of[-18,-10,-2,6,14]){
  g.strokeStyle='#d4b47b';g.lineWidth=1.7;g.beginPath();g.moveTo(x,-9);g.lineTo(x-4-Math.sin(ph+x)*3,3);g.stroke();
 }
 pg(g,[[17,-19],[21,-31],[28,-33],[32,-27],[27,-24],[23,-25],[22,-17]],'#ca9b44',E,1);
 pg(g,[[22,-31],[20,-39],[25,-33],[28,-39],[28,-32]],'#b68b41',E,.6);
 g.fillStyle='#2f2923';g.fillRect(26,-30,2,2);
 if(st===2&&fr)pg(g,[[31,-27],[40,-31],[37,-26],[43,-23],[31,-23]],'#ffbe53','#bd5b2a',.5);
}
else if(k==='cgal'){
 const ranked=Number(elite)>1,deck=ranked?-22:-18;
 pg(g,[[-28,-10],[-22,deck],[-15,deck-4],[20,deck-4],[28,-10],[20,-5],[-20,-5]],
  lin(g,0,deck-4,0,-5,'#ac8048','#503425'),E,1.2);
 g.fillStyle=tc;g.fillRect(-22,deck+2,44,3);
 g.strokeStyle='#b79f72';g.lineWidth=1.5;
 for(const x of [-18,-7,4,15]){g.strokeRect(x,deck+6,6,5);g.fillStyle='#49332a';g.fillRect(x+1,deck+7,4,3)}
 for(const x of [-11,8]){
  g.fillStyle='#624831';g.fillRect(x-6,deck-4,12,6);
  g.fillStyle='#3e4545';g.strokeStyle='#b1a28a';g.lineWidth=1.1;
  g.fillRect(x,deck-9,11,5);g.strokeRect(x,deck-9,11,5);
  if(st===2&&fr===1){g.fillStyle='#edb264';g.beginPath();g.arc(x+13,deck-6.5,3,0,7);g.fill();}
 }
 if(ranked){g.fillStyle='#d2b87b';g.fillRect(-25,-11,50,2);g.strokeStyle='#776044';g.lineWidth=2;g.beginPath();g.moveTo(-19,deck-5);g.lineTo(-19,deck-23);g.stroke();pg(g,[[-19,deck-22],[-3,deck-19],[-10,deck-13],[-19,deck-15]],tc,'#eac975',1);}
}
else if(k==='demo'){
 const rank=Math.max(0,Math.min(2,Number(elite)-1||0)),deck=rank===0?-12:rank===1?-17:-21;
 pg(g,[[-21,deck],[-16,deck-4],[19,deck-4],[24,deck], [18,-7],[-18,-7]],lin(g,0,deck-4,0,-6,'#c49a62','#674329'),E,1);
 g.fillStyle=tc;g.fillRect(-19,deck+2,38,3);
 for(const x of rank===0?[-10,8]:rank===1?[-14,0,14]:[-16,-5,6,17]){
  g.fillStyle='#956b3c';g.strokeStyle='#352921';g.lineWidth=1;
  g.beginPath();g.ellipse(x,deck-5,5,7,0,0,7);g.fill();g.stroke();
  g.fillStyle='#d7b47b';g.fillRect(x-5,deck-7,10,2);
 }
 if(rank===2){g.fillStyle='#a79d88';g.fillRect(-22,-11,44,2);pg(g,[[-18,deck-11],[-12,deck-24],[-6,deck-11]],tc,E,.8);}
}
else if(k==='hulk'){
 const rank=Number(elite),boom=st===2&&fr?8:0;
 pg(g,[[-26,-11],[-22,-22],[-14,-22],[-12,-15],[15,-15],[19,-23],[25,-23],[28,-12],[18,-4],[-19,-4]],
  lin(g,0,-23,0,-3,'#a8703d','#513128'),E,1.2);
 g.fillStyle=tc;g.fillRect(-21,-14,44,3);
 g.strokeStyle='#6a432b';g.lineWidth=2;g.beginPath();g.moveTo(-5,-16);g.lineTo(-5,-40-rank*2);g.stroke();
 pg(g,[[-17,-37-rank*2],[11,-35-rank*2],[13,-23],[-14,-24]],'#ddc796',E,1);
 pg(g,[[-7,-36-rank*2],[1,-36-rank*2],[3,-24],[-5,-24]],tc,E,.65);
 if(rank){g.fillStyle=rank===2?'#e8be69':'#a99f8a';g.fillRect(-23,-20,6,2);g.fillRect(20,-21,5,2);}
 if(rank===2)pg(g,[[-5,-45],[10,-44],[5,-40],[-5,-41]],'#e8be69',E,.7);
 g.strokeStyle='#a7997c';g.lineWidth=1.3;g.beginPath();g.moveTo(10,-15);g.lineTo(28+boom,-18);g.lineTo(28+boom,-21);g.stroke();
}
else if(k==='longship'){
 const sailWave=st===1?Math.sin(ph)*2:0;
 pg(g,[[-25,-11],[-30,-24],[-25,-27],[-18,-14],[22,-14],[28,-24],[32,-26],[28,-12],[18,-3],[-20,-3]],
  lin(g,0,-26,0,1,'#b77f42','#513324'),E,1.2);
 g.strokeStyle='#5c3a25';g.lineWidth=2;g.beginPath();g.moveTo(-4,-13);g.lineTo(-4,-41);g.stroke();
 pg(g,[[-15,-39],[11,-38+sailWave],[13,-21],[-14,-19]],'#e2cc9f',E,1);
 pg(g,[[-11,-39],[-2,-39],[0,-20],[-10,-19]],tc,E,.45);
 pg(g,[[5,-39],[11,-38+sailWave],[13,-21],[7,-21]],tc,E,.45);
 for(const x of [-18,-10,-2,6,14,22]){
  g.fillStyle=tc;g.strokeStyle=elite?'#ecc26b':E;g.lineWidth=elite?1.5:1;
  g.beginPath();g.arc(x,-10,3.3,0,Math.PI*2);g.fill();g.stroke();
  g.fillStyle=elite?'#fff0b1':'#aa9269';g.fillRect(x-1,-11,2,2);
 }
 if(elite)pg(g,[[-4,-43],[11,-45],[7,-41],[11,-38],[-4,-39]],'#e5b453',E,.8);
}
else if(k==='dromon'){
 pg(g,[[-20,-11],[-16,-18],[16,-18],[21,-10]],'#65452e',E,1);
 for(const x of [-16,-8,0,8,16]){
  g.fillStyle='#3b3025';g.fillRect(x-3,-13,6,9);
  g.fillStyle=tc;g.fillRect(x-2,-12,4,6);
  g.fillStyle='#c6a16b';g.fillRect(x-1,-10,2,2);
 }
 g.strokeStyle='#ba8d54';g.lineWidth=2;g.beginPath();g.moveTo(-10,-18);g.lineTo(-2,-37);
 g.lineTo(5,-18);g.moveTo(-10,-18);g.lineTo(17,-29+(st===2&&fr?3:0));g.stroke();
 g.fillStyle='#7d7367';g.beginPath();g.arc(16,-30+(st===2&&fr?3:0),3,0,Math.PI*2);g.fill();
}
else if(k==='thirisadai'){
 // Wide original South Indian-inspired ocean vessel with triple decks.
 pg(g,[[-23,-12],[-18,-30],[0,-35],[18,-30],[23,-12],[15,-7],[-15,-7]],
  lin(g,0,-35,0,-7,'#b59a67','#5e4c38'),E,1.2);
 g.strokeStyle='#e4c184';g.lineWidth=1.2;
 for(const x of[-12,0,12]){g.beginPath();g.moveTo(x,-29);g.lineTo(x,-12);g.stroke()}
 g.fillStyle=tc;g.fillRect(-18,-25,36,4);
 for(const y of[-22,-16,-10]){g.fillStyle='#222d35';g.fillRect(12,y,11,3)}
 if(st===2&&fr){g.fillStyle='#edc968';g.beginPath();g.arc(26,-19,4,0,7);g.fill()}
}
else if(k==='louChuan'){
 pg(g,[[-24,-11],[-22,-24],[-7,-24],[-5,-11]],lin(g,0,-26,0,-7,'#c79b68','#735033'),E,1);
 pg(g,[[4,-11],[6,-31],[21,-31],[24,-12]],lin(g,0,-31,0,-8,'#ab8754','#694831'),E,1);
 for(const y of [-15,-24]){g.fillStyle=tc;g.fillRect(7,y,14,3);}
 for(const x of [-19,-12,9,17]){g.fillStyle='#493521';g.fillRect(x,-20,3,4);}
 pg(g,[[0,-11],[1,-38],[4,-38],[5,-11]],'#795632',E,1);
 g.strokeStyle='#d6bd84';g.lineWidth=3;g.beginPath();g.moveTo(1,-29);g.lineTo(st===2&&fr?19:14,st===2&&fr?-17:-39);g.stroke();
}else if(k==='catapultGalleon'){
 // An original wooden ship-mounted throwing engine, not a cannon silhouette.
 pg(g,[[-25,-10],[-20,-20],[21,-20],[26,-11],[16,-5],[-17,-5]],
  lin(g,0,-22,0,-5,'#a67a49','#533629'),E,1);
 g.fillStyle=tc;g.fillRect(-20,-18,40,3);
 g.strokeStyle='#c5a879';g.lineWidth=2.2;
 for(const x of[-9,9]){g.beginPath();g.moveTo(x-6,-14);g.lineTo(x,-31);g.lineTo(x+6,-14);g.stroke()}
 const throwAngle=st===2&&fr===1?-15:-29;
 g.strokeStyle='#583c25';g.lineWidth=4;g.beginPath();g.moveTo(-8,-19);g.lineTo(14,throwAngle);g.stroke();
 g.strokeStyle='#b69a66';g.lineWidth=1.4;g.beginPath();g.moveTo(14,throwAngle);g.lineTo(20,throwAngle+5);g.stroke();
 if(st!==2||fr===0){g.fillStyle='#706963';g.beginPath();g.arc(20,throwAngle+5,3.5,0,7);g.fill()}
 for(const x of[-17,-8,1,10,19]){g.fillStyle='#493521';g.fillRect(x,-10,3,4)}
}
else if(k==='fish'){g.strokeStyle='#e8e0c0';g.lineWidth=1.4;g.beginPath();g.moveTo(-r*.4,-11);g.lineTo(r*.9,-23);g.lineTo(r*.9,-12);g.stroke();g.fillStyle='#8cc0d6';g.beginPath();g.ellipse(-r*.6,-13,5,2,0,0,7);g.fill()}
else{g.strokeStyle='#3a2a18';g.lineWidth=2.4;g.beginPath();g.moveTo(0,-11);g.lineTo(0,-38);g.stroke();pg(g,[[1,-37],[16,-27+Math.sin(ph)*1.5],[15,-17],[1,-14]],lin(g,-10,-36,12,-16,'#f4efe0','#cfc7b0'),E,.8);g.fillStyle=tc;g.fillRect(2,-27,13,3);
if(['gal','fire','cgal'].includes(k)){g.strokeStyle='#5a3b1e';g.lineWidth=1.4;for(const o of[-12,-4,4,12]){g.beginPath();g.moveTo(o,-6);g.lineTo(o-2-Math.sin(ph+o)*3,4);g.stroke()}}
if(k==='cgal'){g.fillStyle='#343940';g.strokeStyle='#b8aa81';for(const x0 of[-9,7]){g.fillRect(x0,-16,5,11);g.lineWidth=1;g.strokeRect(x0,-16,5,11)}}
if(k==='trn'){g.fillStyle='#8a6a3a';g.fillRect(-10,-17,8,6);g.fillRect(-1,-17,8,6);g.strokeStyle=E;g.lineWidth=.6;g.strokeRect(-10,-17,8,6);g.strokeRect(-1,-17,8,6)}}}
function paintRatha(g,k,tc,st,fr){
 const bob=st===1?Math.sin(fr*1.57)*1.5:0;
 g.save();g.translate(0,bob);
 g.fillStyle='#8a5f42';g.beginPath();g.ellipse(9,-14,12,6,0,0,7);g.fill();
 g.fillStyle='#44362e';for(const x of[3,8,13,17])g.fillRect(x,-8,2.5,9);
 g.fillStyle='#a88158';g.beginPath();g.ellipse(19,-18,5,4,0,0,7);g.fill();
 g.strokeStyle='#654a34';g.lineWidth=1.5;g.beginPath();g.moveTo(-16,-9);g.lineTo(7,-15);g.stroke();
 g.fillStyle='#b58c53';g.fillRect(-20,-17,22,10);
 g.fillStyle=tc;g.fillRect(-19,-20,18,4);
 g.fillStyle='#503c2e';for(const x of[-14,-2]){g.beginPath();g.arc(x,-4,6,0,7);g.fill();
  g.strokeStyle='#cbb07f';g.lineWidth=1.5;g.stroke()}
 g.fillStyle='#e2b58c';g.beginPath();g.arc(-12,-28,4,0,7);g.fill();
 g.fillStyle='#8c533e';g.fillRect(-17,-24,10,10);
 g.strokeStyle=k==='ratha'?'#c8ac7d':'#b6bbc3';g.lineWidth=2;
 g.beginPath();if(k==='ratha'){g.arc(-18,-25,8,-1.1,1.2)}
 else {g.moveTo(-12,-20);g.lineTo(8,-35)}g.stroke();
 g.restore();
}
function paintSiegeTower(g,team,walking,frame){
 g.save();
 const bob=walking&&frame%2?-1:0;
 g.translate(0,bob);
 g.fillStyle='#2b2019';g.fillRect(-19,-9,38,7);
 g.fillStyle='#553b27';g.fillRect(-14,-47,28,39);
 g.fillStyle='#a97947';g.fillRect(-14,-47,23,36);
 g.fillStyle='#7c532f';g.fillRect(9,-47,5,36);
 g.fillStyle='#c2935c';for(let y=-44;y<-12;y+=5)g.fillRect(-12,y,18,1);
 g.strokeStyle='#533824';g.lineWidth=3;g.beginPath();g.moveTo(-12,-11);g.lineTo(8,-40);g.moveTo(-12,-40);g.lineTo(8,-11);g.stroke();
 g.fillStyle=team;g.fillRect(-5,-38,10,16);
 g.fillStyle='#d7b581';g.fillRect(-5,-38,10,2);g.fillRect(-5,-24,10,2);
 g.fillStyle='#3c2c20';g.fillRect(-17,-48,34,6);
 for(const x of [-17,-6,6])g.fillRect(x,-53,8,7);
 g.fillStyle='#b58854';g.fillRect(-17,-48,31,2);
 g.strokeStyle='#9f7649';g.lineWidth=2;g.beginPath();g.moveTo(15,-12);g.lineTo(15,-49);g.lineTo(24,-49);g.stroke();
 for(const x of [-12,12]){
  g.beginPath();g.arc(x,-4,6,0,Math.PI*2);g.fillStyle='#362920';g.fill();g.strokeStyle='#ab8250';g.stroke();
  g.fillStyle='#c7a377';g.fillRect(x-1,-5,2,2);
 }
 g.restore();
}
// Antiquity native fallback poses use original shared primitives, not external art.
Object.assign(MP,{rorClub:{cloth:'#b39764',pant:'#6e543a',helm:'cap',wpn:'club',shield:'round',tab:1},rorSlinger:{cloth:'#bc9a67',pant:'#6c4d30',helm:'band',wpn:'sling',tab:1},rorBow:{cloth:'#c2a46e',pant:'#6b543c',helm:'cap',wpn:'bow',tab:1},rorHoplite:{cloth:'#c5ad77',pant:'#775a38',helm:'cone',wpn:'spear',shield:'round',mail:1,tab:1}});
function paintUnit(g,k,tc,st,fr,elite=false){
 if(k==='missionary'){
  // Original pilgrim on a small long-eared mount, no sword or shield.
  const phase=fr*Math.PI/2, stride=st===1?Math.sin(phase)*4:0,bob=st===1?Math.abs(stride)*.25:0,E='#332820';
  g.save();
  for(const [x,side] of [[-9,1],[-5,-1],[5,1],[9,-1]]){
   g.strokeStyle='#62584c';g.lineWidth=2.8;g.beginPath();g.moveTo(x,-10-bob);g.lineTo(x+side*stride,-2);g.stroke();
   g.fillStyle='#332e29';g.fillRect(x+side*stride-1.5,-2,3,2);
  }
  g.strokeStyle='#55473d';g.lineWidth=1.7;g.beginPath();g.moveTo(-12,-15-bob);g.quadraticCurveTo(-18,-13,-16,-7);g.stroke();
  g.fillStyle=lin(g,0,-21,0,-7,'#aaa093','#74695a');g.beginPath();g.ellipse(0,-13-bob,13,6.3,0,0,7);g.fill();g.strokeStyle=E;g.lineWidth=.8;g.stroke();
  pg(g,[[8,-17-bob],[13,-25-bob],[18,-25-bob],[16,-18-bob]],'#93877a',E,.8);
  g.fillStyle='#b2a797';g.beginPath();g.ellipse(18,-23-bob,3.8,2.8,.4,0,7);g.fill();g.stroke();
  pg(g,[[14,-25-bob],[12,-34-bob],[16,-33-bob],[17,-25-bob]],'#93877a',E,.6);
  pg(g,[[17,-25-bob],[19,-34-bob],[21,-32-bob],[20,-24-bob]],'#93877a',E,.6);
  pg(g,[[-7,-18-bob],[7,-18-bob],[9,-9-bob],[-8,-9-bob]],tc,E,.8);
  pg(g,[[-5,-30-bob],[4,-30-bob],[7,-13-bob],[-8,-13-bob]],lin(g,-5,0,5,0,'#9477ad','#645077'),E,.8);
  g.fillStyle=tc;g.fillRect(-5,-23-bob,10,2);
  g.fillStyle='#d0a77f';g.beginPath();g.arc(0,-33-bob,4.3,0,7);g.fill();g.stroke();
  pg(g,[[-4,-35-bob],[-2,-39-bob],[3,-38-bob],[5,-34-bob]],'#715984',E,.7);
  g.strokeStyle='#be945c';g.lineWidth=1.8;g.beginPath();g.moveTo(7,-18-bob);g.lineTo(st===2?11:9,-39-bob);g.stroke();
  g.strokeStyle='#ead09b';g.lineWidth=1.2;g.beginPath();g.moveTo(st===2?7:5,-35-bob);g.lineTo(st===2?15:13,-35-bob);g.stroke();
  g.restore();return;
 }
 if(k==='rorClub'||k==='rorBow'||k==='rorHoplite'||k==='rorSlinger'){g.save();man(g,k,tc,st,fr);if(k==='rorClub'){g.strokeStyle='#a47647';g.lineWidth=4;g.beginPath();g.moveTo(9,-17);g.lineTo(18,st===2&&fr?-14:-29);g.stroke();}g.restore();return;}
 if(k==='rorChariot'||k==='rorChariotArcher'){g.save();paintUnit(g,'persChariot',tc,st,fr);if(k==='rorChariotArcher'){g.strokeStyle='#dcba79';g.lineWidth=1.6;g.beginPath();g.arc(-8,-38,8,-1,1.1);g.stroke();}g.restore();return;}
 if(['rorScout','rorCavalry','rorCamel','rorElephant'].includes(k)){g.save();mnt(g,{rorScout:'scout',rorCavalry:'knight',rorCamel:'camel',rorElephant:'ele'}[k],tc,st,fr);g.fillStyle=tc;g.fillRect(-11,-24,14,4);g.restore();return;}
 if(k==='rorStoneThrower'||k==='rorBallista'){g.save();sgp(g,k==='rorStoneThrower'?'mang':'scor',tc,st,fr);g.strokeStyle='#cfa86b';g.lineWidth=2;g.beginPath();g.moveTo(-18,-13);g.lineTo(15,-13);g.stroke();g.restore();return;}
 if(k==='rorScoutShip'||k==='rorFireShip'||k==='rorCatapultShip'){g.save();shp(g,k==='rorScoutShip'?'gal':k==='rorFireShip'?'fire':'catapultGalleon',tc,st,fr);g.fillStyle='#c39a55';g.fillRect(-10,-8,24,2);g.strokeStyle='#e7d9ad';g.lineWidth=1.5;for(let i=-12;i<=14;i+=5){g.beginPath();g.moveTo(i,-3);g.lineTo(i-4,7);g.stroke();}g.restore();return;}
 if(k==='jian'&&elite){man(g,'jianBroken',tc,st,fr);return;}
 if(k==='phalangite'){
  g.save();man(g,k,tc,st,fr);g.strokeStyle='#816044';g.lineWidth=2.4;g.beginPath();g.moveTo(-4,-15);g.lineTo(st===2&&fr?36:30,-23);g.stroke();pg(g,[[29,-24],[36,-24],[30,-20]],'#ded5b8','#453b28',.6);g.restore();return;
 }
 if(k==='rhomphaia'){
  g.save();man(g,k,tc,st,fr);pg(g,[[6,-17],[11,-29],[15,-35],[14,-25],[9,-16]],'#c5c9bb','#473a2b',.8);g.restore();return;
 }
 if(k==='companion'){g.save();mnt(g,'knight',tc,st,fr);g.fillStyle=tc;g.beginPath();g.moveTo(-5,-22);g.lineTo(-13,-13);g.lineTo(4,-11);g.fill();g.restore();return;}
 if(k==='sannahya'){g.save();mnt(g,'batele',tc,st,fr);g.fillStyle=tc;g.fillRect(-12,-31,23,5);g.restore();return;}
 if(k==='lembos'){g.save();shp(g,'gal',tc,st,fr);g.strokeStyle='#e9d9ab';g.lineWidth=2;g.beginPath();g.moveTo(7,-9);g.lineTo(21,-8);g.stroke();g.restore();return;}
 if(k==='persChariot'){
  const phase=st===1?Math.sin(fr*1.57):0;g.save();
  // Light horse-drawn scythed vehicle, with visible team cloth and bronze blades.
  g.fillStyle='#6b5032';g.beginPath();g.ellipse(12,-20,13,7,0,0,Math.PI*2);g.fill();
  pg(g,[[17,-25],[22,-35],[28,-33],[28,-26],[22,-21]],'#806043','#30271b',1);
  for(const x of [6,17]){g.strokeStyle='#583c29';g.lineWidth=3;g.beginPath();g.moveTo(x,-17);g.lineTo(x+phase*4,-3);g.stroke()}
  pg(g,[[-24,-18],[-6,-18],[-3,-8],[-22,-8]],'#be9658','#483119',1);
  for(const x of [-20,-8]){g.fillStyle='#5e442b';g.beginPath();g.arc(x,-6,7,0,Math.PI*2);g.fill();g.strokeStyle='#d2b875';g.lineWidth=1.2;for(let n=0;n<5;n++){const a=n*Math.PI*2/5+phase;g.beginPath();g.moveTo(x,-6);g.lineTo(x+Math.cos(a)*5,-6+Math.sin(a)*5);g.stroke()}}
  g.strokeStyle='#d9d2b7';g.lineWidth=2;g.beginPath();g.moveTo(-20,-7);g.lineTo(-30,-3);g.moveTo(-8,-7);g.lineTo(1,-2);g.stroke();g.fillStyle=tc;g.fillRect(-23,-18,17,4);
  g.translate(-13,-13);g.scale(.85,.85);man(g,'immortal',tc,st,fr,true);g.restore();return;
 }
 if(k==='warChariot'||k==='tractionTreb'){const chariot=k==='warChariot',phase=st===1?Math.sin(fr*1.57):0;g.save();
 pg(g,[[-20,-17],[16,-17],[20,-8],[-18,-8]],lin(g,0,-20,0,-6,'#b28a55','#63432c'),'#43301d',1);
 for(const x of [-13,13]){g.fillStyle='#443321';g.beginPath();g.arc(x,-6,7,0,7);g.fill();g.strokeStyle='#bc9c66';g.lineWidth=1.5;for(let i=0;i<4;i++){const a=i*Math.PI/2+phase;g.beginPath();g.moveTo(x,-6);g.lineTo(x+Math.cos(a)*5,-6+Math.sin(a)*5);g.stroke();}}
 g.fillStyle=tc;g.fillRect(-16,-15,31,3);
 if(chariot){pg(g,[[-12,-18],[-10,-34],[8,-34],[13,-18]],'#63716e','#40362b',1);for(const y of [-30,-26,-22]){g.strokeStyle='#b7c0b5';g.lineWidth=2;g.beginPath();g.moveTo(8,y);g.lineTo(st===2&&fr?22:25,y-1);g.stroke();}g.fillStyle='#ddc681';g.fillRect(-10,-22,7,3);}else{pg(g,[[-10,-18],[0,-37],[9,-18]],'#a27449','#49341f',1);g.strokeStyle='#69482a';g.lineWidth=3;g.beginPath();g.moveTo(-12,-31);g.lineTo(18,st===2&&fr?-27:-43);g.stroke();g.strokeStyle='#d5ba89';g.lineWidth=1;g.beginPath();g.moveTo(18,st===2&&fr?-27:-43);g.lineTo(23,st===2&&fr?-22:-38);g.stroke();}
 g.restore();return;}
 if(k==='rocketCart'){
  g.save();g.translate(st===2&&fr===1?-2:0,0);
  g.fillStyle='#563820';g.fillRect(-16,-12,34,5);
  for(const x of [-11,11]){
   g.fillStyle='#32251e';g.beginPath();g.arc(x,-6,6,0,7);g.fill();
   g.fillStyle='#daaa63';g.beginPath();g.arc(x,-6,3,0,7);g.fill();
  }
  g.translate(-2,-21);g.rotate(-.37);
  g.fillStyle=tc;g.fillRect(-12,-10,23,22);
  for(let i=0;i<4;i++){
   const y=i*5-9;
   g.fillStyle='#332c28';g.fillRect(-16,y,32,4);
   g.fillStyle='#dbab5d';g.fillRect(-11,y,2,4);
   pg(g,[[16,y],[21,y+2],[16,y+4]],'#cc5035','#532922',.6);
   if(st===2&&fr===1)pg(g,[[-16,y],[-25,y+2],[-16,y+4]],'#ffd756',null);
  }
  g.restore();return
 }
 if(k==='siegeTower'){paintSiegeTower(g,tc,st===1,fr);return}
 if(k==='ratha'||k==='rathaM'){paintRatha(g,k,tc,st,fr);return}
 if(U[k].sh)shp(g,k,tc,st,fr,elite);else if(k==='ram'||k==='mang'||k==='scor'||k==='treb'||k==='bomb'||k==='cart'||k==='wagon'||k==='orgun'||k==='husswagon'||k==='houfnice')sgp(g,k,tc,st,fr);else if(U[k].mt||k==='scout'||k==='knight'||k==='camel'||k==='mgd'||k==='cata'||k==='ele'||k==='mamel'||k==='eled'||k==='conq')mnt(g,k,tc,st,fr);else man(g,k,tc,st,fr)}
Object.assign(MP,{
 fireArcher:{cloth:'#ad7a45',pant:'#4d3f31',helm:'band',wpn:'bow',quiv:1,tab:1,cape:'#8d432f'},jian:{cloth:'#8a7d5a',pant:'#46443b',helm:'cone',wpn:'sword',shield:'kite',mail:1,tab:1},jianBroken:{cloth:'#8a7d5a',pant:'#46443b',helm:'cone',wpn:'liaoBlade',mail:1,tab:1},sunJian:{cloth:'#a85842',pant:'#473c34',helm:'crown',wpn:'sword',shield:'round',mail:1,tab:1,cape:'#bd7443'},
 tigerCav:{cloth:'#ae8049',pant:'#4c4437',helm:'cone',wpn:'sword',shield:'round',mail:1,tab:1,cape:'#bd9153'},xianbei:{cloth:'#8a774f',pant:'#4c3b32',helm:'band',wpn:'bow',quiv:1,tab:1},caoCao:{cloth:'#516e8d',pant:'#3d3a42',helm:'crown',wpn:'sword',shield:'kite',tab:1,cape:'#453d66'},
 whiteFeather:{cloth:'#aeb292',pant:'#574d42',helm:'feather',wpn:'spear',shield:'kite',tab:1,cape:'#e5d5a5'},liuBei:{cloth:'#9f874e',pant:'#4c4438',helm:'crown',wpn:'sword',robe:1,cape:'#935747',tab:1},heiGuang:{cloth:'#626a72',pant:'#3d3f45',helm:'great',wpn:'sword',shield:'kite',mail:1,tab:1},
 liaoDao:{cloth:'#976e45',pant:'#49443d',helm:'cone',wpn:'liaoBlade',shield:'round',mail:1,tab:1,cape:'#623e38'},
 ironPagoda:{cloth:'#747d83',pant:'#49443d',helm:'great',wpn:'spear',shield:'round',mail:1,tab:1,cape:'#885b43'},
 grenadier:{cloth:'#9b6947',pant:'#523e2f',helm:'band',wpn:'kit',tab:1},
 jarl:{cloth:'#52687b',pant:'#4d4232',helm:'helm',wpn:'axe',shield:'round',mail:1,cape:'#8d5940',tab:1},
 hearth:{cloth:'#817851',pant:'#4f4939',helm:'helm',wpn:'sword',shield:'round',mail:1,tab:1,cape:'#9d7049'},
 jomsviking:{cloth:'#708896',pant:'#4f4537',helm:'helm',wpn:'spear',shield:'round',mail:1,tab:1,cape:'#765134'},
 blackwood:{cloth:'#c89a48',pant:'#4d4931',helm:'band',wpn:'bow',cape:'#536f45',tab:1},
 ibirapema:{cloth:'#76904a',pant:'#4b3832',helm:'band',wpn:'ibiraClub',cape:'#b56a42',tab:1},
 guecha:{cloth:'#c5934d',pant:'#5e4b3a',helm:'band',wpn:'jav',shield:'round',cape:'#84533b',tab:1},
 templeGuard:{cloth:'#7e9a7e',pant:'#433c32',helm:'band',wpn:'templePick',shield:'round',cape:'#b79a59',tab:1},
 kona:{cloth:'#a26d46',pant:'#3c342a',helm:'band',wpn:'spear',shield:'round',cape:'#69503a',tab:1},
 bolas:{cloth:'#5e7862',pant:'#413c30',helm:'band',wpn:'bolas',cape:'#a16b37',tab:1},
 tarkan:{cloth:'#754121',pant:'#502f1a',helm:'cone',wpn:'torch',shield:'round',tab:1},
 ghulam:{cloth:'#a76045',pant:'#493c52',helm:'cone',wpn:'spear',shield:'round',mail:1,tab:1,cape:'#553d68'},
 condottiero:{cloth:'#975b46',pant:'#554540',helm:'kettle',wpn:'sword',shield:'kite',mail:1,tab:1,cape:'#a07944'},
 slinger:{cloth:'#b18957',pant:'#65543a',helm:'band',wpn:'sling',tab:1},
 petard:{cloth:'#9a7750',pant:'#513d2e',helm:'kettle',wpn:'kit',tab:1},
 composite:{cloth:'#b28f69',pant:'#594a3e',helm:'hood',wpn:'bow',quiv:1,tab:1},
 warpriest:{cloth:'#ba9b8f',pant:'#5a4752',helm:'hood',wpn:'mace',shield:'round',tab:1},
 monaspa:{cloth:'#64896c',pant:'#3b5146',helm:'cone',wpn:'spear',shield:'kite',mail:1,tab:1},
 centurion:{cloth:'#8e3e35',pant:'#54372d',helm:'great',wpn:'spear',shield:'round',mail:1,tab:1},
 varangian:{cloth:'#417375',pant:'#372d35',helm:'cone',wpn:'axe',shield:'round',mail:1,cape:'#953e33',tab:1},
 legionary:{cloth:'#a85941',pant:'#4b3130',helm:'helm',wpn:'sword',shield:'kite',mail:1,tab:1},
 chakram:{cloth:'#9d7547',pant:'#5c4c32',helm:'band',wpn:'chakram',shield:'none',tab:1},
 urumi:{cloth:'#a56e45',pant:'#4b473c',helm:'band',wpn:'urumi',shield:'round',mail:1,tab:1},
 obuch:{cloth:'#796456',pant:'#524d48',helm:'great',wpn:'mace',shield:'round',mail:1,tab:1},
 winged:{cloth:'#a17a55',pant:'#594536',helm:'helm',wpn:'spear',shield:'kite',mail:1,tab:1},
 serjeant:{cloth:'#8793a6',pant:'#3c4354',helm:'great',wpn:'sword',shield:'kite',mail:1,tab:1},
 konnik:{cloth:'#885544',pant:'#4a3b39',helm:'helm',wpn:'spear',mail:1,tab:1},
 footkonnik:{cloth:'#88624b',pant:'#453934',helm:'kettle',wpn:'sword',shield:'kite',mail:1},
 keshik:{cloth:'#a47746',pant:'#584431',helm:'cone',wpn:'sword',mail:1},
 kipchak:{cloth:'#9d7b4f',pant:'#5c4d3b',helm:'hood',wpn:'bow',quiv:1},
 steppe:{cloth:'#ae8756',pant:'#64513c',helm:'cone',wpn:'spear',shield:'round'},
 flamecamel:{cloth:'#b96e37',pant:'#705031',helm:'band',wpn:'spear'},
 leitis:{cloth:'#a68b57',pant:'#4c5045',helm:'cone',wpn:'spear',mail:1,shield:'kite'},
 coust:{cloth:'#7d446a',pant:'#302a3f',helm:'great',wpn:'spear',mail:1,shield:'kite',tab:1},
 flemish:{cloth:'#82556d',pant:'#4d354a',helm:'kettle',wpn:'spear',shield:'round',tab:1},
 arambai:{cloth:'#b57d56',pant:'#735340',helm:'band',wpn:'jav',tab:1},
 rattan:{cloth:'#377c56',pant:'#3b4631',helm:'hood',wpn:'bow',quiv:1},
 orgun:{cloth:'#826f5d',pant:'#484540',helm:'kettle',wpn:'gun'},
 champi:{cloth:'#9e4939',pant:'#63452f',helm:'band',wpn:'mace',shield:'round',cape:'#b17a42',tab:1},
 eagleScout:{cloth:'#95754c',pant:'#573b27',helm:'feather',wpn:'spear',shield:'round',tab:1},
 eagle:{cloth:'#87663b',pant:'#4a3628',helm:'feather',wpn:'spear',shield:'round',cape:'#9b6730',tab:1},
 fireLancer:{cloth:'#95412b',pant:'#303344',helm:'cone',wpn:'fireLance',tab:1,mail:1},
 karambit:{cloth:'#ae4931',pant:'#243e48',helm:'band',wpn:'karambit',tab:1},
 genitour:{cloth:'#bb6336',pant:'#4e3430',helm:'band',wpn:'jav',shield:'round',tab:1,cape:'#334c60'},
 camelArcher:{cloth:'#227a80',pant:'#67472d',helm:'hood',wpn:'bow',quiv:1,cape:'#d6a35b'},
 mountedXbow:{cloth:'#32616a',pant:'#463631',helm:'kettle',mail:1,tab:1,wpn:'mountedXbow',cape:'#743d2a'},
 cavarch:{cloth:'#77563d',pant:'#5e4632',helm:'hood',wpn:'bow',quiv:1},
 conq:{cloth:'#8a3a2a',pant:'#2a2a30',helm:'kettle',wpn:'gun',mail:1,tab:1},genoa:{cloth:'#3a6a9a',pant:'#2a3a4a',helm:'kettle',wpn:'xbow',mail:1,tab:1,shield:'kite'},huskarl:{cloth:'#5a5a6a',pant:'#3a3a40',helm:'great',wpn:'axe',shield:'round',mail:1},jaguar:{cloth:'#b08a2a',pant:'#6a4a2a',helm:'feather',wpn:'macuahuitl',shield:'round'},plumed:{cloth:'#2a8a6a',pant:'#4a3a24',helm:'feather',wpn:'bow',quiv:1},kamayuk:{cloth:'#a0603a',pant:'#5a4030',helm:'band',wpn:'spear',shield:'kite'},shotel:{cloth:'#3a8a3a',pant:'#2a2a30',helm:'band',wpn:'shotel'},gbeto:{cloth:'#8a6a2a',pant:'#4a3a24',helm:'band',wpn:'blade'},huszar:{cloth:'#a0302a',pant:'#372b28',helm:'cone',wpn:'sword',shield:'round',mail:1}});
const USZ=k=>k==='siegeTower'?[100,110]:U[k].sh?[110,90]:k==='ele'||k==='eled'||k==='ballistaEle'?[130,120]:(k==='ram'||k==='mang'||k==='scor'||k==='treb'||k==='bomb'||k==='cart'||k==='wagon'||k==='orgun')?[100,90]:(U[k].mt||k==='scout'||k==='knight'||k==='camel'||k==='mgd'||k==='cata'||k==='mamel'||k==='conq')?[90,86]:[56,72];

