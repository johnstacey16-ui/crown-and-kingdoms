/* Current active roster inventory and DLC-data schema validation.
 * No gameplay content is loaded from JSON yet; js/civilizations.js remains authoritative
 * until the runtime data migration has tests for saves, production and peers. */
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const readHere=relative=>readFileSync(new URL(relative,import.meta.url),'utf8');

export function currentCivilizationRuntime(roster=readHere('../js/civilizations.js'),config=readHere('../js/config.js'),kingdom=readHere('../js/kingdom.js')){
 // Evaluate the live definitions/selectors, rather than a copied tech tree.
 return vm.runInNewContext(config+'\n'+kingdom+'\n'+roster+`\n({
  civilizations:CIV.slice(0,MEDIEVAL_CIV_COUNT).map((c,id)=>({id,name:c.n,uniqueUnit:c.uu,uniqueTechnology:c.ut?.k,secondUniqueTechnology:c.ut2?.k,eliteUpgrade:c.elite?.k,fx:c.fx,ut:c.ut,ut2:c.ut2,elite:c.elite})),
  classicalCivilizations:CIV.slice(MEDIEVAL_CIV_COUNT,ROME_CIV_IDS[0]).map((c,i)=>({id:MEDIEVAL_CIV_COUNT+i,name:c.n,uniqueUnit:c.uu,uniqueTechnology:c.ut.k,secondUniqueTechnology:c.ut2.k,eliteUpgrade:c.elite.k,ruleset:c.ruleset})),
  classicalResearchAvailability:CIV.slice(MEDIEVAL_CIV_COUNT,ROME_CIV_IDS[0]).map((c,i)=>Object.fromEntries(Object.keys(B).map(kind=>[kind,rsOf({k:kind,t:0},[MEDIEVAL_CIV_COUNT+i])]))),
  romeCivilizations:ROME_CIV_IDS.map(id=>({id,name:CIV[id].n,representativeUnit:CIV[id].uu,ruleset:CIV[id].ruleset,profile:CIV[id].rome,teamEconomic:CIV[id].teamEconomic||{},teamWork:CIV[id].teamWork||{},teamResearch:CIV[id].teamResearch||1})),
  romeAvailability:ROME_CIV_IDS.map(id=>({train:Object.fromEntries(Object.keys(B).map(kind=>[kind,trOf({k:kind,t:0},[id],[{}],[3],[])])),research:Object.fromEntries(Object.keys(B).map(kind=>[kind,rsOf({k:kind,t:0},[id])]))})),
  units:U,buildings:B,technologies:TE,regionalUnitAccess:REGIONAL_UNIT_ACCESS,
  researchGroups:[
   ['archery',CIV_ARCHERY_RESEARCH,{xbow:'x',arb:'a',thumb:'t'}],
   ['coreMilitary',CIV_CORE_MILITARY,CORE_MILITARY_RESEARCH_KEYS,CORE_MILITARY_UNIT_KEYS],
   ['field',CIV_FIELD_RESEARCH,FIELD_RESEARCH_KEYS],
   ['monastery',CIV_MONASTERY_RESEARCH,MONASTERY_RESEARCH_KEYS],
   ['university',CIV_UNIVERSITY_RESEARCH,UNIVERSITY_RESEARCH_KEYS],
   ['blacksmith',CIV_BLACKSMITH_RESEARCH,BLACKSMITH_RESEARCH_KEYS],
   ['infantryArmor',CIV_INFANTRY_ARMOR_RESEARCH,INFANTRY_ARMOR_RESEARCH_KEYS],
   ['archerArmor',CIV_ARCHER_ARMOR_RESEARCH,ARCHER_ARMOR_RESEARCH_KEYS],
   ['cavalryArmor',CIV_CAVALRY_ARMOR_RESEARCH,CAVALRY_ARMOR_RESEARCH_KEYS],
   ['melee',CIV_MELEE_RESEARCH,MELEE_RESEARCH_KEYS]
  ].map(([id,flags,techKeys,unitKeys={}])=>({id,flags,techKeys,unitKeys})),
  researchAvailability:CIV.slice(0,MEDIEVAL_CIV_COUNT).map((c,id)=>Object.fromEntries(Object.keys(B).map(kind=>[kind,rsOf({k:kind,t:0},[id])])) )
 })`,{}, {timeout:1000});
}

