// Сцена, камера, сенсорное управление и связь ядра матча с картинкой и звуком.
import * as THREE from '../vendor/three.min.js';
import { DT, RULES, LOCK as SEAL, MONSTER as K, GARDENER as G, CREW, MODES } from './config.js';
import { T, rng } from './map.js';
import { AT, CORE, GATES_AT } from './estate.js';
import { probe } from './probe.js';
import { createMatch, step, world, land, mapKey, canSee, heard, inLeap, pull, closest, prey, kept, tread } from './sim.js';
import { mould, NEAR } from './sculpt.js';
import { puffTexture } from './scenery.js';
import { Dread } from './dread.js';
import { Echo } from './echo.js';
import { KINDS } from './items.js';
import { Q } from './hospital.js';
import { Things } from './things.js';
import { Pace } from './pace.js';
import { surf, Gfx, Governor, Lightfield, QUALITY, U, LGT, MOON_DIR, makeEnv } from './gfx.js';
import { loadScans } from './scans.js';
import { makeTextures, makeLeafAtlas } from './textures.js';
import { buildWorld } from './world.js';
import { buildLand, fireViews } from './land.js';
import { buildWard } from './ward.js';
import { GardenerView, gardenerKit, skin } from './gardener.js';
import { SUITS, suitKit, suitBody, deal } from './hazmat.js';
import { Own, ownKit, dyeKit } from './hands.js';
import { ss, Spring } from './motion.js';
import { Neck } from './neck.js';
import { CAST, SETS, setBy } from './sets.js';
import { KINDS as VIRUS, kindOf } from './wretch.js';
import { bare, Stage } from './stage.js';
import { Particles, FX, podKit, PodView, lampViews } from './fx.js';
import { Sound } from './audio.js';
import { GRIPS } from './grip.js';
import { canRoll, target, within } from './hurl.js';
import { crateHead, gaze, lidStep, stow } from './hold.js';
import { Nook } from './nook.js';
import { HIDES, UNDER, LOCK, way } from './cover.js';
import { Draw, LEAD, TABLE } from './draw9.js';
import { maulKit, source as woundAt } from './maul.js';
import { Gore, Scraps } from './gore.js';
import { ground as underBodies } from './limp.js';
import { NIGHT } from './cctv.js';
import { Tape } from './tape.js';
import { pick as camAt } from './cams.js';
import { ZONES, armed } from './lock.js';
import { IN, blind, unlit } from './wires.js';

const $ = (i) => document.getElementById(i), hyp = Math.hypot, PI = Math.PI, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('nochetsvet.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nochetsvet.' + k, JSON.stringify(v)); } catch { /* без хранилища играть можно */ } } };
const opt = { q: 'auto', sens: 1, vol: 0.9, fps: false, lum: 1, fx: 1, ...store.get('opt', {}) }, url = new URLSearchParams(location.search);
const sleep = () => new Promise((r) => setTimeout(r, 0));
// кнопки - раны и выцарапанные по кости знаки, все в одной картинке own/keys.webp (клетки задаёт style.css): рисуются без единого вызова в сцене
const ico = (k, t) => `<i class="k k-${k}"></i><em>${t}</em>`; { const i = new Image(); i.src = new URL('../own/keys.webp', import.meta.url).href; }

let gfx, gov, snd = new Sound(), S, views = [], shade, set, stage, kits = {}, kit, night = { kind: 'kill', diff: 'normal' }, pods = [], lamps = [], fires = [], P, wv, lf, M, hub = { x: 0, z: 0 }, own = null, dread, mode = 'menu', acc = 0, last = 0, playing = false, me = null, demoT = 0;
const cam = { yaw: PI, pitch: -0.05, x: 52, y: 2, z: 62, shake: 0, fov: 74, spec: 0, who: null, eat: false };
const inp = { sx: 0, sy: 0, run: false, act: false, sneak: false, jump: false, roll: false, thr: false, lunge: false, hold: false, sense: false, grab: false, lookT: -1e9, keys: new Set() };

// ---------------------------------------------------------------- запуск
async function boot() {
  const bar = (p, t) => { $('bar').style.width = p + '%'; if (t) $('goText').textContent = t; };
  ui(); bar(6);
  // «Сама подстроится»: набор и разрешение берутся из замера видеокарты, а не из числа ядер (iPad его скрывает)
  const cal = opt.q === 'auto' && !url.has('q') ? store.get('cal3', null) : null, q = url.get('q') || (opt.q === 'auto' ? cal?.q || 'medium' : opt.q), O = Object.keys(QUALITY);
  gfx = new Gfx($('view'), q); gfx.key = q; const remember = () => { if (opt.q === 'auto' && !url.has('q')) store.set('cal3', { q: gfx.key, i: gov.i, r: noRise }); }; let noRise = cal?.r || 0;
  const shift = (k, i) => { gfx.setQuality(gfx.key = k); gov.set(i); fit(); remember(); };
  gov = new Governor(gfx, { step: () => gov && remember(),
    drop: (i) => { const k = O.indexOf(gfx.key); if (opt.q !== 'auto' || k < 1) return false; noRise++; shift(O[k - 1], i); return true; },
    rise: () => { const k = O.indexOf(gfx.key); if (opt.q === 'auto' && k < O.length - 1 && noRise < 2) shift(O[k + 1], 2); } }, cal?.i ?? 0); gov.on = !url.has('fixed'); fit(); await sleep();
  tune = () => {   // место потяжелее: купол, трава, включённый фонарик
    const c = gfx.cam, { x, z } = hub, V = M.ward ? [54, 1.8, 40.5, 46, 1.3, 24, 49, 32] : [x + 61, 1.9, z + 49, x + 50, 1.4, z + 34, x + 58, z + 44]; c.clearViewOffset(); c.fov = 70; c.updateProjectionMatrix(); c.position.set(V[0], V[1], V[2]); c.lookAt(V[3], V[4], V[5]); gfx.torch.position.set(V[0] - 0.6, 1.5, V[2] - 1); gfx.torch.target.position.set(V[3] + 1, 1, V[5] + 2); gfx.torch.target.updateMatrixWorld(); gfx.torch.intensity = 100; gfx.focus.set(V[6], 0, V[7]);
    const probe = (k) => { gfx.setQuality(gfx.key = k); gov.set(0); fit(); return gfx.measure(); };
    noRise = 0; let ms = probe('medium');
    if (ms < 6.5) { const hi = probe('high'); if (gov.fit(hi) && gov.i < 3) ms = hi; else { noRise = 1; gfx.setQuality(gfx.key = 'medium'); gov.fit(ms); } }
    // набор подходит, если с подобранным разрешением кадр и вправду укладывается: на слабой видеокарте время могут съедать не точки, а вершины
    else for (const k of ['medium', 'low', 'turbo']) { if (k !== 'medium') { ms = probe(k); noRise++; } const ok = gov.fit(ms) && gov.i < 5; if (k === 'turbo') break; if (ok) { fit(); if (!gov.i || gfx.measure() < 13) break; } }
    fit(); remember(); gfx.ms = ms;
  };
  bar(18, 'Гасим свет в палатах'); await sleep();
  const an = Math.min(gfx.q.aniso, gfx.r.capabilities.getMaxAnisotropy()), tex = makeTextures(gfx.r, gfx.q.tex, an, await loadScans(gfx.q.tex, an)); bar(36, 'Развозим каталки'); await sleep();
  const atlas = makeLeafAtlas(an); bar(46); await sleep();
  // Постелить карту: больницу (ward), оранжерею (small) или усадьбу (big). Прежняя освобождает память целиком
  lay = async (key, say) => {
    key = mapKey(key); if (M && laid === key) return; laid = key; const big = key === 'big', ward = WARDS.includes(key); land(key); say(0, big ? 'Засыпаем усадьбу снегом' : ward ? 'Строим коридоры' : 'Гасим свет'); await sleep(); await sleep(); M = world().map; U.uKin.value = M.clean ? 2.2 : 1; hub = big ? AT : ward ? { x: -13.2, z: -4.4 } : { x: 0, z: 0 }; say(0.12); await sleep();
    gfx.ground(M); lf?.tex.dispose(); lf = new Lightfield(M); lf.r = gfx.r; U.uFrost.value = 1e6; U.uCore.value.set(...(big ? CORE : [0, 0, M.W, M.H])); U.uLF.value = lf.tex; for (const l of M.lamps) lf.lamp(l.x, l.z, 15, M.clean ? [1.7, 1.8, 1.9] : [2.5, 1.32, 0.5]); for (const c of M.camps || []) lf.lamp(c.x, c.z, 13, [3.1, 1.25, 0.36]); lf.lamp(hub.x + 58.8, hub.z + 41.6, 14, [2.5, 1.32, 0.5]); lf.slot = lf.levels.length - 1; say(0.3); await sleep();
    const nap = async (p) => { say(p); await sleep(); }; wv = big ? await buildLand(gfx, M, tex, atlas, lf, nap) : ward ? await buildWard(gfx, M, tex, lf, nap) : buildWorld(gfx, M, tex, atlas, lf, bare); lf.update(true); stage = new Stage(gfx, lf, wv, hub); lamps = lampViews(gfx.world, M, tex, ward); fires = big ? fireViews(gfx.world, M) : []; valves(tex); mb = null; underBodies(ward ? M : null); air = ward ? new Echo(M) : null; snd.air = air; snd.spots = ward ? noises(M) : null; dread = new Dread(M); dread.power = wv.live?.power || null; snd.bell = big ? { x: hub.x + 52, z: hub.z - 30 } : null; if (ward) nine?.dress(wv.mats); say(1); await sleep();
  };
  await lay(whereTo(url.get('kind') || store.get('kind', 'kill')), (p, t) => bar(46 + p * 28, t)); bar(74, 'Опускаем шторы'); await sleep();
  gfx.scene.environment = makeEnv(gfx.r);
  build = async (s) => {
    if (kits[s.key]) return kits[s.key]; const v = [], haz = s.outfit === 'haz'; if (s.load) await s.load(gfx.q); if (haz) for (const k of SUITS) { await suitKit(k, gfx.q); await sleep(); }
    for (const c of CREW) { const mix = new THREE.Color(s.coat).lerp(new THREE.Color(c.coat), 0.4).getHex(); v.push(new GardenerView(gfx.scene, { ...c, coat: mix }, tex, gfx.key === 'high', s.outfit)); v[v.length - 1].root.visible = false; await sleep(); } if (haz) await maulKit('haz', await suitBody(), null, skin, sleep); else { const g = gardenerKit(tex, gfx.key === 'high', s.outfit); await maulKit(s.outfit, g.f, g.far, skin, sleep); }
    const m = mould(s.key, () => new s.Monster(gfx.scene, tex, atlas)); m.show(false); await sleep(); return (kits[s.key] = { views: v, dyes: v.map((q) => q.coat.getHex()), m, own: (await ownKit(s.outfit, gfx.q), new Own(gfx.scene, s.outfit, tex)), pack: [] });
  };
  // стая для «Заражения»: формы и картинки общие с первым, у каждого только свои суставы
  grow = async (n, men = CREW.length) => { const k = kit; if (k.pack.length >= n && k.views.length >= men) return; while (k.views.length < men) { const v = new GardenerView(gfx.scene, CREW[k.views.length % CREW.length], tex, false, set.outfit); v.root.visible = false; k.views.push(v); await sleep(); } while (k.pack.length < n) { const v = mould(set.key, () => new set.Monster(gfx.scene, tex, atlas, true), true); v.show(false); k.pack.push(v); await sleep(); } gfx.adopt(); warm(); };
  P = new Particles(gfx.scene); const pk = podKit(tex); pods = CREW.map(() => new PodView(gfx.scene, pk)); props(tex); bar(86, 'Кто-то ходит в дальнем крыле'); await sleep(); snd.wall = wall; { let i = 0; for (const k of snd.prepare()) if (k && ++i % 6 === 0) await sleep(); }
  await dress(setBy(url.get('set') || (CAST.includes(store.get('set', '')) ? store.get('set', '') : CAST[0]))); bar(96); await sleep();
  await document.fonts?.load('650 40px Onest', 'Ящ').catch(() => {}); await sleep();
  things = new Things(gfx.scene, own); nook = new Nook(gfx.scene, tex); if (HOME === 'ward') { nine = new Draw(gfx, { map: M, outfit: set.outfit, say: line, lids, end: () => rushed(), snd, P }); await nine.build(tex, kit.m, wv.mats, sleep, kit.views); bar(97); await sleep(); } demo(); gfx.adopt(); draw(0.016, 1); warm(); if (opt.q === 'auto' && !cal && !url.has('q') && !url.has('fixed')) { bar(98, 'Проверяем видеокарту'); await sleep(); tune(); } draw(0.016, 1); bar(100); await sleep();
  $('go').disabled = $('goM').disabled = false; $('goText').textContent = GO; last = performance.now(); requestAnimationFrame(loop);
  window.__game = { snd, LGT, get live() { return wv?.live; }, get gore() { return gore; }, get nine() { return nine; }, ritual, get dread() { return dread; }, get S() { return S; }, get me() { return me; }, get shade() { return shade; }, get views() { return views; }, get kit() { return kit; }, get night() { return night; }, grow: (n) => grow(n), lay: (b) => lay(b, () => {}), get M() { return M; }, get laid() { return laid; }, enter, viewOf, dress, setBy, gfx, gov, cam, inp, begin, step: (n) => { for (let i = 0; i < n; i++) tick(); }, draw, get mode() { return mode; }, get lf() { return lf; }, get wv() { return wv; }, get wvm() { return wv.mats; }, freeze(v) { frozen = v; } };
}
// все шейдеры собираются заранее, в том числе для своих рук: в игре рывка на сборку не будет
const warm = () => { own.attach(views[0]); own.show(true); nook?.all(true); nine?.show1(true); gfx.adopt(); gfx.warm(); nine?.show1(false); nook?.hide(); own.show(false); own.attach(null); };
// смена концепции: собираем её при первом выборе, дальше переключается сразу
let build, grow, tune, lay, laid; async function dress(s) {
  const k = await build(s); for (const o of Object.values(kits)) for (const q of o.pack) q.show(false); for (const o of Object.values(kits)) if (o !== k) { o.m.show(false); for (const v of o.views) v.root.visible = false; }
  own?.show(false); own?.attach(null); own = k.own; eyeOf = null; set = s; kit = k; shade = k.m; views = k.views; shade.y = S ? S.mon.y : 0; for (const p of pods) p.paint(s.pod); snd.voice = s.voice; gfx.maw.color.set(s.glow); gfx.mFog.uniforms.uMawC.value.set(s.glow); if (S) snaps(); if (S && !k.warm) warm(); k.warm = true;
}
// Пар изо рта виден только там, где холодно. Больница работает и топится: в ней пар - признак холодильной комнаты
const heated = (x, z) => !!M.clean && M.regionAt(x, z) !== Q.COLD;
// Звуки пустого здания. У каждого есть место и причина: капает там, где вода; трещит, остывая, погасшая лампа; скрипит рама, на которую давит ветер
let air = null; const noises = (M) => {
  const wet = M.rooms.filter((r) => ['BATH', 'KITCHEN', 'LAUNDRY', 'SURGERY'].some((k) => r.r === Q[k])).flatMap((r) => [[r.x0 + 0.6, r.z0 + 0.5], [r.x1 - 0.7, (r.z0 + r.z1) / 2]]), near = (L, far) => { const N = L.filter((p) => hyp(p.x - cam.x, p.z - cam.z) < far); return N.length ? N[dice(N.length)] : null; };
  const W = wet.map(([x, z]) => ({ x, y: 0.6, z })), F = (M.windows || []).map((w) => ({ x: w.x + 0.5, y: 2, z: w.z + 0.5 }));
  return { drip: () => near(W, 26), creak: () => near(F, 24), tick: () => { const L = wv.live?.power?.L; if (!L) return null; const p = near(L.filter((p) => p.st === 'off' || p.st === 'dead' || p.st === 'sick'), 24); return p && { x: p.x, y: 3.9, z: p.z }; } };
};
// Чем закрыт звук от уха: [кирпич и стволы, стёкла]
const wall = (() => { const R = [0, 0]; return (x, y, z) => {
  const e = snd.ear, dx = x - e.x, dy = y - e.y, dz = z - e.z, n = Math.min(90, Math.ceil(hyp(dx, dz) / 0.45)); let b = 0, g = 0, wb = false, wg = false;
  for (let i = 1; i < n; i++) { const t = i / n, px = e.x + dx * t, py = Math.max(0.05, e.y + dy * t), pz = e.z + dz * t; if (px < 0 || pz < 0 || px >= M.W || pz >= M.H || py > 4.2) { wb = wg = false; continue; } const q = M.gate?.[(pz | 0) * M.W + (px | 0)], sb = M.solidAt(px, py, pz) || !!q && py > q.y, sg = !sb && M.type[(pz | 0) * M.W + (px | 0)] === T.WALL; if (sb && !wb) b++; if (sg && !wg) g++; wb = sb; wg = sg; }
  R[0] = b; R[1] = g; return R;
}; })();
const pace = new Pace(); let frozen = false, things = null, nook = null, saltM, gore, scraps, wheels = [];
function props(tex) {
  saltM = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 32).rotateX(-PI / 2), surf(new THREE.MeshStandardMaterial({ color: 0xc9d2da, transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), { uniforms: { uPf: { value: puffTexture() } }, vhead: 'varying vec2 vC;\n', vert: 'vC=position.xz;', fhead: 'uniform sampler2D uPf; varying vec2 vC;\n', color: '{ float r=length(vC), a=atan(vC.y,vC.x), n=texture2D(uPf,vWP.xz*.8).r*.6+texture2D(uPf,vWP.xz*3.7).r*.4, ray=texture2D(uPf,vec2(a*.9,r*.25)).r; vec2 g=floor(vWP.xz*170.); float h=fract(sin(dot(g,vec2(12.99,78.23)))*43758.5), den=smoothstep(1.02,.12,r+(ray-.5)*.75+(n-.5)*.5); diffuseColor.a=smoothstep(.02,.16,den-h*.92+.06*step(length(vViewPosition),5.))*mix(.55,.92,den); diffuseColor.rgb*=.72+.45*h; }' }), 10);
  for (const x of [saltM]) { x.count = 0; x.frustumCulled = false; gfx.scene.add(x); }
  gore = new Gore(gfx.scene); scraps = new Scraps(gfx.scene, gore); P.onland = (p) => gore.land(p);
}
// красные вентили у труб: свои на каждой карте
function valves(tex) {
  wheels = []; const { W } = M, im = new THREE.MeshStandardMaterial({ map: tex.iron.map, color: 0xb03a28, metalness: 0.5, roughness: 0.6 });
  for (const v of M.valves) { const w = new THREE.Group(); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 26), im)); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6), im); s.rotation.z = i * PI / 3; w.add(s); } const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [a, b, M.ground(v.x + a * 1.3, v.z + b * 1.3, 0.1, 5) === 0 && M.type[((v.z + b * 1.3) | 0) * W + ((v.x + a * 1.3) | 0)] === T.FLOOR]).find((q) => q[2]) || [0, 1]; w.position.set(v.x + near[0] * 0.18, v.y + 0.15, v.z + near[1] * 0.18); w.rotation.y = Math.atan2(near[0], near[1]); gfx.world.add(w); wheels.push(w); }
}
// костюмы на ночь: выпадают случайно, но все пять есть каждый раз. Свои рукава и перчатки - от того же костюма, что на теле
let garb = null; function suitUp(fresh) { if (set?.outfit !== 'haz' || S.big) return; if (fresh || !garb) garb = deal(views.length, fresh || rng(7)); views.forEach((v, i) => v.wear(garb[i])); dyeKit(kit.own.kit, garb[0]); }
// вирус: Утопленник или Кости. Решает случай, выбора нет; от него же имя, голос и слова
let beastKey = null; function turnTo(rnd) { if (!kit?.m.wear) return; if (rnd || !beastKey) beastKey = VIRUS[url.get('beast')] ? url.get('beast') : kindOf(rnd || rng(7)); const D = VIRUS[beastKey]; for (const v of [kit.m, ...kit.pack]) v.wear(beastKey); Object.assign(set, { name: D.name, wake: D.wake, rest: D.rest, voice: D.voice, glow: D.glow }); snd.voice = D.voice; gfx.maw.color.set(D.glow); gfx.mFog.uniforms.uMawC.value.set(D.glow); }
const demo = () => { S = createMatch({ seed: 7, bots: true, mode: M.big ? 'plague' : 'kill', big: !!M.big, where: laid }); me = null; reset(); shade.y = 0; stage.lt = 0; };
// чьё тело у какого чудовища: первое своё, остальные из стаи
const viewOf = (o) => { if (S.big) return bodies.get(o) || kit.m; const i = S.mons.indexOf(o); return (i > 0 && kit.pack[i - 1]) || kit.m; };
// В усадьбе полсотни человек, а тел меньше: их получают те, кто ближе к глазам. Остальные всё равно за туманом, деревьями и стенами
const CROWD = 14; let cast = [], bodies = new Map();
const pose = (v, g) => { v.y = g.y; v.yaw = v.hy = g.yaw; v.fresh = true; };
function roles(w) {
  if (!S.big) { views.forEach((v, i) => { cast[i] = S.g[i] ? v : null; }); return; }
  const far = (o) => (o === me || o === w ? -1 : hyp(o.x - cam.x, o.z - cam.z)), pick = (L, n) => L.map((o) => [far(o), o]).filter((q) => q[0] < 56).sort((p, q) => p[0] - q[0]).slice(0, n).map((q) => q[1]);
  { const want = pick(S.g.filter((g) => g.state !== 'out' || (g === me && !g.risen)), views.length), on = new Set(want.map((g) => g.id)), free = new Set(views); cast.forEach((v, i) => { if (v && on.has(i)) free.delete(v); else if (v) { v.root.visible = false; cast[i] = null; } });
    const F = [...free]; for (const g of want) if (!cast[g.id]) { const v = F.pop(), q = 0.5 + 0.4 * ((g.id * 0.618) % 1); cast[g.id] = v; pose(v, g); v.coat.setHex(kit.dyes[g.id % kit.dyes.length]).multiplyScalar(q); } }
  { const all = [kit.m, ...kit.pack], want = pick(S.mons.filter((o) => !o.hid), all.length), free = new Set(all); for (const [o, v] of [...bodies]) if (want.includes(o)) free.delete(v); else { v.show(false); bodies.delete(o); }
    const F = [...free].reverse(); for (const o of want) if (!bodies.has(o)) { const v = F.pop(); bodies.set(o, v); v.y = o.y; v.wake = o.sleep > 0 ? 0 : 1; v.stun = v.reach = 0; v.vel.set(0, 0, 0); } }
}
// Белая больница: лампы гаснут рядом с чудовищем, одна из них отбрасывает тень. Чья тень важнее: чудовища, если оно близко, иначе ближнего человека впереди, иначе своя
let lum = 1; const LREF = 1.5;
function gridlight(dt, m) {
  const W = wv.live?.power; gfx.sh.key = W ? W.key : null; if (!W) return; const go = playing || mode !== 'play', me0 = cam.who || me, see = (x, z) => !gfx.sight || gfx.sight.near(x, z, 0.6);
  W.update(go ? dt : 0, { S, cam, snd: mode === 'play' ? snd : null, dim: dread.dim }); let sub = null, r = 2.6;
  if (mode !== 'play') { sub = stage.mon; r = 3; } else if (me0 === m || (!m.hid && m.sleep <= 0 && hyp(m.x - cam.x, m.z - cam.z) < 24)) { sub = m; r = 3; }
  else { let bd = 10; const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); sub = me0; for (const g of S.g) if (g !== me0 && g.state === 'free' && !g.hid) { const dx = g.x - cam.x, dz = g.z - cam.z, d = hyp(dx, dz); if (d < bd && (dx * s + dz * c) / (d || 1) > 0.6 && see(g.x, g.z)) { bd = d; sub = g; } } }
  const K = W.light(dt, sub, cam, r); K.moon = gfx.q.geo < 2 && nearWindow(cam.x, cam.z); if (W.ks) LGT.uKs.value = W.ks; lum = W.eye(dt, cam);
  wv.live.tv && (wv.live.tv.flat.value = flat > 0 ? 1 : 0); if (go) flat -= dt;
}
const eyeOpen = (beast) => cl((LREF / (lum + 0.04)) ** (beast ? 0.3 : 0.2), 0.86, beast ? 2 : S.wires && unlit(S, cam.x, cam.z) ? 1.25 : 1.6); let flat = 0; const nearWindow = (x, z) => M.windows.some((w) => Math.abs(w.x - x) < 9 && Math.abs(w.z - z) < 9);
function reset() { leave(); wv?.live?.cctv?.reset(); wv?.live?.power?.reset(); wv?.live?.boxes?.reset(); wv?.live?.drapes?.reset(); flat = 0; lum = 1; gore?.clear(); gore?.map(M); gore?.old(); scraps?.clear(); for (const v of kit ? [kit.m, ...kit.pack] : []) { v.fed = 0; if (v.gore) v.gore.value = 0; } shade = kit.m; for (const v of [kit.m, ...kit.pack]) { v.fp?.(false); v.sharp(false); v.show(false); } cast = []; bodies.clear(); snaps(); suitUp(); turnTo(); mode === 'play' && crew(); shade.y = S.mon.y; for (const p of pods) p.k = 0; if (P) P.p.length = 0; }
const snaps = () => { views.forEach((v, i) => { const g = S.g[i]; if (!g || S.big) { v.root.visible = false; return; } pose(v, g); }); };

