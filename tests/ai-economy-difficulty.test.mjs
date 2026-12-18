import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ai=fs.readFileSync(new URL('../js/ai-policy.js',import.meta.url),'utf8')+'\n'+
 fs.readFileSync(new URL('../js/ai-offence.js',import.meta.url),'utf8')+'\n'+
 fs.readFileSync(new URL('../js/ai-production.js',import.meta.url),'utf8')+'\n'+
 fs.readFileSync(new URL('../js/ai.js',import.meta.url),'utf8');

test('AI production filters unaffordable units before selecting counters',()=>{
 assert.match(ai,/trOf\(b\)\.filter\(k=>U\[trainingUnitKind\(k\)\]&&affordable\(k\)/);
 assert.match(ai,/const affordable=k=>\{\s*const cost=typeof unitTrainingCost==='function'\?unitTrainingCost\(t,k\):U\[trainingUnitKind\(k\)\]\.cost;\s*if\(!can\(t,cost\)\)return false/);
 assert.match(ai,/unitTrainingUnlock\(b,k,S\)\.state==='available'/,'AI must also screen technology-locked units');
});
test('AI protects its full next-age budget from optional research',()=>{
 const canAfford=vm.runInNewContext(ai+'\n;aiCanResearchWhileSaving;');
 assert.match(ai,/const savingForAge=/);
 assert.match(ai,/agePrereqs=nextAge&&ageRequirements\(t\)\.ready/);
 assert.match(ai,/aiCanResearchWhileSaving\(R,researchCost\(b,k\),nextAge\.cost\)/);
 assert.equal(canAfford({f:1000,g:400},{f:100,g:150},{f:800,g:200}),true,
   'research may proceed if enough food and gold remain for advancement');
 assert.equal(canAfford({f:850,g:200},{f:100,g:25},{f:800,g:200}),false,
   'research must not spend the next-age budget, even when 75 percent would remain');
 assert.equal(canAfford({f:900,g:200},{f:100,g:0},{f:800,g:200}),true,
   'exact remaining age cost is sufficient');
});
test('six AI tiers have monotonic decision cadence and attack grace',()=>{
 const cd=[4.5,3.2,2.4,1.8,1.35,1.05];
 const grace=[720,540,360,260,190,150];
 const waves=[12,14,18,22,26,30];
 for(let i=1;i<6;i++){assert.ok(cd[i]<cd[i-1]);assert.ok(grace[i]<grace[i-1]);assert.ok(waves[i]>waves[i-1]);}
 for(const table of [cd,grace,waves])assert.ok(ai.includes('['+table.join(',')+'][diff]'));
});

