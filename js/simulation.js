/* Crown & Kingdoms — economy, combat, unit behaviour, AI, commands and fixed-step simulation. */
// Economy rates are continuous units/second; sea fishing has its own rate.
/* ===== COMBAT ===== */
// Direct damage and its bonuses now belong to simulation-combat-bonuses.js.
/* ===== ECONOMY / UNIT BEHAVIOUR ===== */
// Farms have one live assigned worker. Old duplicate orders use stable unit order.
// Unit orders, combat, gathering and build work live in simulation-unit-behaviour.js.
/* Enemy strategy and composition-aware decisions are implemented in js/ai.js. */
/* Shared stable in-place compaction for live entities, projectiles and notes.
 * Keep original element order and avoid array reallocation per simulation tick. */
function compactPositive(a,k){let w=0;for(let i=0;i<a.length;i++){const v=a[i];if(v[k]>0)a[w++]=v}a.length=w}
function compactNotFlag(a,k){let w=0;for(let i=0;i<a.length;i++){const v=a[i];if(!v[k])a[w++]=v}a.length=w}
// Rubble is purely visual and is never serialized. Keep only the 40-second
// painted lifetime; cap retained entries during mass destruction/headless runs.
// Stable in-place compaction avoids allocating another array every tick.
const RUBBLE_LIFETIME=40,RUBBLE_LIMIT=512;
function compactRubble(now){
 let w=0;
 for(let i=0;i<rub.length;i++){
  const q=rub[i];
  if(q&&Number.isFinite(q.t)&&now-q.t<=RUBBLE_LIFETIME)rub[w++]=q
 }
 if(w>RUBBLE_LIMIT){
  const excess=w-RUBBLE_LIMIT;
  for(let i=0;i<RUBBLE_LIMIT;i++)rub[i]=rub[i+excess];
  w=RUBBLE_LIMIT
 }
 rub.length=w
}


function tickBimaristan(dt){
 if(!(dt>0))return;
 const {radius,hpPerSecond}=TE.bimaristan.healingAura;
 // Skip distant units before computing health or testing overlapping auras.
 const monks=[];
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const m of S.us)if(m.k==='mon'&&m.hp>0&&!m.ld&&S.civ[m.t]===8&&S.tech[m.t]?.bimaristan){
  monks.push(m);
  left=Math.min(left,m.x-radius);right=Math.max(right,m.x+radius);
  top=Math.min(top,m.y-radius);bottom=Math.max(bottom,m.y+radius);
 }
 if(!monks.length)return;
 for(const unit of S.us){
  if(unit.x<left||unit.x>right||unit.y<top||unit.y>bottom||!canReceiveFieldHealing(unit))continue;
  const max=mhp(unit);
  if(unit.hp>=max)continue;
  for(const monk of monks){
   if(monk===unit||(monk.x-unit.x)**2+(monk.y-unit.y)**2>radius*radius)continue;
   if(monk.t!==unit.t&&diplomacyRelation(monk.t,unit.t)!=='ally')continue;
   unit.hp=Math.min(max,unit.hp+hpPerSecond*dt);
   break;
  }
 }
}

