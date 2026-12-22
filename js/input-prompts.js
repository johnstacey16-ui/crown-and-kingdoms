/* Presentation only. Gamepad polling, remaps and command dispatch stay in input.js.
 * Some browsers expose a generic Wireless Controller name, so the player can
 * override the labels in Options. Never persist or transmit a device identifier. */
const padPrompts=(()=>{
 const styles=['Auto','Xbox','PlayStation'];
 let preference='Auto';
 const sony=/dual[ -]?(?:shock|sense)|play[ -]?station|\bps[345]\b|\bsony\b|\b054c\b/i;
 const symbols={A:'✕',B:'○',X:'□',Y:'△',LB:'L1',RB:'R1',LT:'L2',RT:'R2',LS:'Left stick',RS:'Right stick',Menu:'Options',MENU:'OPTIONS'};
 const tokens=/\b(?:LT|RT|LB|RB|LS|RS|A|B|X|Y|View|Menu|MENU)\b/g;
 function deviceId(){return typeof pad!=='undefined'&&typeof pad?.id==='string'?pad.id:''}
 function family(){
  if(preference!=='Auto')return preference;
  return sony.test(deviceId())?'PlayStation':'Xbox';
 }
 function desktop(){return typeof desktopInput!=='undefined'&&desktopInput.active}
 function label(key){
  if(key==='View')return /dualsense|\bps5\b|\b0(?:ce6|df2)\b/i.test(deviceId())?'Create':
   /dual[ -]?shock|\bps4\b|\b(?:05c4|09cc)\b/i.test(deviceId())?'Share':'Share/Create';
  return symbols[key]||key;
 }
 // Only call on authored controller instructions. Never rewrite arbitrary
 // screen text, identifiers, player names, or messages from other players.
 function format(text,style=family()){
  if(style!=='PlayStation'||typeof text!=='string')return text;
  return text.replace(tokens,(token,index)=>{
   if(token==='Menu'&&text.slice(Math.max(0,index-3),index)==='RT ')return token;
   return label(token);
  });
 }
 function cycle(direction){
  preference=styles[(styles.indexOf(preference)+direction+styles.length)%styles.length];
 }
 function restore(value){preference=styles.includes(value)?value:'Auto'}
 return Object.freeze({family,desktop,format,cycle,restore,get preference(){return preference}});
})();
function buttonHint(text,keyboard){
 return keyboard!==undefined&&padPrompts.desktop()?keyboard:padPrompts.format(text);
}
