// Optional authoring step after replacing artwork. Reuse the live pack's first
// frames so opening a gallery never has to decode a whole sheet per soldier.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {currentCivilizationRuntime} from './check-civilization-catalogue.mjs';
import {updateArtRevisions} from './build-art-revisions.mjs';

const root=new URL('../',import.meta.url);
const id='menu-portraits',src='./assets/menu-portraits.webp';
export async function addMenuPortraits(pack){
 const sharp=createRequire(import.meta.url)('sharp');
 const {civilizations,units,buildings}=currentCivilizationRuntime();
 const heroes=new Set(civilizations.map(c=>c.uniqueUnit));
 const tiles=[];
 pack.atlases=pack.atlases.filter(a=>a.id!==id);
 async function add(kind,side,action='idle'){
  const key=kind+'/'+action+'/0';
  const atlas=pack.atlases.find(a=>a.meta.anims[key]);
  if(!atlas)return;
  const pose=atlas.meta.anims[key],f=(pose.frames||pose.dirs[0])[0];
  const {data,info}=await sharp(fileURLToPath(new URL(atlas.src,root)))
   .extract({left:f.x,top:f.y,width:f.w,height:f.h})
   .resize(side,side,{fit:'inside',withoutEnlargement:true})
   .ensureAlpha().raw().toBuffer({resolveWithObject:true});
  tiles.push({kind,input:data,raw:{width:info.width,height:info.height,channels:4}});
 }
 for(const kind of Object.keys(units)){
  if(['tw','cs','tca','dka','bta'].includes(kind))continue;
  await add(kind,heroes.has(kind)?176:96);
  await add(kind+'_elite',100);
 }
 for(const kind of Object.keys(buildings))await add('bld_'+kind,100,'work');
 for(const kind of ['tc','house']){
  for(let age=0;age<4;age++)await add('bld_'+kind+'_age_'+age,100,'work');
 }
 const width=1840,anims={},layers=[];
 let x=2,y=2,row=0;
 for(const {kind,input,raw} of tiles.sort((a,b)=>b.raw.height-a.raw.height)){
  const {width:w,height:h}=raw;
  if(x+w+2>width){x=2;y+=row+4;row=0}
  row=Math.max(row,h);
  layers.push({input,raw,left:x,top:y});
  anims['menu_'+kind+'/idle/0']={dur:1,scale:1,frames:[{x,y,w,h,ax:w/2,ay:h-1}]};
  x+=w+4;
 }
 const height=y+row+2;
 if(height>2048)throw Error('Menu portrait sheet exceeds 2048 pixels');
 await sharp({create:{width,height,channels:4,background:'#00000000'}}).composite(layers)
  .webp({quality:89,alphaQuality:100,effort:6}).toFile(fileURLToPath(new URL(src,root)));
 // Separate keys keep the roster out of world animation and tint prediction.
 pack.atlases.unshift({id,src,meta:{painted:true,width,height,anims}});
 console.log('Packed',tiles.length,'menu portraits into',width,'x',height);
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const manifest=new URL('assets/atlas-manifest.json',root);
 const pack=JSON.parse(readFileSync(manifest));
 await addMenuPortraits(pack);
 writeFileSync(manifest,JSON.stringify(pack));
 updateArtRevisions();
}
