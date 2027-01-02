/* Crown & Kingdoms — offline shell cache.
   HTML/JS/CSS/JSON use network-first so deployments refresh immediately online.
   Local painted art uses cache-first after its first successful download.
   Cross-origin Supabase traffic and non-GET requests are never intercepted. */
'use strict';

const ART_REVISION = '9a81926b9f1d0d67f386a4eb6ad1bd4dfca126ac8d8e4fb61432f37eaa772eff';
const CACHE_NAME = 'ck-shell-v393-painted-style-' + ART_REVISION;
const CORE_ASSETS = [
  './assets/menu-portraits.webp',
  './assets/painted-motion-hulk.webp',
  './assets/painted-motion-petard.webp',
  './assets/painted-motion-siege-tower.webp',
  './assets/painted-motion-slinger.webp',
  './assets/painted-motion-ghulam.webp',
  './assets/painted-motion-condottiero.webp',
  './assets/painted-motion-longship.webp',
  './assets/painted-motion-dromon.webp',
  './assets/painted-motion-ror-elephant.webp',
  './assets/painted-motion-sannahya.webp',
  './assets/painted-motion-white-feather.webp',
  './assets/painted-motion-eagle-scout.webp',
  './assets/painted-motion-champi.webp',
  './assets/painted-motion-ibirapema.webp',
  './assets/painted-motion-guecha.webp',
  './assets/painted-motion-immortal-bow.webp',
  './assets/painted-motion-phalangite.webp',
  './assets/painted-motion-rhomphaia.webp',
  './assets/painted-motion-ror-club.webp',
  './assets/painted-motion-ror-bow.webp',
  './assets/painted-motion-ror-hoplite.webp',
  './assets/painted-motion-ror-slinger.webp',
  './assets/painted-motion-strategos.webp',
  './assets/painted-motion-pattiyodha.webp',
  './assets/painted-motion-polemarch.webp',
  './assets/painted-motion-fire-lancer.webp',
  './assets/painted-motion-grenadier.webp',
  './assets/painted-motion-camel-archer.webp',
  './assets/painted-motion-genitour.webp',
  './assets/painted-motion-mounted-xbow.webp',
  './assets/painted-motion-tiger-cav.webp',
  './assets/painted-motion-xianbei.webp',
  './assets/painted-motion-hei-guang.webp',
  './assets/painted-motion-jarl.webp',
  './assets/painted-motion-cao-cao.webp',
  './assets/painted-motion-companion.webp',
  './assets/painted-motion-missionary.webp',
  './assets/painted-motion-ror-scout.webp',
  './assets/painted-motion-ror-camel.webp',
  './assets/painted-motion-war-chariot.webp',
  './assets/painted-motion-pers-chariot.webp',
  './assets/painted-motion-ror-chariot.webp',
  './assets/painted-motion-ror-chariot-archer.webp',
  './assets/painted-motion-mounted-treb.webp',
  './assets/painted-motion-traction-treb.webp',
  './assets/painted-motion-rocket-cart.webp',
  './assets/painted-motion-ror-ballista.webp',
  './assets/painted-motion-ror-stone-thrower.webp',
  './assets/painted-motion-lou-chuan.webp',
  './assets/painted-motion-catapult-galleon.webp',
  './assets/painted-motion-lembos.webp',
  './assets/painted-motion-ror-catapult-ship.webp',
  './assets/painted-motion-ror-fire-ship.webp',
  './assets/painted-motion-ror-scout-ship.webp',
  './assets/painted-motion-fire-ship.webp',
  './assets/painted-motion-demolition-ship.webp',
  './assets/painted-motion-cannon-galleon.webp',
  './assets/painted-motion-hippeus.webp',
  './assets/painted-motion-ror-cavalry.webp',
  './assets/painted-motion-sun-jian.webp',
  './assets/painted-motion-iron-pagoda.webp',
  './assets/painted-motion-kona.webp',
  './assets/painted-motion-bolas.webp',
  './assets/painted-motion-karambit.webp',
  './assets/painted-motion-hoplite.webp',
  './assets/painted-motion-immortal.webp',
  './assets/painted-motion-jomsviking.webp',
  './assets/painted-motion-varangian.webp',
  './assets/painted-motion-fire-archer.webp',
  './assets/painted-motion-liu-bei.webp',
  './assets/painted-motion-hearth.webp',
  './assets/painted-motion-blackwood.webp',
  './assets/painted-motion-jian.webp',
  './assets/painted-motion-liao-dao.webp',
  './assets/painted-motion-temple-guard.webp',
  './assets/painted-elite-footkonnik.webp',
  './assets/painted-elite-orgun.webp',
  './assets/painted-elite-husswagon.webp',
  './assets/painted-elite-ratha.webp',
  './assets/painted-elite-ratha-melee.webp',
  './assets/painted-elite-arambai.webp',
  './assets/painted-elite-konnik.webp',
  './assets/painted-elite-ele.webp',
  './assets/painted-elite-ballista-ele.webp',
  './assets/painted-elite-eled.webp',
  './assets/painted-elite-wagon.webp',
  './assets/painted-elite-mamel.webp',
  './assets/painted-elite-kipchak.webp',
  './assets/painted-elite-centurion.webp',
  './assets/painted-elite-conq.webp',
  './assets/painted-elite-huszar.webp',
  './assets/painted-elite-coust.webp',
  './assets/painted-elite-tarkan.webp',
  './assets/painted-elite-keshik.webp',
  './assets/painted-elite-monaspa.webp',
  './assets/painted-elite-cata.webp',
  './assets/painted-elite-boyar.webp',
  './assets/painted-elite-leitis.webp',
  './assets/painted-elite-urumi.webp',
  './assets/painted-elite-chakram.webp',
  './assets/painted-elite-serjeant.webp',
  './assets/painted-elite-plumed.webp',
  './assets/painted-elite-rattan.webp',
  './assets/painted-elite-composite.webp',
  './assets/painted-elite-jan.webp',
  './assets/painted-elite-chuko.webp',
  './assets/painted-elite-genoa.webp',
  './assets/painted-elite-shotel.webp',
  './assets/painted-elite-gbeto.webp',
  './assets/painted-elite-obuch.webp',
  './assets/painted-elite-tk.webp',
  './assets/painted-elite-jaguar.webp',
  './assets/painted-elite-kamayuk.webp',
  './assets/painted-elite-woad.webp',
  './assets/painted-elite-bers.webp',
  './assets/painted-elite-saml.webp',
  './assets/painted-building-mule-motion.webp',
  './assets/painted-building-folwark.webp',
  './assets/painted-building-fchurch.webp',
  './assets/painted-building-mule.webp',
  './assets/painted-building-caravanserai.webp',
  './assets/painted-building-bombardtower.webp',
  './assets/painted-building-settlement.webp',
  './assets/painted-building-roracademy.webp',
  './assets/painted-building-rorgovernment.webp',
  './assets/painted-building-feitoria.webp',
  './assets/painted-building-krepost.webp',
  './assets/painted-building-donjon.webp',
  './',
  './index.html',
  './styles.css',
  './assets/atlas-manifest.json',
  './assets/art-revisions.json',
  './assets/painted-units-v2.webp',
  './assets/painted-buildings.webp',
  './assets/painted-house-ages.webp',
  './assets/painted-town-centre-ages.webp',
  './assets/painted-terrain.webp',
  './assets/painted-resources.webp',
  './assets/painted-scarce-resources.webp',
  './assets/painted-environment.webp',
  './assets/painted-fishtraps.webp',
  './assets/painted-wildlife-deer.webp',
  './assets/painted-wildlife-fish.webp',
  './assets/painted-motion-mil.webp',
  './assets/painted-motion-eagle.webp',
  './assets/painted-motion-urumi.webp',
  './assets/painted-motion-chakram.webp',
  './assets/painted-motion-centurion.webp',
  './assets/painted-motion-monaspa.webp',
  './assets/painted-motion-coust.webp',
  './assets/painted-motion-winged.webp',
  './assets/painted-motion-kipchak.webp',
  './assets/painted-motion-steppe.webp',
  './assets/painted-motion-arambai.webp',
  './assets/painted-motion-shrivamsha.webp',
  './assets/painted-motion-camelscout.webp',
  './assets/painted-motion-flamecamel.webp',
  './assets/painted-motion-ratha.webp',
  './assets/painted-motion-ratha-melee.webp',
  './assets/painted-motion-batele.webp',
  './assets/painted-motion-orgun.webp',
  './assets/painted-motion-husswagon.webp',
  './assets/painted-motion-houfnice.webp',
  './assets/painted-motion-turtle.webp',
  './assets/painted-motion-caravel.webp',
  './assets/painted-motion-thirisadai.webp',
  './assets/painted-motion-konnik.webp',
  './assets/painted-motion-keshik.webp',
  './assets/painted-motion-leitis.webp',
  './assets/painted-motion-footkonnik.webp',
  './assets/painted-motion-flemish.webp',
  './assets/painted-motion-warpriest.webp',
  './assets/painted-motion-serjeant.webp',
  './assets/painted-motion-obuch.webp',
  './assets/painted-motion-legionary.webp',
  './assets/painted-motion-cavarch.webp',
  './assets/painted-motion-rattan.webp',
  './assets/painted-motion-composite.webp',
  './assets/painted-elite-huskarl.webp',
  './assets/painted-elite-lbow.webp',
  './assets/painted-elite-mgd.webp',
  './assets/painted-elite-axe.webp',
  './assets/painted-motion-knight.webp',
  './assets/painted-motion-vil.webp',
  './assets/painted-motion-arc.webp',
  './assets/painted-motion-xbow.webp',
  './assets/painted-motion-spear.webp',
  './assets/painted-motion-scout.webp',
  './assets/painted-motion-skirm.webp',
  './assets/painted-motion-mon.webp',
  './assets/painted-motion-axe.webp',
  './assets/painted-motion-lbow.webp',
  './assets/painted-motion-woad.webp',
  './assets/painted-motion-bers.webp',
  './assets/painted-motion-saml.webp',
  './assets/painted-motion-tk.webp',
  './assets/painted-motion-huskarl.webp',
  './assets/painted-motion-jaguar.webp',
  './assets/painted-motion-kamayuk.webp',
  './assets/painted-motion-shotel.webp',
  './assets/painted-motion-jan.webp',
  './assets/painted-motion-genoa.webp',
  './assets/painted-motion-plumed.webp',
  './assets/painted-motion-gbeto.webp',
  './assets/painted-motion-chuko.webp',
  './assets/painted-motion-hcan.webp',
  './assets/painted-motion-camel.webp',
  './assets/painted-motion-mamel.webp',
  './assets/painted-motion-mgd.webp',
  './assets/painted-motion-cata.webp',
  './assets/painted-motion-conq.webp',
  './assets/painted-motion-boyar.webp',
  './assets/painted-motion-tarkan.webp',
  './assets/painted-motion-huszar.webp',
  './assets/painted-motion-fish.webp',
  './assets/painted-motion-gal.webp',
  './assets/painted-motion-trn.webp',
  './assets/painted-motion-cog.webp',
  './assets/painted-motion-cart.webp',
  './assets/painted-motion-king.webp',
  './assets/painted-motion-eled.webp',
  './assets/painted-motion-ele.webp',
  './assets/painted-motion-ballista-ele.webp',
  './assets/painted-motion-ram.webp',
  './assets/painted-motion-bomb.webp',
  './assets/painted-motion-treb.webp',
  './assets/painted-motion-mang.webp',
  './assets/painted-motion-scor.webp',
  './assets/painted-motion-wagon.webp',
  './js/config.js',
  './js/state.js',
  './js/mapgen.js',
  './js/audio.js',
  './js/save.js',
  './js/input-prompts.js',
  './js/input.js',
  './js/input-selection.js',
  './js/input-grid.js',
  './js/input-desktop.js',
  './js/render.js',
  './js/render-tint-workspace.js',
  './js/render-terrain.js',
  './js/render-resources.js',
  './js/render-buildings.js',
  './js/render-procedural-units.js',
  './js/render-troops.js',
  './js/render-effects.js',
  './js/ui.js',
  './js/ui-commands.js',
  './js/ui-screens.js',
  './js/ui-civilizations.js',
  './js/ui-tech-tree.js',
  './js/simulation-combat-bonuses.js',
  './js/simulation-victory.js',
  './js/simulation-logistics.js',
  './js/simulation-resource-routing.js',
  './js/simulation-production-queues.js',
  './js/simulation-research.js',
  './js/simulation-building-production.js',
  './js/simulation-building-updates.js',
  './js/simulation.js','./js/simulation-unit-behaviour.js','./js/simulation-separation.js','./js/ai-policy.js','./js/ai-economy.js','./js/ai-defence.js','./js/ai-maritime.js','./js/ai-offence.js','./js/ai-construction.js','./js/ai-production.js','./js/ai.js','./js/pathfinding.js','./js/kingdom.js','./js/entities.js','./js/campaign.js','./js/economy.js','./js/formations.js','./js/menus.js','./js/minimap.js', './js/assets.js',
  './js/engine-graphics-benchmark.js',
  './js/engine-picture.js',
  './js/civilizations.js',
  './engine.js',
  './persistence.js',
  './js/title-battle.js',
  './assets/kingdom-at-dusk.jpg',
  './js/network-sync.js',
  './js/network-commands.js',
  './js/network-delivery.js',
  './js/network-uplink.js',
  './js/network-transport.js',
  './js/network-supabase.js',
  './js/network-webrtc.js',
  './js/network-startup.js',
  './js/network-session.js',
  './js/network-unit-projection.js',
  './js/network-unit-render.js',
  './js/network-unit-map.js',
  './js/network-lobby.js',
  './multiplayer.js',
];

