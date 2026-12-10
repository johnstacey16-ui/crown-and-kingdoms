import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {loadCoreGameSource,readBrowserSubset} from '../../scripts/runtime-sources.mjs';

// Isolated cache fixtures share the actual production lifetime owner.
export function graphicsSurfaceLifetimeSource(){
 const [{source}]=readBrowserSubset(['./js/render.js']);
 const start=source.indexOf('const GRAPHICS_SURFACE_LIFETIME='),end=source.indexOf('const PAINT=',start);
 if(start<0||end<=start)throw Error('Missing graphics surface lifetime owner');
 return source.slice(start,end);
}
export function unitTintWorkspaceSource(){return readBrowserSubset(['./js/render-tint-workspace.js'])[0].source}

// Browser surface mocks only; simulation and AI below are the production scripts.
export function headlessGame() {

const source = loadCoreGameSource();

const listeners = new Map();
const context2d = new Proxy({
  canvas: null,
  createImageData(width, height) {
    return { data: new Uint8ClampedArray(width * height * 4), width, height };
  },
  getImageData(x, y, width, height) {
    return { data: new Uint8ClampedArray(width * height * 4), width, height };
  },
  measureText(text) { return { width: String(text).length * 8 }; },
  createLinearGradient() { return { addColorStop() {} }; },
  createRadialGradient() { return { addColorStop() {} }; },
}, {
  get(target, key) {
    if (key in target) return target[key];
    return () => {};
  },
  set(target, key, value) { target[key] = value; return true; },
});
const canvas = {
  width: 1280, height: 720, style: {},
  getContext() { context2d.canvas = canvas; return context2d; },
  getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 720 }; },
  addEventListener() {},
};
const document = {
  hidden: false,
  documentElement: { clientWidth: 1280, clientHeight: 720 },
  getElementById(id) {
    if (id === 'c') return canvas;
    return null;
  },
  createElement(tag) {
    if (tag === 'canvas') return { ...canvas, style: {}, getContext: () => context2d };
    return { style: {}, addEventListener() {} };
  },
  addEventListener(name, fn) { listeners.set('document:' + name, fn); },
};
const storage = new Map();
const sandbox = {
  console: { ...console, warn() {}, error() {} },
  document,
  innerWidth: 1280,
  innerHeight: 720,
  navigator: { getGamepads: () => [] },
  localStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  },
  performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
  requestAnimationFrame() {},
  setInterval() { return 1; },
  setTimeout() { return 1; },
  clearTimeout() {},
  addEventListener(name, fn) { listeners.set(name, fn); },
  removeEventListener() {},
  Image: class { set src(value) { this._src = value; } },
  Date,
  Math,
  Uint8Array,
  Uint8ClampedArray,
  Float32Array,
  Int16Array,
  Int32Array,
  ArrayBuffer,
  Map,
  Set,
  JSON,
  Promise,
  fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({ atlases: [] }) }),
};
sandbox.window = sandbox;
sandbox.window.devicePixelRatio = 1;
sandbox.window.top = sandbox.window;
sandbox.window.addEventListener = sandbox.addEventListener;
sandbox.window.CK_ASSETS = null;
sandbox.window.AudioContext = undefined;
sandbox.window.webkitAudioContext = undefined;
sandbox.requestAnimationFrame = () => {};

return {source,sandbox,storage,listeners};
}

// Shared deterministic Blacksmith fixture. Keep each invocation isolated;
// the only intended difference between the armour suites is the rival civ.
export function blacksmithArmorFixture(rivalCiv=17){
 const {source,sandbox}=headlessGame();
 const network=['network-sync','network-commands']
  .map(n=>readFileSync(new URL('../../js/'+n+'.js',import.meta.url),'utf8')).join('\n');
 const script=[
  'seedOv=123456;msz=0;kingdoms=2;cmp=null;gameMode=0;',
  'startAge=3;startRes=3;startArmy=0;start();snd=0;',
  'S.civ='+JSON.stringify([8,rivalCiv])+';S.us=[];S.bs=[];S.rel=[];S.nodes=[];',
  'S.nd.fill(null);S.g.fill(0);S.gt.fill(0);S.wt.fill(0);',
  'S.ex.fill(1);S.vs.fill(1);S.age=[3,3];S.tech=[{},{}];',
  'S.res=S.res.map(()=>({f:10000,w:10000,g:10000,s:10000}));',
  "globalThis.smiths=[addB(0,'smith',12,12,true),addB(1,'smith',32,12,true)];",
  'globalThis.tryTech=code=>eval(code);'
 ].join('\n');
 vm.runInNewContext(source+'\n'+network+'\n'+script,sandbox,{timeout:15000});
 return code=>sandbox.tryTech(code);
}
