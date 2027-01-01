import assert from 'node:assert/strict';
import vm from 'node:vm';
import {loadCoreGameSource} from '../scripts/runtime-sources.mjs';

const html=loadCoreGameSource({includeUI:true,includeAssets:true});
const contains = (needle, message) => assert.ok(html.includes(needle), message);

contains("function siteMenu(wx,wy){",
  'The controller needs its existing site command menu');
contains("const selected=S.sel.filter(u=>u.t===0&&u.k==='vil'&&u.hp>0&&!u.ld);",
  'Resource site menus must identify selected living, ungarrisoned player villagers');
contains("mk(selected.length?'Send selected villagers to gather ('+selected.length+')':'Send Villager to gather'",
  'The resource menu must label group gather orders distinctly from single-villager orders');
contains("if(selected.length)give(selected,()=>orderSel(t,wx,wy));else{const v=nearV(wx,wy);",
  'Confirmation must order every selected villager to the exact hovered node and preserve the single-villager fallback');
const radialStart=html.indexOf('function openRadial(wx,wy)');
const radialEnd=html.indexOf('\nfunction ',radialStart+1);
assert.ok(radialStart>=0&&radialEnd>radialStart,
 'the standalone controller radial handler must be present before its next function');
const radialSource=html.slice(radialStart,radialEnd);
assert.ok(radialSource.startsWith('function openRadial'),'Controller radial handler must exist');
const gatherRule=html.match(/^function canGatherResource\(kind,node\)\{[\s\S]*?^\}/m)[0];
for(const [owner,fish,shore,eligible] of [[0,0,0,true],[1,0,0,false],[0,1,1,true],[0,1,0,false]]){
  let cancelled=0,siteCalls=0,normalCalls=0;
  const resource={amt:100,fi:fish,shoreFish:shore},worker={t:owner,k:'vil',hp:25,ld:null};
  const context={S:{sel:[worker]},menu:null,pick:()=>resource,
    cancelGameplayGestures:()=>cancelled++,
    siteMenu:(x,y)=>{assert.equal(x,4);assert.equal(y,5);siteCalls++;return {items:[]};},
    openMenu:()=>{normalCalls++;context.menu={items:[]};}};
  vm.runInNewContext(gatherRule+'\n('+radialSource+')',context)(4,5);
  assert.equal(cancelled,1,'Opening a radial must cancel pending gameplay input');
  assert.equal(siteCalls,eligible?1:0,'Only eligible selected villagers get the resource site menu');
  assert.equal(normalCalls,eligible?0:1);
  assert.equal(context.menu.rad,1);assert.equal(context.menu.pg,0);
}
const orderStart = html.indexOf('function orderSel(tg,wx,wy)');
const orderEnd = html.indexOf('function openMenu()', orderStart);
assert.ok(orderStart >= 0 && orderEnd > orderStart, 'The central explicit order function must remain present');
const order = html.slice(orderStart, orderEnd);
assert.ok(order.includes('u.autoWorker=0;') && order.includes("orderResourceWork(u,tg)"),
  'Direct site gathering must override automation and retain the selected resource type');
contains("const dk=settlementCivilization(S.civ?.[0])?'settlement':[41,42].includes(S.civ?.[0])&&(['w','g','s'].includes(t.k)||t.k==='f'&&t.an)?'mule':t.k==='w'?'lumber':(t.k==='g'||t.k==='s')?'mine':'mill';mk('Build '+B[dk].n+' here'",
  'Contextual gathering uses Inca Settlements, Mule Carts for Armenian or Georgian wood, mineral and hunt sites, and other established shortcuts');

console.log('villager-site-assignment: source and controller routing checks passed');
