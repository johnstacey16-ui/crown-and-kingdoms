import {applyBuildingAgeArt} from './building-age-art.mjs';
import {updateArtRevisions} from './build-art-revisions.mjs';
// Optional authoring tool; runtime and CI do not require sharp.
import {createRequire} from 'node:module';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
const sharp=createRequire(import.meta.url)('sharp'),root=new URL('../',import.meta.url);
import {extractSpriteGrid,reflowSpriteGrid} from './sprite-grid.mjs';
const kinds=['mil','knight','vil','arc','xbow','spear','scout','skirm','mon','axe','lbow','woad','bers','saml','tk','huskarl','jaguar','kamayuk','shotel','jan','genoa','plumed','gbeto','chuko','hcan','camel','mamel','mgd','cata','conq','boyar','tarkan','huszar','fish','gal','trn','cog','cart','king','eled','ele','ram','bomb','treb','mang','scor','wagon','eagle','cavarch','rattan','composite','serjeant','obuch','legionary','footkonnik','flemish','warpriest','konnik','keshik','leitis','urumi','chakram','centurion','monaspa','coust','winged','kipchak','steppe','arambai','shrivamsha','camelscout','flamecamel','ratha','rathaM','batele','orgun','husswagon','houfnice','turtle','caravel','thirisadai','ballistaEle','hulk','petard','siegeTower','slinger','ghulam','condottiero','longship','dromon','rorElephant','sannahya','whiteFeather','eagleScout','champi','ibirapema','guecha','liaoDao','templeGuard','jian','liuBei','hearth','blackwood','jomsviking','varangian','fireArcher','karambit','hoplite','immortal','immortalBow','phalangite','rhomphaia','rorClub','rorBow','rorHoplite','rorSlinger','strategos','pattiyodha','polemarch','fireLancer','grenadier','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','hippeus','rorCavalry','missionary','rorScout','rorCamel','warChariot','persChariot','rorChariot','rorChariotArcher','mountedTreb','tractionTreb','rocketCart','rorBallista','rorStoneThrower','louChuan','catapultGalleon','lembos','rorCatapultShip','rorFireShip','rorScoutShip','fire','demo','cgal'],args=process.argv.slice(2),sources={},atlases=[];
// Additional graphics are opt-in until their approved original PNG/WebP exists.
// The source-authored queue owns unit IDs; normal rebuilds preserve the exact
// published sheets and do not fabricate missing assets.
const upcomingKinds=JSON.parse(readFileSync(new URL('docs/painted-motion-production-queue.json',root),'utf8')).items.map(item=>item.kind);
// Keep native pixels and the authored horizontal anchor. Large safety margins
// are useful during extraction but pay a decoded texture cost on the console.
function compactMotionGrid(grid,w,h){
 const align=n=>Math.ceil(n/4)*4;
 const cw=align(2*Math.max(...grid.frames.map(f=>Math.max(f.ax,f.w-f.ax)))+12);
 const ch=align(Math.max(...grid.frames.map(f=>f.h))+12);
 const width=cw*4,height=ch*4;
 if(width*height>=w*h)return {data:grid.data,width:w,height:h};
 const data=Buffer.alloc(width*height*4);
 grid.frames.forEach((f,i)=>{
  const x=(i%4)*cw+cw/2-f.ax,y=(i>>2)*ch+ch-6-f.h;
  for(let row=0;row<f.h;row++){
   const src=((f.y+row)*w+f.x)*4;
   grid.data.copy(data,((y+row)*width+x)*4,src,src+f.w*4);
  }
 });
 return {data,width,height};
}
const baseAdditions=new Set(["hulk","petard","siegeTower","slinger","ghulam","condottiero","longship","dromon","rorElephant","sannahya","whiteFeather","eagleScout","champi","ibirapema","guecha","liaoDao","templeGuard","jian","liuBei","hearth","blackwood","jomsviking","varangian","fireArcher","karambit","hoplite","immortal","immortalBow","phalangite","rhomphaia","rorClub","rorBow","rorHoplite","rorSlinger","strategos","pattiyodha","polemarch","fireLancer","grenadier","camelArcher","genitour","mountedXbow","tigerCav","xianbei","heiGuang","jarl","kona","bolas","caoCao","sunJian","ironPagoda","companion","hippeus","rorCavalry","missionary","rorScout","rorCamel","warChariot","persChariot","rorChariot","rorChariotArcher","mountedTreb","tractionTreb","rocketCart","rorBallista","rorStoneThrower","louChuan","catapultGalleon","lembos","rorCatapultShip","rorFireShip","rorScoutShip","fire","demo","cgal"]);
const availableKinds=new Set([...kinds,...upcomingKinds]);
const assetSource=kind=>'./assets/painted-motion-'+(kind==='siegeTower'?'siege-tower':kind==='rathaM'?'ratha-melee':kind==='ballistaEle'?'ballista-ele':kind==='rorElephant'?'ror-elephant':kind==='rorClub'?'ror-club':kind==='rorBow'?'ror-bow':kind==='rorHoplite'?'ror-hoplite':kind==='rorSlinger'?'ror-slinger':kind==='whiteFeather'?'white-feather':kind==='eagleScout'?'eagle-scout':kind==='liaoDao'?'liao-dao':kind==='templeGuard'?'temple-guard':kind==='liuBei'?'liu-bei':kind==='fireArcher'?'fire-archer':kind==='immortalBow'?'immortal-bow':kind==='fireLancer'?'fire-lancer':kind==='camelArcher'?'camel-archer':kind==='mountedXbow'?'mounted-xbow':kind==='tigerCav'?'tiger-cav':kind==='heiGuang'?'hei-guang':kind==='caoCao'?'cao-cao':kind==='sunJian'?'sun-jian':kind==='ironPagoda'?'iron-pagoda':kind==='rorCavalry'?'ror-cavalry':kind==='rorScout'?'ror-scout':kind==='rorCamel'?'ror-camel':kind==='warChariot'?'war-chariot':kind==='persChariot'?'pers-chariot':kind==='rorChariot'?'ror-chariot':kind==='rorChariotArcher'?'ror-chariot-archer':kind==='mountedTreb'?'mounted-treb':kind==='tractionTreb'?'traction-treb':kind==='rocketCart'?'rocket-cart':kind==='rorBallista'?'ror-ballista':kind==='rorStoneThrower'?'ror-stone-thrower':kind==='louChuan'?'lou-chuan':kind==='catapultGalleon'?'catapult-galleon':kind==='rorCatapultShip'?'ror-catapult-ship':kind==='rorFireShip'?'ror-fire-ship':kind==='rorScoutShip'?'ror-scout-ship':kind==='fire'?'fire-ship':kind==='demo'?'demolition-ship':kind==='cgal'?'cannon-galleon':kind)+'.webp';
if(args[0]?.startsWith('--')){
 while(args.length){const flag=args.shift(),kind=args.shift(),path=args.shift();if(flag!=='--source'||!availableKinds.has(kind)||!path)throw Error('Use --source KIND PNG');sources[kind]=path;}
}else args.forEach((path,i)=>{if(!kinds[i])throw Error('Too many source images');sources[kinds[i]]=path});
const selectedKinds=[...kinds,...upcomingKinds.filter(kind=>
 sources[kind]||existsSync(new URL(assetSource(kind),root)))];