// ---------------------------------------------------------------- начало ночи
// Девять человек входят, один из них уже укушен. Кто, решает случай, шанс у всех равный; ?role= нужен проверкам
// Сейчас игра идёт в больнице. Оранжерея и усадьба целы и лежат рядом: ?map=small открывает их
// Больниц две с одной планировкой. Играем в белой (clean); заброшенная (ward) цела и открывается адресом ?map=ward
const WARDS = ['ward', 'clean'], HOME = WARDS.includes(url.get('map') || 'ward') ? 'ward' : url.get('map'), whereTo = (kind) => (HOME === 'ward' ? place : kind === 'plague' ? 'big' : 'small');
const place = url.get('map') === 'ward' ? 'ward' : 'clean';
const GO = HOME === 'ward' ? 'Войти в больницу' : 'Войти в оранжерею', dice = (n) => { const a = new Uint32Array(1), k = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= k); return a[0] % n; };
// beast: проверка без ампул, сразу за чудовище. Утопленник и Кости по очереди
let busy = false; async function enter(kind, diff, beast = false) {
  const where = whereTo(kind), big = where === 'big', go = $('go'), veil = $('veil'), say = (p, t) => { $('bar').style.width = $('vBar').style.width = `${p * 92}%`; if (t) $('goText').textContent = $('vText').textContent = t; };
  if (busy) return; busy = true; go.disabled = $('goM').disabled = true; try { if (where !== laid) { frozen = true; if (mode === 'play') veil.hidden = false; await lay(where, say); gfx.adopt(); warm(); } if (big) await grow(RULES.gardeners - 1, CROWD); } finally { frozen = busy = false; go.disabled = $('goM').disabled = false; veil.hidden = true; $('goText').textContent = GO; } if (kind === null) { demo(); draw(0.016, 1); last = performance.now(); return; } const role = url.get('role'); if (M.ward && kind === 'kill') { if (beast) { const k = store.get('asBeast', 'bone') === 'bone' ? 'drown' : 'bone'; store.set('asBeast', k); suitUp(Math.random); turnTo(() => (k === 'drown' ? 0 : 0.9)); begin(null, diff, kind, true, Array.from({ length: 9 }, (_, i) => i), 0); straight = true; } else if (role) begin(null, diff, kind, true, Array.from({ length: 9 }, (_, i) => i), role === 'monster' ? 0 : 5); else { straight = false; ritual(diff, kind); } } else begin(role, diff, kind, true); last = performance.now();
}
// ---- девять ампул: все пьют разом, один становится чудовищем. Кто, решает случай, шанс у всех равный. Сцена идёт сама, ночь начинается там же, у стола
let straight = false, nine = null, fate = 0; const line = (t) => { const e = $('line'); e.classList.toggle('on', !!t); if (t) e.textContent = t; }, lids = (k) => { for (const [i, s] of [['lidT', -1], ['lidB', 1]]) { const e = $(i); e.style.visibility = k > 0.001 ? 'visible' : 'hidden'; e.style.transform = `translateY(${s * (1 - k) * 104}%)`; } };
function ritual(difficulty, kind = 'kill', host = dice(9)) {
  night = { kind, diff: difficulty }; mode = 'menu'; playing = false; demo(); own.show(false); own.attach(null); eyeOf = null; gfx.fx.fade = 0; gfx.fx.flash.setRGB(0, 0, 0); draw(0.016, 1);   // мир как новый: лампы погашены, шторы подняты
  mode = 'lot'; fate = host; gfx.cam.clearViewOffset(); things.root.visible = false; for (const p of pods) p.g.visible = false; $('menu').classList.add('off'); $('hud').hidden = $('touch').hidden = $('panel').hidden = true; document.body.classList.remove('evil', 'last'); snd.start(); snd.volume(opt.vol); snd.hall('tiled');
  const n = store.get('nights', 0); store.set('nights', n + 1); $('skip').hidden = !n; nine.lead = LEAD[n % LEAD.length]; nine.views = kit.views; nine.kid = kit.m; suitUp(Math.random); turnTo(Math.random); nine.start(host);
}
const rushed = () => { if (mode !== 'lot') return; $('skip').hidden = true; nine.leave(); begin(null, night.diff, night.kind, true, nine.seats, fate); };

function begin(role, difficulty, kind = 'kill', bite = false, lot = null, host = null) {
  mode = 'play'; night = { kind, diff: difficulty }; S = createMatch({ seed: 1 + dice(1e9), role: bite ? 'gardener' : role, difficulty, mode: kind, bite, body: set.key, big: !!M.big && kind === 'plague', where: laid, lot, host: lot ? host : bite ? (role === 'monster' ? 0 : role === 'gardener' ? 1 + dice(8) : null) : null }); me = S.human === 100 ? S.mon : S.g[0]; const evil = me === S.mon;
  dread.reset(); snd.mv = 6; gfx.cam.clearViewOffset(); gfx.near.distance = 12; gfx.near.color.set(0xffb45e); gfx.torch.color.set(0xffd9a2); gfx.torch.angle = 0.5; if (!lot) { suitUp(rng(S.seed)); turnTo(rng(S.seed + 77)); } reset();
  cam.yaw = evil && !lot ? 0 : lot && !evil ? Math.atan2(S.mon.x - me.x, S.mon.z - me.z) : me.yaw; cam.pitch = lot && !evil ? 0.02 : -0.04; cam.spec = 0; cam.fov = 74; eyeOf = null; Object.assign(inp, { sx: 0, sy: 0, act: false, sneak: false, hold: false, lookT: -1e9 }); slowT = 0; self = bite && !lot ? 0 : 99; sick = 0; snd.start(); snd.volume(opt.vol); pace.clear();
  $('menu').classList.add('off'); $('hud').hidden = $('touch').hidden = false; document.body.classList.toggle('evil', evil); $('panel').hidden = true; playing = true; acc = 0; gfx.fx.fade = 0; buttons(); ticks();
  document.body.classList.remove('last'); const n = store.get('seenK', 0); tutorial = n < 2 ? 0 : 99; store.set('seenK', n + 1); aids(); toast(lot ? (evil ? 'Вирус был в вашей ампуле. Убейте всех до рассвета' : `${S.g[host].name} теперь ${set.name}. Бегите`) : evil ? set.rest : S.big ? 'Пятеро из вас уже укушены. Осмотрите себя и других' : bite ? 'Один из вас укушен. Осмотрите себя и других' : 'Доживите до утра', '', 5, true); told.length = 0; $('feed').innerHTML = ''; $('hud').classList.toggle('big', !!S.big); $('cW').textContent = S.pack ? 'незаражённых' : 'выживших'; $('cM').textContent = `из ${S.start}`; hud.n = S.start; $('count').classList.remove('end');
}
// Ночь начинается со взгляда на себя: руки, потом ноги, потом люди вокруг. Стоит коснуться экрана, и взгляд ваш
let self = 99, sick = 0; const SELF = 4.6;
function inspect(dt) {
  if (self >= SELF) return 0; if (inp.lookT > 0 || me === S.mon || me.state !== 'free') { self = SELF; return 0; } self += dt; const t = self, to = t < 2.1 ? -0.62 : t < 3.7 ? -1.16 : -0.04; cam.pitch += (to - cam.pitch) * (1 - Math.exp(-dt * (t < 0.1 ? 60 : 4.2))); return ss(0, 0.3, t) * (1 - ss(1.9, 2.5, t));
}