export function inspectCivilizationCatalogue(catalogue,runtime){
 const errors=[],civs=runtime?.civilizations,units=runtime?.units,buildings=runtime?.buildings;
 if(!catalogue||catalogue.schemaVersion!==2)errors.push('Unknown civilization catalogue schema');
 if(!Array.isArray(civs)||!civs.length||!units||!buildings)errors.push('Invalid active runtime catalogue');
 if(!Array.isArray(catalogue?.civilizations)||!catalogue.civilizations.length)errors.push('Missing civilization records');
 if(!Array.isArray(catalogue?.rulesets)||!catalogue.rulesets.length)errors.push('Missing ruleset status registry');
 if(errors.length)return errors;
 for(const [kind,definition] of Object.entries(units))if(definition.cavalryArmor!==undefined&&
  (!Number.isFinite(definition.cavalryArmor)||definition.cavalryArmor<0||definition.cavalryArmor>32))
  errors.push('Invalid unit cavalry-class armour for '+kind);
 const boundedUnitStats={rangeBonus:5,mountedDamageReduction:8,minimumRangeReduction:5,projectileSpeedBonus:5};
 const unitStats=['hpb','atkb',...Object.keys(boundedUnitStats)];
 const hasUnitStatEffects=definition=>{
  const fields=unitStats.filter(field=>definition?.[field]!==undefined);
  return fields.length>0&&fields.every(field=>{
   const map=definition[field];
   return map&&typeof map==='object'&&!Array.isArray(map)&&Object.keys(map).length>0&&
    Object.entries(map).every(([kind,amount])=>Object.hasOwn(units,kind)&&Number.isFinite(amount)&&amount>0&&amount<=(boundedUnitStats[field]??Infinity));
  });
 };
 const statuses=new Set(['missing','partial','verified']);
 const ruleIds=new Set();
 for(const pack of catalogue.rulesets){
  if(!pack||typeof pack.id!=='string'||!pack.id||ruleIds.has(pack.id))errors.push('Invalid/duplicate ruleset ID: '+pack?.id);
  ruleIds.add(pack?.id);
  if(!statuses.has(pack?.implementation))errors.push('Invalid ruleset implementation status: '+pack?.id);
 }
 for(const id of ['medieval','return-of-rome','chronicles'])if(!ruleIds.has(id))errors.push('Missing reference ruleset: '+id);
 if(catalogue.civilizations.length!==civs.length)errors.push('Active civilization roster count mismatch: JSON '+
  catalogue.civilizations.length+', runtime '+civs.length);
 const names=new Set(),techs=new Set();
 for(let id=0;id<catalogue.civilizations.length;id++){
  const entry=catalogue.civilizations[id],actual=civs[id];
  if(!entry||!Number.isInteger(entry.id)||entry.id!==id){errors.push('Invalid ordered civilization ID at '+id);continue}
  if(typeof entry.name!=='string'||!entry.name.trim()||names.has(entry.name))errors.push('Invalid/duplicate civilization name at '+id);
  names.add(entry.name);
  if(!actual||entry.name!==actual.name)errors.push('Civilization name/index differs from active code at '+id);
  if(entry.uniqueUnit!==actual?.uniqueUnit||!units[entry.uniqueUnit])errors.push('Unknown or mismatched unique unit for '+entry.name);
  if(entry.uniqueTechnology!==actual?.uniqueTechnology||!actual?.ut||techs.has(entry.uniqueTechnology))
   errors.push('Unknown/duplicate unique technology for '+entry.name);
  techs.add(entry.uniqueTechnology);
  // Optional unique/Elite technologies must match the registered runtime,
  // not merely the source catalogue. This also guards accidental duplicate IDs.
  for(const [field,slot,label] of [
   ['secondUniqueTechnology','ut2','second unique technology'],
   ['eliteUpgrade','elite','Elite unique-unit upgrade']
  ]){
   const key=entry[field],definition=actual?.[slot];
   if(key!==actual?.[field]||
    key!==undefined&&(typeof key!=='string'||!key||!definition||techs.has(key)||
     runtime.technologies?.[key]!==definition))
    errors.push('Unknown/duplicate '+label+' for '+entry.name);
   if(key!==undefined)techs.add(key);
   if(key!==undefined&&(!definition||
    !(typeof definition.fx==='function'||hasUnitStatEffects(definition))||
    !Number.isInteger(definition.age)||definition.age<0||definition.age>3||
    !Number.isFinite(definition.t)||definition.t<=0||!definition.cost||
    Object.entries(definition.cost).some(([resource,amount])=>
     !['f','w','g','s'].includes(resource)||!Number.isFinite(amount)||amount<0)))
    errors.push('Invalid '+label+' definition for '+entry.name);
   if(unitStats.some(field=>definition?.[field]!==undefined)&&!hasUnitStatEffects(definition))
    errors.push('Invalid unit-stat technology effects for '+entry.name+' / '+label);
  }
  // Elite-only modifiers must be data-driven, finite and bounded.
  if(actual?.elite){
   const elite=actual.elite;
   if(elite.age!==3)errors.push('Elite upgrade must require Imperial Age for '+entry.name);
   if(elite.trainingTime!==undefined&&(!Number.isFinite(elite.trainingTime)||elite.trainingTime<=0||elite.trainingTime>300))
    errors.push('Invalid Elite training time for '+entry.name);
   if(elite.speedBonus!==undefined&&(!Number.isFinite(elite.speedBonus)||elite.speedBonus<0||elite.speedBonus>1))
    errors.push('Invalid Elite speed bonus for '+entry.name);
   if(elite.range!==undefined&&(!Number.isFinite(elite.range)||elite.range<0||elite.range>5))
    errors.push('Invalid Elite range modifier for '+entry.name);
   if(elite.cavalryArmor!==undefined&&(!Number.isFinite(elite.cavalryArmor)||elite.cavalryArmor<0||elite.cavalryArmor>32))
    errors.push('Invalid Elite cavalry-class armour for '+entry.name);
   for(const [field,keys] of [['armor',['m','p']],['bonus',['archer','infantry','siege','building','mountedArcher']]]){
    if(elite[field]!==undefined&&(
     !elite[field]||typeof elite[field]!=='object'||
     Object.entries(elite[field]).some(([name,n])=>!keys.includes(name)||!Number.isFinite(n)||n<0||n>30)))
     errors.push('Invalid Elite '+field+' modifier for '+entry.name);
   }
   const alternateForm={ratha:'rathaM',konnik:'footkonnik'}[actual.uniqueUnit];
   for(const field of ['hpb','atkb']){
    if(elite[field]!==undefined&&Object.keys(elite[field]).some(k=>k!==actual.uniqueUnit&&k!==alternateForm))
     errors.push('Elite '+field+' affects foreign units for '+entry.name);
   }
  }
  // Per-civilization early-age research must be explicit, version-safe and
  // refer only to technologies actually present in that civilization's tree.
  if(actual?.earlyResearch!==undefined){
   const rule=actual.earlyResearch,keys=rule?.techs;
   if(!rule||Array.isArray(rule)||typeof rule!=='object'||
      Object.keys(rule).some(k=>!['economic','techs'].includes(k))||
      rule.economic!==undefined&&typeof rule.economic!=='boolean'||
      !Array.isArray(keys)||new Set(keys).size!==keys.length||
      (!keys.length&&!rule.economic)){
    errors.push('Invalid early research schema for '+entry.name);
   }else for(const key of keys){
    if(typeof key!=='string'||!runtime.technologies?.[key]||
       !Object.values(runtime.researchAvailability?.[id]||{}).some(list=>list.includes(key)))
     errors.push('Unavailable early research '+key+' for '+entry.name);
   }
  }
  const aura=actual?.ut?.healingAura;
  const hasHealingAura=Number.isFinite(aura?.radius)&&aura.radius>0&&
   Number.isFinite(aura?.hpPerSecond)&&aura.hpPerSecond>0;
  if(aura!==undefined&&!hasHealingAura)errors.push('Invalid healing aura for '+entry.name);
  if(typeof actual?.fx!=='function'||!(typeof actual?.ut?.fx==='function'||hasUnitStatEffects(actual?.ut)||hasHealingAura))
   errors.push('Missing live civilization/technology effects for '+entry.name);
  if(unitStats.some(field=>actual?.ut?.[field]!==undefined)&&!hasUnitStatEffects(actual.ut))
   errors.push('Invalid unit-stat technology effects for '+entry.name);
  if(!actual?.ut||!Number.isInteger(actual.ut.age)||actual.ut.age<0||actual.ut.age>3||
   !Number.isFinite(actual.ut.t)||actual.ut.t<=0||!actual.ut.cost||typeof actual.ut.cost!=='object'||
   Object.entries(actual.ut.cost).some(([resource,amount])=>!['f','w','g','s'].includes(resource)||!Number.isFinite(amount)||amount<0))
   errors.push('Invalid unique technology definition for '+entry.name);
  if(!ruleIds.has(entry.rulepack)||entry.rulepack!=='medieval')errors.push('Unimplemented or invalid current ruleset for '+entry.name);
  if(entry.status!=='partial')errors.push('Current content must not be falsely marked complete for '+entry.name);
 }
 // Every represented civilization must have an explicit row in each live
 // restriction table. The runtime's permissive legacy fallback is not proof
 // that a newly added civilization has a complete, intentional technology tree.
 const groups=runtime.researchGroups,technologies=runtime.technologies;
 if(!Array.isArray(groups)||groups.length!==10||!technologies)errors.push('Missing research restriction groups');
 else{
  const groupIds=new Set();
  for(const group of groups){
   if(!group||typeof group.id!=='string'||groupIds.has(group.id)||!group.flags||!group.techKeys||!group.unitKeys){errors.push('Invalid research restriction group');continue}
   groupIds.add(group.id);
   const codes=[...Object.values(group.techKeys),...Object.values(group.unitKeys)],alphabet=new Set(codes);
   if(codes.some(code=>typeof code!=='string'||code.length!==1)||alphabet.size!==codes.length)errors.push('Invalid research flag mapping in '+group.id);
   for(const key of Object.keys(group.techKeys))if(!technologies[key])errors.push('Unknown research technology '+key+' in '+group.id);
   for(const key of Object.keys(group.unitKeys))if(!units[key])errors.push('Unknown restricted unit '+key+' in '+group.id);
   for(const name of Object.keys(group.flags))if(!civs.some(c=>c.name===name))errors.push('Unknown civilization row '+name+' in '+group.id);
   for(let id=0;id<civs.length;id++){
    const civ=civs[id],flags=group.flags[civ.name],listed=catalogue.civilizations[id]?.researchFlags;
    if(typeof flags!=='string'){errors.push('Missing research row '+group.id+' for '+civ.name);continue}
    if(new Set(flags).size!==flags.length||[...flags].some(flag=>!alphabet.has(flag)))errors.push('Invalid research flags '+group.id+' for '+civ.name);
    if(!listed||listed[group.id]!==flags)errors.push('Research catalogue differs for '+civ.name+' / '+group.id);
   }
  }
  for(const entry of catalogue.civilizations)if(entry?.researchFlags&&Object.keys(entry.researchFlags).some(key=>!groupIds.has(key)))errors.push('Unknown catalogue research group for '+entry.name);
 }
 if(technologies){
  const checked=new Set(),checking=new Set();
  const visit=key=>{
   if(checking.has(key)){errors.push('Cyclic research prerequisite at '+key);return}
   if(checked.has(key))return;
   checking.add(key);
   const tech=technologies[key],parent=tech?.pre;
   if(parent!==undefined){
    if(typeof parent!=='string'||!parent||!Object.prototype.hasOwnProperty.call(technologies,parent)||!technologies[parent])errors.push('Unknown research prerequisite '+parent+' for '+key);
    else{
     if((technologies[parent].age??0)>(tech.age??0))errors.push('Later-age research prerequisite '+parent+' for '+key);
     visit(parent);
    }
   }
   checking.delete(key);checked.add(key);
  };
  for(const key of Object.keys(technologies))visit(key);
 }
 const classical=catalogue.classicalCivilizations,actualClassical=runtime.classicalCivilizations;
 if(!Array.isArray(classical)||!Array.isArray(actualClassical)||classical.length!==actualClassical.length)errors.push('Classical preview roster mismatch');
 else for(let i=0;i<classical.length;i++){
  const c=classical[i],r=actualClassical[i],availability=runtime.classicalResearchAvailability?.[i];
  if(c.id!==r.id||c.name!==r.name||c.uniqueUnit!==r.uniqueUnit||c.uniqueTechnology!==r.uniqueTechnology||c.secondUniqueTechnology!==r.secondUniqueTechnology||c.eliteUpgrade!==r.eliteUpgrade||c.rulepack!=='chronicles'||r.ruleset!=='classical'||c.implementation!=='partial'||!units[c.uniqueUnit])errors.push('Invalid Classical preview faction '+c.name);
  const all=new Set(Object.values(availability||{}).flat());
  for(const k of all)if(!technologies[k]||technologies[k].pre&&!all.has(technologies[k].pre))errors.push('Invalid Classical research prerequisite '+c.name+' / '+k);
 }
 const ancient=catalogue.romeCivilizations,actualAncient=runtime.romeCivilizations;
 if(!Array.isArray(ancient)||!Array.isArray(actualAncient)||ancient.length!==17||actualAncient.length!==17)errors.push('Antiquity preview roster mismatch');
 else for(let i=0;i<ancient.length;i++){
  const c=ancient[i],r=actualAncient[i],a=runtime.romeAvailability?.[i],all=new Set(Object.values(a?.research||{}).flat()),trained=new Set(Object.values(a?.train||{}).flat());
  if(c.id!==r.id||c.name!==r.name||c.representativeUnit!==r.representativeUnit||c.rulepack!=='return-of-rome'||r.ruleset!=='rome'||c.implementation!=='partial'||!units[c.representativeUnit]||!trained.has(c.representativeUnit)||!r.profile||!Object.keys(r.profile).length)errors.push('Invalid Antiquity preview faction '+c.name);
  if([...trained].some(k=>!k.startsWith('ror')&&!['vil','mon','fish','trn','cart','cog'].includes(k)))errors.push('Mixed medieval troops in Antiquity '+c.name);
  for(const k of all)if(!technologies[k]||technologies[k].pre&&!all.has(technologies[k].pre))errors.push('Invalid Antiquity research prerequisite '+c.name+' / '+k);
 }
 if(!Array.isArray(runtime.researchAvailability)||runtime.researchAvailability.length!==civs.length)errors.push('Missing compiled research availability');
 else for(let id=0;id<civs.length;id++){
  const availability=runtime.researchAvailability[id];
  const accessible=new Set(Object.values(availability||{}).flatMap(list=>Array.isArray(list)?list:[]));
  for(const kind of Object.keys(buildings)){
   const list=availability?.[kind];
   if(!Array.isArray(list)||new Set(list).size!==list.length){errors.push('Invalid compiled research list for '+civs[id].name+' / '+kind);continue}
   for(const key of list){
    const tech=technologies?.[key];
    if(!tech)errors.push('Unknown compiled research '+key+' for '+civs[id].name);
    else if(tech.pre&&!accessible.has(tech.pre))errors.push('Unavailable research prerequisite '+tech.pre+' for '+civs[id].name+' / '+key);
   }
  }
 }
 const regional=catalogue.regionalUnitAccess;
 if(!regional||!statuses.has(regional.implementation)||!Array.isArray(regional.entries)){
  errors.push('Invalid regional-unit access registry');
 }else{
  if(regional.implementation==='missing'&&regional.entries.length)errors.push('Unimplemented regional-unit access has playable entries');
  const compiled=runtime.regionalUnitAccess;
  const listed=regional.entries.map(e=>({unit:e?.unit,civilizations:e?.civilizations,buildings:e?.buildings}));
  const running=Array.isArray(compiled)?Array.from(compiled,e=>({
   unit:e.unit,civilizations:Array.from(e.civilizations),buildings:Array.from(e.buildings)
  })):[];
  if(JSON.stringify(listed)!==JSON.stringify(running))errors.push('Regional production runtime differs from versioned JSON catalogue');
  const seen=new Set();
  for(const e of regional.entries){
   if(!e||typeof e.unit!=='string'||seen.has(e.unit)||!units[e.unit]){errors.push('Invalid/duplicate regional unit: '+e?.unit);continue}
   seen.add(e.unit);
   if(!Array.isArray(e.civilizations)||!e.civilizations.length||new Set(e.civilizations).size!==e.civilizations.length||
    e.civilizations.some(i=>!Number.isInteger(i)||i<0||i>=civs.length))errors.push('Invalid regional civilization eligibility: '+e.unit);
   if(!Array.isArray(e.buildings)||!e.buildings.length||new Set(e.buildings).size!==e.buildings.length||
    e.buildings.some(k=>!buildings[k]?.tr))errors.push('Invalid regional training building: '+e.unit);
  }
 }
 return errors;
}

function main(){
 const catalogue=JSON.parse(readHere('../data/civilizations.json'));
 const runtime=currentCivilizationRuntime(),errors=inspectCivilizationCatalogue(catalogue,runtime);
 if(errors.length){for(const error of errors)console.error('[civilization catalogue] '+error);process.exitCode=1;return}
 console.log('Civilization catalogue valid:',catalogue.civilizations.length,
  'medieval civs,',catalogue.classicalCivilizations.length,'classical preview civs,',catalogue.romeCivilizations.length,'Antiquity preview civs,',catalogue.rulesets.length,'ruleset status families,',
  catalogue.regionalUnitAccess.entries.length,'implemented regional-unit entries,',
  runtime.researchGroups.length*runtime.civilizations.length,'restriction rows,',
  runtime.researchAvailability.reduce((n,entry)=>n+Object.keys(entry).length,0),'compiled research contexts');
}
if(process.argv[1]&&new URL('file://'+process.argv[1]).pathname===new URL(import.meta.url).pathname)main();