// Dynamic formation HP is bounded and never erases pre-existing wounds.
function tickShuFormationAndHero(){
 for(const u of S.us){if(u.hp<=0)continue;
  const eligible=S.civ?.[u.t]===53&&S.tech?.[u.t]?.ut53&&!u.ld&&['spear','whiteFeather'].includes(u.k);let count=0;
  if(eligible)for(const mate of S.us)if(mate!==u&&mate.t===u.t&&mate.hp>0&&!mate.ld&&['spear','whiteFeather'].includes(mate.k)&&Math.hypot(mate.x-u.x,mate.y-u.y)<=4){if(++count===30)break}
  if(!eligible&&!u.coiledHp)continue;
  const base=unitMaxHealth(u.k,u.t,S,u.mercKipchak),bonus=eligible?Math.round(base*.005*count):0,prior=u.coiledHp||0;
  if(bonus!==prior){u.hp=Math.max(1,Math.min(base+bonus,u.hp+bonus-prior));if(bonus)u.coiledHp=bonus;else delete u.coiledHp;}
 }
 for(const hero of S.us)if(hero.k==='liuBei'&&hero.hp>0&&!hero.ld&&S.civ?.[hero.t]===53)for(const u of S.us)if(u!==hero&&u.hp>0&&!u.ld&&!U[u.k]?.sh&&(u.t===hero.t||diplomacyRelation(hero.t,u.t)==='ally')&&Math.hypot(u.x-hero.x,u.y-hero.y)<=10)u.hp=Math.min(mhp(u),u.hp+.75);
}
/* ===== SIMULATION STEP ===== */
// Preserve this coordinator's call ordering and 30 Hz tick cadence.
function step(dt){
  foeGridDirty=true;
  S.t+=dt;
  if(S.konnikDismounts?.length)tickKonnikDismounts();
  if(S.vt%30===0&&S.civ?.includes(54))for(let t=0;t<S.civ.length;t++)if(S.civ[t]===54)tickWeiVillagers(t);
  if(S.vt%30===0&&S.civ?.includes(58))for(let t=0;t<S.civ.length;t++)if(S.civ[t]===58)tickClassicalPolemarchs(t);
  if(S.vt%30===0&&S.civ?.includes(53))tickShuFormationAndHero();
  if(S.vt%30===0)retryAutomaticFarmWorkers();
  for(const n of S.nodes)if(n&&n.fm&&n.amt<=0&&Number.isInteger(n.t)&&S.res[n.t]){
    const wood=civilizationBuildingCost('farm',n.t).w;
    if(!(S.res[n.t].w>=wood))continue;
    S.res[n.t].w-=wood;
    n.amt=farmFood(n.t,n);
    let collected=0;
    if(S.civ?.[n.t]===35){
      delete n.folwarkClaimed;
      collected=grantFolwarkFarmFood(n,n.t);
    }
    if(n.t===0&&n.pasture)note('Pasture replenished (-'+wood+' wood)');
    else if(n.t===0)note('Farm reseeded (-'+wood+' wood)'+(collected?' · Folwark collected '+collected+' food':''));
  }
  for(const u of S.us)upU(u,dt);
  if(S.civ?.some((civ,team)=>civ===8&&S.tech[team]?.bimaristan))tickBimaristan(dt);
  sep();
  WL(dt);
  if(cmp)cmpTick(dt);
  // The Last Crown uses the real Regicide combat rules, but its own King
  // objective must record completion and campaign progress before the generic
  // Regicide result can end the match (vict runs every tick; cmpTick every 15).
  if(vm&&!(cmp&&cmp.i===5))vict(dt);
  if(!cmp&&S.vt%30===0)elim();
  if(S.vt%150===0){
    for(const q of S.px)for(const k in q)q[k]+=q[k]<100?1:q[k]>100?-1:0;
    if(menu&&menu.items)for(const r of menu.items)if(r.up)r.up()
  }
  for(const q of S.rel){
    if(q.c){
      q.x=q.c.x;
      q.y=q.c.y;
      if(q.c.hp<=0){
        q.c.rel=null;
        q.c=null;
      }
    }
    if(q.m&&q.m.hp<=0){
      const offset=(q.m.s||2)/2;
      q.x=q.m.x+offset;
      q.y=q.m.y+offset;
      q.m=null
    }
  }
  
for(const s of S.us)if(s.cg&&s.cg.length){
    if(s.hp<=0){if(siegeCarrierCapacity(s.k))unload(s,true,true);else s.cg.forEach(c=>c.hp=0)}
    else{
      if(s.k&&siegeCarrierCapacity(s.k)&&s.cg.some(c=>c.hp<=0||c.ld!==s))s.cg=s.cg.filter(c=>c.hp>0&&c.ld===s);
      s.cg.forEach(c=>{c.x=s.x;c.y=s.y});
    }
  }
  if(typeof tickMuleCarts==='function')tickMuleCarts(dt);
  tickLivestockMills(dt);
   for(const b of S.bs)upB(b,dt);
  if(S.khitansFire?.length)tickKhitanFire(dt);
  pjs(dt);
  if(!(cmp&&CAMP[cmp.i].noai))ai(dt);
  
for(const f of fx)f.l-=dt;
  compactPositive(fx,'l');
  compactPositive(S.us,'hp');
  compactPositive(S.bs,'hp');
  compactPositive(S.sel,'hp');
  
if(++S.vt%30===0)S.scoreCache=Array.from({
    length:S.teamN
  },(_,t)=>kingdomScore(t));
  if(S.vt%30===0)compactRubble(gt);
  if(S.vt%6===0){
    fog();
    if(S.vt%(W*H>20000?24:W*H>9000?12:6)===0)mmUp()
  }
}
