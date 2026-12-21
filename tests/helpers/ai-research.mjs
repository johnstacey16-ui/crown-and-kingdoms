import vm from 'node:vm';
import {headlessGame} from './headless-game.mjs';

// Use real civilization menus, research prices, payments and AI policy.
// Only the named choices remain unfinished at the initial production site.
export function researchScenario(kind,keys,civ=2){
 const {source,sandbox}=headlessGame();
 vm.createContext(sandbox);
 vm.runInContext(source+`
  seedOv=123456;kingdoms=2;msz=0;cmp=null;start();snd=0;S.us=[];S.bs=[];
  S.civ=[0,${civ}];S.age[1]=3;S.tech[1]={};S.res[1]={w:3000,f:3000,g:3000,s:500};
  const producer=addB(1,'${kind}',12,12,true);
  for(const k of rsOf(producer))if(!${JSON.stringify(keys)}.includes(k))S.tech[1][k]=1;
  const plan=(composition={})=>aiPlanResearch(1,{...aiTeamRoster(1),R:S.res[1],humanShips:[],composition});
  globalThis.readResearch=code=>eval(code);`,sandbox);
 return sandbox.readResearch;
}
