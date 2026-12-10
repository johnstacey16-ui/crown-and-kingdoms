/* Current checked-out tree inventory. Counts are observations, not release claims.
 * Run: node scripts/report-repository-inventory.mjs
 * This avoids audit notes relying on historical, manually copied totals. */
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {browserScriptPaths,coreGameScriptPaths} from './runtime-sources.mjs';
import {checkPlan} from './run-checks.mjs';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');

export function reportRepositoryInventory(root=ROOT){
 const html=readFileSync(join(root,'index.html'),'utf8');
 const browser=browserScriptPaths(html);
 const core=coreGameScriptPaths(html);
 const headless=coreGameScriptPaths(html,{includeUI:false,includeAssets:false});
 const tests=readdirSync(join(root,'tests'))
  .filter(name=>/^[A-Za-z0-9._-]+\.test\.mjs$/.test(name)).sort();
 const focused=checkPlan('focused')[0].args;
 const markdown=(dir)=>{
  let count=0;
  for(const entry of readdirSync(dir,{withFileTypes:true})){
   if(entry.isDirectory()){
    if(!['.git','node_modules','.vercel','dist','build'].includes(entry.name))
     count+=markdown(join(dir,entry.name));
   }else if(entry.isFile()&&entry.name.endsWith('.md'))count++;
  }
  return count;
 };
 return {
  standaloneRegressionFiles:tests.length,
  focusedFileCount:focused.length,
  productionScripts:browser.length,
  coreScripts:core.length,
  headlessScripts:headless.length,
  markdownFiles:markdown(root)
 };
}

// Keep numeric README fields mechanically synchronized without rewriting prose.
// Acceptance, missing mechanics and historical evidence remain human-reviewed.
export function readPublicInventory(root=ROOT){
 const read=path=>readFileSync(join(root,path),'utf8');
 const catalogue=JSON.parse(read('data/civilizations.json'));
 const graphics=JSON.parse(read('docs/graphics-inventory.json'));
 const campaign=read('js/campaign.js').match(/const CAMP=\[([\s\S]*?)\n\];/);
 const campaignMissions=(campaign?.[1].match(/\{t:/g)||[]).length;
 if(!campaignMissions)throw Error('No campaign mission definitions found');
 if(campaignMissions!==checkPlan('campaigns').length)
  throw Error('Campaign definitions and isolated campaign runner disagree');
 if(!Array.isArray(catalogue.civilizations)||!catalogue.civilizations.length||
    !Array.isArray(catalogue.regionalUnitAccess?.entries)||
    !Array.isArray(graphics.units)||!graphics.units.length||
    !Array.isArray(graphics.buildings)||!graphics.buildings.length)
  throw Error('Invalid public content inventories');
 return {
  ...reportRepositoryInventory(root),
  civilizations:catalogue.civilizations.length,
  partial:catalogue.civilizations.filter(c=>c.status==='partial').length,
  pairedTechnologies:catalogue.civilizations.filter(c=>c.uniqueTechnology&&c.secondUniqueTechnology&&c.uniqueTechnology!==c.secondUniqueTechnology).length,
  eliteEntries:catalogue.civilizations.filter(c=>c.eliteUpgrade).length,
  regionalUnitEntries:catalogue.regionalUnitAccess.entries.length,
  campaignMissions,
  totalUnits:graphics.units.length,
  motionUnits:graphics.units.filter(u=>u.walkFrames>1&&u.attackFrames>1).length,
  totalBuildings:graphics.buildings.length,
  paintedBuildings:graphics.buildings.filter(b=>b.paintedBase).length
 };
}

export function refreshReadmeInventory(readme,m){
 const replaceOnce=(pattern,replacement,label)=>{
  const count=[...readme.matchAll(pattern)].length;
  if(count!==1)throw Error('Expected exactly one README '+label+' field, found '+count);
  readme=readme.replace(pattern,replacement);
 };
 replaceOnce(/^\*\*Current tree inventory:\*\* \d+ standalone regression files, \d+ production browser scripts, \d+ core scripts, \d+ headless scripts and \d+ Markdown documents\.$/gm,
  '**Current tree inventory:** '+m.standaloneRegressionFiles+' standalone regression files, '+m.productionScripts+
  ' production browser scripts, '+m.coreScripts+' core scripts, '+m.headlessScripts+' headless scripts and '+m.markdownFiles+' Markdown documents.','tree inventory');
 replaceOnce(/^(- \*\*Civilizations:\*\* )\d+( playable factions with partial rules coverage and )\d+( regional-unit access entries\.)/gm,
  (_,a,b,c)=>a+m.civilizations+b+m.regionalUnitEntries+c,'civilizations');
 replaceOnce(/^(- \*\*Campaigns:\*\* )\d+( original missions\.)/gm,
  (_,a,b)=>a+m.campaignMissions+b,'campaigns');
 replaceOnce(/\*\*\d+ of \d+ playable unit kinds\*\*/g,
  '**'+m.motionUnits+' of '+m.totalUnits+' playable unit kinds**','unit art');
 replaceOnce(/\*\*\d+ of \d+ painted building bases\*\*/g,
  '**'+m.paintedBuildings+' of '+m.totalBuildings+' painted building bases**','building art');
 replaceOnce(/^- \*\*Catalogue coverage\.\*\* .*$/gm,
  '- **Catalogue coverage.** '+m.partial+' of '+m.civilizations+' factions are marked partial. '+
  m.pairedTechnologies+' register two distinct unique technology IDs and '+m.eliteEntries+
  ' register an Elite upgrade. These counts measure catalogue entries. Gameplay accuracy and console acceptance require separate checks.',
  'catalogue coverage');
 return readme;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args.length===0)console.log(JSON.stringify(reportRepositoryInventory(),null,2));
 else if(args.length===1&&['--check-readme','--write-readme'].includes(args[0])){
  const path=join(ROOT,'README.md'),before=readFileSync(path,'utf8');
  const after=refreshReadmeInventory(before,readPublicInventory());
  if(before!==after){
   if(args[0]==='--write-readme'){
    writeFileSync(path,after,'utf8');
    console.log('Updated README source counts');
   }else{
    console.error('README source counts are stale. Run node scripts/report-repository-inventory.mjs --write-readme');
    process.exitCode=1;
   }
  }else console.log('README source counts are current');
 }else{
  console.error('Usage: node scripts/report-repository-inventory.mjs [--check-readme | --write-readme]');
  process.exitCode=1;
 }
}