// Preserve legitimate disconnected hoof/shadow, rigging and net components.
// Dense vessels/carts allow 65 percent nonzero alpha; infantry retains 55 percent.
const ships=new Set(['longship','hulk','dromon','fish','gal','trn','cog','turtle','caravel','thirisadai','louChuan','catapultGalleon','lembos','rorCatapultShip','rorFireShip','rorScoutShip','fire','demo','cgal']),vehicles=new Set([...ships,'cart','ratha','rathaM','husswagon','warChariot','persChariot','rorChariot','rorChariotArcher']);
const large=new Set(['siegeTower','ballistaEle','eled','ele','ram','bomb','treb','mang','scor','wagon','batele','orgun','husswagon','houfnice','rorElephant','sannahya','mountedTreb','tractionTreb','rocketCart','rorBallista','rorStoneThrower']),elephants=new Set(['ele','eled','batele','ballistaEle','rorElephant','sannahya']);
const multipart=new Set(['conq','tarkan','konnik','keshik','leitis','centurion','arambai','kipchak','steppe','flamecamel','coust','winged','shrivamsha','camelscout','monaspa','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','rorCavalry','missionary','rorScout','rorCamel',...vehicles,...large]);
const mounted=new Set(['knight','scout','camel','mamel','mgd','cata','conq','boyar','tarkan','huszar','cavarch','konnik','keshik','leitis','centurion','arambai','kipchak','steppe','flamecamel','coust','winged','shrivamsha','camelscout','monaspa','camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','rorCavalry','missionary','rorScout','rorCamel']);
// Source review locates the actual release/recoil/thrust pose in each sheet.
const impactSource={fire:11,demo:10,cgal:11,rorCatapultShip:11,rorFireShip:11,rorScoutShip:11,louChuan:11,catapultGalleon:11,lembos:12,rocketCart:10,rorBallista:12,rorStoneThrower:11,rorChariotArcher:12,mountedTreb:12,tractionTreb:11,warChariot:11,persChariot:12,rorChariot:12,missionary:12,rorScout:11,rorCamel:12,companion:12,hippeus:12,rorCavalry:11,caoCao:12,sunJian:12,ironPagoda:12,jarl:12,kona:12,bolas:12,tigerCav:12,xianbei:12,heiGuang:12,camelArcher:12,genitour:12,mountedXbow:13,polemarch:12,fireLancer:12,grenadier:12,rorSlinger:12,strategos:12,pattiyodha:12,rorClub:12,rorBow:12,rorHoplite:12,immortalBow:12,phalangite:12,rhomphaia:12,karambit:12,hoplite:12,immortal:12,jomsviking:12,varangian:12,fireArcher:12,liuBei:12,hearth:12,blackwood:12,jian:12,liaoDao:12,templeGuard:12,ibirapema:12,guecha:12,eagleScout:12,champi:12,whiteFeather:12,rorElephant:12,sannahya:12,ghulam:8,condottiero:8,petard:11,slinger:12,hulk:11,siegeTower:12,longship:12,dromon:11,ballistaEle:12,ele:10,eled:11,ram:11,bomb:11,treb:11,mang:11,scor:11,wagon:11,eagle:12,cavarch:12,rattan:12,composite:12,serjeant:12,obuch:12,legionary:12,footkonnik:12,flemish:12,warpriest:12,konnik:12,keshik:12,leitis:12,urumi:12,chakram:12,centurion:12,monaspa:12,coust:12,winged:12,kipchak:12,steppe:12,arambai:12,shrivamsha:12,camelscout:12,flamecamel:12,ratha:12,rathaM:12,batele:12,orgun:12,husswagon:12,houfnice:12,turtle:12,caravel:12,thirisadai:12};
// The 4x4 base extractor cannot interpret additional directional rows.
const publishedMotion=JSON.parse(readFileSync(new URL('assets/motion-manifest.json',root))).atlases;
for(const kind of selectedKinds){
 const published=publishedMotion.find(a=>a.id==='painted-motion-'+kind);
 if(published?.meta.anims[kind+'_north/walk/0']||published?.meta.anims[kind+'_wood/work/0']){
  if(sources[kind])throw Error('Replacement requires the combined motion sheet and updated frame metadata for '+kind);
  atlases.push(published);
  continue;
 }
 const src=assetSource(kind),path=new URL(src,root);
 let {data,info}=await sharp(sources[kind]||path.pathname).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(sources[kind]&&(upcomingKinds.includes(kind)||baseAdditions.has(kind))&&(info.width!==1536||info.height!==1024))
  throw Error('New source must be a native 1536x1024 transparent 4x4 pose sheet: '+kind);
 if(info.width%4||info.height%4)throw Error('Invalid motion grid '+kind);
 let empty=0;for(let i=3;i<data.length;i+=4)if(data[i]===0)empty++;
 if(empty<info.width*info.height*((vehicles.has(kind)||large.has(kind))?.35:.45))throw Error('Sprite sheet background is not transparent: '+kind);
 if(sources[kind]){
  // These ranged sheets contain detached muzzle smoke/bolt artwork. Keep the
  // complete in-cell character; production projectiles remain a separate layer.
  if(['jan','genoa'].includes(kind))data=extractSpriteGrid(data,info.width,info.height,4,4,16).data;
  const padded=reflowSpriteGrid(data,info.width,info.height,4,4,16,multipart.has(kind),(vehicles.has(kind)||large.has(kind)||['camelArcher','genitour','mountedXbow','tigerCav','xianbei','heiGuang','jarl','kona','bolas','caoCao','sunJian','ironPagoda','companion','rorCavalry','missionary','rorScout','rorCamel','mgd','cata','conq','boyar','tarkan','huszar','cavarch','konnik','keshik','leitis','centurion','monaspa','coust','winged','kipchak','steppe','arambai','shrivamsha','camelscout','flamecamel','ratha','rathaM','batele','orgun','husswagon','houfnice','turtle','caravel','thirisadai'].includes(kind))?128:['camel','mamel'].includes(kind)?96:64);data=padded.data;info={...info,width:padded.width,height:padded.height};}
 let isolated=extractSpriteGrid(data,info.width,info.height,4,4,16,null,multipart.has(kind));
 if(sources[kind]&&baseAdditions.has(kind)){
  const packed=compactMotionGrid(isolated,info.width,info.height);
  info={...info,width:packed.width,height:packed.height};
  isolated=extractSpriteGrid(packed.data,info.width,info.height,4,4,16,null,multipart.has(kind));
 }
 const frames=isolated.frames;
 if(sources[kind]||!isolated.data.equals(data)){
  const bytes=await sharp(isolated.data,{raw:{width:info.width,height:info.height,channels:4}}).webp({quality:94,alphaQuality:100,effort:6}).toBuffer();writeFileSync(path,bytes);
 }
 const heights=frames.slice(0,8).map(f=>f.h).sort((a,b)=>a-b),referenceHeight=(heights[3]+heights[4])/2;
 const widths=frames.slice(0,8).map(f=>f.w),maxWidth=Math.max(...widths);
 const scale=large.has(kind)?Math.min((elephants.has(kind)?74:60)/referenceHeight,(elephants.has(kind)?76:86)/maxWidth):ships.has(kind)?Math.min(48/referenceHeight,104/maxWidth):vehicles.has(kind)?Math.min(60/referenceHeight,86/maxWidth):(mounted.has(kind)?60:46)/referenceHeight,anims={};
 const walk=frames.slice(0,8),swing=frames.slice(8),impact=(impactSource[kind]??12)-8,attack=[...swing.slice(impact),...swing.slice(0,impact)];
 // Combat damage happens when the simulation resets cooldown; that is the strike
 // frame, followed by recovery, ready pose and the next wind-up. Noncombat
 // activity uses the same atlas slot without adding orders or combat behaviour.
 for(let team=0;team<4;team++){
  anims[kind+'/idle/'+team]={dur:1,scale,referenceHeight,frames:[baseAdditions.has(kind)?walk[0]:swing[0]]};
  anims[kind+'/walk/'+team]={dur:elephants.has(kind)?.12:large.has(kind)?.11:mounted.has(kind)?.075:.095,scale,referenceHeight,frames:walk};
  anims[kind+'/attack/'+team]={dur:.1,scale,referenceHeight,frames:attack};
  if(baseAdditions.has(kind)||['vil','mon','fish','eagle','cavarch','rattan','composite','serjeant','obuch','legionary','footkonnik','flemish','warpriest','konnik','keshik','leitis','urumi','chakram','centurion','monaspa','coust','winged','kipchak','steppe','arambai','shrivamsha','camelscout','flamecamel','ratha','rathaM','batele','orgun','husswagon','houfnice','turtle','caravel','thirisadai','ballistaEle'].includes(kind))anims[kind+'/work/'+team]={dur:.13,scale,referenceHeight,frames:swing};
 }
 atlases.push({id:'painted-motion-'+kind,src,meta:{painted:true,motion:true,...(impactSource[kind]!==undefined?{sourceActionFrame:impactSource[kind]}:{}),width:info.width,height:info.height,anims}});
}
writeFileSync(new URL('assets/motion-manifest.json',root),JSON.stringify({version:1,atlases}));
const manifest=new URL('assets/atlas-manifest.json',root),pack=JSON.parse(readFileSync(manifest));
pack.version=pack.atlases.some(a=>a.meta.scarceResources)?'painted-raster-v17-scarce-resources':pack.atlases.some(a=>a.meta.environmentMotion)?'painted-raster-v16-wildlife-motion':pack.atlases.some(a=>a.id==='painted-fishtraps')?'painted-raster-v15-fishtraps':'painted-raster-v14-motion';pack.atlases=[...atlases,...pack.atlases.filter(a=>!a.meta.motion||a.meta.elite)];
applyBuildingAgeArt(pack);
writeFileSync(manifest,JSON.stringify(pack));
updateArtRevisions();
console.log('Packed '+selectedKinds.length*16+' original motion poses for '+selectedKinds.length+' playable unit types.');

