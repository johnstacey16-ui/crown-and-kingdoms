import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

test('terrain row clipping preserves every visible tile in draw order',()=>{
 const source=readFileSync(new URL('../js/render.js',import.meta.url),'utf8');
 const start=source.indexOf('// Bound each row'),end=source.indexOf('const wv=S.wt[i]',start);
 assert.ok(start>=0&&end>start);
 // Exercise the production loop through the last visibility check, before painting.
 const scan=new Function('cam','CW','CH','zm','hw','hh2','W','x0','x1','y0','y1',
  'const ids=[];let visited=0;'+source.slice(start,end).replace('const i=y*W+x','visited++;const i=y*W+x')+
  'ids.push(i)}}return {ids,visited}');
 let total=0,checked=0;
 for(const zm of [.4,.75,1,1.125,1.8])
 for(const [w,h] of [[1280,720],[1920,1080],[801,601]])
 for(const [x,y] of [[0,0],[-640,512],[-900.125,1050.5],[300,1800],[-3100,2400],[5100,3200]]){
  const a=32*zm,b=16*zm;
  const corners=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]];
  const axis=sign=>corners.map(([u,v])=>(sign*u/a+v/b)/2);
  const low=v=>Math.max(0,Math.floor(Math.min(...v))-1);
  const high=v=>Math.min(127,Math.ceil(Math.max(...v))+1);
  const x0=low(axis(1)),x1=high(axis(1)),y0=low(axis(-1)),y1=high(axis(-1));
  const expected=[];
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   total++;
   const u=(i-j)*a-x,v=(i+j+1)*b-y;
   if(u>=-a&&u<=w+a&&v>=-b-50&&v<=h+b+50+28*zm)expected.push(j*128+i);
  }
  const result=scan({x,y},w,h,zm,a,b,128,x0,x1,y0,y1);
  assert.deepEqual(result.ids,expected);
  checked+=result.visited;
 }
 assert.ok(checked>0&&checked<total);
});