// ---------------------------------------------------------------- ввод
function ui() {
  const HOW = { ward: 'В одной из девяти ампул неизвестный вирус. Кто его выпьет, превратится в Утопленника или в Кости и придёт за остальными. Чудовище быстрее вас. Ударьте по кнопке у двери, и сверху упадёт стальная штора. Прячьтесь в железных шкафах, уходите прыжком с кувырком. Первый укус ранит, второй смертелен, рану лечит горящая лампа. Чудовище рвёт провода, и часть здания остаётся без света, пока их не скрутят. Людям хватит одного выжившего.', kill: 'Один из девяти вошёл уже укушенным. Укус у него на руке или на ноге, и через полминуты он станет чудовищем, которое убивает. Первый удар ранит, второй смертелен, рану лечит горящая лампа. Людям хватит одного выжившего.', plague: 'Большая усадьба, пятьдесят человек. Пятеро уже укушены, и никто не знает кто. Укушенный встаёт чудовищем. От краёв идёт мороз и гонит всех к оранжерее. Если к концу времени остался хоть один неукушенный, победили люди. Если укушены все, победили чудовища.' };
  const pick = () => { const f = new FormData($('setup')); return [HOME === 'ward' ? 'kill' : f.get('kind'), f.get('diff')]; }, how = () => { $('how').textContent = HOW[HOME === 'ward' ? 'ward' : pick()[0]]; }; $('fMode').hidden = HOME === 'ward';
  $('lore').textContent = HOME !== 'ward' ? 'Зимняя ночь, старая оранжерея. Один из девяти уже укушен.' : `Зимняя ночь, ${place === 'clean' ? 'новая больница. Всё белое и чистое, пока.' : 'заброшенная больница.'} В одной из девяти ампул неизвестный вирус.`; $('menu').classList.toggle('lit', HOME === 'ward' && place === 'clean');   // «Заражение» сделано для усадьбы и ждёт вместе с ней
  { const e = $('setup').querySelector(`input[name=kind][value="${store.get('kind', 'kill')}"]`); if (e) e.checked = true; }
  { const e = $('setup').querySelector(`input[name=diff][value="${store.get('diff', 'normal')}"]`); if (e) e.checked = true; }
  $('setup').addEventListener('change', how); how(); $('setup').addEventListener('submit', (e) => { e.preventDefault(); if ($('go').disabled) return; const [k, d] = pick(); store.set('kind', k); store.set('diff', d); enter(k, d); }); $('goM').addEventListener('click', () => { const [k, d] = pick(); store.set('diff', d); enter(k, d, true); });
  const cur = setBy(url.get('set') || (CAST.includes(store.get('set', '')) ? store.get('set', '') : CAST[0])), who = (s) => { $('who').textContent = s.about; };
  const L = SETS.filter((q) => CAST.includes(q.key)); $('sets').hidden = L.length < 2; if (L.length < 2) $('fSet').firstElementChild.textContent = `Кто охотится: ${cur.name}`; $('sets').style.setProperty('--n', L.length % 3 === 1 || L.length === 2 ? 2 : 3); $('sets').innerHTML = L.map((s) => `<label><input type="radio" name="set" value="${s.key}"${s === cur ? ' checked' : ''}><span><b>${s.name}</b></span></label>`).join(''); who(cur);
  $('sets').addEventListener('change', async (e) => { e.stopPropagation(); const s = setBy(e.target.value); store.set('set', s.key); who(s); if (!gfx || !shade) return; const go = $('go'), slow = !kits[s.key]; for (const i of $('sets').querySelectorAll('input')) i.disabled = true; if (slow) { go.disabled = true; $('bar').style.width = '100%'; $('goText').textContent = 'Собираем чудовище'; await sleep(); await sleep(); } await dress(s); stage.lt = 2; if (slow) gfx.r.compile(gfx.scene, gfx.cam); go.disabled = false; $('goText').textContent = GO; for (const i of $('sets').querySelectorAll('input')) i.disabled = false; last = performance.now(); });
  $('oQ').value = opt.q; $('oS').value = opt.sens; $('oV').value = opt.vol; $('oF').checked = opt.fps; $('oH').checked = !!opt.help; aids(); $('oL').value = opt.lum; $('oE').value = opt.fx; $('fps').hidden = !opt.fps;
  $('opts').addEventListener('input', () => { const was = opt.q; Object.assign(opt, { q: $('oQ').value, sens: +$('oS').value, vol: +$('oV').value, lum: +$('oL').value, fx: +$('oE').value, fps: $('oF').checked, help: $('oH').checked }); store.set('opt', opt); aids(); snd.volume(opt.vol); $('fps').hidden = !opt.fps; if (opt.q !== was) { if (opt.q === 'auto') tune(); else { gfx.setQuality(gfx.key = opt.q); gov.set(0); fit(); } } });
  $('pTest').addEventListener('click', async () => { const b = $('pTest'), o = $('pProbe'); b.disabled = true; o.hidden = false; frozen = true; await sleep(); try { o.innerText = (await probe(gfx, (s) => { o.textContent = s; })).text.concat('', pace.text()).join('\n'); } finally { frozen = false; last = performance.now(); b.disabled = false; o.scrollIntoView({ block: 'center' }); } });
  $('skip').addEventListener('click', () => rushed()); $('pause').addEventListener('click', () => pause()); const again = () => enter(night.kind, store.get('diff', 'normal'), straight); $('pNew').addEventListener('click', again);
  $('pGo').addEventListener('click', () => { if (S.over) again(); else { $('panel').hidden = true; playing = true; last = performance.now(); } }); $('pMenu').addEventListener('click', toMenu);

  const tz = $('touch'), st = $('stick'), nub = st.firstElementChild; let sid = null, lid = null, ox = 0, oy = 0, lx = 0, ly = 0, tapX = 0, tapY = 0, tapT = 0;
  const R = () => st.offsetWidth * 0.5;
  tz.addEventListener('pointerdown', (e) => { if (e.target !== tz) return; e.preventDefault(); tz.setPointerCapture(e.pointerId); snd.start(); if (!spy && e.clientX < innerWidth * 0.42 && sid === null) { sid = e.pointerId; ox = e.clientX; oy = e.clientY; st.style.left = ox + 'px'; st.style.top = oy + 'px'; } else if (lid === null) { lid = e.pointerId; lx = tapX = e.clientX; ly = tapY = e.clientY; tapT = e.timeStamp; } });
  tz.addEventListener('pointermove', (e) => { for (const q of e.getCoalescedEvents?.().length ? [e] : [e]) { if (q.pointerId === sid) { let dx = q.clientX - ox, dy = q.clientY - oy; const r = R(), d = hyp(dx, dy); if (d > r * 1.25) { ox += dx * (1 - r * 1.25 / d); oy += dy * (1 - r * 1.25 / d); st.style.left = ox + 'px'; st.style.top = oy + 'px'; } const k = Math.min(1, d / r) / (d || 1); inp.sx = dx * k; inp.sy = -dy * k; inp.run = d > r * 0.9; nub.style.transform = `translate(${inp.sx * r}px,${-inp.sy * r}px)`; st.classList.toggle('run', inp.run); } else if (q.pointerId === lid) { look(q.clientX - lx, q.clientY - ly); lx = q.clientX; ly = q.clientY; } } });
  // за чудовище короткое касание справа - тоже удар: кнопку не надо искать глазами
  const up = (e) => { if (e.pointerId === sid) { sid = null; inp.sx = inp.sy = 0; inp.run = false; nub.style.transform = ''; st.style.left = st.style.top = ''; st.classList.remove('run'); } if (e.pointerId === lid) { lid = null; if (e.type === 'pointerup' && me && me === S.mon && e.timeStamp - tapT < 260 && hyp(e.clientX - tapX, e.clientY - tapY) < 14) inp.lunge = true; } }; tz.addEventListener('pointerup', up); tz.addEventListener('pointercancel', up);
  // палец на кнопке тоже поворачивает камеру: в погоне некогда его отрывать
  const hop = (id, f) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (spy) { f(e); spy.used = Math.max(1, spy.used || 0); } }); hop('cPrev', () => spy.C.select(spy.C.now - 1)); hop('cNext', () => spy.C.select(spy.C.now + 1));
  // отсеки: кнопку держат, пока план показывает, что закроется. Случайное касание заряд не тратит
  ZONES.forEach((t, z) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span>${t}</span><em></em>`; b.style.fontStyle = 'normal'; $('cLock').append(b); let q = 0; const off = () => { clearTimeout(q); b.classList.remove('dn'); if (spy) { spy.C.mark = -1; panel(true); } };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!spy) return; spy.C.mark = z; spy.used = 2; panel(true); if (!armed(S)) return; b.classList.add('dn'); snd.play('click', { v: 0.3, rate: 0.9 }); clearTimeout(q); q = setTimeout(() => { inp.lock = z; off(); }, SEAL.hand * 1000); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, off); });
  hop('cPlan', (e) => { const b = $('cPlan').getBoundingClientRect(), [x, z] = spy.C.where(e.clientX - b.left, e.clientY - b.top, b.width), i = camAt(M.cams, x, z, spy.C.now); if (i >= 0) spy.C.select(i); });
  const btn = (id, dn, rel) => { const b = $(id); let x = 0, y = 0; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); b.classList.add('dn'); x = e.clientX; y = e.clientY; dn(); }); b.addEventListener('pointermove', (e) => { if (!b.classList.contains('dn')) return; look(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; }); const u = () => { b.classList.remove('dn'); rel?.(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u); };
  btn('bA', () => { if (me && me !== S.mon && me.state !== 'free' && me.state !== 'held') cam.spec++; else if (me === S.mon) inp.lunge = inp.hold = true; else inp.jump = true; }, () => { inp.hold = false; }); btn('bB', () => { if (me === S.mon) inp.sense = true; else inp.roll = true; }); const dual = (id, tap, toss) => { let tm = 0; const e = $(id), dn = () => { clearTimeout(tm); e.classList.add('hold'); tm = setTimeout(() => { tm = 0; e.classList.remove('hold'); toss(); }, 450); }, up = () => { e.classList.remove('hold'); if (tm) { clearTimeout(tm); tm = 0; tap(); } }; btn(id, dn, up); return [dn, up]; }, right = dual('bC', () => { inp.thr = true; }, () => { inp.put = 2; }), left = dual('bT', () => { inp.light = true; }, () => { inp.put = 1; }); btn('bD', () => { if (me === S.mon) { inp.grab = true; return; } inp.sneak = !inp.sneak; $('bD').classList.toggle('on', inp.sneak); }); btn('bAct', () => { inp.act = true; }, () => { inp.act = false; });
  // клавиатура и мышь: для проверки и для планшета с клавиатурой
  addEventListener('keydown', (e) => { if (mode !== 'play' || e.repeat) return; const c = e.code; inp.keys.add(c); if (c === 'Space') { me === S.mon ? (inp.lunge = inp.hold = true) : me.state === 'free' || me.state === 'held' ? (inp.jump = true) : cam.spec++; e.preventDefault(); } if (c === 'KeyQ') { inp.roll = inp.sense = true; } if (c === 'KeyF') right[0](); if (c === 'KeyT') left[0](); if (c === 'KeyE') inp.act = true; if (c === 'KeyG') inp.grab = true; if (c === 'KeyC' && me !== S.mon) { inp.sneak = !inp.sneak; $('bD').classList.toggle('on', inp.sneak); } if (spy && (c === 'ArrowLeft' || c === 'ArrowRight')) spy.C.select(spy.C.now + (c === 'ArrowLeft' ? -1 : 1)); if (c === 'Escape' || c === 'KeyP') pause(); });
  addEventListener('keyup', (e) => { inp.keys.delete(e.code); if (e.code === 'KeyE') inp.act = false; if (e.code === 'KeyF') right[1](); if (e.code === 'KeyT') left[1](); if (e.code === 'Space') inp.hold = false; });
  for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  addEventListener('resize', () => fit()); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.c?.suspend?.(); } else snd.c?.resume?.(); });
}
const look = (dx, dy) => { if (spy) { const k = 0.0036 * opt.sens * Math.min(1.5, 900 / Math.max(innerWidth, 600)); spy.C.turn(-dx * k * 1.4, -dy * k); if (Math.abs(dx) > 2) spy.used = 2; return; } if (Math.abs(dx) > 1) inp.lookT = performance.now(); const k = 0.0042 * opt.sens * Math.min(1.5, 900 / Math.max(innerWidth, 600)); cam.yaw -= dx * k * 1.55; cam.pitch = cl(cam.pitch - dy * k * 1.15, -1.32, 1.15); };
function buttons() { const m = me === S.mon; $('bA').innerHTML = `<span>${m ? ico('lunge', 'Атака') : ico('jump', 'Прыжок')}</span>`; $('bB').lastElementChild.innerHTML = m ? ico('ear', 'Слух') : ico('roll', 'Кувырок'); $('bT').lastElementChild.innerHTML = ico('torch', 'Свет'); $('bC').hidden = $('bT').hidden = true; hud.h = undefined; $('bD').lastElementChild.innerHTML = m ? ico('seize', 'Схватить') : ico('sneak', 'Тише'); $('bD').hidden = m && !S.kill; $('bA').hidden = $('bB').hidden = false; hud.st = undefined; $('bD').classList.remove('on', 'off', 'hot'); $('stam').hidden = m; }
function pause() { if (mode !== 'play' || S.over || !playing) return; playing = false; inp.act = inp.hold = false; $('hint').textContent = ''; $('toast').classList.remove('on'); $('pTitle').textContent = 'Пауза'; $('pText').textContent = S.big ? `${S.kill.name}. До рассвета ${left()}. Незаражённых: ${S.g.filter(kept).length} из ${S.start}, чудовищ: ${S.mons.filter((o) => !o.hid).length}.` : S.mon.hid ? `${S.kill.name}. До рассвета ${left()}. Чудовища ещё нет. Один из девяти укушен.` : `${S.kill.name}. До рассвета ${left()}. Выживших: ${S.g.filter(kept).length} из ${S.start}.`; $('pStat').innerHTML = ''; $('pProbe').hidden = true; $('pTest').hidden = false; $('plan').hidden = false; mini($('plan')); $('opts').hidden = false; $('pGo').textContent = 'Продолжить'; $('pNew').hidden = false; $('panel').hidden = false; }
function toMenu() { mode = 'menu'; own?.show(false); own?.attach(null); eyeOf = null; $('panel').hidden = $('hud').hidden = $('touch').hidden = true; $('hud').hidden = true; $('menu').classList.remove('off'); playing = false; Object.assign(gfx.fx, { fear: 0, hurt: 0, sense: 0, sat: 1 }); gfx.fx.flash.setRGB(0, 0, 0); demo(); }
function fit() { gfx?.resize(innerWidth, innerHeight, devicePixelRatio || 1); }

function feed() {
  const I = me.in, k = inp.keys; let x = inp.sx, y = inp.sy, run = inp.run; if (k.size) { const kx = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0), ky = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0); if (kx || ky) { x = kx; y = ky; run = k.has('ShiftLeft') || k.has('ShiftRight'); } }
  const body = spy || cam, s = Math.sin(body.yaw), c = Math.cos(body.yaw); I.mx = s * y - c * x; I.mz = c * y + s * x; const l = hyp(I.mx, I.mz); if (l > 0.12 && l < 0.55 && me !== S.mon) { I.mx *= 0.9; I.mz *= 0.9; }
  if (me.grip) { const u = Math.sin(me.grip.yaw), w = Math.cos(me.grip.yaw); I.mx = u * y - w * x; I.mz = w * y + u * x; }   // стик раскачивает тело: вправо - туда, где у человека право
  I.sprint = run; I.sneak = inp.sneak; I.act = inp.act; I.yaw = body.yaw; I.pitch = body.pitch + 0.03;
  if (me !== S.mon && (spy || me.watch)) { inp.jump = inp.roll = inp.thr = inp.lunge = inp.sense = inp.grab = inp.light = false; inp.put = 0; I.jump = I.roll = I.throw = I.light = I.lunge = I.sense = I.grab = false; I.put = 0; I.look = body.yaw; I.lock = inp.lock ?? -1; inp.lock = -1; return; }
  // помощь прицеливания: пальцем попасть труднее, чем мышью
  if (me === S.mon) { I.hold = inp.hold; const busy = me.lunge > 0 || me.wind > 0; cam.yaw = pull(S, cam.yaw, DT * (busy || performance.now() - inp.lookT > 160 ? 1 : 0.35)); I.yaw = cam.yaw; }
  else { const m = S.mon, dx = m.x - me.x, dz = m.z - me.z, d = hyp(dx, dz); if (!m.hid && d < 16 && (dx * s + dz * c) / (d || 1) > 0.88) { const e = d / 18; I.yaw = Math.atan2(dx + m.vx * e * 0.8, dz + m.vz * e * 0.8); I.pitch = 0.012 * d - 0.04; } }
  I.jump = inp.jump; I.roll = inp.roll; I.throw = inp.thr; I.put = inp.put || 0; I.light = !!inp.light; I.look = body.yaw; I.lookP = body.pitch; inp.put = 0; inp.light = false; I.lunge = inp.lunge; I.sense = inp.sense; I.grab = inp.grab; inp.grab = false; inp.jump = inp.roll = inp.thr = inp.lunge = inp.sense = false;
}

// ---------------------------------------------------------------- события
// укушенный поднялся: у него новое тело, а если это вы, то и новые руки, кнопки и цель
function become(e) {
  const o = S.mons.find((q) => q.id === e.m), v = viewOf(o); v.y = e.y; v.wake = 0; v.stun = v.reach = 0; v.vel.set(0, 0, 0); v.show(false); if (!me || me.id !== e.id) return;
  me = o; shade = v; v.sharp(true); own?.show(false); own?.attach(null); eyeOf = null; cam.yaw = o.yaw; cam.pitch = -0.08; cam.fov = 74; cam.pull = 1; fear = near = 0; dread.reset(); Object.assign(inp, { act: false, sneak: false, hold: false, lunge: false, thr: false }); gfx.fx.fade = 0; document.body.classList.add('evil'); buttons(); lesson('claw'); tutorial = 99; toast(!S.pack ? 'Вы чудовище. Убейте всех до утра' : S.g[0].host ? (S.big ? 'Вы чудовище, и вас таких пятеро. Перекусайте всех до рассвета' : 'Вы чудовище. Перекусайте всех до утра') : 'Теперь вы одно из них. Кусайте остальных', 'bad', 3.4, true);
}
const who = (i) => (S.g[i] === me ? 'Вы' : S.g[i].name);
// Лента: кого убили и кого заразили. Имя стоит в винительном падеже: Мята - Мяту, Тимьян - Тимьяна
const BEND = { Горец: 'Горца', Василёк: 'Василька', Барвинок: 'Барвинка', Очиток: 'Очитка', Репей: 'Репья', Щавель: 'Щавеля', Дягиль: 'Дягиля' }, whom = (s) => BEND[s] || (/а$/.test(s) ? s.slice(0, -1) + 'у' : /я$/.test(s) ? s.slice(0, -1) + 'ю' : /й$/.test(s) ? s.slice(0, -1) + 'я' : /ь$/.test(s) ? s : s + 'а');
const told = [], FEED = 7; function tell(icon, text, cls = '') { const e = document.createElement('li'); e.className = cls; e.innerHTML = `<i class="k k-${icon}"></i><span>${text}</span>`; $('feed').append(e); told.push({ e, t: S.t + FEED }); if (told.length > 4) told.shift().e.remove(); }
function news(e) {
  if (e.id === undefined || !S.g[e.id]) return; const g = S.g[e.id], my = me === g || (me.man ?? me.from) === g.id, name = g.name, cls = my ? 'bad' : '';
  if (e.t === 'caught') { const kill = !e.bite, own = me === S.mon && e.m === me.id; tell(kill ? 'lunge' : 'bite', own ? `Вы ${kill ? 'убили' : 'заразили'} ${whom(name)}` : `Чудовище ${kill ? 'убило' : 'заразило'} ${my ? 'вас' : whom(name)}`, own ? 'mine' : cls); }
  if (e.t === 'caught' && !e.bite || e.t === 'out' && e.bled) flat = 4.5;   // на всех мониторах прямая линия
  if (e.t === 'caught') ; else if (e.t === 'out' && e.bled) tell('lunge', my ? 'Вы умерли от раны' : `${name} умирает от раны`, cls);
  else if (e.t === 'froze') tell('bite', `${my ? 'Вас' : whom(name)} забрал мороз`, cls);
  else if (e.t === 'turned' && g.host) tell('bite', my ? 'Вы теперь чудовище' : `${name} теперь чудовище`, cls);
}
// Кровь от событий. Пятна и куски остаются, даже если рядом никого не было: место убийства находят потом
function spill(e, d) {
  if (e.x === undefined) return; const near = d < 34, m = S.mons.find((q) => q.id === e.m) || S.mon, fl = () => M.ground(e.x, e.z, 0.2, (e.y || 0) + 0.3), at = (y, n) => { if (near) FX.blood(P, e.x, e.y + y, e.z, n, fl()); };
  if (e.t === 'caught') { const g = S.g[e.id], v = cast[e.id], o = viewOf(m), a = Math.atan2(e.x - m.x, e.z - m.z); if (g?.maul && v) { scraps.take(v, g.maul, o); if (near) FX.blood(P, o.maw.x, o.maw.y, o.maw.z, 34, fl()); } at(1.3, 44); gore.burst(e.x, e.y, e.z, 1, a); wv.live?.drapes?.blood(e.x, e.y + 0.1, e.z, 1, a); o.fed = (o.fed || 0) + 1; o.drool = 9; if (mode === 'play' && d < 3.4) gore.spit(me === S.mon ? 7 : 5, me === S.mon ? 1 : 0.7); }
  else if (e.t === 'wound') { at(1.2, 30); gore.burst(e.x, e.y, e.z, 0.45, Math.atan2(e.x - m.x, e.z - m.z)); wv.live?.drapes?.blood(e.x, e.y + 0.1, e.z, 0.5, Math.atan2(e.x - m.x, e.z - m.z)); const o = viewOf(m); o.fed = Math.max(o.fed || 0, 0.6); o.drool = 5; if (mode === 'play' && d < 1.6) gore.spit(4, 0.7); }
  else if (e.t === 'turned') { at(0.4, 26); gore.burst(e.x, e.y, e.z, 0.7); }
  else if (e.t === 'step' && !e.water) { const g = S.g[e.id]; gore.step(e.id, e.x, e.y, e.z, g ? (Math.hypot(g.vx, g.vz) > 0.3 ? Math.atan2(g.vx, g.vz) : g.yaw) : 0, false); }
  else if (e.t === 'mstep') gore.step('m' + e.m, e.x, e.y, e.z, m.yaw, true);
}
// Шаг слышно тогда и там, где стопа видимого тела коснулась пола; кого не рисуют, за того шагает симуляция
const treads = [], trod = (v, g) => { v.tf = gfx.frame; const h = v.gait?.hit; if (h && g.ground && !(g.roll > 0) && !(g.down > 0) && !g.hid && g.state === 'free') { const f = v.gait.f[h - 1], e = tread(S, g, f.x, f.z); e.foot = true; treads.push(e); } };
function events() {
  for (const e of treads.length ? S.events.concat(treads.splice(0)) : S.events) {
    if (e.t === 'step' && !e.foot && gfx.frame - (cast[e.id]?.tf ?? -99) <= 3) continue;
    if (e.t === 'turned') become(e); if (mode === 'play') news(e); if (e.t === 'hunt' && S.mons.length > 1) { if (S.t < (S.cryT || 0) && e.m !== me?.id) e.t = 'hunt2'; else S.cryT = S.t + 3; }   // стая не воет хором
    const mine = me && e.id === me.id && e.t !== 'lit' && e.t !== 'smash' && e.t !== 'fade' && e.t !== 'valve', d = e.x !== undefined ? hyp(e.x - cam.x, e.z - cam.z) : 0;
    if (mode === 'play') { if (e.t === 'end') e.good = (e.who === 'monster') === (me === S.mon); snd.event(e, me?.id); if (e.t === 'step' && mine && me !== S.mon) { if (air) snd.answer(e, air, hyp(me.vx, me.vz) > 1 ? Math.atan2(me.vx, me.vz) : cam.yaw); else dread.step(e, me, cam.yaw, snd); } }
    spill(e, d);
    if (d < 34) switch (e.t) {
      case 'step': if (e.water) { FX.splash(P, e.x, e.z, 5, 0.6); ripple(e.x, e.z, 0.5); } else if (e.grass && Math.random() < 0.5) FX.leaves(P, e.x, e.y, e.z, 1); else if (e.loud > 12 && d < 16) FX.dust(P, e.x, e.y, e.z, 1, 0.5); break;
      case 'jump': FX.dust(P, e.x, e.y, e.z, 3, 0.6); break;
      case 'land': if (e.water) { FX.splash(P, e.x, e.z, 16, 1.2); ripple(e.x, e.z, 1.4); } else FX.dust(P, e.x, e.y, e.z, 5, e.v * 0.14); break;
      case 'roll': FX.dust(P, e.x, e.y, e.z, 7, 0.9); break;
      case 'mstep': if (M.water(e.x, e.z)) ripple(e.x, e.z, 1.5); if (d < 9) cam.shake = Math.max(cam.shake, 0.012 * (9 - d)); break;
      case 'lunge': FX.shadow(P, e.x, e.y - 1.5, e.z, 9); break;
      case 'caught': FX.shadow(P, e.x, e.y, e.z, 9); break; case 'wound': FX.shadow(P, e.x, e.y + 0.4, e.z, 14); break; case 'breath': FX.breath(P, e.x, e.y + 0.2, e.z, 5); break; case 'turned': FX.shadow(P, e.x, e.y + 0.3, e.z, 44); break;
      case 'freed': FX.shadow(P, e.x, e.y, e.z, 18); FX.leaves(P, e.x, e.y + 0.8, e.z, 14); break;
      case 'out0': FX.dust(P, e.x, e.y, e.z, 12, 1.4); break; case 'froze': FX.breath(P, e.x, e.y + 1.5, e.z, 8); break; case 'lit': FX.sparks(P, e.x, e.y, e.z, 60); break; case 'smash': FX.glass(P, e.x, e.y, e.z, 60); FX.shadow(P, e.x, e.y - 1.2, e.z, 16); break;
      case 'lockdown': tell('shut', `Отсек закрыт: ${ZONES[e.z]}`, e.id === me.id ? 'mine' : ''); if (e.id !== me.id) lesson('lock'); break; case 'unlock': tell('lift', `Отсек открыт: ${ZONES[e.z]}`); break; case 'spark': FX.sparks(P, e.x, e.y + Math.random() * 0.3 - 0.1, e.z, 14); if (d < 9) cam.shake = Math.max(cam.shake, 0.018 * (9 - d)); break; case 'dark': tell('tug', `Провода порваны: темно ${IN[e.s]}`, e.m === me.id ? 'mine' : ''); FX.sparks(P, e.x, e.y, e.z, 60); FX.dust(P, e.x, e.y, e.z, 12, 1); if (e.m !== me.id) lesson('dark'); if (d < 12) cam.shake = Math.max(cam.shake, 0.03 * (12 - d)); break; case 'join': FX.sparks(P, e.x, e.y, e.z, 7); break; case 'light': tell('knob', e.id === me.id ? `Провода скручены: свет ${IN[e.s]}` : `${S.g[e.id]?.name || 'Кто-то'} чинит провода: свет ${IN[e.s]}`, e.id === me.id ? 'mine' : ''); FX.sparks(P, e.x, e.y, e.z, 12); if (e.id === me.id) lesson('mend'); break; case 'slam': FX.dust(P, e.x, 2.8, e.z, 9, 0.7); break; case 'shut': FX.dust(P, e.x, 0.1, e.z, 26, 1.5); FX.sparks(P, e.x, 0.15, e.z, 14); if (d < 12) cam.shake = Math.max(cam.shake, 0.03 * (12 - d)); break;
      case 'rend': FX.sparks(P, e.x, e.y + Math.random() * 0.7, e.z, 16); FX.dust(P, e.x, e.y, e.z, 4, 0.6); if (d < 9) cam.shake = Math.max(cam.shake, 0.022 * (9 - d)); break; case 'ripped': case 'crush': FX.sparks(P, e.x, e.y, e.z, 44); FX.dust(P, e.x, e.y, e.z, 22, 1.4); if (d < 14) cam.shake = Math.max(cam.shake, 0.032 * (14 - d)); break;
      case 'bowl': FX.dust(P, e.x, 0.2, e.z, 26, 1.5); if (d < 9) cam.shake = Math.max(cam.shake, 0.03 * (9 - d)); break; case 'hurl': FX.shadow(P, e.x, e.y ?? 1.4, e.z, 10); break; case 'getup': FX.dust(P, e.x, e.y, e.z, 4, 0.5); break;
      case 'seize': FX.dust(P, e.x, e.y, e.z, 8, 0.9); break; case 'thud': FX.dust(P, e.x, e.y - 0.5, e.z, 3 + e.v * 2, 0.7); break; case 'slipped': FX.dust(P, e.x, e.y, e.z, 9, 1); break; case 'fend': FX.leaves(P, e.x, e.y, e.z, S.body === 'root' ? 6 : 0); break;
      case 'hide': case 'unhide': if (e.k === 'hay') FX.leaves(P, e.x, 0.8, e.z, 7); else FX.dust(P, e.x, 0.1, e.z, 5, 0.5); break; case 'gasp': if (!mine && !heated(e.x, e.z)) FX.breath(P, e.x, e.y + 0.4, e.z, 5); break; case 'sniff': if (!heated(e.x, e.z)) FX.breath(P, e.x, e.y, e.z, 4); break;
      case 'slip': for (let i = 0; i < 4; i++) FX.drip(P, e.x, e.y + 0.14, e.z, e.y); if (e.id === me?.id && mode === 'play') { kickR.v += (Math.random() < 0.5 ? -1 : 1) * 0.5; kickP.v -= 0.22; } break;
      case 'bump': if (mine && mode === 'play') { const a = Math.atan2(e.x - me.x, e.z - me.z) - cam.yaw, k = Math.min(0.5, e.j * 0.004); kickP.v -= Math.cos(a) * k * 0.9; kickR.v += Math.sin(a) * k; } break;   // толчок от предмета приходит в тело оттуда, где он стоит
      case 'jar': FX.salt(P, e.x, e.y, e.z); break; case 'crash': if (e.k === 'vial') FX.splash(P, e.x, e.z, 6, 0.5); FX.dust(P, e.x, e.y, e.z, 9, 0.9); break; case 'knock': if (e.v > 2.4) FX.dust(P, e.x, e.y, e.z, 2, 0.35); break; case 'plop': FX.splash(P, e.x, e.z, 7, 0.7); ripple(e.x, e.z, 0.7); break; case 'stun': FX.shadow(P, e.x, e.y - 1.4, e.z, 30); break;
    }
    if (mode === 'play') {
      const m = me === S.mon;
      {
        const own = me && e.id === me.id;
        if (own) switch (e.t) {   // хват, рывки и удары о мебель чувствует всё тело
          case 'seize': lesson('grip'); still(); cam.shake = 0.32; jolt(0.8); gfx.fx.flash.setRGB(0.012, 0.002, 0.003); break; case 'thud': cam.shake = Math.max(cam.shake, Math.min(0.4, 0.1 * e.v)); jolt(0.12 * e.v); break; case 'shake': cam.shake = 0.3; jolt(0.4); break; case 'tug': jolt(e.good ? 0.34 : 0.14); break;
          case 'cling': jolt(0.4); break; case 'fend': cam.shake = 0.26; jolt(-0.7); break; case 'shift': jolt(0.25); break; case 'maw': cam.shake = Math.max(cam.shake, 0.08); break; case 'slipped': hold(0.12, 0.35); jolt(0.5); break; case 'toss': jolt(1); break; case 'hurl': cam.shake = 0.5; jolt(1.4); break; case 'bowl': lesson('floor'); cam.shake = 0.6; jolt(1.3); gfx.fx.flash.setRGB(0.016, 0.004, 0.004); hold(0.08, 0.2); break; case 'getup': jolt(0.25); break;
          case 'hide': lesson('hid'); still(); break; case 'unhide': case 'gasp': still(); break;
        }
        if (e.t === 'bowl') { if (e.of === me.id) { lesson('floor'); still(); cam.shake = 0.6; jolt(1.3); gfx.fx.flash.setRGB(0.016, 0.004, 0.004); hold(0.08, 0.2); } if (e.m === me.id) { hold(0.1, 0.14); cam.shake = 0.3; toast('Лежат оба', 'bad', 1.6); } else if (d < 22 || e.id === me.id || e.of === me.id) toast(e.of === me.id ? `В вас швырнули: ${who(e.id)}` : `${who(e.id)} и ${who(e.of)} на полу`, 'bad', 2); }
        if (e.t === 'thud' && own && me.down > 0) lesson('floor'); if (e.t === 'pry' && e.m === me.id && e.got < 0) toast('Пусто'); if (e.t === 'crush' && (e.id === me.id || e.m === me.id)) toast(m ? 'Штора упала вам на спину' : 'Штора попала по чудовищу', m ? 'bad' : 'good', 2); if (e.t === 'seize' && e.k === 'head') { if (own) toast('Схватило за голову', 'bad', 2, true); else if (e.m === me.id) lesson('skull'); }
        if (e.t === 'seize' && e.m === me.id) { if (e.k !== 'head') lesson('prey'); hold(0.08, 0.2); cam.shake = 0.26; } if (e.t === 'slipped' && e.m === me.id) toast(`${who(e.id)}: ушла добыча`, 'bad', 1.6);
        if (e.t === 'near' && own) { hold(0.42, 0.4); cam.shake = 0.24; gfx.fx.flash.setRGB(0.008, 0.01, 0.014); }
        if (e.t === 'rage') { if (m && e.m === me.id) { hold(0.16, 0.12); cam.shake = 0.5; gfx.fx.flash.setRGB(0.022, 0, 0.001); if (e.n > 1) toast(['', '', 'Двое подряд', 'Трое подряд', 'Четверо подряд'][e.n] || 'Бойня', 'bad', 1.7, true); } else { cam.shake = Math.max(cam.shake, 0.2); toast('Оно в ярости. Любой удар смертелен', 'bad', 2.4); } }
        if (e.t === 'wound' && e.m === me.id) { hold(0.1, 0.12); cam.shake = 0.34; gfx.fx.flash.setRGB(0.012, 0, 0.001); }
        if (e.t === 'wound') { if (own) { cam.shake = 0.55; jolt(1); gfx.fx.hurt = 1; toast('Вы ранены. К свету!', 'bad', 2.8); } else toast(m ? `Ранен: ${who(e.id)}. Добейте` : `${who(e.id)}: ранение`, m ? 'good' : 'bad', 2); }
        if (e.t === 'healed' && own) toast('Рана затянулась', 'good', 2);
        if (e.t === 'spot') { S.g[e.id].start = S.t; if (e.of === me.id) toast('Ваш укус заметили', 'bad', 2.4, true); else if (e.id !== me.id && d < 14) toast(`${who(e.id)} показывает: укушен ${who(e.of)}`, 'bad', 2.8, true); }
        if (e.t === 'cold' && own) toast('Мороз догнал вас. Бегите к оранжерее', 'bad', 3, true); if (e.t === 'froze' && own) toast('Вы замёрзли', 'bad', 3.4, true);
        if (e.t === 'fall') { if (own) { cam.shake = 0.6; jolt(0.7); gfx.fx.hurt = 1; } else if (d < 26) toast(`${who(e.id)} превращается. Бегите!`, 'bad', 2.6); }
        if (e.t === 'caught' && e.bite) { if (own) { cam.shake = 0.7; jolt(1.2); gfx.fx.hurt = 1; toast('Вас укусили. Скоро вы станете одним из них', 'bad', 3.4, true); } else if (e.m === me.id) { hold(0.12, 0.12); cam.shake = 0.42; gfx.fx.flash.setRGB(0.018, 0, 0.001); const n = me.stat.catches; toast(n > 1 ? `Укус: ${who(e.id)}. Их у вас ${n}` : `Укус: ${who(e.id)}`, 'bad', 1.8, true); } else if (!S.big || d < 26) toast(`Укус: ${who(e.id)}. Держитесь подальше`, m ? 'good' : 'bad', 2.4); }
        if (e.t === 'lone') toast(own ? 'Вы последний человек' : m ? 'Остался один человек' : `Последний человек: ${who(e.id)}`, own ? 'good' : 'bad', 3, own || m);
        if (e.t === 'caught' && !e.bite) { if (own) { cam.shake = 0.7; gfx.fx.hurt = 1; toast('Вас убили', 'bad', 3.4); } }
        if (e.t === 'out' && e.bled && own) toast('Вы не дошли до света', 'bad', 3.4);
        if (e.t === 'finale') { document.body.classList.add('last'); cam.shake = 0.3; gfx.fx.flash.setRGB(0.03, 0, 0.002); toast(S.big ? (m ? `Осталось ${S.kill.last} секунд. Найдите последних` : `Осталось ${S.kill.last} секунд. Продержитесь`) : m ? 'Скоро утро. Вы чуете каждого' : 'Оно чует всех. Бегите до утра', 'bad', 3.6, S.big); }
      }
      if (e.t === 'lit' && (!S.big || d < 26)) toast(e.by === me.id ? (S.big ? 'Лампа горит. При свете виден укус' : S.pack ? 'Лампа горит. Утро ближе' : 'Лампа горит. Здесь лечат раны') : 'Лампа зажглась', m ? 'bad' : 'good', 2); if (e.t === 'smash' && (!S.big || d < 26)) toast('Лампа погашена', m ? 'good' : 'bad', 2);
      if (e.t === 'wake' && e.m === 100 && !S.big) toast(set.wake, 'bad', 2.8); if (e.t === 'stun' && (e.by === me.id || e.m === me.id)) toast(m ? 'Соль! Вы ослеплены' : 'Соль попала в цель', m ? 'bad' : 'good', 1.8);
      if (e.t === 'shrug' && d < 20) toast('Соль пока не действует', '', 1.4); if (e.t === 'hunt' && !m && me.state === 'free' && canSee(S, me) && hyp(S.mon.x - me.x, S.mon.z - me.z) < 20) { cam.shake = 0.18; gfx.fx.flash.setRGB(0.02, 0, 0.0015); }
      if (e.t === 'end') finish(e);
    }
  }
  S.events.length = 0;
}
let ripI = 0; const ripple = (x, z, s) => { const u = wv.ripples; if (u) { u[ripI].set(x, z, U.uTime.value, s); ripI = (ripI + 1) % u.length; } };
const left = () => clock(Math.ceil(Math.max(0, S.ends - S.t) - 1e-3)), clock = (t) => `${(t / 60) | 0}:${String((t % 60) | 0).padStart(2, '0')}`;
function finish(e) {
  if (S.pack) return finishPack(e);
  const m = me === S.mon, st = me.stat, won = e.who === 'gardeners', n = S.over.free, up = !m && prey(me), live = `Дожили: ${n} из ${RULES.gardeners}.`;
  const text = S.kill ? (won ? (m ? `Кто-то дождался солнца. ${live}` : `${up ? 'Вы дождались солнца.' : 'Вас уже нет, но люди победили.'} ${live}`) : m ? `${M.ward ? 'Больница' : 'Оранжерея'} ваша. Живых не осталось.` : 'До утра не дожил никто.')
    : won ? (m ? `Солнце сожгло вас. Садовников уцелело: ${n}.` : `Чудовище сгорело на свету. Садовников уцелело: ${n}.`) : m ? 'Оранжерея теперь ваша. Никто не проснётся.' : 'Все уснули. Утром двери откроют и никого не найдут.';
  const dead = RULES.gardeners - n, mine = m ? !won : won && up, lvl = { easy: 1, normal: 1.5, hard: 2.2 }[store.get('diff', 'normal')] || 1.5;
  // счёт ночи: чудовищу за жертвы, серии и быстроту, человеку за время, спасение на волосок и помощь другим
  const pts = Math.round((m ? dead * 100 + ((st.row || 1) - 1) * 80 + (won ? 0 : 200 + (1 - S.dawn) * 400) : (me.dead || S.t) * 1.5 + (st.near || 0) * 40 + (st.escapes || 0) * 60 + st.stuns * 50 + st.lamps * 30 + (mine ? 300 : 0)) * lvl / 10) * 10;
  const key = m ? 'm' : 'g', rec = store.get('rec', {}), best = rec[key] || 0, run = mine ? (rec[key + 'w'] || 0) + 1 : 0; rec[key] = Math.max(best, pts); rec[key + 'w'] = run; store.set('rec', rec);
  const dl = m ? [['Убито', `${dead} из ${RULES.gardeners}`], ['Подряд в раже', st.row || 0]] : [['Вы продержались', clock(me.dead || S.t)], ['На волосок', st.near || 0], ['Вырвались из лап', st.escapes || 0], ['Попаданий солью', st.stuns]]; dl.push([pts > best && best ? 'Счёт, это рекорд' : best ? `Счёт, рекорд ${Math.max(best, pts)}` : 'Счёт', pts]); if (run > 1) dl.push(['Побед подряд', run]);
  verdict(won ? 'Рассвет' : 'Вечная ночь', text, dl);
}
// «Заражение»: счёт складывается из того, сколько вы продержались человеком и скольких укусили потом
function finishPack(e) {
  const man = S.born === 'gardener' ? S.g[0] : null, m = me === S.mon, won = e.who === 'gardeners', n = S.over.free, bites = m ? me.stat.catches : 0, safe = man && prey(man), first = !man, lvl = { easy: 1, normal: 1.5, hard: 2.2 }[store.get('diff', 'normal')] || 1.5, held = man ? man.bitAt || S.t : 0;
  const live = `Незаражённых: ${n} из ${S.big ? S.start : RULES.gardeners}.`, text = won ? (safe ? `Вы дождались солнца. ${live}` : first ? `Кто-то дождался солнца. ${live}` : `Люди дождались солнца, но уже без вас. ${live}`) : first ? (S.big ? 'В усадьбе не осталось ни одного человека. Все ваши.' : 'Человека в оранжерее больше нет. Все ваши.') : m ? (bites ? 'Вас укусили, и вы помогли докусать остальных.' : 'Вас укусили, остальных докусали без вас.') : 'Последним человеком были вы.';
  const good = safe && won || (m && !won), pts = Math.round((held * 1.5 + (man ? (man.stat.near || 0) * 40 + (man.stat.escapes || 0) * 60 + man.stat.stuns * 50 + man.stat.lamps * 40 : 0) + bites * 120 + (safe && won ? 500 : 0) + (first && !won ? 300 + (1 - S.dawn) * 400 : 0) + (m && man && !won ? 100 : 0)) * lvl / 10) * 10;
  const key = (S.big ? 'e' : 'z') + (first ? 'm' : 'g'), rec = store.get('rec', {}), best = rec[key] || 0, run = (first ? good : safe && won) ? (rec[key + 'w'] || 0) + 1 : 0; rec[key] = Math.max(best, pts); rec[key + 'w'] = run; store.set('rec', rec);
  const dl = []; if (man) dl.push(['Вы были человеком', clock(held)]); if (m) dl.push(['Укусили вы', bites]); if (man && safe) dl.push(['На волосок', man.stat.near || 0], ['Вырвались из лап', man.stat.escapes || 0], ['Попаданий солью', man.stat.stuns]); dl.push([pts > best && best ? 'Счёт, это рекорд' : best ? `Счёт, рекорд ${Math.max(best, pts)}` : 'Счёт', pts]); if (run > 1) dl.push(['Побед подряд', run]); verdict(won ? 'Рассвет' : 'Людей не осталось', text, dl);
}
function verdict(title, text, dl) {
  setTimeout(() => { if (mode !== 'play' || !S.over) return; playing = false; $('plan').hidden = true; $('pTitle').textContent = title; $('pText').textContent = text; $('pStat').innerHTML = [...dl, ['Длилась ночь', clock(S.t)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); $('opts').hidden = $('pNew').hidden = $('pTest').hidden = $('pProbe').hidden = true; $('pGo').textContent = 'Ещё одну ночь'; $('panel').hidden = false; }, 3600);
}

// ---------------------------------------------------------------- цикл
function tick() { if (mode !== 'play') return; feed(); step(S); events(); }
// короткая остановка времени: удар получает вес, а промах мимо вас - секунду осознать
let slowT = 0, slowK = 1; const hold = (t, k) => { slowT = t; slowK = k; };
function loop(now) { requestAnimationFrame(loop); const ms = Math.max(0, now - last); last = now; if (frozen) return;   // метка кадра бывает раньше нажатия: время назад не идёт
  let dt = Math.min(0.1, ms / 1000); if (mode === 'lot') { U.uTime.value += dt; for (let t = Math.min(0.3, ms / 1000); t > 1e-4 && mode === 'lot'; t -= 0.04) nine.tick(Math.min(0.04, t)); if (mode === 'lot') { gfx.resize(innerWidth, innerHeight, devicePixelRatio || 1); gfx.render(); gov.tick(ms); return; } dt = 0.016; } if (slowT > 0) { slowT -= dt; dt *= slowK; } if (playing) { acc += dt; let n = 0; while (acc >= DT && n++ < 7) { tick(); acc -= DT; } if (acc > DT * 3) acc = 0; } draw(dt, playing ? cl(acc / DT, 0, 1) : 1); gov.tick(ms); if (playing) pace.push(ms); }

const v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), m4 = new THREE.Matrix4(), qq = new THREE.Quaternion();
const camHit = (x, y, z) => { const { W, H, dome: DOME } = M, tx = x | 0, tz = z | 0; if (tx < 0 || tz < 0 || tx >= W || tz >= H) return true; const i = tz * W + tx; if (M.type[i] === T.VOID || M.top[i] > y - 0.12) return true; { const q = M.gate?.[i]; if (q && q.y < y && Math.abs(q.ax === 'x' ? z - q.z : x - q.x) < 0.34) return true; } const dd = hyp(x - DOME.x, z - DOME.z); if (M.region[i] === 9 && dd > DOME.r - 0.25 && M.arc[(DOME.z + (z - DOME.z) / dd * (DOME.r + 0.6) | 0) * W + (DOME.x + (x - DOME.x) / dd * (DOME.r + 0.6) | 0)]) return true; for (const d of M.buckets[i] || []) if (d.top > y - 0.12 && hyp(x - d.x, z - d.z) < d.r + 0.22) return true; return false; };
let hitD = 3, eyeD = 3, glare = 1, adapt = 0, fear = 0, near = 0, chaseV = 0, hudT = 0, tutorial = 0, toastT = 0, moonS = 0;

// Глаза. Камера сидит в голове настоящего тела: качку, наклон и приземление она получает от походки, а не от отдельной тряски.
const eyeP = new THREE.Vector3(), eyeV = new THREE.Vector3(), soft = new THREE.Vector3(), quick = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), TURN = new THREE.Quaternion(0, 1, 0, 0);
const neck = new Neck(3.2, 0.72, 62, 0.15, 0.2), neckM = new Neck(1.7, 0.55, 80, 0.16, 0.6);   // человек: короткая тугая шея. Чудовище: тело висит на щупальцах и раскачивается на них
// как далеко от тела может уйти голова, прежде чем упрётся в стену
function clear(x, z, ex, ez, d, y) { if (d < 0.06) return d; for (let s = 0.06; s < d + 0.11; s += 0.03) if (camHit(x + ex / d * s, y, z + ez / d * s)) return Math.max(0, s - 0.14); return d; }
// сколько метров до того, на что смотрят: пол, стена, дверь
// сколько метров до стены по ходу движения; 99 - свободно
function ahead(x, y, z, ux, uz, max) { for (let d = 0.3; d < max; d += 0.14) if (camHit(x + ux * d, y, z + uz * d)) { let a = d - 0.14, b = d; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (camHit(x + ux * m, y, z + uz * m)) b = m; else a = m; } return a; } return 99; }
function sightline(p, yaw, pitch) { const sy = Math.sin(yaw), cy = Math.cos(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), top = pitch < -0.06 ? Math.min(13, (p.y - 0.02) / -sp) : 13; for (let d = 0.6; d < top; d += 0.6) if (camHit(p.x + sy * cp * d, Math.max(0.2, p.y + sp * d), p.z + cy * cp * d)) return d; return top; }
let eyeOf = null, eyeOk = false, turnK = 0; const kickP = new Spring(4.6, 0.42), kickR = new Spring(3.4, 0.5), jolt = (k) => { kickP.v -= 1.1 * k; kickR.v += (Math.random() < 0.5 ? -1 : 1) * 1.5 * k; };
const fr = new THREE.Frustum(), ball = new THREE.Sphere();
const watch = () => { if (spy) return LENS; if (me === S.mon) return S.mon; if (me.state === 'out' && !(me.dead && S.t - me.dead < (me.maul ? 5.6 : 3.4))) { const f = S.g.filter((g) => g.state !== 'out' && g.state !== 'turn'); if (f.length) return f[cam.spec % f.length]; } return me; };
const tall = (v) => (innerWidth >= innerHeight ? v : Math.min(92, 2 * Math.atan(Math.tan(v * PI / 360) * 1.3) * 180 / PI));
function lens(F, dt) { const c = gfx.cam; cam.fov += (tall(F) - cam.fov) * (1 - Math.exp(-dt * 8)); c.fov = cam.fov; c.updateProjectionMatrix(); cam.x = c.position.x; cam.y = c.position.y; cam.z = c.position.z; }
function wallAt(x, y, z, yaw) { const s = Math.sin(yaw), c = Math.cos(yaw); for (let d = 0.35; d < 1; d += 0.13) if (camHit(x + s * d, y, z + c * d)) return cl((1 - d) / 0.55, 0, 1); return 0; }
// Пост охраны. Пока человек у пульта, игрок видит не своими глазами, а объективом. Тело стоит там же, где стояло, и слышит только то, что рядом с ним
let spy = null, tape = null; const LENS = { id: -9, state: 'lens', x: 0, y: 0, z: 0, vx: 0, vz: 0 };
function leave() { if (!spy) return; cam.yaw = spy.yaw; cam.pitch = spy.pitch; spy.C.on = false; spy = null; eyeOf = null; if (gfx) { gfx.fx.lens = null; LGT.uIR.value = 0; } document.body.classList.remove('spy'); $('cctv').hidden = true; }
function desk() {
  const C = wv.live?.cctv, on = !!(C && me && me !== S.mon && me.state === 'free' && me.watch && !S.over); if (!on) return leave();
  if (!spy) { spy = { yaw: cam.yaw, pitch: cam.pitch, C, t: 0, at: 0 }; C.on = true; C.fresh = true; own?.show(false); own?.attach(null); eyeOf = null; document.body.classList.add('spy'); $('cctv').hidden = false; lesson('post'); }
  if (C.fresh) { C.fresh = false; tape ||= new Tape(gfx); tape.cut(); snd.play('click', { v: 0.28, rate: 1.5 }); C.state[C.now].dark = 1; panel(true); }
}
function lensCam() {
  const C = spy.C, c = gfx.cam, k = C.L[C.now], p = C.pan[C.now]; C.aim(C.now, c); cam.who = LENS; cam.eat = false; cam.yaw = k.yaw + p.yaw; cam.pitch = k.pitch + p.pitch; cam.fov = c.fov = tall(74); c.updateProjectionMatrix(); cam.x = LENS.x = c.position.x; cam.y = c.position.y; cam.z = LENS.z = c.position.z; c.updateMatrixWorld();
}
// Снимок одной камеры для стены мониторов. На миг показываются те, кого видит она, а не игрок, и тут же всё возвращается
function film(C, i) {
  const c = C.aim(i), B = C.sight, e0 = C.L[i], back = [], put = (o, v) => { if (o && o.visible !== v) { back.push(() => { o.visible = !v; }); o.visible = v; } }; c.updateMatrixWorld(); B.look(c.position.x, c.position.z, gfx.q.far + 14); const at = { x: c.position.x, z: c.position.z, yaw: e0.yaw + C.pan[i].yaw }, sees = (x, z, r) => hyp(x - at.x, z - at.z) < gfx.q.far + 12 && B.near(x, z, r); let hot = 0;
  cast.forEach((v, j) => { const g = S.g[j]; if (!g || !v) return; const in1 = (g.state === 'free' || g.state === 'held' || g.lie > 0) && !v.fresh && sees(g.x, g.z, g.lie ? 2 : 1.3); put(v.root, in1); if (!in1) return; if (g.state !== 'out' && hyp(g.vx || 0, g.vz || 0) > 0.3) hot = 1; const [d, f] = v.lod, was = f.layers.mask; put(d, false); put(f, true); f.layers.mask = 5; back.push(() => { f.layers.mask = was; }); if (v.own) { put(v.fp, false); for (const h of own?.h || []) put(h.mesh, false); } });
  for (const o of S.mons) { if (o.hid) continue; const v = viewOf(o), in1 = sees(o.x, o.z, 2.8), w = v.root.visible; if (in1 && o.sleep <= 0) hot = 1; if (in1 !== w) { v.show(in1); back.push(() => v.show(w)); } }
  for (const q of wv.live.doors) { const y = q.m.position.y; q.m.position.y = q.d.y; put(q.m, q.d.y < 2.9 && sees(q.d.x, q.d.z, 2.4)); back.push(() => { q.m.position.y = y; }); } lamps.forEach((l) => { const w = l.seen; l.near(sees(l.l.x, l.l.z, 1)); back.push(() => l.near(w)); }); if (nine) put(nine.root, sees(TABLE.x, TABLE.z, 0.8)); for (const o of [wv.snow, wv.dust, gore.lens]) put(o, false); put(wv.live.drapes.m, true);
  const R = wv.live.rigs; R.update(S, at, Math.min(28, gfx.q.far)); C.state[i].hot = hot; C.shoot(i); R.update(S, cam, Math.min(28, gfx.q.far)); for (let k = back.length - 1; k >= 0; k--) back[k]();
}
function camera(dt, a) {
  if (spy) return lensCam();
  const c = gfx.cam, m = S.mon, L = (p, q) => p + (q - p) * a, k = (s) => 1 - Math.exp(-dt * s), t = watch(), n = performance.now() / 1000, isM = t === m; cam.eat = false; cam.who = t; cam.shake *= Math.exp(-dt * 6);
  if (t !== eyeOf) { eyeOf = t; eyeOk = false; if (own) { own.show(false); own.attach(null); } } const q = (cam.shake + (isM ? 0 : fear * 0.01)) * opt.fx;
  // поймали: лицом к раскрытому бутону
  if (!isM && t === me && !me.hang && (me.pods || me.dead) && m.eat > 0 && hyp(m.x - me.x, m.z - me.z) < 3 && me.state !== 'free' && !(me.maul && me.lie > 0.95)) { cam.eat = true; own?.show(false); if (me.dead) { cast[me.id]?.mine(true, own?.kit); cast[me.id]?.update(me, a, dt, c, true, { m }); } const e = 1 - m.eat / K.eat; v3.copy(shade.maw); const dx = me.x - m.x, dz = me.z - m.z, d = hyp(dx, dz) || 1; const w = (1.55 - e * 0.95) * (set.close || 1); c.position.set(v3.x + dx / d * w + (Math.random() - 0.5) * 0.05, v3.y - 0.18 + (Math.random() - 0.5) * 0.05, v3.z + dz / d * w); c.lookAt(v3); c.rotateZ(Math.sin(e * 9) * 0.07); c.fov = 74 + e * 22; c.updateProjectionMatrix(); cam.x = c.position.x; cam.y = c.position.y; cam.z = c.position.z; cam.fov = c.fov; eyeOk = false; gfx.fx.hurt = Math.max(gfx.fx.hurt, 0.55); return; }
  if (!isM && t === me && me.maul && me.lie > 0 && cast[me.id]) return corpseCam(cast[me.id], m, a, dt);
  const x = L(t.px, t.x), z = L(t.pz, t.z);
  if (isM) {   // глазами чудовища
    shade.sight(eyeP, m, a, dt, U.uTime.value, cam); if (!eyeOk) { neckM.reset(); eyeOk = true; } { const sp = hyp(m.vx, m.vz), ux = m.vx / (sp || 1), uz = m.vz / (sp || 1), d = sp > 1.5 ? ahead(x, eyeP.y, z, ux, uz, 0.8 + sp * 0.26) : 99; if (d < 99) { neckM.brake(0, x + ux * (d - 0.3), 0, z + uz * (d - 0.3), ux, 0, uz, 34); cam.wl = 0.6; } else if ((cam.wl = (cam.wl || 0) - dt) <= 0) neckM.brake(0, 0, 0, 0, 0, 0, 0, 0); const sw = Math.sin(cam.yaw), cw = Math.cos(cam.yaw); neckM.step(eyeP, dt, L(m.py, m.y), -cw, sw); } eyeP.copy(neckM.p); c.position.set(eyeP.x + Math.sin(n * 47) * q * 0.05, eyeP.y + Math.sin(n * 53) * q * 0.05, eyeP.z); { const dx = c.position.x - x, dz = c.position.z - z; let q = 1; while (q > 0 && camHit(x + dx * q * 1.4, c.position.y, z + dz * q * 1.4)) q -= 0.25; cam.pull = (cam.pull ?? 1) + (Math.max(0, q) - (cam.pull ?? 1)) * k(q < (cam.pull ?? 1) ? 30 : 6); c.position.x = x + dx * cam.pull; c.position.z = z + dz * cam.pull; shade.eye.p.copy(c.position); } c.quaternion.setFromEuler(new THREE.Euler(cam.pitch, cam.yaw + PI, cam.tilt || 0, 'YXZ'));
    return lens(78 + ((m.lunge > 0 ? 12 : 0) + (m.rush || 0) * 5 + (m.rage > 0 ? 4 : 0) - (m.eat > 0 ? 8 : 0)) * opt.fx, dt);
  }
  const v = cast[t.id]; if (!v) return;
  if (t.state === 'pod') {   // внутри кокона: тесно, видно только то, что в щелях
    own?.show(false); if (t !== me) turnK = v.yaw; const y = L(t.py, t.y), r = Math.sin(n * 0.9) * 0.012; if (!eyeOk) { eyeOk = true; cam.podYaw = cam.yaw; } c.position.set(x + Math.sin(cam.yaw) * 0.09, y + 1.38 + r + Math.sin(n * 47) * q * 0.1, z + Math.cos(cam.yaw) * 0.09); c.quaternion.setFromEuler(new THREE.Euler(cl(cam.pitch, -1, 0.9), cam.yaw + PI, Math.sin(n * 0.6) * 0.03, 'YXZ')); return lens(70, dt);
  }
  if (t.state === 'held' && t.grip) return heldCam(t, v, dt, a, q, n); if (t.hid) return hideCam(t, v, dt, a, q, n, x, z); cam.ey = undefined;
  const mine = t === me && t.state === 'free', lie = t.lie > 0, show = mine ? inspect(dt) : 0; if (own && own.view !== v) own.attach(v); if (own && !own.on) own.show(true);
  if (mine) { const sp = hyp(t.vx, t.vz); let b = 0; if (sp > 1.2 && !(t.roll > 0) && !t.vault && t.ground) { const ux = t.vx / sp, uz = t.vz / sp, d = ahead(x, 1.2 + t.y, z, ux, uz, 0.5 + sp * 0.24); if (d < 99) { if (sp > 3.2) b = Math.min(1, sp / 6); neck.brake(0, x + ux * (d - 0.2), 0, z + uz * (d - 0.2), ux, 0, uz, 34); cam.wl = 0.5; } } cam.wl = (cam.wl || 0) - dt; if (!b && cam.wl <= 0) neck.brake(0, 0, 0, 0, 0, 0, 0, 0); v.brace = (v.brace || 0) + (b - (v.brace || 0)) * k(b ? 24 : 5); } else v.brace = 0;   // стена перед самым лицом: корпус назад, ладони вперёд
  v.update(t, a, dt, c, true, mine ? { face: cam.yaw, pitch: cam.pitch } : { m }); trod(v, t); v.root.updateMatrixWorld(true);
  // глаза там, где их держит скелет; шея (neck.js) гасит то, чего живая шея не пропустила бы
  const R = v.root.position; v.eye(eyeP, 0.135, 0.1 + (mine ? 0.12 * ss(-0.4, -1.1, cam.pitch) : 0)).sub(R);  const rl = t.roll > 0 ? 1 - t.roll / G.rollTime : 0;
  const lay = v.lay || 0; let yaw = cam.yaw, pitch = cam.pitch, tilt = 0; cam.rk = (cam.rk || 0) + ((rl > 0 ? 1 : 0) - (cam.rk || 0)) * k(rl > 0 ? 26 : 11);
  if (!mine || lie) { v3.set(0, 0, 1).applyQuaternion(v.b.head.getWorldQuaternion(qa)); if (!lie) { const ty = Math.atan2(v3.x, v3.z), tp = Math.asin(cl(v3.y, -0.9, 0.9)); if (!eyeOk) { cam.yaw = ty; cam.pitch = tp; } let d = ty - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * k(5); cam.pitch += (tp - cam.pitch) * k(5); yaw = cam.yaw; pitch = cam.pitch; } }
  if (!eyeOk) neck.reset(); eyeOk = true; c.position.copy(R).add(eyeP);
  v.rk = cam.rk; if (cam.rk > 0.01) {   // прыжок рыбкой: голова летит вперёд и вниз, у пола ныряет под себя и вылетает на ноги; полный оборот картинки не нужен, от него мутит
    const w = cam.rk, D = (q) => way(DIVE, rl || 1, q), dx = t.rx ?? Math.sin(cam.yaw), dz = t.rz ?? Math.cos(cam.yaw), al = dx * Math.sin(cam.yaw) + dz * Math.cos(cam.yaw), fw = D(2); c.position.y += (R.y + D(1) - c.position.y) * w; c.position.x += (R.x + dx * fw - c.position.x) * w; c.position.z += (R.z + dz * fw - c.position.z) * w; pitch += D(3) * w * Math.max(0.3, Math.abs(al)); tilt += D(4) * w * (cam.rs || 1); } else cam.rs = Math.sin(cam.yaw) * t.vz - Math.cos(cam.yaw) * t.vx > 0 ? -1 : 1;
  if (mine && v.p.vt > 0.01) { pitch -= 0.24 * v.p.vt; tilt += 0.05 * v.p.vt; }   // глаза провожают руки к краю
  // шаг отдаётся в голову: лёгкий кивок и крен на каждую стопу
  { const g = v.gait.hit, u = v.gait.run; if (g && mine) { kickP.v -= 0.055 + 0.15 * u; kickR.v += (g === 1 ? 1 : -1) * (0.05 + 0.13 * u); } pitch += kickP.to(0, dt); tilt += kickR.to(0, dt); }
  // не заглядывать в стену, когда прижался к ней
  { const dx = c.position.x - x, dz = c.position.z - z, d = hyp(dx, dz); const D = 0.34 + 0.75 * lay; if (d > D) { c.position.x = x + dx / d * D; c.position.z = z + dz / d * D; }
    { const sw = Math.sin(yaw), cw = Math.cos(yaw), b0 = opt.fx < 1 && !lay && !lie && cam.rk < 0.01 ? (neck.my - (c.position.y - R.y)) * (1 - opt.fx) * 0.65 : 0; c.position.y += Math.abs(b0) < 0.08 ? b0 : 0; if (lay > 0.05 || t.down > 0) neck.brake(1, 0, R.y + 0.14, 0, 0, -1, 0, 130); else neck.brake(1, 0, 0, 0, 0, 0, 0, 0); neck.step(c.position, dt, R.y, -cw, sw, Math.max(lay, cam.rk)); neck.gaze(sightline(c.position, yaw, pitch), dt); const g = (1 - lay) * (1 - cam.rk) * (lie ? 0 : 1); pitch += neck.pitch * g; yaw += neck.yaw * g; c.position.copy(neck.p); c.position.x += Math.sin(n * 47) * q * 0.12; c.position.y += Math.sin(n * 53) * q * 0.12; const ex = c.position.x - x, ez = c.position.z - z, de = hyp(ex, ez), room = clear(x, z, ex, ez, de, Math.max(0.3, c.position.y)); if (room < de) { const u = room / de; c.position.x = x + ex * u; c.position.z = z + ez * u; neck.stop(c.position.x, c.position.z, ex / de, ez / de); } } if (lay > 0) for (let q = 1; q > 0 && camHit(c.position.x, Math.max(0.3, c.position.y), c.position.z); q -= 0.25) { c.position.x = x + dx * q * 0.75; c.position.z = z + dz * q * 0.75; } } c.position.y = Math.max(c.position.y, R.y + 0.13);
  tilt += v.b.chest.rotation.z * 0.22 + v.b.hips.rotation.z * 0.2 - v.s.ls.x * 0.05 + Math.sin(n * 37) * q * 0.04; if (!lie && opt.fx < 1 && cam.rk < 0.01) tilt *= opt.fx;
  if (lie) { qa.multiply(TURN); const w = ss(0, 0.45, t.lie); qb.setFromEuler(new THREE.Euler(cam.pitch, cam.yaw + PI, 0, 'YXZ')); c.quaternion.copy(qb.slerp(qa, w)); } else c.quaternion.setFromEuler(new THREE.Euler(pitch, yaw + PI, tilt, 'YXZ')); if (lay > 0.01 && !lie) { v.b.head.getWorldQuaternion(qa).multiply(TURN); const hit = t.flung ? 1 : cl(1.3 - (S.t - (t.downAt ?? 0)) * 1.4, 0, 1); c.quaternion.slerp(qa, lay * (0.42 + 0.4 * hit)); } if (cam.rel > 0.003) { cam.rel *= Math.exp(-dt * 5.5); c.quaternion.slerp(cam.hq, cam.rel); } cam.grip = null;
  lens(74 - fear * 2 * opt.fx, dt); c.updateMatrixWorld();
  if (own) { v.fp.visible = own.h[0].mesh.visible = own.h[1].mesh.visible = true; const wall = lie ? 0 : wallAt(x, c.position.y - 0.25, z, yaw); own.update(t, dt, c, yaw, pitch, wall, U.uTime.value, cam.torch ?? 1, mine ? show : 0); }
}

// Доля кувырка, высота глаз, вынос вперёд, наклон взгляда, крен
const DIVE = [[0, 1.6, 0, 0, 0], [0.1, 1.42, 0.1, -0.12, 0], [0.22, 1.2, 0.3, -0.2, 0.03], [0.4, 0.92, 0.34, -0.42, 0.08], [0.52, 0.58, 0.22, -0.95, 0.3], [0.64, 0.42, 0.05, -1.2, 0.75], [0.78, 0.48, -0.02, -0.75, 0.55], [0.9, 0.72, 0.04, -0.28, 0.2], [1, 1.04, 0.12, -0.04, 0]];
// Вас убили: взгляд отходит от тела на полу, и видно, чего у него больше нет
function corpseCam(v, m, a, dt) {
  const c = gfx.cam, t = me.lie; own?.show(false); own?.attach(null); v.update(me, a, dt, c, true, { m }); v.root.updateMatrixWorld(true); woundAt(v, me.maul, v3); v4.setFromMatrixPosition(v.b.hips.matrixWorld);
  if (cam.dead !== me) { cam.dead = me; let bs = -1; const a0 = Math.atan2(m.x - me.x, m.z - me.z) + PI; for (let i = 0; i < 12; i++) { const an = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.52; let d = 0; while (d < 2.6 && !camHit(v3.x + Math.sin(an) * (d + 0.3), 0.8, v3.z + Math.cos(an) * (d + 0.3))) d += 0.2; const w = d - Math.ceil(i / 2) * 0.12; if (w > bs) { bs = w; cam.da = an; cam.dd = Math.max(0.7, d); } } }
  const D = Math.min(cam.dd, 1.35 + t * 0.2), an = cam.da + (t - 1) * 0.05; v3.lerp(v4, 0.25); v3.y = Math.max(0.12, v3.y * 0.6); c.position.set(v3.x + Math.sin(an) * D, me.y + 0.5 + Math.min(1.1, t * 0.2), v3.z + Math.cos(an) * D); c.lookAt(v3); eyeOk = false; cam.rel = 0; lens(58, dt); c.updateMatrixWorld();
}
// Глаза того, кого держат: голова едет вместе с телом, кренится, переворачивается, а взгляд можно отвести, насколько гнётся шея
const LK = new THREE.Matrix4(), e1 = new THREE.Euler(); cam.hq = new THREE.Quaternion(); cam.rel = 0;
function heldCam(t, v, dt, a, q, n) {
  const c = gfx.cam, h = t.grip, k = (s) => 1 - Math.exp(-dt * s), mine = t === me; if (own.view !== v) own.attach(v); if (!own.on) own.show(true); v.own = true; v.update(t, a, dt, c, true, {}); v.root.updateMatrixWorld(true); const H = v.hang; v.eye(eyeP, 0.135, 0.1).sub(H.c);
  if (cam.grip !== h) { cam.grip = h; cam.hq.copy(c.quaternion); soft.copy(eyeOk ? c.position : v3.copy(eyeP).add(H.c)).sub(H.c); cam.oy = cam.op = 0; cam.ly = cam.yaw; cam.lp = cam.pitch; cam.gt = 0; } cam.gt += dt; soft.lerp(eyeP, k(h.ph === 'pull' ? 24 : 6 + 12 * ss(0, 0.5, cam.gt))); const away = soft.distanceTo(eyeP) > 0.15;
  // взгляд относительно тела: палец ведёт голову, а она сама возвращается к тому, что страшнее всего
  let dy = cam.yaw - cam.ly; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cam.oy = cl(cam.oy + dy, -1.25, 1.25); cam.op = cl(cam.op + cam.pitch - cam.lp, -0.85, 0.85); if (performance.now() - inp.lookT > 900) { cam.oy -= cam.oy * k(1.3); cam.op -= cam.op * k(1.3); }
  const G0 = gaze(h, H), b = h.bite || 0, sh = q + (h.ph === 'shake' ? 0.5 : 0); qa.copy(H.q).multiply(qb.setFromEuler(e1.set(G0[0] - cam.op, G0[1] + cam.oy, 0, 'YXZ'))).multiply(TURN);
  c.position.copy(H.c).add(soft); c.position.x += Math.sin(n * 47) * sh * 0.05; c.position.y += Math.sin(n * 53) * sh * 0.05;
  if (b > 0 && h.k !== 'back' && !(H.flip < 0 && h.k === 'leg')) { v4.set(0, 1, 0).applyQuaternion(H.q); LK.lookAt(c.position, viewOf(S.mons.find((o) => o.id === h.m) || S.mon).maw, v4); qa.slerp(qb.setFromRotationMatrix(LK), 0.75 * ss(0, 0.5, b) * ss(0.2, 0.5, c.position.distanceTo(viewOf(S.mons.find((o) => o.id === h.m) || S.mon).maw))); }
  cam.hq.slerp(qa, k(5 + 11 * ss(0, 0.6, cam.gt))); c.quaternion.copy(cam.hq); c.updateMatrixWorld(); cam.rel = 1; eyeOk = false;
  v3.set(0, 0, -1).applyQuaternion(cam.hq); cam.ly = cam.yaw = Math.atan2(v3.x, v3.z); cam.lp = cam.pitch = Math.asin(cl(v3.y, -0.95, 0.95)); lens(76 + 10 * b, dt); c.updateMatrixWorld();
  v.fp.visible = own.h[0].mesh.visible = own.h[1].mesh.visible = true; own.update(t, dt, c, cam.yaw, cam.pitch, 0, U.uTime.value, cam.torch ?? 1, 0); void mine;
  if (away) { v.fp.visible = own.h[0].mesh.visible = own.h[1].mesh.visible = false; for (const o of v.cap || []) o.visible = false; }   // пока взгляд догоняет голову, своё тело не рисуется: изнутри плеча видна изнанка
}
// Глаза того, кто спрятался. cr - что тело добавляет голове: крен и толчки, когда он ползёт
const CR0 = { roll: 0, y: 0, pitch: 0 }, CLIMB = { roll: 0, y: 0, pitch: 0 };
function hideCam(t, v, dt, a, q, n, x, z) {
  const c = gfx.cam, h = t.hid, k = (s) => 1 - Math.exp(-dt * s), climb = h.k === 'crate' && h.ph !== 'on'; if (own.view !== v) own.attach(v); if (!own.on) own.show(true); if (cam.ey === undefined) cam.ey = eyeOk ? c.position.y : h.eye; cam.ey += (h.eye - cam.ey) * k(h.ph === 'on' ? 9 : 22); eyeOk = true; cam.grip = null; if (climb && h.t / h.T < 0.4) { const y = Math.atan2(h.n[0], h.n[1]) + (h.ph === 'in' ? PI : 0) - cam.yaw; cam.yaw += Math.atan2(Math.sin(y), Math.cos(y)) * k(8); }   // к крышке поворачиваются лицом
  if (h.k === 'lock' && h.ph !== 'on') { const s = h.t / h.T, A = Math.atan2(h.n[0], h.n[1]), out = h.ph === 'out', y = A + (out ? 0 : PI * (1 - way(LOCK.in, s, 4))) - cam.yaw; if (!out || s < 0.35) cam.yaw += Math.atan2(Math.sin(y), Math.cos(y)) * k(out ? 7 : 6 + 12 * ss(0.4, 0.6, s)); }   // в шкаф входят лицом и разворачиваются к двери
  const prone = UNDER(h.k) || h.k === 'boat', on = h.ph === 'on' ? 1 : 0, w = cl((1.6 - cam.ey) / 0.9, 0, 1);
  cam.pitch = cl(cam.pitch, -1.32 + 0.5 * w, 1.15 - (prone ? 0.75 : 0.45) * w); const br = Math.sin(n * (2.4 + h.fear * 1.6)) * (h.hush ? 0.001 : 0.006 + 0.006 * h.fear) + (h.gasp > 0 ? Math.sin(n * 9) * 0.012 * h.gasp / 3 : 0), dip = on || climb ? 0 : Math.sin(cl(h.t / h.T, 0, 1) * PI);
  const fw = h.k === 'hay' ? 0.5 * h.peek : h.k === 'crate' ? 0.06 * h.peek : h.k === 'lock' ? 0.1 * h.peek : 0, cr = climb ? crateHead(h, cam.pitch, CLIMB) : v.st?.h === h ? v.st.cam : CR0; c.position.set(x + Math.sin(n * 47) * q * 0.04 + Math.sin(h.k === 'hay' ? h.out : cam.yaw) * fw, cam.ey + br + cr.y, z + Math.cos(h.k === 'hay' ? h.out : cam.yaw) * fw); soft.copy(c.position).sub(v3.set(x, 0, z)); quick.copy(soft); c.quaternion.setFromEuler(e1.set(cam.pitch - dip * 0.3 + br * 0.5 + cr.pitch, cam.yaw + PI, (prone ? 0.07 : 0.02) * w + dip * 0.12 + Math.sin(n * 0.7) * 0.012 + cr.roll, 'YXZ')); lens(74 - 6 * w, dt); c.updateMatrixWorld();
  stow(v, t, a, dt, cam.yaw, c.position.x, c.position.y - br, c.position.z, cam.pitch + (climb ? cr.pitch : 0)); v.root.updateMatrixWorld(true); v.fp.visible = own.h[0].mesh.visible = own.h[1].mesh.visible = true; own.update(t, dt, c, cam.yaw, cam.pitch, 0, U.uTime.value, cam.torch ?? 1, 0);
}

// Чужой человек в укрытии: то же тело, что видит он сам, только со стороны. За закрытой крышкой его не видно, там он и не рисуется
function hidden(v, g, a, dt, show) {
  const h = g.hid; if (HIDES[h.k].lid && h.ph === 'on' && h.peek < 0.02 && h.k !== 'hay') show = false; v.root.visible = show; if (!show) { v.fresh = true; v.eh = null; return; } v.ey = v.eh === h ? v.ey + (h.eye - v.ey) * (1 - Math.exp(-dt * (h.ph === 'on' ? 9 : 22))) : h.eye; v.eh = h;
  stow(v, g, a, dt, g.in.look ?? g.yaw, g.px + (g.x - g.px) * a, v.ey, g.pz + (g.z - g.pz) * a, h.k === 'crate' && h.ph !== 'on' ? crateHead(h, 0, CLIMB).pitch : g.in.lookP || 0, true); v.shown(gfx.cam);
}
// рядом с чудовищем фонарик изредка гаснет на секунду; рука сама бьёт по нему ладонью, и он оживает
const dim = { t: 0, cd: 12 };
function failing(dt, lead) {
  dim.cd -= dt; if (!lead || lead !== me) { dim.t = 0; return 1; } if (dim.t <= 0 && dim.cd < 0 && near > 0.35 && !lead.sprinting && lead.roll <= 0 && Math.random() < dt * 0.4) { dim.t = 1.5; dim.cd = 24 + Math.random() * 22; } if (dim.t <= 0) return 1;
  dim.t -= dt; const M = own.m; if (M.kick > 0.9 && !dim.hit) snd.tap?.(); dim.hit = M.kick > 0.9; if (M.tap > 0.72) dim.t = 0; return M.kick > 0.35 ? 1.05 : 0.07 + 0.12 * (Math.sin(dim.t * 61) > 0.72 ? 1 : 0);
}

// меню: выбранное чудовище стоит на сцене и время от времени чует добычу
function drawMenu(dt) {
  const t = (U.uTime.value += dt), c = gfx.cam, w = innerWidth, h = innerHeight, port = w < h || w < 760; demoT += dt; U.uDawn.value = 0; things.root.visible = false; nook.hide();
  const yaw = 0.3 + Math.sin(demoT * 0.17) * 0.32, D = port ? 6.6 : 6.3, tx = stage.c.x - 0.05, tz = stage.c.z; c.position.set(tx + Math.sin(yaw) * D, 1.5, tz + Math.cos(yaw) * D); c.lookAt(tx, 1.45, tz); c.fov = port ? 58 : 44; c.setViewOffset(w, h, port ? 0 : w * 0.21, h * (port ? 0.24 : 0.07), w, h); c.updateMatrixWorld();
  views.forEach((v, i) => { if (i) v.root.visible = false; }); for (const p of pods) p.g.visible = false; lamps.forEach((l, i) => { l.update(S.lamps[i], dt, t); l.near(!S.big || hyp(l.l.x - tx, l.l.z - tz) < 45); lf.levels[i] = l.level(); }); for (const f of fires) f.near(false); shade.show(true);
  stage.draw(dt, t, stage.lt % 10 < 3 ? 'calm' : 'hunt', shade, views[0], set, 0.12); P.update(dt); Object.assign(gfx.fx, { vig: M.clean ? 0.4 : 0.16, exp: (M.clean ? 1.1 : M.ward ? 2.5 : 1.7) * opt.lum, sat: 0.95, fade: Math.min(1, gfx.fx.fade + dt * 1.4) }); gfx.resize(w, h, devicePixelRatio || 1); gfx.render();
}

function draw(dt, a) {
  if (mode === 'menu') return drawMenu(dt);
  const t = (U.uTime.value += dt), m = S.mon, f = gfx.fx, k = (s) => 1 - Math.exp(-dt * s), c = gfx.cam;
  const dw = S.big ? (S.dawn < 0.8 ? 0 : 0.4 + 3 * (S.dawn - 0.8)) : S.dawn; U.uDawn.value = dw; const play = mode === 'play', isM = me === m, many = S.mons.length > 1;
  const vis = (x, z, d = Math.min(46, gfx.q.far + 14), r = 1.3) => hyp(x - cam.x, z - cam.z) < d && (!gfx.sight || gfx.sight.near(x, z, r));   // за стеной никого не рисуем
  if (play) desk(); const C = play ? wv.live?.cctv : null, through = (x, z) => !gfx.sight || gfx.sight.near(x, z, 0.6);
  // кого тень видит, слышит или чует
  roles(play ? watch() : null); shade = viewOf(m); S.g.forEach((g, i) => { if (S.big && !cast[i]) return; const o = many ? closest(S, g) : m, turn = g.state === 'turn'; g.foe = o; g.lie = S.kill && g.dead && !g.risen ? S.t - g.dead + 0.001 : 0; g.fit = turn ? ss(0.7, 1.9, g.lie) * ss(0, 0.25, g.turnT) : 0; if (cast[i]) cast[i].gone.value = turn ? 1 - ss(0, 1.5, g.turnT) : 0; const md = hyp(g.x - o.x, g.z - o.z); g.fear = g.state === 'held' ? 1 : g.state !== 'free' ? 0 : md < 11 && o.sleep <= 0 ? 1 - md / 11 : g.bot && S.bite && g.brain.know ? cl(1.1 - hyp(g.brain.know.x - g.x, g.brain.know.z - g.z) / 14, 0, 0.8) : 0; if (o.hid) { const q = g.brain.obj; g.foe = q?.look && g.brain.gaze !== undefined ? { x: q.x, z: q.z, sleep: 0, chasing: false, low: true } : o; } if (g.start) g.fear = Math.max(g.fear, 1 - (S.t - g.start) / 1.6); });
  lidStep(S.kill ? S.g : [], cam.who, cam.yaw, dt); camera(dt, a); c.updateMatrixWorld(); gfx.sight?.look(c.position.x, c.position.z, gfx.q.far + 14); fr.setFromProjectionMatrix(m4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const tv = !!C?.lively(cam, through); nook.update(cam.who?.hid, dt, t);
  cast.forEach((v, i) => { const g = S.g[i]; if (!g || !v) return; let show = (g.state === 'free' || g.state === 'held' || g.lie > 0) && vis(g.x, g.z, undefined, g.lie ? 2 : 1.3); v.off = !fr.intersectsSphere(ball.set(v3.set(g.x, g.y + (g.lie ? 0.3 : 1), g.z), g.lie ? 2 : 1.35)); if (g !== cam.who || cam.eat && !g.dead) {
      // стена мониторов в кадре: люди за стенами тоже должны шагать, иначе на экранах они бы скользили. Им хватает каждого второго кадра
      const far = tv && !show && (g.state === 'free' || g.state === 'held' || g.lie > 0); if (far && (gfx.frame + i) & 1) v.root.visible = false; else { const d = far ? dt * 2 : dt; if (g.hid && g.state === 'free' && g !== cam.who) hidden(v, g, a, d, show || far); else { v.update(g, a, d, c, (show || far) && g !== cam.who, { m: g.foe }); trod(v, g); } if (far) v.root.visible = false; } } else if (g.state === 'pod') v.root.visible = false; if (S.big) return; pods[i].update(g, dt, t); pods[i].inside(g === cam.who); if (cam.eat && g === me) pods[i].g.visible = false; });
  // подробной сеткой рисуются только двое ближайших в кадре: в толпе у стола их было девять, и кадр тяжелел втрое
  { let a = 99, b = 99; cast.forEach((v, i) => { if (!v || v.off || !v.root.visible || S.g[i] === cam.who) return; const d = c.position.distanceTo(v.root.position); if (d < a) { b = a; a = d; } else if (d < b) b = d; }); NEAR.m = Math.min(gfx.q.near, b + 0.01); }
  // чудовища: из стаи рисуются и двигают суставами только те, кто в кадре и не съеден туманом
  wv.live?.update(S, cam, playing || mode !== 'play' ? dt : 0, t, a); wv.live?.boxes?.update(S, playing || mode !== 'play' ? dt : 0, (x, y, z, n) => { if (hyp(x - cam.x, z - cam.z) < 24) { FX.sparks(P, x, y, z, n); snd.play('zap', { x, y, z, v: n > 12 ? 0.9 : 0.5, reach: 20 }); } }); 
  const cut = many ? S.mons.map((o) => hyp(o.x - cam.x, o.z - cam.z)).sort((p, q) => p - q)[Math.min(2, S.mons.length - 1)] : 99;
  gfx.veil.length = 0;
  for (const o of S.mons) {
    if (o.hid) { if (!S.big) viewOf(o).show(false); continue; } if (S.big && !bodies.has(o)) continue; const v = viewOf(o), d = hyp(o.x - cam.x, o.z - cam.z), on = d < Math.min(60, gfx.q.far + 14) && (o === me || !gfx.sight || gfx.sight.near(o.x, o.z, 2.8)) && (!many || o === me || d < 5 || (d < gfx.q.far + 3 && fr.intersectsSphere(ball.set(v3.set(o.x, o.y + 1.4, o.z), 2.6)))); if (many && !on) { v.show(false); continue; }
    let prey = null, pd = 12; for (const g of S.g) if (g.state !== 'out') { const d = hyp(g.x - o.x, g.z - o.z); if (d < pd && (g.state === 'free' ? o.chasing || d < 4 : o.eat > 0)) { pd = d; prey = g; } } if (o.grab) prey = S.g[o.grab.g]; v.update(o, a, dt, t, prey); v.show(on); v.near?.(d); v.cast(d <= cut); if (M.clean) { if (!on && d < 24 && o.sleep <= 0) gfx.veil.push([v, on]); }
  } const sv = !m.hid && vis(m.x, m.z, 60, 2.8);
  lf.levels[stage.slot] = 0; lamps.forEach((l, i) => { l.update(S.lamps[i], dt, t); const dc = hyp(l.l.x - cam.x, l.l.z - cam.z); l.near(l.seen = dc < gfx.q.far + 14 && (!gfx.sight || gfx.sight.near(l.l.x, l.l.z, 1))); if (S.big && dc > 55) { lf.levels[i] = S.lamps[i].lit ? 1 : 0; return; } let v = l.level(), d = 99; for (const o of S.mons) if (o.sleep <= 0) d = Math.min(d, hyp(l.l.x - o.x, l.l.z - o.z)); if (d < 10) v *= 1 - (1 - d / 10) * 0.55 * (0.5 + 0.5 * Math.sin(t * 31) * Math.sin(t * 17.3)); lf.levels[i] = v * dread.dim; }); fires.forEach((o, i) => { const l = S.camps[i].lit, d = hyp(o.c.x - cam.x, o.c.z - cam.z); o.update(l, dt, t); o.near(d < gfx.q.far + 14); lf.levels[lamps.length + i] = d < 55 ? o.level() : l ? 0.86 : 0; if (l && d < 24 && Math.random() < dt * 7) FX.ember(P, o.c.x, 0.7, o.c.z); }); gridlight(dt, m); if ((gfx.frame & 1) === 0) lf.update();

  // --- мелочи ---
  if (nine) nine.root.visible = !!M.ward && vis(TABLE.x, TABLE.z, 24, 0.8);
  let n; things.root.visible = true; things.update(S, cam, dt, me?.torch?.on ? own.beam : null, Math.min(26, gfx.q.far));
  n = 0; for (const s of S.salt) if (n < 10) { const r = s.r * Math.min(1, s.t * 1.2); m4.makeScale(r, 1, r).setPosition(s.x, s.y + 0.03, s.z); saltM.setMatrixAt(n++, m4); } saltM.count = n; saltM.instanceMatrix.needsUpdate = true;
  // тело без части себя: кровь толчками, пока сердце ещё бьётся, и лужа под раной. С живого раненого капает
  for (const g of S.g) {
    if (S.kill?.plague) break; if (playing && g.hurt && !g.lie && g.state === 'free' && !g.hid && vis(g.x, g.z, 18)) { g.bl = (g.bl || 0) + dt * 7; while (g.bl > 1) { g.bl--; FX.drip(P, g.x, g.y + 1.05, g.z, g.y); } }
    if (!g.lie || !S.kill) continue; const v = cast[g.id]; if (!v) continue; const seen = v.root.visible;
    if (g.maul && playing && g.lie < 6.5 && seen && vis(g.x, g.z, 22)) { v.pu = (v.pu ?? 1) + dt * (2.7 - g.lie * 0.3); if (v.pu > 1) { v.pu -= 1; woundAt(v, g.maul, v3); FX.gush(P, v3.x, v3.y, v3.z, 1 - g.lie / 7, g.fall + (g.maul.seed - 0.5) * 2 + Math.sin(g.lie * 5) * 0.4, g.y); } }
    if (g.lie > 0.7 && !gore.has(g.id)) { v.root.updateMatrixWorld(true); if (g.maul) woundAt(v, g.maul, v3); else v3.setFromMatrixPosition(v.b.hips.matrixWorld); if (hyp(v3.x - g.x, v3.z - g.z) > 2.5) v3.set(g.x, 0, g.z); if (g.maul) gore.lean(v3.x, v3.y, v3.z); gore.pool(g.id, v3.x, g.y, v3.z, g.maul ? 2.1 : 1.1, 5); if (g.maul) gore.pool('b' + g.id, (v3.x + g.x) / 2, g.y, (v3.z + g.z) / 2, 1.35, 11); }
  }
  for (const o of [shade, ...kit.pack]) { if (o.gore) o.gore.value += (Math.min(1, (o.fed || 0) * 0.42) - o.gore.value) * k(2.5); if (o.drool > 0 && playing) { o.drool -= dt; o.dr = (o.dr || 0) + dt * o.drool * 1.6; while (o.dr > 1) { o.dr--; if (o.root.visible && !o.own) FX.drip(P, o.maw.x, o.maw.y - 0.05, o.maw.z, S.mon.y); } } }
  gore.update(playing ? dt : 0, S, isM, gfx.fx.exp, gfx.cam.aspect); if (spy) gore.lens.visible = false; scraps.update(playing ? dt : 0, gfx.cam, 30);
  S.valves.forEach((v, i) => { wheels[i].rotateZ(v.prog > 0 || v.steam > 8.4 ? dt * 7 : 0); if (v.steam > 0 && vis(v.x, v.z, 40) && playing) { v.puff = (v.puff || 0) + dt * 26; while (v.puff > 1) { v.puff--; FX.steam(P, v.box); } } }); P.update(playing ? dt : 0);
  // пар изо рта: холод видно
  if (playing) S.g.forEach((g, i) => { if (g.state !== 'free' || g.roll > 0 || !vis(g.x, g.z, 15) || heated(g.x, g.z)) return; const v = cast[i]; if (!v) return; const sp = hyp(g.vx, g.vz); v.br = (v.br ?? i * 0.4) + dt * (0.36 + sp * 0.05 + (g.fear || 0) * 0.4 + (g.hurt ? 0.4 : 0)); if (v.br > 1) { v.br -= 1; const h = v.root.position, y = v.yaw; const mine = g === cam.who, d = mine ? 0.42 : 0.2, y2 = mine ? cam.yaw : y; FX.breath(P, h.x + Math.sin(y2) * d, mine ? cam.y - 0.13 : h.y + (g.sneak ? 1.12 : 1.6), h.z + Math.cos(y2) * d, mine ? 2 : 3, Math.sin(y2), Math.cos(y2)); } });
  for (const g of S.g) if (g.state === 'free' && g.water && Math.random() < dt * 5 && hyp(g.vx, g.vz) > 1) ripple(g.x, g.z, 0.35);

  // --- свет ---
  const focus = play ? (spy || me.state === 'out' ? { x: cam.x, z: cam.z, y: 0 } : me) : { x: m.x, z: m.z, y: 0 }, sx = focus.x + Math.sin(cam.yaw) * 8 * play, sz = focus.z + Math.cos(cam.yaw) * 8 * play; gfx.focus.set(sx, focus.y || 0, sz); gfx.moon.position.copy(MOON_DIR);
  const dn = cl((dw - 0.45) / 0.55, 0, 1), dk = dn * dn, op = S.big ? cl(M.depth(c.position.x, c.position.z) / 10, 0, 1) * (1 - dk) : 0, nt = 1 - op * 0.52, hz = 1 - op * 0.74; gfx.moon.color.setRGB(0.62 + dk * 0.6, 0.76 - dk * 0.1, 1 - dk * 0.52); gfx.moon.intensity = (1.35 + dk * 3.2) * nt; gfx.hemi.intensity = (0.74 + dk * 1.4) * nt; gfx.hemi.color.setRGB(0.3 + dk * 0.5, 0.42 + dk * 0.1, 0.62 - dk * 0.1); U.uSky.value.setRGB(0.05 + dk * 0.2, 0.075 + dk * 0.1, 0.115).multiplyScalar(nt);
  const vu = gfx.mFog.uniforms; vu.uFog.value.setRGB(0.0075 + dk * 0.11, 0.011 + dk * 0.06, 0.0165 + dk * 0.045).multiplyScalar(hz); vu.uSun.value.setRGB(0.075 + dk * 0.75, 0.112 + dk * 0.36, 0.175 + dk * 0.03).multiplyScalar(hz); vu.uDens.value = M.clean ? 0.03 : 0.085 - dk * 0.02; gfx.scene.environmentIntensity = (0.9 + dk * 1.5) * nt * (M.clean ? 0.4 : 1); if (M.clean) gfx.hemi.intensity *= 0.3;   // под открытым небом глазу темнее: иначе снег и туман белят всю ночь
 
  // фонарик в левой руке: луч выходит из него и чуть отстаёт от взгляда
  const w = cam.who, lead = play && w !== m && (w.state === 'free' || w.state === 'held') && own?.on && cast[w.id] ? w : null; const lit = !!lead?.torch?.on, lone = play && !lit && things.away < 26 && things.shine(own.beam.p, own.beam.d); let fl = 0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 7.3) - fear * 0.3 * (Math.sin(t * 41) > 0.55 ? 1 : 0); fl *= failing(dt, lit ? lead : null); cam.torch = fl;
  gfx.own = lead ? cast[lead.id].root : null; if (lead) { const v = cast[lead.id].root.position, s = Math.sin(cam.yaw), q = Math.cos(cam.yaw), B = own.beam; gfx.hero.position.set(v.x - s * 0.1 + q * 0.75, v.y + 1.95 - (lead.sneak ? 0.35 : 0), v.z - q * 0.1 - s * 0.75); gfx.hero.intensity = lit ? 1.9 : 0.6 + adapt * 1.5; gfx.torch.position.copy(B.p); gfx.torch.target.position.copy(B.p).addScaledVector(B.d, 9); gfx.torch.target.updateMatrixWorld(); let nr = 9; for (const g of S.g) if (g !== lead && (g.state === 'free' || g.lie)) { const dx = g.x - cam.x, dz = g.z - cam.z, d = hyp(dx, dz); if (d < nr && (dx * s + dz * q) / (d || 1) > 0.86) nr = d; } glare += (Math.min(cl((Math.max(0, nr - 0.4) / 5.6) ** 1.4, 0.1, 1), cl((Math.max(0, eyeD) / 5.4) ** 1.2, 0.16, 1)) - glare) * k(9); if (!(glare >= 0.1)) glare = 1;   // вплотную к человеку, стене или полу луч не выжигает их добела: глаз привыкает
    gfx.torch.intensity = (lead.sneak ? 34 : 105) * fl * glare * (lead.roll > 0 ? 0.4 : 1) * (1 - op * 0.3) * (lit ? 1 : 0) * (M.clean ? 0.4 : 1); }
  else { gfx.torch.intensity = 0; gfx.hero.intensity = 0; }
  // брошенный фонарик светит оттуда, где лежит
  if (lone) { const B = own.beam; gfx.own = null; gfx.torch.position.copy(B.p); gfx.torch.target.position.copy(B.p).addScaledVector(B.d, 9); gfx.torch.target.updateMatrixWorld(); gfx.torch.intensity = 92 * fl * cl((26 - things.away) / 5, 0, 1) * (1 - op * 0.3); }
  // чудовище видит в темноте: холодный отсвет из-за спины. Источник тот же, что подсвечивает человека, так что кадр не дорожает
  const eyes = play && w === m && me === m && !m.hid; gfx.hero.distance = eyes ? 30 : 8; gfx.hero.color.set(eyes || (lead && !lit && !lead.bot) ? (M.clean ? 0xb9cbe6 : 0x9db8e6) : 0xffe2c4); if (M.clean && !eyes) gfx.hero.intensity *= 0.6;
  if (eyes) { gfx.hero.position.set(cam.x - Math.sin(cam.yaw) * 3.2, cam.y + 1.8, cam.z - Math.cos(cam.yaw) * 3.2); gfx.hero.intensity = M.clean ? 14 + 26 * cl(1 - lum / 1.2, 0, 1) : 130; }
  if (spy) {   // у камеры свой свет: в темноте рядом с объективом включается прожектор, невидимый глазу. Фонарик в руке человека у пульта горит, где горел
    const q = spy.C.meter(spy.C.now, dt), h = gfx.hero; h.position.copy(c.position); h.distance = 30; h.color.set(0xdfe9ff); h.intensity = q.night ? NIGHT : 0; LGT.uIR.value = q.night; if (me.torch?.on) { const B = own.beam; gfx.torch.position.copy(B.p); gfx.torch.target.position.copy(B.p).addScaledVector(B.d, 9); gfx.torch.target.updateMatrixWorld(); gfx.torch.intensity = 92; } }
  if (lit || lone) { const B = own.beam; let d = 0.6; while (d < 11 && (lone || B.p.y + B.d.y * d > 0.1) && !M.solidAt(B.p.x + B.d.x * d, Math.max(0.12, B.p.y + B.d.y * d), B.p.z + B.d.z * d)) d += 0.3; let g = 0.5; while (g < d) { const i = ((B.p.z + B.d.z * g) | 0) * M.W + ((B.p.x + B.d.x * g) | 0); if (M.type[i] === 2 || M.type[i] === T.LOCK || M.gate?.[i] && M.gate[i].y < 1.2) break; g += 0.3; } eyeD += (g - eyeD) * k(9); hitD += (d - hitD) * k(14); const e = Math.max(0.3, hitD - 0.45); lf.hit = d < 11 ? { x: B.p.x + B.d.x * e, z: B.p.z + B.d.z * e, k: gfx.torch.intensity * 0.02 / (1 + e * e * 0.045) } : null; } else lf.hit = null;
  gfx.maw.position.copy(shade.glim || shade.maw); gfx.maw.intensity = sv ? shade.glow() * set.maw * (shade.own ? 2.2 : cam.grip ? 1.9 : 6) : 0;
  let nl = null, nd = 1e9; lamps.forEach((l, i) => { const d = hyp(l.l.x - cam.x, l.l.z - cam.z); if (lf.levels[i] > 0.05 && d < nd) { nd = d; nl = i; } }); if (nl !== null) { gfx.near.position.set(lamps[nl].l.x, lamps[nl].l.y + 2.33, lamps[nl].l.z); gfx.near.color.set(M.clean ? 0xe8f2ff : 0xffb45e); gfx.near.intensity = lf.levels[nl] * 13 * cl((26 - nd) / 6, 0, 1); } else gfx.near.intensity = 0; for (const [i, o] of fires.entries()) { const d = hyp(o.c.x - cam.x, o.c.z - cam.z); if (o.level() > 0.05 && d < nd && d < 26) { nd = d; gfx.near.position.set(o.c.x, 1.25, o.c.z); gfx.near.intensity = o.level() * 7 * cl((26 - d) / 6, 0, 1); } }
  // трава расступается
  const all = [...S.mons.filter((o) => !o.hid).map((o) => ({ x: o.x, y: o.y, z: o.z, r: 2.1, h: 1.15 })), ...S.g.filter((g) => g.state === 'free' && !g.hid || g.lie).map((g) => ({ x: g.x, y: g.y, z: g.z, r: 0.95, h: g.lie || g.down > 0 ? 0.3 : g.roll > 0 || g.sneak ? 1.1 : 1.72 }))].sort((p, q) => hyp(p.x - cam.x, p.z - cam.z) - hyp(q.x - cam.x, q.z - cam.z)); for (let i = 0; i < 5; i++) { const o = all[i]; if (o) U.uPush.value[i].set(o.x, o.y, o.z, o.r); else U.uPush.value[i].set(0, -99, 0, 1); } if (dread.reed) U.uPush.value[4].set(dread.reed.x, 0, dread.reed.z, 0.9);
  wv.live?.feet?.set(all.filter((o) => hyp(o.x - cam.x, o.z - cam.z) < 26)); for (let i = 0; i < 5; i++) { const o = all[i], b = LGT.uBl.value[i]; if (o) b.set(o.x, o.y + (o.r > 2 ? 0.75 : 0.4), o.z, o.r > 2 ? 0.75 : 0.2); else b.set(0, -99, 0, 0);}
  // кто может отразиться в полу: только чужие, впереди и недалеко
  { let n = 0; const A = LGT.uMr.value, sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw); if (M.clean) for (const o of all) { const dx = o.x - c.position.x, dz = o.z - c.position.z, f = spy ? 1 : dx * sx + dz * sz; if (n > 3 || o.x === cam.x && o.z === cam.z || hyp(dx, dz) > 15 || f < 0.25) continue; A[n++].set(o.x, o.z, o.y + o.h, o.r > 2 ? -o.y - 0.001 : o.y + 0.001); } for (; n < 4; n++) A[n].z = 0; }
  for (const p of [wv.snow, wv.dust]) { p.material.uniforms.uC.value.copy(c.position); p.material.uniforms.uPx.value = gfx.size[1]; }

  // --- зараза: чем ближе конец, тем чаще удары в висках и темнее по краям ---
  { const g = play && me !== m && me.bit ? me : null, q = !g ? 0 : g.state === 'turn' ? 1 : 1 - g.bit / g.bit0; sick += ((q > 0 ? 0.12 + 0.88 * q * q : 0) - sick) * k(2); if (sick > 0.02) { const p = t * (4.6 + sick * 5), beat = Math.sin(p) ** 16 + 0.6 * Math.sin(p - 0.75) ** 16; f.hurt = Math.max(f.hurt, sick * (0.16 + 0.42 * beat)); if (sick > 0.45) cam.shake = Math.max(cam.shake, (sick - 0.45) * 0.09 * (0.4 + beat)); if (playing && g?.state === 'free' && (cam.pulse = (cam.pulse || 0) - dt) <= 0) { cam.pulse = 1.05 - sick * 0.55; snd.play('heart', { v: 0.25 + sick * 0.75 }); if (sick > 0.5 && Math.random() < 0.3) snd.play('exh', { v: 0.3, rate: 0.7 }); } } }
  // --- мороз: белая стена идёт от краёв усадьбы, внутри неё на глаза нарастает иней ---
  if (S.big) { U.uFrost.value = S.frost; const c0 = me === m ? 0 : me.cold || 0; f.cold += (c0 - f.cold) * k(4); if (c0 > 0.15) cam.shake = Math.max(cam.shake, c0 * 0.012); } else f.cold = 0;

  // --- страх ---
  if (play) { const o = me, d = isM ? 99 : hyp(m.x - o.x, m.z - o.z), al = m.sleep <= 0 && o.state !== 'out'; const hunted = al && !isM && m.chasing && d < 24 && (m.brain.target === o.id || !m.bot); near += ((al ? cl(1 - d / 20, 0, 1) : 0) - near) * k(3); fear += ((hunted ? cl(1.15 - d / 22, 0.25, 1) : near * 0.35) - fear) * k(hunted ? 5 : 1.6); chaseV += ((hunted || (isM && m.chasing) ? 1 : 0) - chaseV) * k(3); f.fear = fear * (isM ? 0 : 1); f.sense += ((isM && m.sense > 0 ? 1 : 0) - f.sense) * k(6); f.sat = o.state === 'pod' ? 0.35 : 0.92 - sick * 0.5; { const no = !isM && !lit && !(nl !== null && nd < 9) && !(lone && things.away < 7) && !(S.camps.some((o) => o.lit && hyp(o.x - cam.x, o.z - cam.z) < 8)) ? 1 : 0; adapt += (no - adapt) * k(no ? 0.55 : 5); }   // глаза привыкают к темноте за несколько секунд и мгновенно отвыкают
    f.vig = M.clean ? 0.45 : 0.16; f.exp = (M.clean ? (isM ? 1.4 : 1.35) * eyeOpen(isM) : isM ? 3.7 : 2.85 * (1 + adapt * 0.75) * (me.hid && nook.k ? 1.5 : 1)) * opt.lum * (1 - dn * 0.35); const bleed = !isM && o.hurt && o.state === 'free' ? 1 - o.hurt : 0; if (bleed) { f.sat -= bleed * 0.6; f.exp *= 1 - bleed * 0.4; f.hurt = Math.max(f.hurt, (0.1 + bleed * 0.34) * (0.55 + 0.45 * Math.sin(t * (5 + bleed * 4)) ** 8)); }
    if (spy) { const q = spy.C.state[spy.C.now]; f.fear = f.hurt = 0; f.sat = q.night ? 0.5 : 0.95; f.exp = q.exp * opt.lum; const p = spy.C.pan[spy.C.now], turn = Math.min(1, hyp(p.ty - p.yaw, p.tp - p.pitch) * 9); let go = 0; for (const g of S.g) if (g.state === 'free' && hyp(g.vx, g.vz) > 0.4 && vis(g.x, g.z, 16)) go++; f.lens = { tape, gain: q.night ? 0.17 : cl(0.075 - q.lum * 0.02, 0.03, 0.075), hold: q.night ? 0.42 : 0.12, busy: turn * 1.1 + Math.min(4, go) * 0.14 }; }
    if (isM && playing) {   // раж пульсирует по краям зрения; голодное чудовище слышит сердце ближайшего, и оно бьётся там, где человек
      if (m.rage > 0) f.hurt = Math.max(f.hurt, Math.min(1, m.rage * 0.6) * (0.2 + 0.16 * Math.sin(t * 11) ** 4)); const q = m.scent >= 0 ? S.g[m.scent] : null;
      if (q && (cam.pulse = (cam.pulse || 0) - dt) <= 0) { const d = hyp(q.x - m.x, q.z - m.z); cam.pulse = 0.45 + Math.min(1, d / 40) * 0.6; const w = Math.min(1, 14 / (d + 1)); snd.play('heart', { x: m.x + (q.x - m.x) * w, y: q.y + 1.3, z: m.z + (q.z - m.z) * w, v: 2.6, rate: 1.15, reach: 60 }); }
    }
    if (playing) {
      const ear = spy ? { x: me.x, y: me.y + 1.6, z: me.z, yaw: spy.yaw, pitch: 0 } : cam, E = snd.ear, room = M.regionAt(ear.x, ear.z), alive = o.state === 'free' || o.state === 'held'; E.x = ear.x; E.y = ear.y; E.z = ear.z; E.yaw = ear.yaw; E.pitch = ear.pitch;
      air?.listen(ear.x, ear.z); if (!isM && alive && !S.over) dread.update(dt, { S, o, yaw: ear.yaw, snd, near, fear, dist: al ? d : 999, lit: nl !== null && nd < 12, still: hyp(o.vx, o.vz) < 0.2, crowd: S.g.some((g) => g !== o && g.state === 'free' && hyp(g.x - o.x, g.z - o.z) < 9) });
      if (air) { let b = null, bd = 24; for (const q of S.loose) if (!q.rest && KINDS[q.k].m > 2) { const v = hyp(q.vx, q.vz), d = hyp(q.x - ear.x, q.z - ear.z) - v; if (v > 0.4 && q.y < 0.6 && d < bd) { bd = d; b = { x: q.x, y: 0.1, z: q.z, v }; } } snd.rolling(playing ? b : null); }
      { const w = wv.live?.drapes?.sound; if (w && playing) snd.sway(w); }
      snd.frame(dt, { near: isM ? 0 : near, fear: isM ? 0 : fear, cold: S.big ? cl(1 - (S.frost - M.depth(cam.x, cam.z)) / 26, 0, 1) : 0, chase: chaseV * (isM ? 0.5 : 1), quiet: dread.quiet, room, isM, alive: alive && !S.over, stam: isM ? 1 : o.stamina / 100, sneak: o.sneak, hold: !isM && !!o.hid?.hush, box: !isM && o.hid && o.hid.ph === 'on' && HIDES[o.hid.k].lid ? 1 - o.hid.peek * 0.6 : 0, hurt: !isM && o.hurt ? 1 - o.hurt * 0.55 : 0, lamp: nl !== null ? { x: lamps[nl].l.x, y: lamps[nl].l.y, z: lamps[nl].l.z, v: lf.levels[nl] } : null, mon: isM || !al ? null : { x: m.x, y: m.y + 1.9, z: m.z, chase: m.chasing, v: hyp(m.vx, m.vz) } });
    } }
  f.hurt = Math.max(play && me.state === 'pod' ? 0.34 : 0, f.hurt - dt * 0.8); f.flash.multiplyScalar(Math.exp(-dt * 7)); if (S.over && play) { if (S.over.who === 'gardeners') f.flash.setRGB(0.5, 0.26, 0.09).multiplyScalar(Math.min(1, (f.end = (f.end || 0) + dt) / 3)); else f.fade = Math.max(0.12, f.fade - dt * 0.3); } else { f.end = 0; f.fade = play && me.state === 'turn' ? Math.min(f.fade, cl(me.turnT / 0.6, 0, 1)) : Math.min(1, f.fade + dt * 0.9); }
  gfx.resize(innerWidth, innerHeight, devicePixelRatio || 1);
  if (C) { C.grid = S.wires; C.dead = blind(S); C.update(playing ? dt : 0, cam, through); const i = playing ? C.due(dt, (spy ? 0.4 : 1) * (gov.fps && gov.fps < 45 ? 0.5 : 1)) : -1; if (i >= 0 && gfx.far) film(C, i); if (spy) { panel(); } }
  if (spy) {   // камера снимает 15 раз в секунду, между её кадрами монитор показывает последний записанный
    tape.size(innerWidth / innerHeight); if (tape.due(dt)) { const C = spy.C; tape.print(two(C.now + 1), C.L[C.now].name, hours()); gfx.render(); } else tape.show(); }
  else gfx.render();
  if (play) { marks(); if ((hudT -= dt) <= 0) { hudT = 0.1; hud(); } hints(dt); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on'); }
}

// ---------------------------------------------------------------- интерфейс
// подсказки: в первых двух ночах и по желанию, дальше только сам мир
const learn = Object.assign({ grip: 0, wound: 0, hid: 0, prey: 0, claw: 0, skull: 0, floor: 0, post: 0, lock: 0, dark: 0, mend: 0 }, store.get('learn', {})), lesson = (k) => { if (learn[k] < 9) { learn[k]++; store.set('learn', learn); } }, still = () => { inp.sneak = false; $('bD').classList.remove('on'); };
const helped = () => opt.help || tutorial !== 99, aids = () => document.body.classList.toggle('help', !!opt.help);
const toast = (s, c, t, must) => { if (!must && !helped()) return; const e = $('toast'); e.textContent = s; e.className = `on ${c}`; toastT = t; };
function crew() { $('crew').innerHTML = S.big ? '' : S.g.map((g) => `<li id="c${g.id}"><svg viewBox="0 0 40 40" style="--c:#${g.look.coat.toString(16).padStart(6, '0')}"><path class="hood" d="M20 3C10 4 7 15 7 25c0 6 3 11 13 11s13-5 13-11C33 15 30 4 20 3z"/><ellipse class="face" cx="20" cy="22" rx="7.500" ry="9"/><circle class="ring" cx="20" cy="20" r="18" pathLength="100"/></svg>${g === me ? 'Вы' : g.name}</li>`).join(''); }
function ticks() { $('ticks').innerHTML = S.big ? '' : S.lamps.map((l, i) => `<circle cx="${100 + i * 24}" cy="66" r="6"/>`).join(''); }
const PH = [[0, 'Глубокая ночь'], [0.3, 'Мороз крепчает'], [0.55, 'Небо сереет'], [0.8, 'Скоро рассвет'], [0.94, 'Держитесь']], arcP = $('arcFill');
// время до рассвета, число уцелевших и лента: в каждом режиме, с первой секунды и до конца
const put = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function tally() {
  const n = S.g.filter(kept).length, c = $('count').classList; put('cT', left()); put('cN', String(n)); c.toggle('hot', !!S.finale); c.toggle('end', S.ends - S.t < 10 && !S.over);
  if (n < hud.n) $('cN').animate([{ transform: 'scale(1.25)', color: '#ff4450' }, { transform: 'none', color: '#f1e9d6' }], { duration: 700, easing: 'ease-out' }); hud.n = n;
  while (told.length && S.t > told[0].t) told.shift().e.remove(); if (told.length && S.t > told[0].t - 0.6) told[0].e.classList.add('gone');
}
function hud() {
  tally(); const full = document.body.classList.contains('help'); if (full) { const p = S.dawn, L = arcP.getTotalLength(), q = arcP.getPointAtLength(L * p); arcP.style.strokeDasharray = `${p * 100} 100`; $('sun').setAttribute('cx', q.x); $('sun').setAttribute('cy', q.y); $('phase').textContent = S.kill ? '' : PH.filter((x) => p >= x[0]).pop()[1]; [...$('ticks').children].forEach((e, i) => e.classList.toggle('on', S.lamps[i].lit)); }
  if (full && !S.big) for (const g of S.g) { const e = $('c' + g.id); e.className = `${g.risen || (S.pack && g.state !== 'free') ? 'bad' : g.state === 'pod' ? 'pod' : g.state === 'out' ? 'out' : g.hurt ? (g.healing ? 'hurt mend' : 'hurt') : ''} ${g === me ? 'me' : ''}`; e.querySelector('.ring').style.strokeDasharray = g.state === 'pod' ? `${g.podT / g.podMax * 100} 100` : g.hurt && g.state === 'free' ? `${(g.healing ? g.heal : g.hurt) * 100} 100` : '0 100'; }
  const mon = me === S.mon, F = me.focus, hid = !mon && me.state === 'free' ? me.hid : null, grip = !mon && me.state === 'held' ? me.grip : null, floor = !mon && (me.flung || me.down > 0), on = hid ? hid.ph === 'on' : F && !me.grab && !floor && (mon || me.state === 'free'), b = $('bAct'); b.hidden = !on && !spy;
  if (spy) { if (b.dataset.k !== 'leave') { b.dataset.k = 'leave'; b.lastElementChild.innerHTML = ico('out', 'Отойти'); } } else if (on) { const kd = hid ? 'out' : mon ? (me.gate ? 'rend' : F.k === 'lair' ? 'pry' : F.k === 'wires' ? 'wires' : 'l') : F.k === 'gate' ? (F.o.st === 'up' ? 'shut' : 'lift') : F.k === 'hide' ? F.o.k : F.k, tx = HIDES[kd]?.name || { l: 'Гасить', lamp: 'Зажечь', pod: 'Вырезать', valve: 'Пар', item: 'Взять', out: hid?.k === 'lock' ? 'Выйти' : 'Вылезти', shut: 'Закрыть', lift: 'Открыть', rend: 'Рвать штору', pry: 'Обыскать', wires: 'Рвать провода', mend: 'Чинить', post: 'Камеры' }[kd]; if (b.dataset.k !== kd) { b.dataset.k = kd; b.lastElementChild.innerHTML = ico(hid ? 'out' : kd === 'post' ? 'eye' : kd === 'shut' || kd === 'lift' ? kd : F.k === 'hide' ? 'hide' : 'hand', tx); } } else inp.act = inp.act && inp.keys.has('KeyE');
  // одни и те же кнопки значат разное: на ногах, в укрытии, в лапах и с добычей в лапах
  const skull = (mon ? me.grab : grip)?.k === 'head', st = mon ? (skull ? 'skull' : me.grab ? 'prey' : 'mon') : grip ? (skull ? 'head' : 'held') : hid ? 'hid' : floor ? 'floor' : spy ? 'spy' : me.state === 'free' ? 'free' : 'dead'; if (st !== hud.st) { hud.st = st; const A = { skull: ['fling', 'Швырнуть'], head: ['tug', ''], floor: ['jump', ''], prey: ['bite', 'Укус'], mon: ['lunge', 'Атака'], held: ['tug', 'Рывок'], hid: ['jump', 'Прыжок'], free: ['jump', 'Прыжок'], spy: ['eye', ''], dead: ['eye', 'Дальше'] }[st]; $('bA').innerHTML = `<span>${ico(...A)}</span>`; $('bA').classList.remove('hot', 'off'); if (mon) { $('bB').lastElementChild.innerHTML = me.grab ? ico('fling', 'Швырнуть') : ico('ear', 'Слух'); $('bB').hidden = skull; $('bD').hidden = !!me.grab || !S.kill; } else { for (const i of ['bB', 'bD']) $(i).hidden = st === 'dead' || st === 'spy' || st === 'held' || st === 'head' || (st === 'hid' && i === 'bB') || (st === 'floor' && i === 'bD'); $('bD').lastElementChild.innerHTML = st === 'hid' ? ico('hush', 'Не дышать') : ico('sneak', 'Тише'); } }
  if (!mon) { const h = !floor && !spy && ((me.state === 'free' && !hid) || (grip && me.arms && !skull)) ? me.hold : null; $('bC').hidden = !h; $('bT').hidden = !((me.state === 'free' || (grip && me.arms && !skull)) && me.torch && !floor && !spy); $('bT').classList.toggle('on', !!me.torch?.on); if (h && hud.h !== h.k) { hud.h = h.k; $('bC').lastElementChild.innerHTML = h.k === 'pot' ? ico('pot', 'Горшок') : ico('jar', 'Соль'); } $('bB').classList.toggle('off', me.stamina < 6 || (floor ? !canRoll(me) : me.rollCd > 0)); const bar = hid ? hid.air : me.stamina / 100; $('stam').classList.toggle('low', hid ? hid.gasp > 0 || bar < 0.25 : me.tired); $('stam').style.opacity = bar > 0.99 ? 0 : 1; $('stam').firstElementChild.style.transform = `scaleX(${bar})`; $('bA').hidden = !!hid || !!floor || !!spy || skull || me.state === 'pod' || me.state === 'turn'; if (hid) $('bD').classList.toggle('off', hid.gasp > 0);
    // рывок загорается в размахе и пока пасть ещё можно оттолкнуть: жать подряд бесполезно
    if (grip && !skull) { const now = grip.tug <= 0 && me.stamina > 9 && (grip.ph === 'pull' ? grip.cling < 2 : grip.ph === 'bite' ? grip.bite > 0.42 && me.arms && grip.fend < 2 : grip.ph !== 'seize' && grip.ph !== 'shake' && grip.amp > 0.5); $('bA').classList.toggle('hot', now); $('bA').classList.toggle('off', me.stamina < 9 || grip.tug > 0); } }
  else if (me.grab) { const u = me.grab.ph !== 'hold'; $('bA').classList.toggle('off', u); $('bA').classList.toggle('hot', !u && (!skull || !!target(S, me, cam.yaw))); $('bB').classList.toggle('off', u); $('bRing').style.strokeDasharray = '0 100'; } else { const cc = me.clutchCd > 0.05; if (cc && !(hud.cc >= me.clutchCd)) hud.cm = me.clutchCd; hud.cc = me.clutchCd; $('bD').classList.toggle('off', cc || me.reach > 0); $('dRing').style.strokeDasharray = `${cc ? (1 - me.clutchCd / (hud.cm || 1)) * 100 : 0} 100`; $('bD').classList.toggle('hot', !cc && me.stun <= 0 && !!within(S, me, cam.yaw)); $('bA').classList.toggle('off', me.cd > 0.25 && !(me.rage > 0)); $('bA').classList.toggle('hot', me.cd <= 0.25 && me.stun <= 0 && !!inLeap(S, cam.yaw)); $('bB').classList.toggle('off', me.senseCd > 0); $('bRing').style.strokeDasharray = `${(1 - me.senseCd / (S.kill ? S.kill.senseCd : K.senseCd)) * 100} 100`; }
  if (opt.fps) { const q = pace.stats(), f = (v) => Math.round(v); $('fps').textContent = `${gov.fps ? f(gov.fps) + ' к/с' : 'считаем'}${q?.low1 ? ` · 1 %: ${f(q.low1)}` : ''}${q?.low01 ? ` · 0,1 %: ${f(q.low01)}` : ''}${q ? ` · кадр ${q.mid.toFixed(1)} мс` : ''} · ${gfx.size[0]}×${gfx.size[1]} · ${QUALITY[gfx.key].name} · вызовов ${gfx.stats.calls} · ${(gfx.stats.tris / 1000) | 0} тыс. треугольников`; }
  if (opt.help) mini($('mini'));
}
const two = (v) => String(v).padStart(2, '0'), hours = () => { const d = 27600 - Math.max(0, Math.ceil(S.ends - S.t)); return `${two(d / 3600 | 0)}:${two((d / 60 | 0) % 60)}:${two(d % 60)}`; };   // рассвет в 7:40
// план здания у пульта: коснулись места - открылась камера, которая его показывает
function panel(all) {
  const C = spy.C, e = $('cPlan'), now = performance.now(); if (!all && now - spy.at < 120) return; spy.at = now; const r = Math.min(2, devicePixelRatio || 1), w = Math.round(e.clientWidth * r), h = Math.round(e.clientHeight * r); if (w && (e.width !== w || e.height !== h)) { e.width = w; e.height = h; } if (e.width) C.chart(e.getContext('2d'), e.width, e.height);
  put('cNo', two(C.now + 1)); const K = S.lock; if (K) { const can = armed(S); $('cLock').querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i < K.left)); $('cLock').querySelectorAll('button').forEach((e, i) => { const on = K.z === i; e.classList.toggle('on', on); e.classList.toggle('off', !can && !on); const s = on ? Math.ceil(K.t) + ' с' : '', q = e.lastElementChild; if (q.textContent !== s) q.textContent = s; }); }
}
let mb = null;
// план усадьбы рисуется по клетке на точку, одной картинкой: девяносто тысяч прямоугольников дали бы рывок
function chart() {
  const { W, H } = M, c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'), I = q.createImageData(W, H), D = new Uint32Array(I.data.buffer), C = { snow: 0xff3f3c33, ice: 0xff6d5a3c, wall: 0xff5f7a8c, floor: 0xff2a3038, grass: 0xff2f4a35, edge: 0 };
  for (let k = 0; k < W * H; k++) { const ty = M.type[k], r = M.region[k]; D[k] = ty === T.VOID ? C.edge : ty === T.WALL || ty === T.SILL ? C.wall : M.grass[k] ? C.grass : r === 14 ? C.ice : r === 11 ? C.snow : C.floor; } q.putImageData(I, 0, 0); q.fillStyle = '#16302a'; for (const f of M.firs) { q.beginPath(); q.arc(f.x, f.z, 1.5, 0, 7); q.fill(); } return c;
}
function mini(c) {
  const { W, H } = M, x = c.getContext('2d'), s = S.big ? 0.8 : 3, b = S.big ? 0.48 : 1; if (!mb && S.big) mb = chart(); if (!mb) { mb = document.createElement('canvas'); mb.width = Math.ceil(W * s); mb.height = Math.ceil(H * s); const q = mb.getContext('2d'); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, ty = M.type[k]; if (ty === T.VOID || ty === T.WALL) continue; q.fillStyle = M.water(i + 0.5, j + 0.5) ? '#20454b' : M.grass[k] ? '#2c4530' : M.top[k] > 0.3 ? '#59615c' : '#333c3b'; q.fillRect(i * s, j * s, s, s); } }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 312, 240); if (S.big) x.translate(36, 0); x.globalAlpha = 0.9; if (S.big) x.drawImage(mb, 0, 0, W * s, H * s); else x.drawImage(mb, 0, 0); x.globalAlpha = 1; const dot = (o, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(o.x * s, o.z * s, r * b, 0, 7); x.fill(); };
  if (S.big) { const f = S.frost, [p, q, u, v] = CORE; x.save(); x.beginPath(); x.rect(0, 0, W * s, H * s); x.clip(); x.fillStyle = 'rgba(196,222,244,.5)'; x.beginPath(); x.rect(0, 0, W * s, H * s); x.roundRect?.((p - f) * s, (q - f) * s, (u - p + 2 * f) * s, (v - q + 2 * f) * s, f * s); if (x.roundRect) x.fill('evenodd'); x.restore(); for (const o of S.camps) dot(o, 8, o.lit ? '#ff7a35' : '#3a2620'); }
  for (const l of S.lamps) { dot(l, 7, l.lit ? '#ffb85c' : l.cool > 0 ? '#5d2a24' : '#131819'); if (!l.lit) { x.strokeStyle = '#ffb85c'; x.lineWidth = 2; x.beginPath(); x.arc(l.x * s, l.z * s, 7 * b, -PI / 2, -PI / 2 + l.prog * PI * 2); x.stroke(); } } const mon = me === S.mon;
  for (const g of S.g) if (g !== me && (!S.big || mon || hyp(g.x - me.x, g.z - me.z) < 45)) { if (g.state === 'pod') dot(g, 7, '#ff4458'); else if (g.state === 'free' && (!mon || S.mon.sense > 0)) dot(g, g.hurt ? 6 : 4.5, g.hurt ? '#ff7a68' : '#cfd8cf'); }
  if (mon) for (const o of S.mons) if (o !== me) dot(o, 5, '#a3172a');
  x.save(); x.translate(me.x * s, me.z * s); x.rotate(-cam.yaw + PI); x.fillStyle = mon ? '#ff4458' : '#fff'; x.beginPath(); x.moveTo(0, -11); x.lineTo(7, 8); x.lineTo(-7, 8); x.fill(); x.restore();
}
const pool = []; const mk = (i) => pool[i] || (pool[i] = (() => { const e = document.createElement('div'); e.innerHTML = '<svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="21"/><circle class="v" cx="25" cy="25" r="21" pathLength="100"/><path/></svg><span></span>'; $('marks').append(e); return e; })());
// Знак лампы не висит в воздухе всю ночь: он есть, пока игра о лампах рассказывает, и при первых трёх ранах. Дальше лампы ищут глазами
let hurtWas = false; const guide = () => { if (!!me.hurt !== hurtWas) { hurtWas = !!me.hurt; if (hurtWas) lesson('wound'); } if (!helped()) return false; if (me.hurt) return (learn.wound || 0) <= 3; const L = (S.pack ? TUTP : M.ward ? TUTW : TUTK).gardener, q = L[tutorial]; return !!q && /амп[уы]/.test(q[0]) && S.mon.sleep <= 0; };
const SH = { home: 'M25 11 12 21v16h26V21zM18 24h5v9h-5zm9 0h5v9h-5z', hurt: 'M21 12h8v9h9v8h-9v9h-8v-9h-9v-8h9z', pod: 'M25 11c-7 1-9 8-9 14 0 7 3 12 9 12s9-5 9-12c0-6-2-13-9-14z', lamp: 'M25 10a9 9 0 0 0-5 16v5h10v-5a9 9 0 0 0-5-16zM20 33h10v3H20z', sense: 'M25 14a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM15 38c0-7 4-11 10-11s10 4 10 11z' };
function marks() {
  if (spy) { for (const e of pool) e.hidden = true; return; }
  const L = [], mon = me === S.mon, all = opt.help;
  // мороз близко: знак показывает, где ближайшие ворота оранжереи
  if (S.big && !mon && me.state === 'free' && !S.over && S.frost - M.depth(me.x, me.z) < 20 && M.depth(me.x, me.z) > 2) { let b = null, bd = 1e9; for (const q of GATES_AT) { const d = hyp(q[0] - me.x, q[1] - me.z); if (d < bd) { bd = d; b = q; } } L.push({ k: 'home', x: b[0] + 0.5, y: 2.6, z: b[1] + 0.5, v: me.cold || 0 }); }
  for (const g of S.g) { if (g.state === 'pod' && g !== me) L.push({ k: 'pod', x: g.x, y: g.y + 2.3, z: g.z, v: g.podT / g.podMax }); if (all && !mon && g.hurt && g !== me && g.state === 'free' && hyp(g.x - me.x, g.z - me.z) < 30) L.push({ k: 'hurt', x: g.x, y: g.y + 2.2, z: g.z, v: g.healing ? g.heal : g.hurt }); if (mon && ((S.mon.sense > 0 && heard(S, g)) || S.mon.scent === g.id && g.state === 'free') && !(hyp(g.x - S.mon.x, g.z - S.mon.z) < 10 && canSee(S, g))) L.push({ k: 'sense', x: g.x, y: g.y + 1.2, z: g.z, v: 0, a: S.mon.sense > 0 ? 0.92 : 0.35 + 0.4 * Math.max(0, 1 - ((cam.pulse || 0) % 1) * 1.4) }); }
  if (mon) { if (all) for (const l of S.lamps) if (l.lit) L.push({ k: 'lamp', x: l.x, y: l.y + 3.7, z: l.z, v: 1 }); for (const q of S.noises) if (S.t - q.t < 0.7 && hyp(q.x - me.x, q.z - me.z) < q.r && q.r > 7) L.push({ k: 'sense', x: q.x, y: 0.8, z: q.z, v: 0, a: 1 - (S.t - q.t) / 0.7 }); } else if (all || guide()) { let b = null, bd = 1e9; const lit = me.hurt && S.lamps.some((l) => l.lit); for (const l of S.lamps) if (lit ? l.lit : !l.lit && l.cool <= 0) { const d = hyp(l.x - me.x, l.z - me.z); if (d < bd) { bd = d; b = l; } } if (b && me.state === 'free' && bd > 3) L.push({ k: 'lamp', x: b.x, y: b.y + 3.7, z: b.z, v: lit ? 1 : b.prog }); }
  // у правого края стоит колонка кнопок: знаки прижимаются левее неё
  const w = innerWidth, h = innerHeight; L.slice(0, 16).forEach((o, i) => { const e = mk(i); v3.set(o.x, o.y, o.z).project(gfx.cam); let x = v3.x, y = v3.y; const b = v3.z > 1; if (b) { x = -x; y = -1; } const m = Math.max(Math.abs(x) / (x > 0 ? 0.76 : 0.9), Math.abs(y) / 0.72);  if (m > 1) { x /= m; y /= m; } e.className = `mk ${o.k}`; e.style.transform = `translate(${((x + 1) / 2 * w).toFixed(1)}px,${((1 - y) / 2 * h).toFixed(1)}px)`; e.style.opacity = o.a ?? 0.92; e.hidden = false; const c = e.firstChild.children; c[1].style.strokeDasharray = `${o.v * 100} 100`; if (e.dataset.k !== o.k) { e.dataset.k = o.k; c[2].setAttribute('d', SH[o.k]); } e.lastChild.textContent = o.k === 'sense' || !(all || o.k === 'home') ? '' : `${Math.round(hyp(o.x - me.x, o.z - me.z))} м`; }); for (let i = L.length; i < pool.length; i++) pool[i].hidden = true;
}
const TUTK = { gardener: [['Найдите фонарик. Посмотрите на вещь вблизи и нажмите «Взять»', () => me.torch || me.found || S.t > 80], ['Нажмите на вещь, чтобы пользоваться. Подержите, чтобы выбросить', () => S.t > 95 || (me.found && S.t - me.found > 9)], ['Держитесь подальше от чудовища и не стойте на месте', () => S.t > 60], ['Спрятаться можно под верстаком и в ящике. Подойдите вплотную', () => learn.hid > 0 || S.t > 80], ['Зажгите лампу заранее: у неё лечат раны', () => me.stat.lamps > 0 || S.t > 100], ['Соль ослепляет. Бросьте банку, когда догоняют. Стук горшка уводит чудовище', () => me.stat.stuns > 0 || S.t > 170]], monster: [['Слух покажет тех, кто бежит, и всех раненых', () => me.senseCd > 0], ['«Атака» загорится, когда жертва рядом. Её можно держать', () => me.stat.catches > 0], ['Раненый оставляет кровь. Идите по следу и добейте', () => S.g.some((g) => g.state === 'out') || S.t > 150]] };
const TUTW = { gardener: [['Найдите фонарик. Посмотрите на вещь вблизи и нажмите «Взять»', () => me.torch || me.found || S.t > 60], ['У дверей на стене горят зелёные кнопки. «Закрыть» роняет стальную штору', () => me.stat.doors > 0 || S.t > 85], ['Чудовище быстрее вас. Закройте дверь за собой: чтобы отодрать штору, ему нужно время', () => S.t > 105], ['Спрятаться можно только в железном шкафу. Подойдите вплотную', () => learn.hid > 0 || S.t > 125], ['Пост охраны рядом с вестибюлем: с пульта видно все коридоры и комнаты', () => learn.post > 0 || S.t > 138], ['Кувырок: прыжок вперёд. Нырните в сторону, когда оно бросается', () => (me.stat.rolls || 0) > 1 || S.t > 150], ['Зажгите лампу заранее: у неё лечат раны', () => me.stat.lamps > 0 || S.t > 175], ['Чудовище рвёт провода в трёх щитах. Порванный мигает красным: его можно починить', () => me.stat.mends > 0 || S.t > 190], ['Соль ослепляет. Чудовище, пойманное солью, роняет добычу', () => me.stat.stuns > 0 || S.t > 200]], monster: [['Слух покажет тех, кто бежит, и всех раненых', () => me.senseCd > 0], ['«Схватить» берёт за голову. Швырните добычу в другого человека, и упадут оба', () => (me.stat.hurls || 0) > 0 || S.t > 120], ['Закрытая штора не преграда: упритесь в неё, и щупальца её отдерут', () => (me.stat.doors || 0) > 0 || S.t > 150], ['В коридорах три щита. Порвите провода, и в той части здания погаснет свет', () => (me.stat.wires || 0) > 0 || S.t > 190], ['Раненый оставляет кровь. Идите по следу и добейте', () => S.g.some((g) => g.state === 'out') || S.t > 170]] };
const TUTP = { gardener: [['Найдите фонарик. Посмотрите на вещь вблизи и нажмите «Взять»', () => me.torch || me.found || S.t > 80], ['Нажмите на вещь, чтобы пользоваться. Подержите, чтобы выбросить', () => S.t > 95 || (me.found && S.t - me.found > 9)], ['Не подпускайте чудовище: хватит одного укуса', () => S.t > 60], ['Спрятаться можно под верстаком, в ящике, в сене и под лодкой', () => learn.hid > 0 || S.t > 78], ['Мороз идёт от краёв. Уходите к оранжерее, у огня и ламп тепло', () => S.t > 95], ['Соль ослепляет. Бросьте банку, когда догоняют. Стук горшка уводит чудовище', () => me.stat.stuns > 0 || S.t > 150]], monster: [['Слух покажет тех, кто бежит', () => me.senseCd > 0], ['«Атака» загорится, когда человек рядом. Её можно держать', () => me.stat.catches > 0], ['Укушенный скоро встанет и поможет. Успейте заразить всех до конца времени', () => me.stat.catches > 2 || S.t > 130]] };
const floor = (g) => g !== S.mon && g.state === 'free' && (g.flung || g.down > 0), did = { peek: false, crawl: false };
// рядом запертая с поста штора: почему не слушается кнопка, надо сказать сразу
const barred = () => S.lock?.z >= 0 && S.doors.some((d) => d.lk && d.y < 1.6 && Math.abs(d.x - me.x) < 3.4 && Math.abs(d.z - me.z) < 3.4 && hyp(Math.max(d.x0 - me.x, 0, me.x - d.x1), Math.max(d.z0 - me.z, 0, me.z - d.z1)) < 1.7);
function hints() {
  const e = $('hint'), h = me.grip, w = me.hid; let s = '', first = false;
  // хват и укрытие объясняются первые два раза, дальше человек знает сам
  if (h && !S.over) { first = learn.grip <= 2; s = h.k === 'head' ? 'За голову держит крепко, не вырваться. После броска сразу уходите кувырком' : h.ph === 'pull' ? 'Рывок: цепляйтесь' : h.ph === 'bite' ? (me.arms && h.fend < 2 ? 'Рывок: оттолкните пасть' : '') : me.arms && me.hold?.k === 'salt' ? 'Рука свободна. Бросьте соль' : `Раскачивайтесь ${GRIPS[h.k].weak === 'z' ? 'вперёд и назад' : 'влево и вправо'}. Рвитесь в размахе`; }
  else if (w && !S.over) { first = learn.hid <= 2; const lid = HIDES[w.k].lid, kk = lid ? 'peek' : 'crawl'; if (!did[kk] && w.ph === 'on' && (lid ? w.peek > 0.6 : w.crawl > 0.2)) did[kk] = true; s = w.gasp > 0 ? 'Воздух кончился' : w.fear > 0.35 ? '«Не дышать»: затаитесь' : did[kk] ? '' : lid ? 'Стик вперёд: выглянуть' : 'Стик: ползти'; }   // выглянул или пополз - подсказка своё сделала и больше не висит
  else if (spy) { first = learn.post <= 2; s = spy.used > 1 ? '' : spy.used ? 'Ведите пальцем по картинке: камера повернётся' : 'Коснитесь места на плане, чтобы открыть его камеру'; }
  else if (me.focus?.k === 'mend' && me.state === 'free' && !S.over && learn.mend <= 2) { first = true; s = me.acting > 0 ? 'Треск слышно. Если оно идёт, бросайте: скрученное останется' : 'Держите «Чинить»: свет сам не вернётся'; }
  else if (S.wires?.dark && me !== S.mon && me.state === 'free' && !S.over && learn.dark <= 3 && Math.min(...S.wires.at.map((t, i) => (S.wires.cut[i] ? S.t - t : 99))) < 9) { first = true; s = learn.dark % 2 ? 'Щит мигает красным и искрит. Провода можно скрутить' : unlit(S, me.x, me.z) ? 'В темноте чудовище видно только вблизи или в луче фонарика' : ''; }
  else if (barred() && !S.over) { first = true; s = me === S.mon ? (learn.lock < 4 ? 'Штора на ригелях: рвать вдвое дольше' : '') : `Заперто с поста охраны: ${Math.ceil(S.lock.t)} с`; }
  else if (floor(me) && !S.over) { first = learn.floor <= 3; s = canRoll(me) ? 'Кувырок: вскочить и уйти' : ''; }
  else if (me.grab && !S.over) { first = me.grab.k === 'head' ? learn.skull <= 2 : learn.prey <= 2; s = me.grab.k === 'head' ? 'Повернитесь к другому человеку и жмите «Швырнуть»' : 'Красная кнопка: укусить. «Швырнуть»: бросить'; }
  else if (me === S.mon && !S.over && !me.stat.catches && learn.claw < 4) { first = true; s = me.sleep > 0 ? '' : 'Догоните человека и жмите красную кнопку «Атака»'; }
  else if (me.state === 'pod') s = me.camped ? `Чудовище рядом, сон отступает: ${Math.ceil(me.podT)} с` : `До сна ${Math.ceil(me.podT)} с`; else if (me.state === 'out') s = S.kill ? `Живых: ${S.g.filter(prey).length}. Смотрите за ними` : 'Вы уснули. Смотрите за остальными';
  else if (S.kill && !S.over && me.hurt) s = me.healing ? `Рана затягивается: ${Math.round(me.heal * 100)}%` : `${S.lamps.some((l) => l.lit) ? 'К горящей лампе' : 'Зажгите лампу'}: осталось ${Math.ceil(me.hurt * S.kill.bleed)} с`;
  else if (me.state === 'turn') s = ''; else if (S.kill && !S.over && me.still > S.kill.still - 3) s = 'Дыхание вас выдаёт. Перейдите в другое место';
  else if (!S.over && (S.mon.sleep <= 0 || (S.born !== 'monster' && tutorial < 2 && S.t > 5)) && tutorial < (S.pack ? TUTP : M.ward ? TUTW : TUTK)[S.born].length) { const q = (S.pack ? TUTP : M.ward ? TUTW : TUTK)[S.born][tutorial]; if (q[1]()) tutorial++; else s = q[0]; }
  if (!helped() && !first) s = ''; if (e.textContent !== s) e.textContent = s; const F = me.focus, r = $('actRing'); if (F) { const v = me === S.mon ? (me.gate ? F.tear : F.k === 'lair' ? me.pry || 0 : F.k === 'wires' ? me.jack || 0 : F.smash) : F.k === 'gate' || F.k === 'post' ? 0 : F.k === 'mend' ? S.wires.fix[F.o.id] : F.k === 'pod' ? F.o.free : F.k === 'item' || F.k === 'hide' ? 0 : F.o.prog; r.style.strokeDasharray = `${cl(v, 0, 1) * 100} 100`; } else if (me.hid) r.style.strokeDasharray = '0 100'; }

boot().catch((e) => { console.error(e); $('err').hidden = false; $('err').textContent = 'Игра не запустилась: ' + (e?.message || e) + '. Нужен Safari или Chrome с WebGL 2.'; });