const ART_CATALOG = './assets/art-revisions.json';
const absolute = path => new URL(path,self.location.href).href;
async function digestHex(bytes){
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
async function verifyArtResponse(response,expected){
 return !!response?.ok&&await digestHex(await response.clone().arrayBuffer())===expected;
}
async function installVerifiedShell(){
 const existed=await caches.has(CACHE_NAME),cache=await caches.open(CACHE_NAME);
 try{
  const response=await fetch(new Request(absolute(ART_CATALOG),{cache:'reload'}));
  if(!response.ok)throw Error('Artwork catalogue unavailable');
  const catalog=await response.clone().json(),images=CORE_ASSETS.filter(p=>p.endsWith('.webp'));
  if(catalog.version!==1||!catalog.files||Array.isArray(catalog.files)||Object.keys(catalog.files).length!==images.length||
     images.some(p=>!Object.prototype.hasOwnProperty.call(catalog.files,p)||!/^[a-f0-9]{64}$/.test(catalog.files[p])))throw Error('Invalid artwork catalogue');
  const files=Object.fromEntries(Object.entries(catalog.files).sort(([a],[b])=>a<b?-1:a>b?1:0));
  if(catalog.revision!==ART_REVISION||await digestHex(new TextEncoder().encode(JSON.stringify({version:1,files})))!==ART_REVISION)throw Error('Artwork catalogue revision mismatch');
  const previous=await Promise.all((await caches.keys()).filter(k=>k.startsWith('ck-shell-')&&k!==CACHE_NAME).map(k=>caches.open(k)));
  // Code and metadata must refresh even when the artwork is identical.
  const mutable=CORE_ASSETS.filter(p=>!p.endsWith('.webp')&&p!==ART_CATALOG);
  await cache.addAll(mutable.map(p=>new Request(absolute(p),{cache:'reload'})));
  let next=0;
  const workers=Array.from({length:Math.min(4,images.length)},async()=>{
   while(next<images.length){
    const path=images[next++],request=new Request(absolute(path),{cache:'reload'}),expected=files[path];let image=null;
    // Verify actual cached bytes; stale names or a damaged cache are not trusted.
    for(const old of previous){
     try{
      const candidate=await old.match(request);
      if(await verifyArtResponse(candidate,expected)){image=candidate;break}
     }catch(_){/* Unreadable cached bytes are a miss. Verify the replacement below. */}
    }
    if(!image){image=await fetch(request);if(!await verifyArtResponse(image,expected))throw Error('Artwork integrity failure: '+path)}
    await cache.put(request,image);
   }
  });
  const results=await Promise.allSettled(workers),failed=results.find(r=>r.status==='rejected');if(failed)throw failed.reason;
  await cache.put(absolute(ART_CATALOG),response);
 }catch(error){if(!existed)await caches.delete(CACHE_NAME);throw error}
}
self.addEventListener('install',event=>{
 event.waitUntil(installVerifiedShell().then(()=>self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('ck-shell-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Stream soundtrack media directly; never cache full or partial MP3 responses.
  if (url.pathname.includes('/assets/music/')) return;
  // Authenticated relay responses must never enter or fall back to shell caches.
  if (url.pathname.startsWith('/api/multiplayer/') ||
      request.headers.has('Authorization') || request.cache === 'no-store') return;

  const networkFirst = request.mode === 'navigate' ||
    /\.(?:html|js|css|json)$/i.test(url.pathname);

  event.respondWith((async () => {
    // Runtime caching is best effort. Installation still requires verified assets.
    let cache;
    try { cache = await caches.open(CACHE_NAME); } catch (_) {}
    const match = async key => {
      try { return await cache?.match(key); } catch (_) { return undefined; }
    };
    if (!networkFirst) {
      const cached = await match(request);
      if (cached) return cached;
    }

    let response;
    try {
      response = await fetch(request);
    } catch (_) {
      if (networkFirst) {
        const cached = await match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const shell = await match('./index.html') || await match('./');
          if (shell) return shell;
        }
      }
      return Response.error();
    }
    if (!response.ok) return networkFirst ? await match(request) || response : response;
    if (cache && (networkFirst || response.type === 'basic')) {
      try { await cache.put(request, response.clone()); } catch (_) {
        // A quota or storage error must not discard a valid network response.
      }
    }
    return response;
  })());
});
