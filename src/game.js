// Drift Flip: conducción arcade voxel en una ciudad-skatepark (derrapes, trucos aéreos, half pipes y grind en barras).
import { stage, loaded, loadGlobe } from './loading.js';   // el primero: pantalla de carga
import { t } from './i18n.js';
import { JOY } from './mobile.js';
import { createPad } from './pad.js';
import { createCourseFx, createArrow } from './course-fx.js';
import { createCarTalk } from './car-talk.js';
import * as THREE from 'three';
import { floorMat, skinAll, FLOOR, paintOnce, depthTex, FLOOR_ORDER } from './floor.js';
import { createComboCity } from './combo-city.js';
import { makeStego } from './beasts.js';
import { seaMat, seaLife, setShore, shoreTex } from './sea.js';
import { makeCar, makeGarage, carSetup, smokeColor, sparkColor, flamePal, accentOf, bodySet, CLASES, FACTORY, CLS_TAG } from './car.js';
import { makeAudio } from './audio.js';
import { createAcoustics } from './acoustics.js';
import { buildRace, makeRivals, medalTimes, HW as RHW } from './race.js';
import { CIRCUITS as WORLD_CIRCUITS, CIRCUIT_BY_ID, TRACK } from './circuits.js';
import { buildCity, makeTraffic, onRoad, districtOf, DISTRICT_NAME, SOUTH_LIMIT, NORTH_LIMIT, LINK_Z0, LINK_Z1, ringPath, pathAt, CELL, IN, CIRCUITS } from './city.js';
import { makeSelector, ISLANDS, globeSpots } from './selector.js';
import { bake, rebake } from './bake.js';
import { rig } from './rig.js';
import { splitMats, cullCopies } from './still.js';
import { makeHoloLetters, LET_T, LET_FLY } from './holo-letters.js';
import { createWordFx } from './word-fx.js';
import { createBarrios } from './barrios.js';
import { occScan, occSteps, occGrid, occBrk, moversAt } from './cam-occ.js';
import { createDebris, createMega, partsOfGroup, boxSize } from './destroy.js';
import { makeLocuras2 } from './locuras2.js';
import { Grid, Ring, boxAABB, surfAABB, railAABB, brkAABB } from './grid.js';
import { SEEDS, FIX } from './fixed.js';
import { flowRails } from './flow.js';
import { fixRails, followRamp, AIR_RAILS } from './flow-fixes.js';
import { createRender, INK, RAIL } from './render.js';
import { createTrails, TRAIL_FX } from './trails.js';
import { createParticles, SMOKE_COLS as smokeCols } from './particles.js';
import { createHudFx } from './hud-fx.js';
import { createReplay } from './replay.js';
import { createPhoto } from './photo.js';
import { createAlbum } from './album.js';
import { CAZA, createHunt } from './caza.js';
import { createAutotest } from './autotest.js';
import { createLeaps } from './leap.js';
import { createRaceHud } from './race-hud.js';
import { createRaceCam } from './race-cam.js';
import { createModes } from './modes.js';
import { isFirst } from './primera.js';
import { joinBrk } from './map-kit.js';
import { createMinimap } from './minimap.js';
import { createCityFx } from './city-fx.js';
import { createRain } from './rain.js';
import { createMenu } from './menu.js';
import { createSpeedo } from './speedo.js';
import { createRivals } from './rivals.js';
import { createMeter } from './medir.js';
import { createGarageCall } from './garage-call.js';
import { icon, drawIcon } from './icons.js';
import { createReto, drawGhost, ghostSvg, COURSES } from './reto.js';
import { createDuelFilm } from './duel-film.js';
import { packRun, packCar, linkOf, sendLink, readLink } from './share.js';
import { showInvite, runHtml, carHtml, badHtml } from './invite.js';
import { createStats } from './stats.js';
import { createCityHorizon } from './city-horizon.js';
import { REAL_GLASS, createGlassEnv } from './glass.js';
import { createCityVistas } from './city-vistas.js';

let INI = null, DFILM = null;   // la primera partida mientras dura (src/inicio.js) y la presentación de un duelo (src/duel-film.js)
for (const n of ['keydown', 'keyup']) addEventListener(n, e => { INI?.key(e); DFILM?.key(e); }, true);   // el primero de todos: el mando y los botones táctiles mandan sus teclas a window, y ahí cuenta el orden
THREE.ColorManagement.enabled = false;
// el mundo se genera siempre igual: mientras se construye (ciudad, enlaces, relleno, carteles, letras, circuito) Math.random usa una semilla fija
const RAND = Math.random, seeded = seed => { let a = seed | 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.st = () => a; return f; };
const AIR_MOD = import('./airport.js');   // el norte del mapa se baja aparte mientras se monta la ciudad
const GLOBE_P = loadGlobe(globeSpots());   // el globo del menú se calcula en otro hilo mientras aquí se monta la ciudad
await stage(.3);
let worldReady; const WORLD_READY = new Promise(r => worldReady = r), FONTS = WORLD_READY.then(() => document.fonts?.ready);   // lo que llega solo (letra, módulos aparte) espera a que esté todo montado
Math.random = seeded(20261206);
// cada trozo del mundo (pieza, enlace, tramo de calle, bloque de decorado) arranca con su semilla guardada en src/fixed.js: así cambiar uno no mueve los demás
// (una clave nueva que aún no está en la tabla saca su semilla de su propio nombre)
const seedAt = key => { let h = SEEDS[key]; if (h === undefined) { h = 2166136261; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); } Math.random = seeded(h); };
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const angDiff = (a, b) => ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;   // a - b en (-π, π]
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- render retro, cielo, materiales y estilos de luz (src/render.js) ----------
const canvas = document.getElementById('c');
let envTick = null;
const RND = createRender({ canvas, onBeforeRender: () => { INI?.view(); skFlush(); TRL.flush(isRP() ? REPLAY.state.t : simT + demoT); envTick?.(); }, getRace: () => RACE, onFiltSfx: () => AU.sfx('ui', 'click') });
const { gl, scene, camera, post, present, resize, toggleLines, IS_TOUCH, SUN_DIR, HORIZON, grad, BOX, HULL, RAILM, mat, glow, part, sky, sun, rim, hemi, LOOKS, NLOOK, DEF_LOOK, setLook, lookCtl, raceLook, homeLook, filtLook, nextFilt, resetFilt } = RND;

// ---------- suelo: losas de hormigón urbanas alineadas con la cuadrícula de 80 m ----------
const TN = 128, td = new Uint8Array(TN * TN * 4);
for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) {
  const gx = x >> 4, gy = y >> 4, tile = (gx * 7 + gy * 13) % 5;
  const seam = (x & 15) === 0 || (y & 15) === 0, sub = (x & 7) === 0 || (y & 7) === 0;
  const h = (((x * 374761393) ^ (y * 668265263)) >>> 0) % 9;
  let v = 148 + tile * 3 + (h < 2 ? -4 : h > 7 ? 4 : 0);
  if (sub) v -= 7;
  if (seam) v -= 15;
  const i = (y * TN + x) * 4; td[i] = v; td[i + 1] = v + 1; td[i + 2] = v + 7; td[i + 3] = 255;
}
const gtex = new THREE.DataTexture(td, TN, TN); gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping;
gtex.magFilter = THREE.NearestFilter; gtex.minFilter = THREE.NearestMipmapNearestFilter; gtex.generateMipmaps = true; gtex.repeat.set(80, 80); gtex.needsUpdate = true;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), paintOnce(floorMat(new THREE.MeshToonMaterial({ map: gtex, gradientMap: grad }))));
ground.rotation.x = -Math.PI / 2; ground.renderOrder = FLOOR_ORDER + 1; scene.add(ground);   // el último: solo donde ninguna capa (boxes.js) ha pintado
let world = new THREE.Group(); scene.add(world);
const cityWorld = world;

// ---------- piezas del parque: todo se reduce a altura del suelo + muros + barras ----------
const boxes = [], surfs = [], rails = [];
// rejillas espaciales sobre esas listas (src/grid.js): se indexan al terminar de construir y al cambiar de escena
const GB = new Grid(boxes, boxAABB), GS = new Grid(surfs, surfAABB), GR_ = new Grid(rails, railAABB);
const reindex = () => { GB.reindex(); GS.reindex(); GR_.reindex(); }, unindex = () => { GB.invalidate(); GS.invalidate(); GR_.invalidate(); };
const qB = [], qS = [], qR = [], qB2 = [], qS2 = [], qR2 = [], qB3 = [], qS3 = [];   // resultados reutilizados (uno por sitio de consulta: no se pisan)
// floor: se puede subir encima (plataformas); si no, solo cuenta como suelo si es bajo (bordillos)
function block(x, z, w, d, h, c = 0x9a9aa4, hull = true, floor = false) { boxes.push({ x, z, hw: w / 2, hd: d / 2, h, floor }); return part(world, w, h, d, c, x, h / 2, z, hull); }
function platform(x, z, w, d, h) {
  block(x, z, w, d, h, 0x9c9ca8, true, true);
  part(world, w - .4, .06, d - .4, 0xbcbcc6, x, h + .03, z, false);
  part(world, w + .1, .3, d + .1, RAIL, x, h - .15, z, false);   // borde pintado
}
function surfGroup(s) { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw; world.add(g); return g; }
// rampa: sube linealmente a lo largo de u desde la altura base b (sirve de salto o para subir de nivel)
function kicker(x, z, yaw, w, L, H, b = 0, lip = true) {
  const s = { k: 'k', x, z, yaw, w, L, H, b, end: L, s: Math.sin(yaw), c: Math.cos(yaw) }; surfs.push(s);
  const g = surfGroup(s), n = Math.max(10, Math.round(L / 1.2));
  for (let i = 0; i < n; i++) { const h = b + (i + .6) / n * H; part(g, w, h, L / n, i % 2 ? 0xa8a8b2 : 0xb4b4be, 0, h / 2, (i + .5) * L / n); }
  if (lip) part(g, w + .2, .22, .3, RAIL, 0, b + H, L - .15, false, RAILM);
}
const slope = (x, z, yaw, w, L, H, b = 0) => kicker(x, z, yaw, w, L, H, b, false);
// tiñe la última pieza añadida al mundo (rampa, cuarto de tubo) con el color del circuito; los labios amarillos se quedan
function tint(c) { const g = world.children.at(-1); if (!g) return; const c2 = new THREE.Color(c).multiplyScalar(.92).getHex(); let k = 0; g.traverse(o => { if (o.isMesh && o.material !== RAILM && o.material !== HULL && o.material.isMeshToonMaterial) o.material = mat(k++ % 2 ? c : c2); }); }
// cuarto de tubo: curva circular de radio R casi hasta la vertical, con plataforma detrás
const qpH = (R, u) => R - Math.sqrt(R * R - u * u);
function qp(x, z, yaw, w, R) {
  const dm = R * .96, Hc = qpH(R, dm), s = { k: 'q', x, z, yaw, w, R, dm, Hc, end: dm + 3, s: Math.sin(yaw), c: Math.cos(yaw) }; surfs.push(s);
  const g = surfGroup(s), n = 16;
  for (let i = 0; i < n; i++) { const u0 = i * dm / n, u1 = (i + 1) * dm / n, h = qpH(R, (u0 + u1) / 2) + .05; part(g, w, h, u1 - u0, i % 2 ? 0xa4a4b0 : 0xb0b0bc, 0, h / 2, (u0 + u1) / 2); }
  part(g, w, Hc, 3, 0x8e8e9a, 0, Hc / 2, dm + 1.5);
  part(g, w + .1, .32, .32, 0xd8dce6, 0, Hc + .1, dm + .1);
}
// barras de grind: polilíneas [x, z, h] (rectas, curvas, en pendiente o cerradas en aro)
function railPath(pts, closed = false, np = false) { rails.push(railGeo(pts, closed, np)); }   // np: cable sin postes
function railGeo(pts, closed = false, np = false) {
  if (closed) pts = [...pts, pts[0]];
  const segs = []; let s0 = 0, minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, ah] = pts[i], [bx, bz, bh] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); if (len < .01) continue;
    segs.push({ ax, az, ah, dx: (bx - ax) / len, dz: (bz - az) / len, dh: (bh - ah) / len, len, s0 }); s0 += len;
    minx = Math.min(minx, ax, bx); maxx = Math.max(maxx, ax, bx); minz = Math.min(minz, az, bz); maxz = Math.max(maxz, az, bz);
  }
  return { segs, len: s0, closed, np, minx: minx - 3.5, maxx: maxx + 3.5, minz: minz - 3.5, maxz: maxz + 3.5 };
}
// entradas y salidas a ras del suelo: si un extremo queda entre 0,2 y 2,2 m por encima de lo que hay debajo (suelo, cubierta de barco,
// tejado...), baja hasta casi tocarlo en los últimos 3,5 m; así llegar de frente nunca es chocar con la punta de la barra
function taperRail(r) {
  if (r.own || r.closed || r.moving || r.sky) return;
  const pts = r.segs.map(g => [g.ax, g.az, g.ah]), e = r.segs.at(-1); pts.push([e.ax + e.dx * e.len, e.az + e.dz * e.len, e.ah + e.dh * e.len]);
  let changed = false;
  for (const end of [0, 1]) {
    const P = end ? pts : pts.slice().reverse(), [x, z, h] = P[P.length - 1], gh = groundH(x, z, h);
    if (h - gh <= .2 || h - gh > 2.2) continue;
    const [px, pz] = P[P.length - 2], d = Math.hypot(x - px, z - pz);
    if (d > 4.5) { const k = 3.5 / d; P.splice(P.length - 1, 0, [x + (px - x) * k, z + (pz - z) * k, h]); }
    P[P.length - 1] = [x, z, gh + .12]; changed = true;
    if (end) pts.splice(0, pts.length, ...P); else pts.splice(0, pts.length, ...P.reverse());
  }
  if (changed) Object.assign(r, railGeo(pts, false, r.np));
}
const rail = (ax, az, bx, bz, h = 1, h2 = h) => railPath([[ax, az, h], [bx, bz, h2]]);
const arcPts = (cx, cz, r, a0, a1, h0, h1 = h0, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + (a1 - a0) * t; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r, h0 + (h1 - h0) * t]; });
function railAt(r, s) {   // punto, tangente horizontal y pendiente en la longitud s
  if (r.closed) s = ((s % r.len) + r.len) % r.len;
  let g = r.segs[0]; for (const q of r.segs) { if (s >= q.s0) g = q; else break; }
  const t = clamp(s - g.s0, 0, g.len); return { x: g.ax + g.dx * t, z: g.az + g.dz * t, h: g.ah + g.dh * t, dx: g.dx, dz: g.dz, dh: g.dh };
}
function railNear(r, x, z) {
  if (x < r.minx || x > r.maxx || z < r.minz || z > r.maxz) return null;
  let best = null;
  for (const g of r.segs) {
    const t = clamp((x - g.ax) * g.dx + (z - g.az) * g.dz, 0, g.len), px = g.ax + g.dx * t, pz = g.az + g.dz * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { d, s: g.s0 + t, x: px, z: pz, h: g.ah + g.dh * t };
  }
  if (best && r.brk && r.brk.length && railBroken(r, best.s)) return null;   // tramo roto (destrucción masiva): ahí no hay barra
  return best;
}
// barras: los tubos, franjas negras y tramos discontinuos de nitro azul eléctrico van en mallas instanciadas (compatibles con destrucción masiva)
const _rE = new THREE.Euler(0, 0, 0, 'YXZ'), _rQ = new THREE.Quaternion(), _rP = new THREE.Vector3(), _rS = new THREE.Vector3();
const BOOST_CORE_M = new THREE.MeshBasicMaterial({ color: 0x0b162a });
const BOOST_M_A = new THREE.MeshBasicMaterial({ color: 0x00d8ff, fog: false });
const BOOST_M_B = new THREE.MeshBasicMaterial({ color: 0x62f4ff, fog: false });
const _bc1 = new THREE.Color(0x00b4ff), _bc2 = new THREE.Color(0x7af8ff);

function assignRailBoosts(r) {
  if (r.boosts || r.own || !r.segs.length || r.len < 8) return;
  if (r.label === '¡TIROLINA APEX!') return;   // tirolina descendente desde azotea de Apex
  let hMin = r.segs[0].ah, hMax = hMin, maxAbsDh = 0, steepIdx = -1, total3D = 0;
  for (let i = 0; i < r.segs.length; i++) {
    const g = r.segs[i], h1 = g.ah + g.dh * g.len, ad = Math.abs(g.dh);
    hMin = Math.min(hMin, g.ah, h1); hMax = Math.max(hMax, g.ah, h1);
    total3D += g.len * Math.hypot(1, g.dh);
    if (ad > maxAbsDh) { maxAbsDh = ad; steepIdx = i; }
  }
  const spanH = hMax - hMin;
  // 1. Grandes ascensos verticales (Sky-Rails, Galería Hongyadong, subidas a la Barra Infinita): 2 tramos discontinuos azul eléctrico
  if (r.label === '¡ASCENSO SKYLINE!' || r.label === '¡GALERÍA HONGYADONG!' || r.link) {
    r.boosts = [{ a: r.len * .10, b: r.len * .38 }, { a: r.len * .55, b: r.len * .82 }];
    return;
  }
  // 2. Caída Skyline: 1 tramo en la parte baja-media para poder subirla en sentido inverso o rematar la caída
  if (r.label === '¡CAÍDA SKYLINE!') {
    r.boosts = [{ a: r.len * .58, b: r.len * .84 }];
    return;
  }
  // 3. Cualquier barra con pendiente vertical / ascendente apreciable (|dh| >= 0.28 y desnivel >= 4.0 m)
  if (spanH >= 4.0 && maxAbsDh >= .28 && steepIdx >= 0) {
    const sg = r.segs[steepIdx];
    const center = sg.s0 + sg.len * .5;
    const target3D = clamp(total3D * .32, 7.2, 16.5);
    const halfS = clamp((target3D / Math.hypot(1, sg.dh)) * .5, 2.2, r.len * .34);
    const a = clamp(center - halfS, r.len * .06, Math.max(r.len * .06, r.len * .94 - halfS * 2));
    const b = clamp(a + halfS * 2, a + 2.4, r.len * .94);
    r.boosts = [{ a, b }];
    return;
  }
  // 4. Pocos tramos extra en barras largas planas (anillo del monorraíl + ~1 de cada 6 barras largas de >= 42 m)
  if (r.closed && r.len > 400) {
    r.boosts = [.15, .48, .82].map(f => ({ a: r.len * f, b: r.len * f + 15 }));
    return;
  }
  if (!r.closed && r.len >= 42) {
    const g0 = r.segs[0];
    const h = Math.abs(Math.round(g0.ax * 13.7 + g0.az * 29.3 + r.len * 7.1)) % 6;
    if (h === 0) {
      const mid = r.len * .5, half = clamp(r.len * .13, 5.5, 7.5);
      r.boosts = [{ a: mid - half, b: mid + half }];
    }
  }
}

function buildRails() {   // se construyen al final para que los postes bajen hasta el suelo real
  const tubes = [], bands = [], boostCores = [], dashA = [], dashB = [];
  for (const r of rails) {
    taperRail(r);
    if (r.own) continue;   // la barra infinita y las del jefe se dibujan aparte
    assignRailBoosts(r);
    const inBoost = s => !!(r.boosts && r.boosts.some(b => s >= b.a && s <= b.b));
    r.vis = [];
    for (const g of r.segs) {
      const L = g.len * Math.sqrt(1 + g.dh * g.dh), n = Math.max(1, Math.ceil(L / 3));
      _rQ.setFromEuler(_rE.set(-Math.atan(g.dh), Math.atan2(g.dx, g.dz), 0));
      for (let k = 0; k < n; k++) {
        const sA = g.s0 + k / n * g.len, sB = g.s0 + (k + 1) / n * g.len, sMid = (sA + sB) * .5;
        const t = (k + .5) / n * g.len, len = L / n + (k === 0 || k === n - 1 ? .06 : .01);
        const isB = inBoost(sMid);
        const th = isB ? .20 : .26;
        const m = new THREE.Matrix4().compose(_rP.set(g.ax + g.dx * t, g.ah + g.dh * t, g.az + g.dz * t), _rQ, _rS.set(th, th, len));
        if (isB) {
          const e = { m, i: boostCores.length, s0: sA, s1: sB, len, q: _rQ.toArray(), x: _rP.x, y: _rP.y, z: _rP.z, core: true };
          boostCores.push(e); r.vis.push(e);
        } else {
          const e = { m, i: tubes.length, s0: sA, s1: sB, len, q: _rQ.toArray(), x: _rP.x, y: _rP.y, z: _rP.z };
          tubes.push(e); r.vis.push(e);
        }
      }
    }
    // Líneas discontinuas azul eléctrico sobre cada tramo nitro (espaciado uniforme en 3D incluso en subidas casi verticales)
    if (r.boosts) {
      const step3D = 1.48, dashLen = .90;
      for (const bz of r.boosts) {
        let s = bz.a, di = 0;
        while (s <= bz.b) {
          const p = railAt(r, s);
          const slopeK = Math.hypot(1, p.dh);
          const ds = step3D / slopeK;
          const sC = s + ds * .42;
          if (sC > bz.b) break;
          const pc = railAt(r, sC);
          _rQ.setFromEuler(_rE.set(-Math.atan(pc.dh), Math.atan2(pc.dx, pc.dz), 0));
          const m = new THREE.Matrix4().compose(_rP.set(pc.x, pc.h + .01, pc.z), _rQ, _rS.set(.35, .35, dashLen));
          const list = (di & 1) ? dashB : dashA;
          const e = { m, i: list.length, s0: Math.max(bz.a, sC - dashLen * .5 / slopeK), s1: Math.min(bz.b, sC + dashLen * .5 / slopeK), dash: (di & 1) ? 2 : 1 };
          list.push(e); r.vis.push(e);
          s += ds; di++;
        }
      }
    }
    for (let s = .3; s < r.len; s += 4) {
      const p = railAt(r, s), gh = groundH(p.x, p.z, p.h), ph = p.h - gh;
      const hd = r.hub ? Math.hypot(p.x - r.hub.x, p.z - r.hub.z) : 1e9;
      if (hd < r.hub?.r) {   // barra pegada a una torre: ménsula horizontal hasta la fachada (los postes al suelo harían una jaula que tapa la barra)
        const L = hd - r.hub.hw, br = new THREE.Group(); br.position.set(p.x, p.h - .25, p.z); br.rotation.y = Math.atan2(r.hub.x - p.x, r.hub.z - p.z); world.add(br);
        part(br, .2, .2, L, 0x4a4a56, 0, 0, L / 2);
      } else if (ph > .15 && !r.np && !(r.hub && (Math.round((s - .3) / 4) % 3 || hd < r.hub.r + 6)) && !(world === cityWorld && onRoad(p.x, p.z))) part(world, .16, ph, .16, 0x4a4a56, p.x, gh + ph / 2, p.z);
      if (inBoost(s + 2)) continue;   // en tramos de nitro azul eléctrico no tapamos las rayas con franjas negras
      _rQ.setFromEuler(_rE.set(-Math.atan(p.dh), Math.atan2(p.dx, p.dz), 0)); _rP.set(0, 0, 2).applyQuaternion(_rQ).add(_rS.set(p.x, p.h + .01, p.z));   // franjas negras de aviso
      const e = { m: new THREE.Matrix4().compose(_rP, _rQ, _rS.set(.31, .31, .5)), i: bands.length, s0: s + 1.75, s1: s + 2.25, band: true }; bands.push(e); r.vis.push(e);
    }
  }
  if (!tubes.length && !boostCores.length) return;
  const mk = (list, m, grow = 0) => { const o = new THREE.InstancedMesh(BOX, m, list.length); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), pp = new THREE.Vector3(), sc = new THREE.Vector3(); list.forEach((e, i) => { if (grow) { e.m.decompose(pp, q, sc); sc.addScalar(grow); M.compose(pp, q, sc); o.setMatrixAt(i, M); } else o.setMatrixAt(i, e.m); }); o.computeBoundingSphere(); world.add(o); return o; };
  const set = {
    tube: tubes.length ? mk(tubes, RAILM) : null,
    hull: tubes.length ? mk(tubes, HULL, .09) : null,
    band: bands.length ? mk(bands, mat(0x2a2a36)) : null,
    core: boostCores.length ? mk(boostCores, BOOST_CORE_M) : null,
    coreHull: boostCores.length ? mk(boostCores, HULL, .08) : null,
    dashA: dashA.length ? mk(dashA, BOOST_M_A) : null,
    dashB: dashB.length ? mk(dashB, BOOST_M_B) : null,
  };
  for (const r of rails) if (r.vis) r.visSet = set;
}
// barra rota (destrucción masiva): esconde o repone los tramos de [a, b]
const _Z = new THREE.Matrix4().makeScale(0, 0, 0), _Mh = new THREE.Matrix4(), _hq = new THREE.Quaternion(), _hp = new THREE.Vector3(), _hs = new THREE.Vector3();
function railShow(r, a, b, on) {
  const S2 = r.visSet, out = []; if (!S2) return out;
  let dirtyT = false, dirtyC = false, dirtyA = false, dirtyB = false;
  for (const e of r.vis) {
    if (e.s1 < a || e.s0 > b) continue;
    if (e.band) { if (S2.band) { S2.band.setMatrixAt(e.i, on ? e.m : _Z); S2.band.instanceMatrix.needsUpdate = true; } continue; }
    if (e.dash === 1) { if (S2.dashA) { S2.dashA.setMatrixAt(e.i, on ? e.m : _Z); dirtyA = true; } continue; }
    if (e.dash === 2) { if (S2.dashB) { S2.dashB.setMatrixAt(e.i, on ? e.m : _Z); dirtyB = true; } continue; }
    if (e.core) {
      if (S2.core) { S2.core.setMatrixAt(e.i, on ? e.m : _Z); dirtyC = true; }
      if (S2.coreHull) { if (on) { e.m.decompose(_hp, _hq, _hs); _hs.addScalar(.08); _Mh.compose(_hp, _hq, _hs); } S2.coreHull.setMatrixAt(e.i, on ? _Mh : _Z); }
      out.push({ w: .26, h: .26, d: e.len, c: 0x00d8ff, x: e.x, y: e.y, z: e.z, q: e.q });
      continue;
    }
    if (S2.tube) { S2.tube.setMatrixAt(e.i, on ? e.m : _Z); dirtyT = true; }
    if (S2.hull) { if (on) { e.m.decompose(_hp, _hq, _hs); _hs.addScalar(.09); _Mh.compose(_hp, _hq, _hs); } S2.hull.setMatrixAt(e.i, on ? _Mh : _Z); }
    out.push({ w: .26, h: .26, d: e.len, c: RAIL, x: e.x, y: e.y, z: e.z, q: e.q });
  }
  if (dirtyT) { if (S2.tube) S2.tube.instanceMatrix.needsUpdate = true; if (S2.hull) S2.hull.instanceMatrix.needsUpdate = true; }
  if (dirtyC) { if (S2.core) S2.core.instanceMatrix.needsUpdate = true; if (S2.coreHull) S2.coreHull.instanceMatrix.needsUpdate = true; }
  if (dirtyA && S2.dashA) S2.dashA.instanceMatrix.needsUpdate = true;
  if (dirtyB && S2.dashB) S2.dashB.instanceMatrix.needsUpdate = true;
  return out;
}
const railBroken = (r, t) => r.brk && r.brk.some(k => t > k.a && t < k.b);
function surfLocal(s, x, z) { const dx = x - s.x, dz = z - s.z; return [dx * s.s + dz * s.c, dx * s.c - dz * s.s]; }
const surfIn = (s, u, v) => u >= 0 && u <= s.end && Math.abs(v) <= s.w / 2;
const surfH = (s, u) => s.k === 'k' ? s.b + s.H * u / s.L : u <= s.dm ? qpH(s.R, u) : s.Hc;
// y: altura de quien pregunta. Las losas (cajas con .y0: alas, fuselajes, calzada elevada, tejados) solo son suelo si estás a su altura o encima; por debajo se pasa
const CEIL_Y = 12, CEIL_W = 6;   // las losas altas y anchas (cubierta de la terminal, naves, autopista) también son techo: ver ceilHit
function groundH(x, z, y = Infinity) {
  let h = 0;
  for (const b of GB.near(x, z, qB)) if ((b.floor || b.top || b.h < 3) && Math.abs(x - b.x) <= b.hw && Math.abs(z - b.z) <= b.hd && b.h > h && !(b.y0 && y < b.h - 1.2)) h = b.h;
  for (const s of GS.near(x, z, qS)) { const dx = x - s.x, dz = z - s.z, u = dx * s.s + dz * s.c, v = dx * s.c - dz * s.s; if (surfIn(s, u, v)) { const k = surfH(s, u); if (k > h && !(s.hang && y < k - 1.2)) h = k; } }
  return h;
}
function gradH(x, z, y) { const e = .35; return [(groundH(x + e, z, y) - groundH(x - e, z, y)) / (2 * e), (groundH(x, z + e, y) - groundH(x, z - e, y)) / (2 * e)]; }

// ---------- el mapa: cuadrícula de 7×7 celdas de 80 m (piezas y circuitos en src/city.js) ----------
const WORLD = 272;   // límite este y oeste (y norte de los circuitos); el norte del mapa es NORTH_LIMIT
// barra infinita: anillo amarillo en el cielo sobre la calle exterior, siempre visible (sin niebla); se sube por las barras-ascensor
const RING = (() => {
  const h = 200, R = 24, pts = [];
  for (const [cx, cz, a0] of [[h - R, h - R, 0], [-(h - R), h - R, Math.PI / 2], [-(h - R), -(h - R), Math.PI], [h - R, -(h - R), Math.PI * 1.5]])
    for (let k = 0; k <= 8; k++) { const a = a0 + k / 8 * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
  let L = 0; const ls = pts.map((p, i) => (i && (L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])), L)); L += Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]);
  railPath(pts.map((p, i) => [p[0], p[1], 34 + 2.5 * Math.sin(ls[i] / L * TAU * 6)]), true, true);
  const r = rails.at(-1); r.own = r.sky = true; return r;
})();
// muros del límite: invisibles salvo cerca del coche, donde aparece una rejilla holográfica de vóxeles (cian, rosa al chocar)
let BWALL_G = null, HOLO_M = null;   // material de la valla holográfica (también la de los circuitos)
const BWALL = (() => {
  const u = { uCar: { value: new THREE.Vector3() }, uT: { value: 0 }, uHit: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uCar; uniform float uT, uHit; varying vec3 vW;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float d = distance(vW, uCar), a = 1. - smoothstep(5., 34. + uHit * 20., d); if (a <= 0.) discard;
        vec2 uv = vec2(vW.x + vW.z, vW.y) / 2.; vec2 c = floor(uv), f = fract(uv);
        float e = step(.88, max(f.x, f.y)), fill = step(hs(c + floor(uT * 5.)), a * .7) * .3, scan = step(.92, fract(vW.y * .08 - uT * .6)) * .35;
        float k = smoothstep(14., 4., d), al = a * (e * .85 + fill + scan) + uHit * a * .4;
        gl_FragColor = vec4(mix(vec3(.54, .85, .94), vec3(.85, .23, .29), max(k * .6, uHit)), clamp(al, 0., .9)); }` });
  const g = new THREE.Group(), H = 260, z0 = -470, zL = NORTH_LIMIT - z0;
  for (const [w, x, z, ry] of [[zL, WORLD, (NORTH_LIMIT + z0) / 2, Math.PI / 2], [zL, -WORLD, (NORTH_LIMIT + z0) / 2, Math.PI / 2], [WORLD * 2, 0, NORTH_LIMIT, 0], [WORLD * 2, 0, z0, 0]]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, H), m); o.position.set(x, H / 2 - 2, z); o.rotation.y = ry; o.renderOrder = 10; o.frustumCulled = false; g.add(o); }
  scene.add(g); HOLO_M = m; BWALL_G = g; return u;
})();
const nB0 = boxes.length; const CITY = buildCity({ world, scene, boxes, surfs, rails, grad, railPath, arcPts, ring: RING, railNear, seedAt }); seedAt('g:city'); RND.setWin(CITY.win); for (let i = nB0; i < boxes.length; i++) boxes[i].st = 1;   // st: caja del lote estático del mapa (la destrucción masiva sabe agujerearla)
// rayas de calle discontinuas (evitan los pasos de cebra de cada cruce)
const ST_CS = [-200, -120, -40, 40, 120, 200];
const dashes = []; for (const c of ST_CS) for (let t = -268; t < 268; t += 7) {
  if (ST_CS.some(o => Math.abs(t - o) < 15.5)) continue;
  const inParkV = Math.abs(c) < 107 && Math.abs(t) < 107, inParkH = Math.abs(t) < 107 && Math.abs(c) < 107;
  const inIndV = c > 130 && t > 130, inIndH = t > 130 && c > 130;
  if (t >= -206 && !inParkV && !inIndV) dashes.push([c, t, 0]);                                     // no invadir suelos unificados (puerto, parque, polígono)
  if (!inParkH && !inIndH) dashes.push([t, c, 1]);
}
const dashM = new THREE.InstancedMesh(BOX, mat(0xe8dca0), dashes.length);
{ const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  dashes.forEach(([a, b, k], i) => { p.set(a, .02, b); q.setFromEuler(new THREE.Euler(0, k ? Math.PI / 2 : 0, 0)); s.set(.35, .04, 3); dashM.setMatrixAt(i, m.compose(p, q, s)); }); }
world.add(dashM);
// carreteras asfaltadas por donde va el tráfico (cintas continuas sin picos en las curvas): anillo exterior e interior
{
  const roadRibbon = (h, r, w, y, c) => {
    const P = ringPath(h, 1, r), segs = P.segs, n = segs.length;
    const pos = new Float32Array((n + 1) * 6), nor = new Float32Array((n + 1) * 6), idx = new Uint16Array(n * 6);
    for (let i = 0; i <= n; i++) {
      const a = segs[(i - 1 + n) % n], b = segs[i % n];
      const n1x = -a.dz, n1z = a.dx, n2x = -b.dz, n2z = b.dx;
      let mx = n1x + n2x, mz = n1z + n2z; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
      const sc = Math.min(1.5, 1 / Math.max(.5, mx * n2x + mz * n2z)) * (w / 2);
      const px = b.ax, pz = b.az, o = i * 6;
      pos[o] = px - mx * sc; pos[o + 1] = y; pos[o + 2] = pz - mz * sc;
      pos[o + 3] = px + mx * sc; pos[o + 4] = y; pos[o + 5] = pz + mz * sc;
      nor[o + 1] = nor[o + 4] = 1;
      if (i < n) { const j = i * 6, v = i * 2; idx[j] = v; idx[j + 1] = v + 1; idx[j + 2] = v + 2; idx[j + 3] = v + 1; idx[j + 4] = v + 3; idx[j + 5] = v + 2; }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const mesh = new THREE.Mesh(geo, floorMat(mat(c).clone())); mesh.userData.dyn = true; world.add(mesh);
  };
  for (const [hc, R, W, two] of [[203, 13, 14, true], [113, 9, 8, false]]) {
    roadRibbon(hc, R, W + 1.4, .035, 0xb8bcc6);                                                 // bordillo/arcén continuo
    roadRibbon(hc, R, W, .052, 0x2a2c33);                                                       // asfalto continuo sin cortes en curva
    for (const k of [-1, 1]) roadRibbon(hc + k * (W / 2 - .5), R + k * (W / 2 - .5), .26, .068, 0xf4f4f0);   // bordes blancos
    if (two) { const P = ringPath(hc, 1, R); for (let s0 = 0; s0 < P.len; s0 += 6) { const q = pathAt(P, s0); part(world, .25, .012, 3, 0xf4f4f0, q.x, .068, q.z, false).rotation.y = q.yaw; } }
  }
}
await stage(.5, RAND);
GB.reindex(); GS.reindex();   // con la rejilla puesta, las consultas de flowRails no recorren el mapa entero (el mapa aún crece: después se quita)
flowRails({ boxesNear: (x, z, out) => GB.near(x, z, out), surfsNear: (x, z, out) => GS.near(x, z, out), rails, railGeo, groundH, onRoad, keep: FIX.letters || [] });   // finales limpios: ninguna barra te suelta contra un muro (src/flow.js)
GB.invalidate(); GS.invalidate();
fixRails(rails, railGeo);
buildRails();
// entorno exterior completo: metrópolis ortogonal en 3 cinturones + montañas vóxel de Chongqing + autopistas con tráfico + 2 puentes atirantados + bahía sur viva
const HORIZON_CITY = createCityHorizon({ world, BOX, grad, seeded, WORLD, SOUTH_LIMIT });
const VISTAS = createCityVistas({ world, BOX, grad, seeded, WORLD, SOUTH_LIMIT });
const skyBeacons = [...HORIZON_CITY.skyBeacons, ...VISTAS.skyBeacons];
// nubes vóxel estilizadas flotando sobre la ciudad (ocultas en el minimapa aéreo)
const CLOUDS = (() => {
  const g = new THREE.Group(); g.userData.dyn = true; g.userData.noMini = true; world.add(g);
  const rng = seeded(88421), topM = new THREE.MeshBasicMaterial({ color: 0xf6f8fc, fog: true }), botM = new THREE.MeshBasicMaterial({ color: 0xd0dced, fog: true });
  const sharedM = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, fog: true });
  const list = [];
  for (let i = 0; i < 20; i++) {
    const cg = new THREE.Group(); cg.userData.dyn = true; cg.userData.noMini = true;
    const w = 26 + rng() * 32, d = 14 + rng() * 18, h = 5 + rng() * 4;
    part(cg, w, h * .55, d, 0, 0, 0, 0, false, botM);
    part(cg, w * .72, h * .8, d * .78, 0, -w * .1, h * .55, 0, false, topM);
    part(cg, w * .48, h * .95, d * .64, 0, w * .18, h * .75, d * .08, false, topM);
    part(cg, w * .38, h * .65, d * .55, 0, -w * .28, h * .38, -d * .1, false, topM);
    bake(cg, { geo: BOX });
    cg.traverse(o => { if (o.isMesh) { o.material = sharedM; o.userData.noMini = true; } });
    cg.position.set((rng() - .5) * 900, 145 + rng() * 65, (rng() - .5) * 900);
    g.add(cg); list.push({ cg, v: 2.2 + rng() * 2.8 });
  }
  return { g, list, topM, botM, mat: sharedM };
})();
// conos
const cones = [];
function cone(x, z) {
  const g = new THREE.Group(); part(g, .7, .12, .7, 0xe86a20, 0, .06, 0); part(g, .44, .3, .44, 0xf07a1c, 0, .27, 0); part(g, .34, .14, .34, 0xf4f4e8, 0, .49, 0); part(g, .24, .22, .24, 0xf07a1c, 0, .67, 0);
  g.position.set(x, groundH(x, z, 1), z); g.userData.dyn = true; world.add(g); cones.push({ g, home: g.position.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), fly: false });
}
for (const [x, z] of CITY.cones) cone(x, z);

carSetup({ grad });   // antes del tráfico: sus coches de calle usan lunas toon
// ---- aparcamientos de clase (anchors 'parking' de la ciudad): coches del taller aparcados; encima se aterriza y a más de 13 m/s salen volando ----
function parkHit(x, z) {
  if (MODES.over) return;
  for (const P of PARKED) {
    if (P.fly || Math.abs(x - P.x) > P.box.hw + 2.6 || Math.abs(z - P.z) > P.box.hd + 2.6 || Math.hypot(x - P.x, z - P.z) > Math.max(P.box.hw, P.box.hd) + 2.4) continue;   // margen: el morro del coche
    P.fly = { vx: S.vx * .7 + rnd(-3, 3), vy: rnd(7, 11), vz: S.vz * .7 + rnd(-3, 3), rx: rnd(-6, 6), rz: rnd(-6, 6) }; P.t = simT; P.box.h = 0;
    score += 150; S.vx *= .91; S.vz *= .91; S.trauma = Math.min(1, S.trauma + .35); pop('¡APARCADO! +150', '#f2c230');
    AU.sfx('smash', 'metal', P.x, .8, P.z, 1.4); AU.sfx('crash', .7);
    for (let i = 0; i < 16; i++) spawn(i % 3 ? 0x3a3a46 : 0xf4f4ec, V(P.x + rnd(-1.5, 1.5), rnd(.4, 1.4), P.z + rnd(-1.5, 1.5)), V(S.vx * rnd(.2, .6) + rnd(-4, 4), rnd(3, 8), S.vz * rnd(.2, .6) + rnd(-4, 4)), rnd(.7, 1.2), rnd(.2, .4), { g: 26 });
  }
}
const PARKED = (() => {
  const keep = Math.random, out = [];
  for (const a of CITY.anchors.filter(a => a.type === 'parking')) {
    seedAt('g:aparc:' + a.seed);
    a.spots.forEach(([x, z], k) => {
      const C = makeCar(part, { persist: false }); C.setClase(a.cls); if (k) C.random();   // la primera plaza: el coche de serie de la clase
      const g = C.car, yaw = a.rho + (k % 2 ? -1 : 1) * Math.PI / 2; g.position.set(x, 0, z); g.rotation.y = yaw; g.userData.dyn = true; world.add(g);
      const along = Math.abs(Math.sin(yaw)) > .7071, box = { x, z, hw: along ? 2.3 : 1.05, hd: along ? 1.05 : 2.3, h: 1.45, floor: true };
      boxes.push(box); out.push({ C, cls: a.cls, g, x, z, yaw, box, fly: null, t: 0 });
    });
  }
  Math.random = keep; return out;
})();
// textura del haz de faros en el suelo (compartida entre el jugador y el tráfico de noche)
const beamTex = (() => { const W = 32, H = 64, d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = y / (H - 1), hw = .12 + .88 * v, u = Math.abs(x + .5 - W / 2) / (W / 2), i = (y * W + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.max(0, 1 - u / hw) ** .8 * (1 - v) ** 1.4 * Math.min(1, v * 6)); }
  const t = new THREE.DataTexture(d, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
seedAt('g:traffic'); const TRAFFIC = makeTraffic({ world, boxes, surfs, rails, M: CITY.M, beamTex, blip: (x, z, cls) => AU.sfx('honk', x, 1.2, z, cls), seedAt, mkCar: () => { const C = makeCar(part, { persist: false }); C.random(true); return C; } }); TRAFFIC.update(0, null);   // coches lentos: obstáculo, y la grúa hace de rampa

// ================= LOCURAS: barra infinita, edificio que se dobla, grúa imán y el jefe =================
const smooth = t => t * t * (3 - 2 * t);
function drawPoly(parent, pts, Mt, th = .3) {   // barra dibujada a partir de puntos [x, z, h] (en coordenadas del padre)
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, ah] = pts[i], [bx, bz, bh] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); if (len < .01) continue;
    const o = new THREE.Group(); o.position.set((ax + bx) / 2, (ah + bh) / 2, (az + bz) / 2); o.rotation.order = 'YXZ'; o.rotation.set(-Math.atan((bh - ah) / len), Math.atan2(bx - ax, bz - az), 0); parent.add(o);
    const L = Math.hypot(len, bh - ah) + .1, add = (m, w, l) => { const e = new THREE.Mesh(BOX, m); e.scale.set(w, w, l); o.add(e); return e; };
    add(Mt.r, th, L); add(Mt.i, th + .09, L + .09); if (Mt.g) add(Mt.g, th * 4, L);
    for (let s = 1.5; s < L - 1; s += 4) add(Mt.s, th + .02, .5).position.z = s - L / 2;
  }
}
// ---- barra infinita (siempre visible: sin niebla y con halo) ----
{ const Mt = { r: new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false }), i: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, fog: false }), s: new THREE.MeshBasicMaterial({ color: 0x2a2a36, fog: false }),
    g: new THREE.MeshBasicMaterial({ color: 0xfff0a0, fog: false, transparent: true, opacity: .25, depthWrite: false }) };
  const pts = RING.segs.map(g => [g.ax, g.az, g.ah]); pts.push(pts[0]); drawPoly(world, pts, Mt, .55); }

// ---- edificio que se dobla: dos torres que, al acercarte, curvan su base en un half pipe gigante ----
const BENDS = CITY.anchors.filter(a => a.type === 'bend').map(a => {
  const R = 12, dm = R * .96, Hc = qpH(R, dm), Wl = 42, Hb = 58, back = 25, N = 12, g = new THREE.Group(); g.position.set(a.cx, 0, a.cz); g.rotation.y = a.rho; g.userData.dyn = true; world.add(g);
  const sides = [1, -1].map((sd, si) => {
    const Y = a.rho + sd * Math.PI / 2, col = si ? 0xa8a49c : 0x9aa0ac;
    const surf = { k: 'q', x: a.cx, z: a.cz, yaw: Y, w: Wl, R, dm, Hc, end: dm + 3, s: Math.sin(Y), c: Math.cos(Y) };
    const box = { h: Hb, floor: false, dyn: true }; boxes.push(box);
    const face = f => { const lx = sd * (f + back) / 2; box.x = a.cx + lx * a.c; box.z = a.cz - lx * a.s; box.hw = (a.odd ? Wl : back - f) / 2; box.hd = (a.odd ? back - f : Wl) / 2; };
    face(dm);   // doblado, la pared retrocede 3 m: el coche llega al labio del tubo sin chocar
    const up = new THREE.Group(); up.position.set(sd * dm, Hc, 0); g.add(up);
    const uw = back - dm, uh = Hb - Hc;
    part(up, uw, uh, Wl, col, sd * uw / 2, uh / 2, 0);
    for (let y = 4; y < uh - 3; y += 4.5) {
      part(up, uw + .12, 1.5, Wl + .12, 0x2c4866, sd * uw / 2, y, 0, false);
      part(up, uw + .18, 1.0, 4.2, 0x86cae6, sd * uw / 2, y + .06, ((y * 3) % 28) - 14, false);   // reflejo en cristal
    }
    for (const sz of [-Wl / 2 + .4, -12, 0, 12, Wl / 2 - .4]) part(up, uw + .24, uh, .55, si ? 0x8c8880 : 0x7e8492, sd * uw / 2, uh / 2, sz, false);   // pilastras y parteluces
    part(up, uw + .4, .45, Wl + .4, 0x747886, sd * uw / 2, uh - .2, 0, false);                    // cornisa
    part(up, uw * .5, 2.8, Wl * .4, 0x7e828e, sd * uw * .5, uh + 1.4, 0);
    part(up, 2, 1.2, 2.4, 0xc4c8d0, sd * uw * .5, uh + .6, Wl * .28);                             // climatizador
    part(up, .35, 8, .35, 0x6a7080, sd * uw * .5, uh + 6.8, 0, false);
    part(up, .5, .5, .5, 0, sd * uw * .5, uh + 11, 0, false, glow(0xff3040));                     // baliza roja
    part(up, .5, .4, Wl + .1, RAIL, sd * .25, .2, 0, false);
    const slabs = [];
    for (let k = 0; k < N; k++) {
      const y0 = k * Hc / N, y1 = (k + 1) * Hc / N, ym = (y0 + y1) / 2;
      const m = part(g, 1, y1 - y0, Wl, k % 3 === 1 ? 0x3a4a6a : col, 0, (y0 + y1) / 2, 0), hl = g.children.at(-1);
      slabs.push({ m, hl, uB: Math.sqrt(Math.max(0, R * R - (R - ym) ** 2)) });
    }
    surf.off = true; surfs.push(surf);   // el tubo solo existe con el edificio doblado (se enciende/apaga con .off)
    return { sd, surf, up, slabs, face };
  });
  const B = { a, sides, dm, back, e: 0, tgt: 0, on: false };
  B.set = e => { for (const S of sides) { for (const sl of S.slabs) { const f = dm + (sl.uB - dm) * e, d = back - f, x = S.sd * (f + back) / 2; sl.m.scale.x = d; sl.m.position.x = x; sl.hl.scale.x = d + .09; sl.hl.position.x = x; } S.up.rotation.z = S.sd * .09 * e; } };
  B.set(0); return B;
});
function bendStep(dt, live) {
  for (const B of BENDS) {
    const tgt = live && Math.hypot(S.x - B.a.cx, S.z - B.a.cz) < 72 ? 1 : 0;
    if (tgt && !B.tgt) { pop('¡EL EDIFICIO SE DOBLA!', '#ff1f3d'); AU.sfx('bend', B.a.cx, 12, B.a.cz); S.trauma = Math.min(1, S.trauma + .35); }
    B.tgt = tgt; const e0 = B.e; B.e = clamp(B.e + (tgt ? 1 : -1) * dt / 1.3, 0, 1);
    if (B.e !== e0) { B.set(smooth(B.e)); if (tgt && Math.random() < .5) S.trauma = Math.min(1, S.trauma + dt * .6); }
    const on = B.e > .97;
    if (on !== B.on) { B.on = on; for (const sd of B.sides) { sd.surf.off = !on; sd.face(on ? B.dm + 3 : B.dm); } }
  }
}

// ---- grúa imán (polígono): te atrapa en el aire, gira y te lanza como catapulta a otro barrio ----
seedAt('g:crane'); const CRANE = (() => {
  const a = CITY.anchors.find(a => a.type === 'crane'); if (!a) return null;
  const top = 34, magY = 11, arm = Math.hypot(a.gx - a.mx, a.gz - a.mz), idle = Math.atan2(a.gx - a.mx, a.gz - a.mz);
  const head = new THREE.Group(); head.position.set(a.mx, top, a.mz); head.rotation.y = idle; head.userData.dyn = true; world.add(head);
  part(head, 2.4, 2.4, arm + 4, 0xe8b02e, 0, 1.2, (arm + 4) / 2 - 2);
  for (let z = 2; z < arm; z += 4) part(head, 2.5, .5, .5, 0xc83a2e, 0, 2.2, z, false);
  part(head, 2, 1.6, 10, 0xe8b02e, 0, 1, -6); part(head, 3.4, 3, 3.4, 0x5a5e66, 0, .2, -10); part(head, 3, 2.6, 3, 0xf4f4e8, 0, -1.4, 2.2); part(head, .8, 7, .8, 0xe8b02e, 0, 4.5, 0);
  part(head, 2.6, .8, 2.6, 0x3a3a46, 0, -.4, arm); part(head, .16, top - magY - 1, .16, 0x1a1a24, 0, -(top - magY) / 2, arm, false);
  const mag = new THREE.Group(); mag.position.set(0, magY - top, arm); head.add(mag);
  part(mag, 5, 1.4, 5, 0x2a2a36, 0, 0, 0); part(mag, 5.1, .4, 5.1, 0xc83a2e, 0, .3, 0, false);
  const gm = new THREE.MeshBasicMaterial({ color: 0x8ad8f0 }); part(mag, 4.4, .2, 4.4, 0, 0, -.8, 0, false, gm).userData.dyn = true;   // cambia de color: no se fusiona
  const roof = CITY.anchors.find(a => a.type === 'roof');
  // la barra se coge en z = 75: hacia z = 40 el vuelo atravesaba la torre de 63 m de (224, 100)
  const cat = [{ n: 'BARRA INFINITA', x: 200, z: 75, ring: true }, { n: 'PARQUE', x: 0, z: 0, h: 0, apex: 105 }];
  if (roof) cat.push({ n: 'PUERTO', x: roof.x, z: roof.z, h: roof.h, apex: 115 });
  return { a, magY, arm, idle, th: idle, cd: 0, n: 0, head, gm, cat };
})();
const magPos = th => [CRANE.a.mx + Math.sin(th) * CRANE.arm, CRANE.magY - 1.9, CRANE.a.mz + Math.cos(th) * CRANE.arm];
const FIXED_DT = 1 / 60, DT = FIXED_DT;
function magStep(dt) {
  const m = S.mag, C = CRANE, P = .45, SW = 1.25; m.t += dt;
  if (m.t < P) { const k = smooth(m.t / P), [x, y, z] = magPos(C.th); S.x = m.x0 + (x - m.x0) * k; S.y = m.y0 + (y - m.y0) * k; S.z = m.z0 + (z - m.z0) * k; S.yaw += dt * 4; }
  else { const k = smooth(Math.min(1, (m.t - P) / SW)); C.th = m.th0 + angDiff(m.th1, m.th0) * k; [S.x, S.y, S.z] = magPos(C.th); S.yaw += dt * 6 * (1 - k); }
  C.head.rotation.y = C.th; S.vx = S.vy = S.vz = 0; S.w = 0; S.grounded = false; S.airT = 0; S.trick = null; S.vflip = null;
  if (m.t < P + SW) return;
  const tg = m.tg; let ty = tg.h, apex = tg.apex;
  if (tg.ring) { ty = railNear(RING, tg.x, tg.z).h - .25; apex = ty + 14; }
  const vy0 = Math.sqrt(2 * G * Math.max(1, apex - S.y)), T = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 - 2 * G * (ty - S.y)))) / G;
  S.vx = (tg.x - S.x) / T; S.vz = (tg.z - S.z) / T; S.vy = vy0 + .5 * G * DT;   // corrige el integrador (Euler semi-implícito)
  S.yaw = Math.atan2(S.vx, S.vz); S.mag = null; S.cat = true; S.railCd = .5; S.trauma = Math.min(1, S.trauma + .6); C.cd = 3.5;
  showTrick('CATAPULTA', addCombo('IMÁN', 300)); pop('→ ' + tg.n, '#fff'); AU.sfx('catapult', S.x, S.y, S.z);
}
// punto del vuelo de la catapulta hacia tg a 0,55 s de soltarte (mismo cálculo que magStep): ahí flota la letra
function catSpot(tg, tq = .55) {
  const C = CRANE, [x0, y0, z0] = magPos(Math.atan2(tg.x - C.a.mx, tg.z - C.a.mz)); let ty = tg.h, apex = tg.apex;
  if (tg.ring) { ty = railNear(RING, tg.x, tg.z).h - .25; apex = ty + 14; }
  const vy0 = Math.sqrt(2 * G * Math.max(1, apex - y0)), T = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 - 2 * G * (ty - y0)))) / G;
  return { x: x0 + (tg.x - x0) * tq / T, y: y0 + vy0 * tq - G * tq * tq / 2 + .6, z: z0 + (tg.z - z0) * tq / T };
}
function craneStep(dt, live) {
  const C = CRANE; if (!C) return;
  C.cd -= dt; if (!(live && S.mag)) { C.th += angDiff(C.idle, C.th) * Math.min(1, dt * 1.2); C.head.rotation.y = C.th; }
  const ready = C.cd <= 0 && Math.abs(angDiff(C.idle, C.th)) < .05; C.gm.color.setHex(ready ? 0x8ad8f0 : 0x3a4a5a);
  if (!live || !ready || S.mag || S.grounded || S.grind || S.wall || S.lip || LOC.ridingApex()) return;
  const [x, y, z] = magPos(C.th);
  if (Math.hypot(S.x - x, S.z - z) < 7 && S.y > 1.5 && S.y < y + 4) {
    const tg = C.cat[C.n++ % C.cat.length];
    S.mag = { t: 0, x0: S.x, y0: S.y, z0: S.z, th0: C.th, th1: Math.atan2(tg.x - C.a.mx, tg.z - C.a.mz), tg }; S.cat = false;
    if (S.drifting) endDrift(true); pop('¡IMÁN!', '#fff'); AU.sfx('magGrab', S.x, S.y, S.z);
  }
}

// ---- el jefe: EL GRAN BICHO, un estegosaurio gigante que da vueltas por las calles del parque; no se le derrota, se le grinda ----
// Barras: suben por la cola a cada flanco del lomo y bajan al cuello. Plataforma: el lomo plano sobre las caderas (entre las placas).
seedAt('g:boss'); const BOSS = (() => {
  const P = ringPath(40, 1, 14), g = new THREE.Group(); g.userData.dyn = true; world.add(g);
  // perfil del lomo: altura de arriba según z (caderas arriba, hombros más bajos)
  const TOP = [[-15, 12.6], [-9, 16], [1, 16], [6, 14.6], [10, 12.6], [13, 11]], top = z => { for (let i = 1; i < TOP.length; i++) if (z <= TOP[i][0]) { const [a, ha] = TOP[i - 1], [b, hb] = TOP[i], t = (z - a) / (b - a); return ha + (hb - ha) * t; } return TOP.at(-1)[1]; };
  const { legs, head, jaw, lids, heart } = makeStego({ part, glow, grad, g, top });   // el dibujo, en src/beasts.js
  // barras: suben por la cola, recorren el flanco del lomo (arriba, en el borde) y bajan por el cuello
  const Mt = { r: mat(RAIL), i: HULL, s: mat(0x2a2a36) };
  const side = sx => [[sx * 1.2, -36.5, 1.5], [sx * 1.8, -30, 4.6], [sx * 2.8, -23.5, 9.4], [sx * 3.9, -18.5, 12.3], [sx * 5.2, -12, 14.6], [sx * 5.2, -8, 16.3], [sx * 5.2, 1, 16.3], [sx * 5.2, 6, 14.9], [sx * 5, 10, 12.9], [sx * 3, 15, 11.4], [sx * 2.4, 19, 9.6]];
  const rl = [side(-1), side(1)].map(pts => { railPath(pts, false, true); const r = rails.at(-1); r.own = r.boss = r.moving = r.dyn = true; r.lift = 22; drawPoly(g, pts, Mt); return { r, pts }; });
  const box = { x: 0, z: 0, hw: 1, hd: 1, h: 16, floor: true, dyn: true, off: true }; boxes.push(box);   // lomo plano de las caderas: solo existe cuando estás por encima
  for (const L of legs) { L.box = { x: 0, z: 0, hw: 1.9, hd: 1.9, h: L.h, floor: false, dyn: true }; boxes.push(L.box); }
  return { P, g, legs, rl, box, jaw, head, lids, heart, look: 0, blink: 3, s: 30, yaw: 0, ph: 0, seen: false, x: 0, z: 0, roar: 0, puff: 1 };
})();
function bossStep(dt, live) {
  const B = BOSS; B.s = (B.s + 4 * dt) % B.P.len;
  const q = pathAt(B.P, B.s), p2 = pathAt(B.P, B.s + 8), ty = Math.atan2(p2.x - q.x, p2.z - q.z);
  B.yaw += angDiff(ty, B.yaw) * Math.min(1, dt * 1.5);
  const dx = q.x - B.x, dz = q.z - B.z; B.x = q.x; B.z = q.z; B.g.position.set(q.x, 0, q.z); B.g.rotation.y = B.yaw;
  const c = Math.cos(B.yaw), s = Math.sin(B.yaw), toW = (x, z) => [q.x + x * c + z * s, q.z - x * s + z * c];
  for (const { r, pts } of B.rl) {
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
    r.segs.forEach((g, i) => { const [ax, az] = toW(pts[i][0], pts[i][1]), [bx, bz] = toW(pts[i + 1][0], pts[i + 1][1]); g.ax = ax; g.az = az; g.dx = (bx - ax) / g.len; g.dz = (bz - az) / g.len;
      mnx = Math.min(mnx, ax, bx); mxx = Math.max(mxx, ax, bx); mnz = Math.min(mnz, az, bz); mxz = Math.max(mxz, az, bz); });
    r.minx = mnx - 3.5; r.maxx = mxx + 3.5; r.minz = mnz - 3.5; r.maxz = mxz + 3.5;
  }
  [B.box.x, B.box.z] = toW(0, -4); B.box.hw = Math.abs(c) * 4.8 + Math.abs(s) * 5; B.box.hd = Math.abs(s) * 4.8 + Math.abs(c) * 5;
  B.box.off = !(live && S.y > 13);
  for (const L of B.legs) [L.box.x, L.box.z] = toW(L.x, L.z);
  // patas: paso pesado que hace temblar el suelo y patea los conos
  const ph0 = B.ph; B.ph += dt * 2.4;
  for (const L of B.legs) {
    L.lg.rotation.x = Math.sin(B.ph + L.off) * .22;
    if (Math.sin(ph0 + L.off) > 0 && Math.sin(B.ph + L.off) <= 0) {
      const [fx, fz] = toW(L.x, L.z + 1); dustRing(fx, 0, fz, 10, 6, .8);
      for (const cn of cones) if (!cn.fly && Math.hypot(cn.g.position.x - fx, cn.g.position.z - fz) < 5) { cn.fly = true; cn.v.set(rnd(-8, 8), 14, rnd(-8, 8)); cn.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)); }
      if (live) { const d = Math.hypot(S.x - fx, S.z - fz); if (d < 90) S.trauma = Math.min(1, S.trauma + .22 * (1 - d / 90)); if (d < 220) AU.sfx('bossStep', fx, 0, fz); }
    }
  }
  // respira: la mandíbula se entreabre, y al rugir se abre del todo
  B.roar = Math.max(0, B.roar - dt); B.jaw.rotation.x = .04 + .1 * Math.max(0, Math.sin(B.ph * .35)) + (B.roar > 0 ? .45 * Math.sin(Math.min(1, (1.6 - B.roar) / .25) * Math.PI / 2) * Math.min(1, B.roar / .3) : 0);
  // mira al coche si lo tiene cerca y delante, parpadea, y las placas se encienden de noche y al rugir
  { const wx = S.x - q.x, wz = S.z - q.z, a = angDiff(Math.atan2(wx, wz), B.yaw), near = live && Math.hypot(wx, wz) < 70 && Math.abs(a) < 1.6;
    B.look += ((near ? clamp(a, -.5, .5) : Math.sin(B.ph * .13) * .22) - B.look) * Math.min(1, dt * 2.5);
    B.head.rotation.set(Math.sin(B.ph * .5) * .05 - (B.roar > 0 ? .22 * Math.min(1, B.roar / .4) : 0), B.look, 0);
    if ((B.blink -= dt) < -.16) B.blink = 2 + Math.random() * 3.5; for (const l of B.lids) l.visible = B.blink < 0;
    B.heart.emissiveIntensity = clamp(LIGHT_C?.night || 0, 0, 1) * (.75 + .25 * Math.sin(B.ph * .8)) + (B.roar > 0 ? .7 * Math.min(1, B.roar) : 0); }
  if (!live) return;
  if ((B.puff -= dt) <= 0) { B.puff = 2 + Math.random() * 2;   // resoplido por la nariz
    if (Math.hypot(S.x - q.x, S.z - q.z) < 160) for (const x of [-1.2, 1.2]) { const [px, pz] = toW(x * .5 + Math.sin(B.look) * 8, 18.6 + Math.cos(B.look) * 8); for (let i = 0; i < 4; i++) spawn(0xd8d0e0, V(px, 6.9, pz), V(s * rnd(4, 8) + rnd(-1, 1), rnd(.5, 2), c * rnd(4, 8) + rnd(-1, 1)), rnd(1, 1.6), rnd(.6, 1), { drag: 1.5, grow: true }); } }
  const wx = S.x - q.x, wz = S.z - q.z, lx = wx * c - wz * s, lz = wx * s + wz * c, inside = Math.abs(lx) < 5 && lz > -9 && lz < 1;
  const d = Math.hypot(wx, wz); if (d < 75 && !B.seen) { B.seen = true; pop('¡EL GRAN BICHO!', '#ff1f3d'); AU.sfx('roar', q.x, 8, q.z); B.roar = 1.6; } else if (d > 130) B.seen = false;
  if (S.grind || S.mag || LOC.ridingApex()) return;
  if (inside && S.grounded && Math.abs(S.y - 16) < .5) { S.x += dx; S.z += dz; }   // de pie en su lomo: te lleva
  else if (S.y < 8.5) for (const L of B.legs) {   // por debajo se pasa entre las patas; si una pata te pisa, te aparta de un manotazo
    const ox = lx - L.x, oz = lz - L.z, dd = Math.hypot(ox, oz); if (dd > 2.6) continue;
    const ux = dd > .01 ? ox / dd : Math.sign(L.x) || 1, uz = dd > .01 ? oz / dd : 0, [nx, nz] = toW(L.x + ux * 3.4, L.z + uz * 3.4);
    S.x = nx; S.z = nz; const wx2 = ux * c + uz * s, wz2 = -ux * s + uz * c; S.vx += wx2 * 14; S.vz += wz2 * 14; S.vy = 9; S.grounded = false;
    S.trauma = Math.min(1, S.trauma + .7); pop('¡EL JEFE TE APARTA!', '#ff1f3d'); AU.sfx('shove', q.x, 14, q.z); if (S.drifting) endDrift(true); break;
  }
}
function loco(dt, live) { bendStep(dt, live); craneStep(dt, live); bossStep(dt, live); LOC.update(dt, live); }

// ---------- coche deportivo voxel modular (tipo Supra; piezas en src/car.js, taller con G) ----------
carSetup({ grad });   // lunas transparentes con el mismo sombreado toon
const CAR = makeCar(part), { car, tilt, inner, body, wheels, tailM, headM, tipL, tipR, exL, exR } = CAR; scene.add(car);
// ---- luces según la hora del día: haz de los faros, pilotos y farolas con charco de luz en el suelo ----
// el foco existe siempre (intensidad 0 de día): así no cambia el número de luces y no se recompilan los shaders al cambiar de estilo
const headL = new THREE.SpotLight(0xfff0d0, 0, 48, .5, .3, 0); headL.position.set(0, 1.05, 2.1); headL.target.position.set(0, -.4, 16); body.add(headL, headL.target);   // va con la carrocería: alumbra hacia donde mira el coche, también en el aire
const STAND = new THREE.SpotLight(0xffffff, 0); STAND.visible = false; scene.add(STAND);   // suplente del faro, apagado: se enciende al dibujar algo sin el coche (minimapa, reflejos), por lo mismo
let TAIL_REST = 0x9a1a28; const TAIL_BRK = 0xff3040;   // piloto trasero en reposo (más vivo de noche) y al frenar
// halos (faros, pilotos, freno y marcha atrás) y haz de los faros en el suelo de noche
const beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 16).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffe6b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
beam.position.z = 10; beam.visible = false; car.add(beam);
let PHL = 0; const headOf = c => PHL ? PHL === 3 ? 0 : 2.5 : c.head[1];   // luces a mano en el modo foto: 0 las de la hora, 1 encendidas, 2 y frenando, 3 apagadas
let tailArg = [false];   // lo último que se pidió: en pausa (modo foto) se repite al cambiar la luz
const tailSet = (brk, rev = false, gy = null) => {
  tailArg = [brk, rev, gy]; brk ||= PHL === 2;
  tailM.color.setHex(brk ? TAIL_BRK : TAIL_REST);
  const H = CAR.halo; if (!H) return;
  const n = LIGHT_C ? clamp(headOf(LIGHT_C) / 1.5, 0, 1) : 0;
  for (const sp of H.h) { sp.material.opacity = .1 + .65 * n; sp.material.color.setHex(0xfff0c8).multiply(_tint); }
  for (const sp of H.t) { sp.material.opacity = brk ? .9 : .06 + .4 * n; sp.scale.setScalar(sp.userData.s * (brk ? 1.3 : 1)); }
  for (const sp of H.r) sp.material.opacity = rev ? .85 : 0;
  beam.visible = n > 0 && gy != null && car.position.y - gy < 1.6;
  if (beam.visible) { beam.material.opacity = .3 * n; beam.material.color.setHex(0xffe6b0).multiply(_tint); beam.position.y = gy - car.position.y + .06; }
};
const CASAS = CITY.brk.list.filter(o => o.casa);
const LAMPS = CITY.brk.list.filter(o => o.lamp);
const poolTex = (() => { const N = 32, d = new Uint8Array(N * N * 4);   // charco por anillos (como el sombreado toon): centro, medio y borde
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x + .5 - N / 2, y + .5 - N / 2) / (N / 2), i = (y * N + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = r < .42 ? 255 : r < .7 ? 150 : r < .95 ? 70 : 0; }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const poolM = new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), poolM, Math.max(1, LAMPS.length)); pools.count = LAMPS.length;
pools.userData.dyn = true; pools.frustumCulled = false; pools.visible = false; cityWorld.add(pools);
const poolSync = () => { const m = new THREE.Matrix4(); LAMPS.forEach((o, i) => { m.makeTranslation(o.x, .08, o.z); if (o.broken) m.makeScale(0, 0, 0); pools.setMatrixAt(i, m); o._pb = o.broken; }); pools.instanceMatrix.needsUpdate = true; };
poolSync();
const poolStep = () => { if (pools.visible && LAMPS.some(o => o._pb !== o.broken)) poolSync(); };   // farola rota = sin charco
let LIGHT_C = null, POP_ON = false, CITYFX = null, CDET = null, DRONES = null; const _tint = new THREE.Color();   // último estilo de luces (para repintar al cambiar los faros en el taller)
const CCITY = createComboCity({ onStep: k => AU.sfx('cityUp', k), onBlackout: () => AU.sfx('cityOff') }); RND.setCombo(CCITY);   // la ciudad reacciona al combo
let _booted = false, _envT = performance.now() / 1000, _prevFlash = 0, _thunderT = 0;
envTick = () => {
  const now = performance.now() / 1000, dt = Math.min(.05, Math.max(0, now - _envT)); _envT = now;
  const allowCycle = _booted && !SEL.on && !RACE.on && !isRP() && !PHOTO?.ph && garageEl.hidden && !GR.on && mapEl.hidden && setEl.hidden;
  const inCity = _booted && !SEL.on && !RACE.on; FLOOR.uFlCalm.value = inCity || !_booted ? CCITY.calm() : 0; post.uniforms.uInkK.value = inCity ? .72 : 1;
  if (!inCity || isRP()) { if (CCITY.on) { CCITY.reset(); RND.repaint(); } }
  else if (running && !PHOTO?.ph && garageEl.hidden && mapEl.hidden && setEl.hidden && CCITY.tick(dt, S.combo ? S.combo.mult : 0, RND.quality.level > 1 ? .6 : 1)) RND.repaint();
  RND.tickSky(dt, now, allowCycle);
  const fl = RND.cycle?.flash || 0;
  if (fl > .45 && _prevFlash <= .45 && _thunderT <= 0) _thunderT = .55 + Math.random() * .9;
  _prevFlash = fl;
  if (_thunderT > 0) {
    _thunderT -= dt;
    if (_thunderT <= 0 && running && !isRP() && garageEl.hidden && !PHOTO?.ph) AU.sfx('thunder', .72 + Math.random() * .35);
  }
  if (typeof updateSkyClock === 'function') updateSkyClock();
  const wu = CITY.water?.userData?.u;
  if (wu) wu.uTime.value = now;
  if (CLOUDS && cityWorld.visible) for (const cl of CLOUDS.list) { cl.cg.position.x += cl.v * dt; if (cl.cg.position.x > 470) cl.cg.position.x = -470; }
  if (cityWorld.visible && !RACE.on) {
    HORIZON_CITY.update(dt, now);
    VISTAS.update(dt, now); SEALIFE.update(dt, now, camera.position, wu.uFoam.value); AIR.cull?.(); if (EX?.holo) lettersFx(dt);
    DRONES?.update(dt, camera.position);
    // niebla atmosférica adaptada a la altura: desde 108 m (Torre Apex / Sky-Rails) deja ver el skyline exterior y las montañas sin cortes bruscos
    if (LIGHT_C && !PHOTO?.fly && (!_booted || !SEL.on)) {
      const fogA = clamp(LIGHT_C.fogAmt || 0, 0, 1);
      const altBoost = clamp((camera.position.y - 22) * 2.5, 0, 260) * (1 - fogA);
      const tgtFar = LIGHT_C.fog[2] + (1 - fogA) * 440 + altBoost;
      const tgtNear = LIGHT_C.fog[1] + (1 - fogA) * 55;
      scene.fog.near = tgtNear;
      scene.fog.far = tgtFar;
      if (wu) { wu.uFogNear.value = tgtNear; wu.uFogFar.value = tgtFar; }
    }
    if (CITYFX) {
      const liveCity = running && !isRP() && garageEl.hidden && !PHOTO?.ph && mapEl.hidden;
      CITYFX.update(dt, liveCity, running ? S : null, camera.position);
      CDET?.update(dt, running ? S : null, liveCity, camera.position, RND.quality.level);
    }
  }
};
const _wSky = new THREE.Color(), _wSun = new THREE.Color(), _wNight = new THREE.Color(), _wFog = new THREE.Color(), _wCity = new THREE.Color();
const applyLights = c => {
  const h = headOf(c); LIGHT_C = c; POP_ON = h > 0; _tint.setHex(CAR.headTint);   // faros escamoteables: arriba cuando lucen
  headL.color.setHex(c.head[0]).multiply(_tint); headL.intensity = h;
  headM.color.setHex(h >= 1.5 ? 0xffeca0 : h > 0 ? 0xfff2b8 : 0xd4d0c2).multiply(_tint);   // de día los faros se ven apagados (crema mate); de noche lucen y brillan
  TAIL_REST = h > 0 ? 0xc81e30 : 0x9a1a28; if (tailM.color.getHex() !== TAIL_BRK) tailM.color.setHex(TAIL_REST);
  if (_booted && PHOTO?.ph) tailSet(...tailArg);   // con el juego parado nadie más apaga los halos y el haz
  CITY.M.lamp.color.setScalar(.72 + .28 * c.lamp);   // bombilla apagada = amarillo mate
  poolM.opacity = .42 * c.lamp; pools.visible = c.lamp > 0; if (pools.visible) poolSync();
  const night = c.night != null ? clamp(c.night, 0, 1) : (c.win ? 1 : 0);
  const nightAmt = clamp(Math.max(night, c.lamp || 0, c.head[1] / 2), 0, 1);
  const lit = Math.max(night * (1 - (c.dark || 0)), c.neon || 0);   // pantallas y ventanas: de noche o con combo; el apagón las corta
  TRAFFIC.setNight(nightAmt);
  if (CITYFX) CITYFX.setNight(nightAmt, lit);
  DRONES?.setNight(night);
  HORIZON_CITY.setNight(lit, c); AIR?.O?.setNight(lit);
  VISTAS.setNight(lit, c);
  // niebla atmosférica ampliada para el skyline exterior y montañas (sin tocar NIEBLA ESPESA ni carreras)
  if (!_booted || (!RACE.on && !PHOTO?.fly && !SEL.on)) {
    const fogA = clamp(c.fogAmt || 0, 0, 1);
    const altBoost = clamp((camera.position.y - 22) * 2.5, 0, 260) * (1 - fogA);
    scene.fog.near = c.fog[1] + (1 - fogA) * 55;
    scene.fog.far = c.fog[2] + (1 - fogA) * 440 + altBoost;
  }
  // mar animado y nubes vóxel adaptados de forma continua a la hora del día y clima
  const wu = CITY.water?.userData?.u;
  if (wu) {
    wu.uFogColor.value.setHex(c.fog[0]); wu.uFogNear.value = scene.fog.near; wu.uFogFar.value = scene.fog.far;
    if (wu.uSunDir && c.sunDir) wu.uSunDir.value.set(...c.sunDir).normalize();
    if (wu.uMoonDir && c.moonDir) wu.uMoonDir.value.set(...c.moonDir).normalize();
    if (wu.uSunCol) wu.uSunCol.value.setRGB(...c.sky[3]);
    if (wu.uNight) wu.uNight.value = night;
    if (wu.uCityCol) wu.uCityCol.value.setRGB(...(c.cityGlow || [.25, .85, 1]));
    _wSky.setRGB(...c.sky[1]); _wSun.setRGB(...c.sky[3]);
    wu.uStorm.value = clamp((c.storm || 0) + (c.rain || 0) * .5, 0, 1); wu.uRain.value = c.rain || 0; wu.uSkyA.value.setRGB(...c.sky[0]); wu.uSkyB.value.setRGB(...c.sky[1]);
    wu.uDeep.value.setHex(0x1d5b8e).lerp(_wSky, .18).lerp(_wNight.setHex(0x0c1a34), night);
    wu.uMid.value.setHex(0x2d7cb0).lerp(_wSky, .22).lerp(_wNight.setHex(0x162c52), night);
    wu.uLight.value.setHex(0x54a8d6).lerp(_wSun, .2).lerp(_wNight.setHex(0x284c7c), night);
    wu.uFoam.value.setHex(0xe2f6ff).lerp(_wSun, .25).lerp(_wNight.setHex(0x7ac8e8), night);
  }
  if (CLOUDS) {
    const storm = clamp(c.storm || 0, 0, 1), fogA = clamp(c.fogAmt || 0, 0, 1), fl = clamp(c.flash || 0, 0, 1);
    _wSky.setRGB(...c.sky[0]); _wSun.setRGB(...c.sky[3]); _wFog.setHex(c.fog[0]);
    _wCity.setRGB(...(c.cityGlow || c.sky[0]));
    // de día: nubes luminosas teñidas por el sol; de noche: silueta oscura azul noche con leve brillo urbano (nunca blancas)
    CLOUDS.topM.color.copy(_wSky).lerp(_wSun, .52).multiplyScalar(.98);
    _wNight.setRGB(...c.sky[1]).lerp(_wSky, .5).multiplyScalar(1.15);   // luz de luna por arriba
    CLOUDS.topM.color.lerp(_wNight, night);
    CLOUDS.botM.color.setRGB(...c.sky[1]).lerp(CLOUDS.topM.color, .4).multiplyScalar(.88);
    _wNight.setRGB(...c.sky[2]).lerp(_wCity, .3).multiplyScalar(.62);
    CLOUDS.botM.color.lerp(_wNight, night);
    if (storm > .01) {
      CLOUDS.topM.color.lerp(_wNight.setHex(0x242c3c), storm * .68);
      CLOUDS.botM.color.lerp(_wNight.setHex(0x161c28), storm * .74);
    }
    if (fogA > .01) {
      CLOUDS.topM.color.lerp(_wFog, fogA * .82);
      CLOUDS.botM.color.lerp(_wFog, fogA * .88);
    }
    if (fl > .005) {
      CLOUDS.topM.color.lerp(_wNight.setHex(0xc8dcff), fl * .45);
      CLOUDS.botM.color.lerp(_wNight.setHex(0x9ab4e8), fl * .38);
    }
    if (CLOUDS.mat) CLOUDS.mat.color.copy(CLOUDS.topM.color);
  }
};
RND.setLights(applyLights);
setLook(RND.getLook());
// ---- neón de bajos (charco de luz bajo el coche), color del neón según su modo, discos al rojo y faros escamoteables ----
const ugTex = (() => { const N = 32, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x + .5 - N / 2, y + .5 - N / 2) / (N / 2), i = (y * N + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = r < .45 ? 230 : r < .72 ? 130 : r < .95 ? 50 : 0; }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const ugM = new THREE.MeshBasicMaterial({ map: ugTex, color: 0x40e0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
const UG = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6).rotateX(-Math.PI / 2), ugM); UG.visible = false; UG.renderOrder = 2; scene.add(UG);
const FXC = { heat: 0, pop: 0, brk: false }, _nc = new THREE.Color(), _nc2 = new THREE.Color(), _hot = new THREE.Color(0xff5a10), _cold = new THREE.Color(0x3a3a44);
function carFx(dt) {
  const c = CAR.cfg, t = performance.now() / 1000, gar = !garageEl.hidden || GR.on;
  _nc.setHex(CAR.neonHex); let k = 1;
  if (c.neonModo === 'respira') k = .4 + .6 * (.5 + .5 * Math.sin(t * 2.6));
  else if (c.neonModo === 'motor') k = .35 + .65 * clamp(gar ? GR.spin / 60 : Math.hypot(S.vx, S.vz) / VMAX * .7 + (K.KeyW ? .3 : 0), 0, 1);
  else if (c.neonModo === 'arcoiris') _nc.setHSL((t * .15) % 1, 1, .6);
  else if (c.neonModo === 'combo') { const m = S.combo ? S.combo.mult : 0; if (m) _nc.setHSL((.55 + m * .08) % 1, 1, .6); else k = .55; }   // cada multiplicador, otro color
  else if (c.neonModo === 'trucos') { if ((S.trick && !S.trick.done) || GR.trick || S.grind) _nc.setHex(0xffffff); else k = .7; }
  else if (c.neonModo === 'derrape') k = S.drifting ? 1 + .25 * Math.sin(t * 9) : .3;
  else if (c.neonModo === 'freno') { if (FXC.brk) _nc.setHex(0xff2030); else k = .8; }
  else if (c.neonModo === 'dos') _nc.lerp(_nc2.setHex(accentOf(c)), .5 + .5 * Math.sin(t * 1.8));   // va y viene del color de neón al de acento
  if (PHL === 3) k = 0; else if (PHL) k = Math.max(k, .9);
  CAR.neonM.color.copy(_nc).multiplyScalar(k);
  const on = PHL !== 3 && c.neon !== 'ninguno' && running && !SEL.on && car.visible; UG.visible = on;
  if (on) {   // el charco se apaga con la altura: en el taller (flotando) luce poco y al aterrizar se enciende
    const gh = groundH(car.position.x, car.position.z, car.position.y + 1), h = car.position.y - gh;
    UG.position.set(car.position.x, gh + .06, car.position.z); UG.rotation.y = car.rotation.y; ugM.color.copy(CAR.neonM.color); ugM.opacity = .9 * clamp(1 - h / 6, 0, 1);
  }
  const brake = gar ? (K.KeyS || K.Space) && Math.abs(GR.spin) > 4 : (K.KeyS || K.Space) && S.grounded && Math.hypot(S.vx, S.vz) > 6; FXC.brk = brake;
  FXC.heat = clamp(FXC.heat + (brake ? dt * 1.6 : -dt * .5), 0, 1); CAR.discM.color.copy(_cold).lerp(_hot, FXC.heat);
  FXC.pop += ((POP_ON ? 1 : 0) - FXC.pop) * Math.min(1, dt * 5); CAR.setPop(FXC.pop);
  CAR.tick(t, dt, gar ? .3 + clamp(GR.spin / 60, 0, .7) : clamp(Math.hypot(S.vx, S.vz) / VMAX * .75 + (S.drifting ? .3 : 0) + (S.boost > 0 ? .4 : 0), 0, 1));
}
// efectos propios de cada clase: humo de diésel, petardazos, confeti y pompas
const CFX = { thr: false, t: 0 };
function classFx(dt, spd, thr, slide) {
  const cl = CAR.cfg.clase, ex = () => (Math.random() < .5 ? exL : exR).getWorldPosition(V()), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
  if (cl === 'truck' && thr && S.grounded && Math.random() < (spd < 12 ? .7 : .25)) { const g = .18 + Math.random() * .14; spawn(new THREE.Color(g, g, g * 1.1).getHex(), ex(), V(rnd(-.6, .6) - fx * 2, rnd(2, 3.5), rnd(-.6, .6) - fz * 2), rnd(.7, 1.1), rnd(.3, .55), { drag: 1.5, grow: true }); }
  if (cl === 'deportivo' && CFX.thr && !thr && spd > 15) CFX.al = .25;   // antidesfase al soltar gas: llamaradas azules durante un cuarto de segundo
  if (CFX.al > 0) { CFX.al -= dt; if (cl === 'deportivo') for (let i = 0; i < 3; i++) spawn([0xffffff, 0x8ad8f0, 0x3a8af0][i % 3], ex(), V(-fx * rnd(3, 6), rnd(0, 1), -fz * rnd(3, 6)), .25, .22, { basic: true }); }
  if (cl === 'clasico' && thr && S.grounded && spd < 10 && Math.random() < .15) spawn(0x9a9aa4, ex(), V(rnd(-.4, .4) - fx, rnd(.6, 1.2), rnd(-.4, .4) - fz), 1.2, .35, { drag: 1, grow: true });   // humito de carburador
  CFX.thr = thr;
}
function confetti(n = 30) { if (CAR.cfg.clase !== 'rarezas') return; const p = car.position; for (let i = 0; i < n; i++) spawn(new THREE.Color().setHSL(Math.random(), .95, .6).getHex(), V(p.x, p.y + 1.4, p.z), V(rnd(-5, 5), rnd(4, 9), rnd(-5, 5)), rnd(.9, 1.5), .12, { g: 9, drag: .8, basic: true }); }
function carChanged() {
  if (GR.on && GR.hu !== CAR.cfg.huella) { GR.hu = CAR.cfg.huella; GR.demo = trailOn() ? 0 : null; TRL.clear(); }
  AU.setCar(CAR.cfg); if (LIGHT_C) applyLights(LIGHT_C); rememberCar(); CREATOR?.mine();   // modo creador: este pasa a ser «tu coche» (al salir vuelve este)
  if (RACE.on && RACE.cls && CAR.cfg.clase !== RACE.cls) { RACE.cls = null; zoneMsg('CARRERA LIBRE'); }   // cambiar de clase en plena copa la convierte en libre
}   // voz del motor y color de faros del coche recién montado
// paracaídas: cuelga del coche (solo gira con el rumbo, no con los trucos); se abre a media caída en los saltos muy altos
const CHUTE_MIN = 24, CHUTE_VY = -5.5;   // caída mínima (m) desde el punto más alto para que se abra; velocidad de bajada con él abierto
const CHUTE = new THREE.Group(), canopy = new THREE.Group(); CHUTE.add(canopy); car.add(CHUTE); CHUTE.visible = false;
{
  const R = 4.6, TOP = 7.6, cols = [0xd83a4a, 0xf4f4ec, 0xf2c230, 0xf4f4ec, 0xf2c230, 0xf4f4ec, 0xd83a4a], ends = [];
  for (let i = -3; i <= 3; i++) {
    const a = i * .28, p = new THREE.Group(); p.position.set(Math.sin(a) * R, TOP + (Math.cos(a) - 1) * R, 0); p.rotation.z = -a; canopy.add(p);
    part(p, 1.34, .18, 3.9, cols[i + 3], 0, 0, 0); part(p, 1.36, .06, .2, 0x34343e, 0, -.1, 0, false);   // tela + costura central
    if (Math.abs(i) === 3 || Math.abs(i) === 1) for (const z of [-1.8, 1.8]) ends.push([new THREE.Vector3(Math.sign(i) * (Math.abs(i) === 3 ? .64 : 0), -.1, z).applyEuler(p.rotation).add(p.position), Math.sign(i), Math.sign(z)]);
  }
  const Z = new THREE.Vector3(0, 0, 1);
  for (const [e, sx, sz] of ends) {   // cuerdas hasta las cuatro esquinas del techo
    const s = new THREE.Vector3(sx * .7, 1.25, sz * 1.0), d = e.clone().sub(s), m = new THREE.Mesh(BOX, mat(0x34343e));
    m.scale.set(.07, .07, d.length()); m.position.copy(s).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Z, d.normalize()); CHUTE.add(m);
  }
}
function chuteVis(k, t = 0) {   // k: 0 plegado … 1 abierto (el muelle lo pasa un poco al abrirse)
  CHUTE.visible = k > .02; if (!CHUTE.visible) return;
  const kk = Math.max(.02, k); CHUTE.scale.set(kk, Math.min(1.1, kk), kk);
  canopy.scale.set(1, clamp(1.6 - kk * .6, .9, 1.6), 1);   // al abrirse la tela llega alargada y se infla
  CHUTE.rotation.set(Math.sin(t * 1.7) * .05, 0, Math.sin(t * 2.3) * .07);   // balanceo suave
}
// miniaturas de MIS COCHES: se monta un coche aparte y se renderiza a una textura pequeña
const TW = 240, TH = 150, thumbRT = new THREE.WebGLRenderTarget(TW, TH), thumbScene = new THREE.Scene(), thumbCam = new THREE.PerspectiveCamera(23, TW / TH, .1, 60);
thumbScene.background = new THREE.Color(0x2a2a40); { const l = new THREE.DirectionalLight(0xfff6e8, 2.2); l.position.set(-60, 120, 80); thumbScene.add(l, new THREE.HemisphereLight(0xe6eeff, 0x5a4aa8, 1.25)); }
thumbCam.position.set(6.2, 3.3, 7.2); thumbCam.lookAt(0, .65, 0);
const thumbCv = document.createElement('canvas'); thumbCv.width = TW; thumbCv.height = TH;
const _tb = new THREE.Box3(), _tc = new THREE.Vector3(), _ts = new THREE.Vector3(), TDIR = new THREE.Vector3(6.2, 2.9, 7.2).normalize();
function snapCar(cfg, o = {}) { const c = makeCar(part, { cfg, persist: false }); const url = snapObj(c.car, o, c); c.dispose(); return url; }
function snapObj(obj, o = {}, c = obj) {   // o.clear: sin fondo (PNG transparente) · o.dir: desde dónde se mira · o.k: encuadre (más bajo = más cerca) · c: lo que recibe o.pose
  thumbScene.add(obj);
  obj.updateMatrixWorld(true); _tb.setFromObject(obj); _tb.getCenter(_tc); _tb.getSize(_ts);   // encuadre a la medida: el truck es más alto, el clásico más largo
  const r = Math.max(_ts.length() * .5, 2.4); thumbCam.position.copy(_tc).addScaledVector(o.dir || TDIR, r / Math.sin(THREE.MathUtils.degToRad(thumbCam.fov * .5)) * (o.k || .62)); thumbCam.lookAt(_tc);
  const px = new Uint8Array(TW * TH * 4), prev = gl.getRenderTarget(), bg = thumbScene.background, cc = gl.getClearColor(new THREE.Color()), ca = gl.getClearAlpha();
  if (o.clear) { thumbScene.background = null; gl.setClearColor(0, 0); }
  const N = o.frames || 1, cv = N > 1 ? Object.assign(document.createElement('canvas'), { width: TW * N, height: TH }) : thumbCv, cx = cv.getContext('2d'), img = cx.createImageData(TW, TH);
  for (let f = 0; f < N; f++) {   // o.frames: tira de fotogramas en fila (o.pose(coche, f) coloca cada uno: ruedas, carrocería)
    o.pose?.(c, f, N); obj.updateMatrixWorld(true);
    gl.setRenderTarget(thumbRT); gl.clear(); gl.render(thumbScene, thumbCam); gl.readRenderTargetPixels(thumbRT, 0, 0, TW, TH, px);
    for (let y = 0; y < TH; y++) img.data.set(px.subarray((TH - 1 - y) * TW * 4, (TH - y) * TW * 4), y * TW * 4);   // WebGL lee de abajo arriba
    cx.putImageData(img, f * TW, 0);
  }
  gl.setRenderTarget(prev);
  if (o.clear) { thumbScene.background = bg; gl.setClearColor(cc, ca); }
  thumbScene.remove(obj);
  return cv.toDataURL();
}
const garageEl = makeGarage(CAR, snapCar, { sfx: n => n === 'prev' || n === 'next' ? AU.sfx('tick', 'move', n === 'next' ? 1 : -1) : AU.sfx('ui', n), change: carChanged, clase: showClass, tab: i => { GR.tgt = GR_VIEW[i]; } });
// escaparate al elegir clase: cartel, vuelta completa sobre la plataforma, acelerón y su claxon
const clsBan = document.createElement('div'); clsBan.id = 'clsban'; clsBan.hidden = true; document.body.append(clsBan);
function showClass(cl) {
  clsBan.innerHTML = `<b>${CLASES[cl].label}</b><span>${CLS_TAG[cl]}</span>`; clsBan.dataset.cls = cl; clsBan.hidden = false;
  clsBan.classList.remove('go'); void clsBan.offsetWidth; clsBan.classList.add('go'); clearTimeout(showClass.t); showClass.t = setTimeout(() => { clsBan.hidden = true; }, 1900);
  GR.show = 0; GR.spin = 58; setTimeout(() => AU.sfx('claxon', 'auto'), 450);
}
// sombra suave: mancha redondeada que se difumina en el borde, más oscura bajo las ruedas
const shadowTex = (() => { const W = 32, H = 64, d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + .5) / W * 2 - 1, v = (y + .5) / H * 2 - 1, i = (y * W + x) * 4;
    let a = Math.max(0, Math.min(1, (1 - (u ** 4 + v ** 4) ** .25) / .35)) * .7;
    for (const [wu, wv] of [[.72, .6], [-.72, .6], [.72, -.6], [-.72, -.6]]) a += .45 * Math.max(0, 1 - Math.hypot((u - wu) * 1.6, (v - wv) * 3.2) / .5);
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.min(1, a)); }
  const t = new THREE.DataTexture(d, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.1), new THREE.MeshBasicMaterial({ color: INK, map: shadowTex, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 }));   // por delante del asfalto de los circuitos (polygonOffset hasta -5)
shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

// ---------- partículas instanciadas y marcas de neumático (src/particles.js) ----------
const REC = new Ring(), FXL = new Ring(); let simT = 0;   // FXL: efectos grabados (partículas, marcas, roturas)
let REPLAY = null, PHOTO = null, CREATOR = null;   // CREATOR: modo creador (J, src/creator.js), cargado al abrirlo
// cantidad de cada efecto del coche (el modo creador la sube o la baja; 1 = lo normal). fxN(k, n): cuántas partículas toca sacar
// cuando lo normal serían n (con decimales: la parte que sobra se sortea, así 0,6 sale el 60 % de las veces)
const FXK = { humo: 1, chispas: 1, llama: 1, estela: 1 };
const fxN = (k, n) => { const v = n * FXK[k]; return (v | 0) + (Math.random() < v % 1 ? 1 : 0); };
const isRP = () => !!(REPLAY && REPLAY.state);
const RAIN = createRain({ scene, camera, groundH, touch: IS_TOUCH });
const PARTS = createParticles({ scene, BOX, grad, V, rnd, TAU, isReplay: isRP, getSimT: () => simT, onFx: e => FXL.push(e) });
const { spawn, clearParts: clearP0, updParts, dustRing, skid, skSet, skFlush, skidSeg, clearSkids: clearSk0, skLast, ZERO } = PARTS;
let demoT = 0;   // en el taller simT está parado: reloj de la muestra de huellas
const TRL = createTrails({ scene, isReplay: isRP, getSimT: () => simT + demoT, onFx: e => FXL.push(e) });   // huellas especiales (src/trails.js)
const clearSkids = () => { clearSk0(); TRL.clear(); };
const trailOn = () => CAR.cfg.huella !== 'goma';
function trailSeg(k, p, rec) {   // tramo de huella especial de la rueda k, con lo que salta de ella
  const h = CAR.cfg.huella, F = TRAIL_FX[h]; TRL.seg(k, p, h, CAR.neonM.color, rec);
  if (F && Math.random() < F.p) spawn(F.c[Math.random() * 3 | 0], p.clone().setY(p.y + .12), V(rnd(-1.6, 1.6), rnd(...F.v), rnd(-1.6, 1.6)), rnd(...F.l), rnd(...F.s), F.o);
}

// trozos rígidos de lo que se rompe y modo DESTRUCCIÓN MASIVA (src/destroy.js)
const DEB = createDebris({ scene, BOX, grad, HULL, groundH: (x, z, y) => groundH(x, z, y), onFx: e => FXL.push(e), isReplay: isRP, getSimT: () => simT });
const clearParts = () => { clearP0(); DEB.clear(); };
let MEGA = null;   // se crea cuando ya existen los modos (necesita el lote estático del mapa activo)
const MEGA_ON = { v: !/[?&]autotest/.test(location.search) };   // siempre encendido al entrar; X lo apaga hasta recargar (la prueba de recorridos mide el mapa con las paredes enteras)
const megaOn = () => MEGA_ON.v && !RACE.on;
let blkB = null, blkO = null;   // caja (o barra / rampa) que ha bloqueado el último blocked()

// ---------- entrada ----------
const K = {}, pressed = {}, pressT = {};
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!K[e.code]) { pressed[e.code] = true; pressT[e.code] = performance.now(); } K[e.code] = true;
});
addEventListener('keyup', e => { K[e.code] = false; });
addEventListener('blur', () => { for (const k in K) K[k] = false; });

// ---------- sonido (src/audio.js): todo sintetizado, posicional, con firma propia para cada acción ----------
const AU = makeAudio();
const railMat = r => r.sky ? 2 : r.np && !r.boss && !r.metal ? 1 : r.moving && !r.boss ? 3 : 0;   // 0 metal · 1 cable · 2 barra infinita · 3 camión
const trickAxis = T => T.roll && T.yaw ? 'cork' : T.roll ? 'roll' : T.pitch ? 'pitch' : 'yaw';
const glassT = { s: -9, t: -9, n: 0, r: 0 };   // jarrones: último sonido, racha y última reposición
// cómo se parte cada rompible: farolas y postes en dos tramos, cajas y palés en tablas, bidones enteros, árboles por la mitad
const MBRK = new Set();   // rompibles rotos en destrucción masiva (vuelven rebobinados a los 10 s)
const FRAC = { lamp: { size: 3.6 }, crate: { planks: 3 }, drum: { size: 3 }, tree: { size: 1.8 }, bush: { size: 1.4 }, casa: { size: 1.5, max: 60, life: 5 }, def: { size: 1.6 } };
const inCasa = (o, x, z) => Math.abs(o.x - x) < o.hw + 2 && Math.abs(o.z - z) < o.hd + 2;   // la casa de la meta del parque es un rectángulo, no un círculo
// el rival también la atraviesa: se rompe a su paso, sin puntos para nadie
function casaRival(r) {
  const BK = CITY.brk; for (const o of CASAS) if (!o.broken && r.y < o.h && inCasa(o, r.x, r.z_)) {
    BK.smash(o); o.t = simT; o.asmT = 0; FXL.push([simT, 'b', o]); if (megaOn()) MBRK.add(o); AU.sfx('smash', 'concrete', o.x, 1.5, o.z, 2); dustRing(o.x, 0, o.z, 12, 5, .7);
    DEB.frac(BK.parts(o), { x: r.x, z: r.z_, vx: r.vx, vz: r.vz, gy: 0 }, { ...FRAC.casa, H: o.h });
  }
}
const casasUp = () => { for (const o of CASAS) if (o.broken) { CITY.brk.fix(o); FXL.push([simT, 'B', o]); o.asmT = 0; MBRK.delete(o); } };   // al empezar un duelo o el reto, en pie
function brkSmash(BK, o, shock = false) {
  BK.smash(o); o.t = simT; FXL.push([simT, 'b', o]); o.asmT = 0;
  if (megaOn()) { MBRK.add(o); dxAdd(o.glass ? 3000 : 2000 + o.h * 1500, o.glass ? 10 : 25, false); }
  if (o.glass) {   // jarrones: casi no frenan (se arrasa la nave entera) y cuentan aparte; el cristal sí estalla en esquirlas
    score += 40; if (!shock) { S.vx *= .99; S.vz *= .99; } S.trauma = Math.min(1, S.trauma + .06);
    if (simT - glassT.s > .06) { glassT.s = simT; AU.sfx('smash', 'glass', o.x, 1.5, o.z, 1.2); }
    if (simT - glassT.t > 2.5) glassT.n = 0; glassT.t = simT; glassT.n++;
    if (glassT.n % 10 === 0) { score += glassT.n * 20; pop('¡CRISTALERÍA ×' + glassT.n + '! +' + fmt(glassT.n * 20), '#8ad8f0'); }
    const n = 10 + Math.min(14, o.h * 2 | 0);
    for (let i = 0; i < n; i++) spawn(o.cols[i % o.cols.length], V(o.x + rnd(-o.r, o.r), rnd(.3, Math.max(.5, o.h)), o.z + rnd(-o.r, o.r)), V(S.vx * rnd(.3, .9) + rnd(-4, 4), rnd(3, 9), S.vz * rnd(.3, .9) + rnd(-4, 4)), rnd(.8, 1.4), rnd(.25, .5), { g: 26 });
    return;
  }
  const kind = o.lamp ? 'lamp' : brkKind(o);
  score += 25; if (!shock) { S.vx *= .975; S.vz *= .975; S.trauma = Math.min(1, S.trauma + .12); } AU.sfx('smash', o.casa ? 'concrete' : kind, o.x, o.h / 2, o.z, 1 + o.h / 6);
  if (o.casa && !shock) { bigHit(o.x, 1.5, o.z, 1); AU.sfx('crash', .75); showTrick('¡CASA ROTA!', addCombo('CASA', 500)); if (mine()) GCALL.house(); }   // la meta del circuito del parque
  DEB.frac(BK.parts(o), { x: S.x, z: S.z, vx: S.vx, vz: S.vz, gy: 0 }, { ...(FRAC[kind] || FRAC.def), H: o.h });
  if (o.hydrant && CITYFX) CITYFX.triggerGeyser(o.x, o.z);                                          // hidrante roto → géiser de agua interactivo
  if (o.vending) {                                                                                  // jihanki rota → lluvia de latas de colores
    const cans = o.cols.slice(1);
    for (let i = 0; i < 14; i++) spawn(cans[i % cans.length], V(o.x + rnd(-.5, .5), rnd(.8, 2.0), o.z + rnd(-.5, .5)), V(S.vx * rnd(.2, .6) + rnd(-5, 5), rnd(4, 10), S.vz * rnd(.2, .6) + rnd(-5, 5)), rnd(.9, 1.5), rnd(.16, .24), { g: 24 });
  }
  for (let i = 0; i < 6; i++) spawn(o.cols[i % o.cols.length], V(o.x + rnd(-o.r, o.r) * .6, rnd(.3, Math.max(.5, o.h * .6)), o.z + rnd(-o.r, o.r) * .6), V(S.vx * rnd(.2, .6) + rnd(-3, 3), rnd(2, 6), S.vz * rnd(.2, .6) + rnd(-3, 3)), rnd(.5, .9), rnd(.12, .22), { g: 26 });   // astillas pequeñas: solo detalle
  dustRing(o.x, 0, o.z, 8, 3.5, .6);
}
// ---- destrucción masiva ----
const MSLOW = { t: 0 };
const MRAIL = [];   // tramos de barra rotos { r, a, b, t, x, z, parts, asmT }
function railHeal(k) { railShow(k.r, k.a, k.b, true); const i = k.r.brk.findIndex(e => e.a === k.a && e.b === k.b); if (i >= 0) k.r.brk.splice(i, 1); }
function railRestoreAll() { while (MRAIL.length) railHeal(MRAIL.pop()); }   // cámara lenta de los golpes gordos (s reales)
const DX = { n: 0, t: -9, pts: 0, dmg: 0, best: (() => { try { return +localStorage.getItem('driftflip.danos') || 0; } catch (e) { return 0; } })() };   // combo de destrucción y daños en € de la partida
const eur = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
function dxAdd(value, pts, big) {   // suma al combo DESTRUCCIÓN ×N, a los daños y al turbo
  if (simT - DX.t > 2.5) { DX.n = 0; DX.pts = 0; }
  DX.n++; DX.t = simT; DX.pts += pts; DX.dmg += value; if (mine()) STATS.add('eur', value);
  S.tbBank = Math.min(TB_HI + .2, (S.tbBank || 0) + (big ? .6 : .25)); if (S.turboCd > 0) S.turboCd = Math.max(0, S.turboCd - (big ? 1 : .3));   // romper recarga el turbo
}
function dxStep() {   // se cobra al pasar 2,5 s sin romper nada
  if (DX.n && simT - DX.t > 2.5) {
    if (DX.n >= 3) { const p = DX.pts * DX.n; score += p; pop('¡DESTRUCCIÓN ×' + DX.n + '! +' + fmt(p), '#ff1f3d'); AU.sfx('bank', p, false); }
    DX.n = 0; DX.pts = 0;
  }
  if (DX.dmg > DX.best) { DX.best = DX.dmg; if (simT - (DX.sv || 0) > 2) { DX.sv = simT; try { localStorage.setItem('driftflip.danos', String(Math.round(DX.best))); } catch (e) {} } }
}
function bigHit(x, y, z, k) {   // golpe gordo: cámara lenta, zoom, destello y temblor
  MSLOW.t = Math.max(MSLOW.t, .5 * k); camera.fov -= 7 * k; S.trauma = Math.min(1, S.trauma + .5 * k);
  elFlash.style.background = 'radial-gradient(circle,#ffffff00 25%,#ffffffdd)'; elFlash.style.transition = 'none'; elFlash.style.opacity = String(Math.min(1, .6 * k)); void elFlash.offsetWidth; elFlash.style.transition = 'opacity .45s ease-out'; elFlash.style.opacity = 0;
  AU.sfx('boom', x, y, z);
}
// onda de choque: al entrar muy rápido, lo de alrededor también sale despedido
function megaShock(x, z, r) {
  const md = MODES.active(), BK = md.hasBreakables && md.brk;
  if (BK) for (const o of bkGrid(BK).range(x - r, z - r, x + r, z + r, [])) if (!o.broken && Math.hypot(o.x - x, o.z - z) < r) brkSmash(BK, o, true);
  if (md.hasCones) for (const c of cones) { if (c.fly || !c.g.parent || !c.g.parent.visible) continue; const dx = c.g.position.x - x, dz = c.g.position.z - z, d = Math.hypot(dx, dz); if (d > r) continue; c.fly = true; c.v.set(dx / d * 12 + S.vx * .3, 8, dz / d * 12 + S.vz * .3); c.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)); }
  {
    for (const P of PARKED) { if (P.fly) continue; const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d > r) continue; P.fly = { vx: dx / d * 9 + S.vx * .3, vy: rnd(6, 9), vz: dz / d * 9 + S.vz * .3, rx: rnd(-6, 6), rz: rnd(-6, 6) }; P.t = simT; P.box.h = 0; dxAdd(40000, 60); }
    for (const c of TRAFFIC.cars) { if (c.fly || Math.hypot(c.box.x - x, c.box.z - z) > r) continue; if (TRAFFIC.smash(c, S)) dxAdd(80000, 80); }
  }
}
// velocidades (m/s) a partir de las que se rompe cada cosa: por debajo es un choque normal. Los edificios piden ir rápido Y casi de frente; si no, wallride
const BRK_SP = { wall: 24, low: 14, car: 11, rail: 12, pole: 7, shock: 28 }, HEAD_ON = .82;   // HEAD_ON: seno del ángulo con la pared (≈ 55°)
let megaT = -9;   // última pared grande reventada
const GROUND_WALL = 12;   // rodando a partir de esta velocidad, rozar un edificio en diagonal ya es wallride (sin saltar)
const inBox = b => Math.abs(S.x - b.x) < b.hw && Math.abs(S.z - b.z) < b.hd;
// cara de la caja contra la que vas y cuánto de la velocidad va contra ella; `ride`: vale para wallride (no es bajita, ni un poste, ni la esquina)
function wallHit(b) {
  const ex = Math.abs(S.x - b.x) - b.hw, ez = Math.abs(S.z - b.z) - b.hd, alongX = ez > ex;
  return { vn: alongX ? Math.max(0, -S.vz * Math.sign(S.z - b.z)) : Math.max(0, -S.vx * Math.sign(S.x - b.x)),
    ride: b.h - (b.y0 || 0) >= WALL_MIN && S.y <= b.h - 1.5 && Math.min(ex, ez) <= -1 && (alongX ? b.hw : b.hd) >= 1.5 };
}
const tunnel = b => b.scar && inBox(b.orig) || simT - megaT < 1;   // dentro de un edificio o justo después de reventar una pared: sigues abriendo túnel aunque hayas perdido velocidad
function megaBreaks(b, sp) {   // ¿se rompe esta caja del mapa a esta velocidad?
  if (tunnel(b)) return sp > 4;
  const s = boxSize(b); if (s.small) return sp > clamp(7 + s.V / 15, 7, 14);
  const h = wallHit(b); if (h.ride) return h.vn > BRK_SP.wall && h.vn > sp * HEAD_ON;
  return sp > (b.h - (b.y0 || 0) < WALL_MIN ? BRK_SP.low : BRK_SP.wall);
}
// rodando contra un edificio en diagonal: sube a la pared en vez de romperla o rebotar
function groundWall(b, nx, nz) {
  if (!S.grounded || !b || !b.st && !b.scar || boxSize(b).small || tunnel(b)) return false;
  const sp = Math.hypot(S.vx, S.vz); if (sp < GROUND_WALL || wallHit(b).vn > sp * HEAD_ON) return false;
  return tryWall(nx, nz, b);
}
// choque contra una caja del mapa, un camión o un coche de calle. Devuelve true si lo atraviesas
function megaHit(b) {
  const sp = Math.hypot(S.vx, S.vz); if (!MEGA) return false;
  if (b.smash) return b.smash(sp);   // las paredes de la primera partida saben romperse solas
  if (b.st || b.scar) {
    if (!megaBreaks(b, sp)) return false;
    const r = MEGA.hit(b, { x: S.x, y: S.y, z: S.z, vx: S.vx, vz: S.vz, t: simT }); if (!r) return false;
    if (!r.small) megaT = simT;
    const k = 1 - r.slow; S.vx *= k; S.vz *= k;
    const cx = (r.R[0] + r.R[3]) / 2, cz = (r.R[2] + r.R[5]) / 2;
    if (r.fresh) {
      S.trauma = Math.min(1, S.trauma + (r.small ? .25 : .55)); score += r.small ? 40 : 120;
      CITYFX?.damageLed(r.R, false); CDET?.damage(r.R);
      AU.sfx('smash', 'concrete', cx, S.y + 1, cz, r.small ? 1.2 : 2); AU.sfx('crash', r.small ? .35 : .75);
      dustRing(S.x, S.y, S.z, r.small ? 8 : 12, r.small ? 4 : 6, r.small ? .5 : .65);
      if (!r.small) { bigHit(cx, S.y + 1, cz, 1); for (let i = 0; i < 10; i++) spawn(i % 2 ? 0xd8d4cc : 0xb8b4ac, V(cx + rnd(-3, 3), S.y + rnd(.5, 4), cz + rnd(-3, 3)), V(rnd(-1, 1), rnd(.2, 1), rnd(-1, 1)), rnd(2.5, 4), rnd(1.2, 2), { drag: 1.5, grow: true }); }   // polvo que se queda flotando en el agujero
      if (sp > BRK_SP.shock) megaShock(S.x, S.z, 7);
    } else { S.trauma = Math.min(1, S.trauma + .1); AU.sfx('smash', 'concrete', cx, S.y + 1, cz, .9); }
    if (r.collapse) {   // derrumbe: lo de arriba se viene abajo
      const c = r.collapse; bigHit(c.x, c.y, c.z, 1.6); S.trauma = 1; AU.sfx('smash', 'concrete', c.x, c.y + 4, c.z, 3); showTrick('¡DERRUMBE!', addCombo('DERRUMBE', 2000));
      CITYFX?.damageLed([c.x - c.w - 2, 0, c.z - c.w - 2, c.x + c.w + 2, c.h + 4, c.z + c.w + 2], true); CDET?.damage([c.x - c.w - 2, c.y, c.z - c.w - 2, c.x + c.w + 2, c.h + 4, c.z + c.w + 2]);
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; spawn(smokeCols[i % 3], V(c.x + Math.cos(a) * c.w, rnd(.5, 3), c.z + Math.sin(a) * c.w), V(Math.cos(a) * rnd(6, 12), rnd(1, 4), Math.sin(a) * rnd(6, 12)), rnd(2, 3.2), rnd(1.6, 2.8), { drag: 2, grow: true }); }
    }
    dxAdd(r.value, r.collapse ? 2000 : r.small ? 40 : r.fresh ? 150 : 30, !r.small);
    return true;
  }
  if (sp < BRK_SP.car) return false;
  const tc = TRAFFIC.cars.find(c => c.box === b || c.cab === b);
  if (tc && TRAFFIC.smash(tc, S)) {
    S.vx *= .88; S.vz *= .88; score += 150; bigHit(b.x, 1, b.z, .7);
    AU.sfx('smash', 'metal', b.x, .8, b.z, 1.6); AU.sfx('crash', .7); dustRing(b.x, 0, b.z, 14, 6, .9);
    for (let i = 0; i < 14; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, V(b.x, 1, b.z), V(rnd(-8, 8), rnd(3, 9), rnd(-8, 8)), rnd(.25, .5), rnd(.1, .2), { basic: true, g: 20 });   // chispas
    DEB.frac([{ w: 1.8, h: .5, d: .5, c: 0x3a3a46, x: b.x, y: .6, z: b.z, ry: 0 }, { w: .9, h: .3, d: .9, c: 0xf4f4ec, x: b.x, y: 1.2, z: b.z, ry: 0 }], { x: S.x, z: S.z, vx: S.vx, vz: S.vz }, { size: 1, H: 2 });
    dxAdd(120000, 150, true);
    if (sp > BRK_SP.shock) megaShock(S.x, S.z, 7);
    return true;
  }
  return false;
}
// barras de grind y rampas por detrás o de lado: se atraviesan saltando chispas y trozos (la barra sigue ahí)
function megaThru(o) {
  const sp = Math.hypot(S.vx, S.vz); if (sp < BRK_SP.rail) return false;
  const key = o.rail || o.surf; if (simT - (key._mt || -9) < .4) { return true; } key._mt = simT;
  S.vx *= .965; S.vz *= .965; S.trauma = Math.min(1, S.trauma + .15);
  for (let i = 0; i < 16; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, V(o.x, o.y, o.z), V(S.vx * .3 + rnd(-7, 7), rnd(2, 8), S.vz * .3 + rnd(-7, 7)), rnd(.25, .5), rnd(.08, .16), { basic: true, g: 22 });
  if (o.rail && (RIV?.busy || RETO?.on)) AU.sfx('smash', 'spark', o.x, o.y, o.z);   // en un duelo las barras aguantan: nadie te quita el camino
  else if (o.rail) {   // la barra se parte: desaparece el tramo golpeado (unos 5 m) y sus trozos salen volando; vuelve a los 10 s
    AU.sfx('smash', 'spark', o.x, o.y, o.z); AU.sfx('smash', 'metal', o.x, o.y, o.z, 1); dxAdd(25000, 30);
    const r = o.rail; if (r.visSet && !r.closed) {
      const a = Math.max(0, o.s - 2.6), b = Math.min(r.len, o.s + 2.6), parts = railShow(r, a, b, false);
      (r.brk || (r.brk = [])).push({ a, b }); MRAIL.push({ r, a, b, t: simT, x: o.x, z: o.z, parts, asmT: 0 });
      if (parts.length) DEB.frac(parts, { x: S.x, z: S.z, vx: S.vx, vz: S.vz, gy: 0 }, { size: 1.3, H: 2, k: .9 });
    }
  }
  else { AU.sfx('smash', 'concrete', o.x, o.y, o.z, 1); DEB.frac([{ w: 1.8, h: Math.max(.4, o.y), d: 1.2, c: 0x9c9ca8, x: o.x, y: o.y / 2, z: o.z, ry: S.yaw }], { x: S.x, z: S.z, vx: S.vx, vz: S.vz }, { size: 1, H: 2 }); dxAdd(30000, 30); }
  return true;
}
const brkKind = o => o.casa ? 'casa' : o.glass ? 'glass' : (o.hydrant || o.vending) ? 'metal' : o.cafe ? 'crate' : o.cols[1] === 0xfff2c0 ? 'lamp' : o.cols[2] === 0xe8c870 ? 'crate' : o.cols[1] === 0x2a2a36 ? 'drum' : o.h > 3 ? 'tree' : 'bush';

// ---------- trucos ----------
// giros en vueltas completas sobre cada eje del coche: roll (eje largo), pitch (morro abajo +) y yaw (plano)
const TR = {
  barrelL: { name: 'BARREL ROLL ←', roll: -1, dur: .66, pts: 300, lat: -1 },
  barrelR: { name: 'BARREL ROLL →', roll: 1, dur: .66, pts: 300, lat: 1 },
  front: { name: 'FRONT FLIP', pitch: 1, dur: .72, pts: 400 },
  back: { name: 'BACK FLIP', pitch: -1, dur: .72, pts: 400 },
  heliL: { name: 'HELICÓPTERO ←', yaw: 1, dur: .62, pts: 350 },
  heliR: { name: 'HELICÓPTERO →', yaw: -1, dur: .62, pts: 350 },
  corkL: { name: 'SACACORCHOS ←', roll: -1, yaw: -1, dur: .82, pts: 550 },
  corkR: { name: 'SACACORCHOS →', roll: 1, yaw: 1, dur: .82, pts: 550 },
};
function pickTrick(q) {   // A/D se leen mantenidas; W solo si se tocó junto a la tecla (W suele ir pulsada para acelerar)
  const now = performance.now(), left = K.KeyA || K.ArrowLeft, right = K.KeyD || K.ArrowRight;
  const w = now - (pressT.KeyW || -1e9) < 350 || now - (pressT.ArrowUp || -1e9) < 350;
  if (q) return left ? 'heliL' : right ? 'corkL' : w ? 'front' : 'barrelL';
  return right ? 'heliR' : left ? 'corkR' : w ? 'back' : 'barrelR';
}

// ---------- estado ----------
const VMAX = 44, RACE_VMAX = 65, RAIL_VMAX = 125, ACC = 24, G = 34;   // RACE_VMAX (~234 km/h): techo suave en circuitos al encadenar turbos/wallrides/trucos
const TB_LO = 1.1, TB_HI = 2.6, TB_MAX = 3.2, TB_CD = 3.5;   // turbo de derrape: azul desde TB_LO, naranja desde TB_HI; cooldown tras lanzarlo
let S, teleported = false;
var AIR = { A: null, J: null, T: null, signs: [], mod: null };   // norte del mapa: el nudo y el aeropuerto (src/city-link.js, src/airport.js), con su avión de carga (J) y su tren (T)
function reset() {
  const sp0 = CITY.spawn;
  S = { x: sp0.x, z: sp0.z, y: 0, yaw: sp0.yaw, vx: 0, vz: 0, vy: 0, w: 0, grounded: true, grip: 13, sSm: 0, drifting: false, driftT: 0, driftScore: 0, noDrift: 0,
    boost: 0, trick: null, gvy: 0, trauma: 0, comp: 0, compV: 0, pitch: 0, pitchV: 0, lean: 0, leanV: 0, prevVf: 0, launch: 0, airT: 0,
    surfP: 0, surfR: 0, camRef: 0, camOcc: 0, vflip: null, grind: null, railCd: 0, combo: null, manual: null, manK: 0, wall: null, wallRoll: 0, lip: null, airYaw: 0, spinK: 0, sinceDone: 9, slip: 0, chute: null, chK: 0, chV: 0, apex: null };
  skLast[0] = skLast[1] = null; TRL.lift(0); TRL.lift(1); teleported = true;
  for (const c of cones) { c.fly = false; c.g.position.copy(c.home); c.g.rotation.set(0, 0, 0); }
  extrasReset();
  if (MEGA) { MEGA.restoreAll(); CITYFX?.restoreAllLed(); CDET?.restore(); }
  if (typeof MRAIL !== 'undefined') railRestoreAll();
  if (typeof CITY !== 'undefined') { CITY.brk.restore(); CITYFX?.clearGeysers(); FXL.filter(e => !'bcC'.includes(e[1])); }
}
reset();
let score = 0, hitstop = 0;   // score: no sale en pantalla; suma para el historial y el récord de la sesión
const camPos = V(S.x - Math.sin(S.yaw) * 8, 4, S.z - Math.cos(S.yaw) * 8), camLook = V(), camYaw = { v: S.yaw };
const $ = id => document.getElementById(id);
const elBal = $('bal'), elBalN = $('balN');
const SPDO = createSpeedo($('spd'), { lo: TB_LO / TB_MAX, hi: TB_HI / TB_MAX }), elCombo = $('combo');
// reloj del día, pegado al minimapa (clic para adelantar +2 h): icono del cielo, hora y una franja con los colores del día
const elSkyC = $('skyc'), elSkyI = $('skyI'), elSkyD = $('skyD'), elSkyHr = $('skyHr'), elSkyPh = $('skyPh');
const STATIC_T = { 'PASTEL DE MAÑANA': .11, 'NIEBLA ESPESA': .15, ACTUAL: .23, 'MEDIODÍA DURO': .38, CALIMA: .44, 'GOLDEN HOUR': .55, 'HORA AZUL': .66, 'NOCHE NEÓN': .88, 'NOCTURNO LLUVIA': .90 };
let _skyClkKey = '';
const dayNow = () => RND.cycle.active ? RND.cycle.time : STATIC_T[LOOKS[RND.getLook()]?.[0]];   // hora 0..1 para la música
function updateSkyClock() {
  if (!elSkyC) return;
  const hide = _booted && (RACE.on || SEL.on);
  if (elSkyC.hidden !== hide) elSkyC.hidden = hide;
  if (hide) return;
  const cyc = RND.cycle, dyn = cyc.active, lk = LOOKS[RND.getLook()]?.[0] || 'ACTUAL';
  const t = dyn ? cyc.time : (STATIC_T[lk] ?? .23);
  const mins = Math.floor(((t - .88 + 1) % 1) * 1440);
  const hh = String(Math.floor(mins / 60) % 24).padStart(2, '0'), mm = String(Math.floor((mins % 60) / 5) * 5).padStart(2, '0');
  const ph = dyn ? cyc.phaseName : (lk === 'PASTEL DE MAÑANA' ? 'AMANECER' : lk === 'MEDIODÍA DURO' ? 'MEDIODÍA' : lk === 'NOCTURNO LLUVIA' ? 'TORMENTA' : lk === 'NIEBLA ESPESA' ? 'NIEBLA' : lk);
  const c = LIGHT_C || {}, wx = c.rain > .18 ? 1 : c.fogAmt > .42 ? 2 : c.haze > .42 ? 3 : mins >= 300 && mins < 1110 ? 9 : 0;   // lluvia, niebla, calima, sol o luna
  const key = `${hh}:${mm}|${ph}|${wx}`;
  if (key === _skyClkKey) return;
  _skyClkKey = key;
  elSkyI.style.cssText = `--x:${wx};--y:${wx === 9 ? 5 : 6}`;
  setSty(elSkyD, 'left', (mins / 14.4).toFixed(1) + '%');
  setTxt(elSkyHr, `${hh}:${mm}`);
  setTxt(elSkyPh, ph);
}
const skyTimeLabel = () => {
  const cyc = RND.cycle, dyn = cyc.active, lk = LOOKS[RND.getLook()]?.[0] || 'ACTUAL';
  const t = dyn ? cyc.time : (STATIC_T[lk] ?? .23);
  const mins = Math.floor(((t - .88 + 1) % 1) * 1440);
  return `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(Math.floor((mins % 60) / 5) * 5).padStart(2, '0')}`;
};
function stepSkyTime(delta = 1 / 12) {
  if (!RND.cycle.active) {
    const dynIdx = LOOKS.findIndex(l => l[1]?.dynamic);
    if (dynIdx >= 0) while (RND.getBase() !== dynIdx) lookCtl.step(1);
    setLook(RND.getBase());
  } else {
    RND.cycle.setTime(RND.cycle.time + delta);
  }
  updateSkyClock();
}
if (elSkyC) elSkyC.addEventListener('click', e => {
  e.stopPropagation(); elSkyC.blur();
  stepSkyTime(1 / 12);
  pop(RND.cycle.phaseName, '#fff');
  AU.sfx('ui', 'click');
});
const elZn = $('zn'); let znT = 0;
function zoneMsg(text) { elZn.textContent = text; elZn.classList.add('on'); clearTimeout(znT); znT = setTimeout(() => elZn.classList.remove('on'), 2500); }   // barrio/lugar: debajo del minimapa, sin tapar
function pop(text, color) { HFX.pop(text, color); }   // aviso en la cinta de arriba
const toWorld = (lx, ly, lz) => { const c = Math.cos(S.yaw), s = Math.sin(S.yaw); return V(S.x + lx * c + lz * s, S.y + ly, S.z - lx * s + lz * c); };
const FOOT = [[.9, 2.1], [-.9, 2.1], [.9, -2.1], [-.9, -2.1], [0, 2.25], [0, -2.25], [.9, 0], [-.9, 0]];
const NF = new Intl.NumberFormat('es-ES'), fmt = n => NF.format(Math.round(n));   // un formateador cacheado (toLocaleString crea uno por llamada)
// HUD: solo se toca el DOM si el valor cambia (cada escritura de texto/estilo puede forzar recálculo de estilos)
const setTxt = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = t; } }, setSty = (el, k, v) => { const c = el._s || (el._s = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };
const HFX = createHudFx({ $, fmt, setTxt, setSty, clamp });   // truco, combo, derrape y avisos (src/hud-fx.js)
// récords guardados en el navegador: mejor puntuación de sesión y mejor combo
// ---------- ajustes (C): volumen por canal, sensibilidad y cámara; guardados en localStorage ----------
const SET_DEF = { gen: 100, eng: 100, sfx: 100, amb: 100, mus: 100, sens: 100, camD: 100, camH: 100, fov: 0, shake: 100, rum: 100, fish: 0, cal: 0 };
const SET = (() => { try { return Object.assign({}, SET_DEF, JSON.parse(localStorage.getItem('driftflip.ajustes'))); } catch (e) { return Object.assign({}, SET_DEF); } })();
function applySet() { AU.setVol({ gen: SET.gen / 100, eng: SET.eng / 100, sfx: SET.sfx / 100, amb: SET.amb / 100, mus: SET.mus / 100 }); try { localStorage.setItem('driftflip.ajustes', JSON.stringify(SET)); } catch (e) {} }
applySet();
const BEST = (() => { try { return Object.assign({ score: 0, combo: 0 }, JSON.parse(localStorage.getItem('driftflip.best'))); } catch (e) { return { score: 0, combo: 0 }; } })();
let bestDirty = false, bestSaveT = 0;
function saveBest() { bestDirty = false; bestSaveT = performance.now(); try { localStorage.setItem('driftflip.best', JSON.stringify(BEST)); } catch (e) {} }
saveBest(); addEventListener('pagehide', saveBest);
const STATS = createStats(), mine = () => !AUTO.on && !ATS.run && !RACE.done;   // historial del piloto: solo cuenta cuando conduces tú
// trucos repetidos dentro del combo valen menos (100 %, 50 %, 25 %, 10 %) y desde la 3.ª vez no suben el multiplicador
const REP = [1, .5, .25, .1], BANK_GRACE = .45;   // s en suelo plano antes de cobrar el combo
function addCombo(name, pts) {
  if (!S.combo) S.combo = { items: [], pts: 0, mult: 0 };
  const n = S.combo.items.filter(i => i === name).length; pts = Math.round(pts * REP[Math.min(n, 3)]);
  S.combo.items.push(name); S.combo.pts += pts; if (n < 2) { S.combo.mult++; }
  return pts;
}
// nombre del truco grande en pantalla (con sus puntos)
function showTrick(name, pts) { S.trickEv = { name, pts, n: (S.trickEv ? S.trickEv.n : 0) + 1 }; HFX.trick(name, pts); }
// equilibrio (grind y manual): tiende a irse a un lado; A/D lo corrigen. Devuelve true si se cae
function balStep(m, dt, sIn, k) {
  m.balV += (m.bal * k * 2.2 + rnd(-1, 1) * 2.6 * k - sIn * 5.5) * dt;
  m.balV *= Math.exp(-1.2 * dt); m.bal += m.balV * dt;
  return Math.abs(m.bal) >= 1;
}
function bankCombo() {
  const c = S.combo; S.combo = null; if (!c || RACE.done) return;   // tras la meta conduce el piloto automático: sus trucos no puntúan
  const total = Math.round(c.pts * c.mult); score += total; if (mine()) { STATS.add('combos'); STATS.max('mult', c.mult); METER.combo(total); }
  const hs = total >= 3000 ? .15 : total >= 1000 ? .1 : total >= 400 ? .06 : 0;   // hitstop: congela un instante al cobrar trucos grandes
  if (hs) { hitstop = hs; camera.fov -= hs * 40; S.trauma = Math.min(1, S.trauma + hs * 3); }
  const rec = total > BEST.combo && total >= 500; if (total > BEST.combo) BEST.combo = total; saveBest();
  if (!RACE.on) CCITY.bank();
  HFX.bank(total, c.mult, rec, RACE.on && total >= 120); AU.sfx('bank', total, rec);
  CITYFX?.onBank(total, c.mult);
  if (!RACE.on) DRONES?.onBank(total, c.mult);   // combo grande: tus puntos en el cielo de Hongyadong
  if (RACE.on && total >= 120) raceTurbo(total);
}
// circuitos: el combo cobrado se convierte en velocidad (más combo, más empujón y más turbo)
function raceTurbo(total) {
  const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
  if (total >= 600) { const lv = total >= 2500 ? 2 : 1; S.boostL = lv; S.boost = Math.max(S.boost, clamp(.6 + total / 2500, .6, 2.2)); turboKick(lv); AU.sfx('turbo', lv); S.trauma = Math.min(1, S.trauma + .3); return; }
  const k = clamp(total / 120, 1.5, 5); S.vx += fx * k; S.vz += fz * k; S.boost = Math.max(S.boost, .3 + total / 1500);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; spawn(i % 2 ? 0xffffff : 0xffe070, V(S.x, S.y + .5, S.z), V(Math.cos(a) * 9 - fx * 5, rnd(1, 3), Math.sin(a) * 9 - fz * 5), .25, .3, { basic: true }); }
}
function loseCombo() { if (S.combo && !RACE.done) { HFX.lose(S.combo.pts * S.combo.mult); AU.sfx('lose'); if (!RACE.on) CCITY.lose(); } S.combo = null; }

// muro: cajas altas, barras y los laterales/traseras de rampas (por delante sí se puede subir)
// rozar el costado de una rampa o de una barra yendo casi paralelo no es un choque: el coche se desliza a lo largo y sale un poco hacia fuera
function glance({ surf, rail, s, side }, dt) {
  let f = surf;
  if (rail) { const q = railAt(rail, s); f = { s: q.dx, c: q.dz }; side = (S.x - q.x) * f.c - (S.z - q.z) * f.s < 0 ? -1 : 1; }
  const sp = Math.hypot(S.vx, S.vz), a = S.vx * f.s + S.vz * f.c; if (Math.abs(a) < sp * .7) return false;
  const vx = f.s * a + f.c * side * 5, vz = f.c * a - f.s * side * 5;
  if (blocked(S.x + vx * dt, S.z + vz * dt)) return false;
  S.vx = vx; S.vz = vz; S.x += vx * dt; S.z += vz * dt; return true;
}
// llegar de frente a la punta de una barra no es un choque: la siguiente de una cadena se engancha en cuanto toca
function railTip(r, t) {
  if (r.closed || (t > 2 && t < r.len - 2)) return false;
  const q = railAt(r, t), sp = Math.hypot(S.vx, S.vz) || 1;
  return (q.dx * S.vx + q.dz * S.vz) / sp * (t > 2 ? -1 : 1) > .87;
}
function blocked(nx, nz) {
  blkB = null; blkO = null;
  const c = Math.cos(S.yaw), s = Math.sin(S.yaw);
  for (const [lx, lz] of FOOT) {
    const px = nx + lx * c + lz * s, pz = nz - lx * s + lz * c, ox = S.x + lx * c + lz * s, oz = S.z - lx * s + lz * c;
    // solo bloquea al entrar: si el coche ya está solapado (p. ej. cayó encima), puede salir
    let fh = null;   // altura del suelo bajo este punto del coche (en una rampa el morro va más alto que el centro)
    for (const b of GB.near(px, pz, qB2)) if (b.h - S.y > (b.floor ? 1.3 : .6) && !(b.y0 && S.y + 1.5 < b.y0) && Math.abs(px - b.x) <= b.hw && Math.abs(pz - b.z) <= b.hd && !(Math.abs(ox - b.x) <= b.hw && Math.abs(oz - b.z) <= b.hd)) {
      if (b.floor && S.grounded) { if (fh === null) fh = groundH(ox, oz, S.y + .6); if (b.h - fh <= 1.3) continue; }   // final de rampa que sube a una plataforma: se continúa
      blkB = b; return true;
    }
    if (!S.grind) for (const r of GR_.near(px, pz, qR2)) { const n = railNear(r, px, pz); if (n && n.d < .45 && n.h - S.y > .25 && n.h - S.y < 1.6) { const o = railNear(r, ox, oz); if (!(o && o.d < .45) && !railTip(r, n.s)) { blkO = { rail: r, s: n.s, x: n.x, y: n.h, z: n.z, side: 2 }; return true; } } }
    for (const sf of GS.near(px, pz, qS2)) {
      const [u, v] = surfLocal(sf, px, pz); if (!surfIn(sf, u, v)) continue;
      const [uo, vo] = surfLocal(sf, ox, oz); if (surfIn(sf, uo, vo)) continue;
      if (uo < 0 && Math.abs(vo) <= sf.w / 2 + .5) continue;   // entra por delante
      if (S.grounded && surfIn(sf, ...surfLocal(sf, S.x, S.z))) continue;   // ya la está bajando: las ruedas de atrás entran por lo alto, no chocan
      if (surfH(sf, u) - S.y > .6 && !(S.grounded && surfH(sf, u) - groundH(ox, oz, S.y + .6) <= .6) && !(sf.hang && S.y + 1.5 < surfH(sf, u) - .7)) { blkO = { surf: sf, x: px, y: Math.min(surfH(sf, u), S.y + 1.5), z: pz, side: uo >= 0 && uo <= sf.end ? Math.sign(vo) : 0 }; return true; }   // rampa colgada (.hang): por debajo se pasa
    }
  }
  return false;
}

// techo: subiendo bajo una losa alta el coche se da contra ella. Tiene que parar antes de h - 1,8, porque desde ahí groundH la da por suelo y lo subiría encima
function ceilHit() {
  if (S.vy <= 0 && S.y <= S.prevY && S.y < CEIL_Y - 1.5 || S.cat) return;
  const c = Math.cos(S.yaw), s = Math.sin(S.yaw);
  for (const [lx, lz] of [[0, 0], ...FOOT]) {
    const px = S.x + lx * c + lz * s, pz = S.z - lx * s + lz * c;
    for (const b of GB.near(px, pz, qB2)) if (b.floor && b.y0 >= CEIL_Y && !b.dyn && !b.off && Math.min(b.hw, b.hd) >= CEIL_W && S.prevY < b.h - 1.8 && S.y + 1.5 > b.y0 && Math.abs(px - b.x) <= b.hw && Math.abs(pz - b.z) <= b.hd) {
      if (S.vy > 6) { S.trauma = Math.min(1, S.trauma + .2); AU.sfx('crash', clamp(S.vy / 40, .15, .6)); }
      if (S.vy > 0) { S.vx *= .8; S.vz *= .8; S.vy = -10; }   // rebota hacia abajo y pierde algo de marcha: así cae cerca y no se estampa a lo lejos
      S.y = b.y0 - 1.5; return;
    }
  }
}
function startTrick(id) {
  const T = TR[id], fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), rx = -fz, rz = fx;
  if (S.grounded || S.grind) {
    const fromRail = !!S.grind;
    // desde la barra conserva la inercia de la barra (también la vertical: en una cuesta arriba sigue subiendo con ella)
    let climb = 0; if (!fromRail) { const [hx, hz] = gradH(S.x, S.z, S.y + .6); climb = clamp(hx * S.vx + hz * S.vz, 0, 30); }   // subiendo una rampa: el salto suma lo que sube el suelo (si no, la rampa te alcanza y cuenta como mal aterrizaje)
    S.vy = Math.max(11.5, G * T.dur * .56) + (fromRail ? S.vy : climb); S.grounded = false; S.trickGnd = !fromRail; S.compV -= 3.5; S.trauma = Math.min(1, S.trauma + .2);
    if (fromRail) {   // con A/D (o un barrel roll) el salto sale de lado: así se cambia a la barra paralela
      const sl = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0), f = sl ? -sl : (T.lat || 0);
      if (f) { const sp = Math.hypot(S.vx, S.vz) || 1, rx2 = -S.vz / sp, rz2 = S.vx / sp; S.vx += rx2 * f * 6.5; S.vz += rz2 * f * 6.5; }   // lateral respecto a la marcha por la barra (no al morro: en slides va de lado)
      S.vx += S.grind.r.vx || 0; S.vz += S.grind.r.vz || 0; S.lastRail = S.grind.r; S.grind = null; S.railCd = .2; S.railTrick = true;
    }
    else { S.railTrick = false; if (S.drifting && S.driftT > 1.1 && !S.combo) addCombo('DRIFT', Math.round(S.driftScore)); if (T.lat) { S.vx += rx * T.lat * 7.5; S.vz += rz * T.lat * 7.5; } dustRing(S.x, S.y, S.z, 16, 7); if (S.drifting) endDrift(true); }
    AU.sfx('jump'); AU.sfx('trick', trickAxis(T));
  } else AU.sfx('trick', trickAxis(T));
  S.trick = { T, t: 0, done: false };
}
function snapRail(dt) {
  if (S.railCd > 0) return false;
  for (const r of GR_.near(S.x, S.z, qR)) {
    if (r === S.skipRail) continue;
    const n = railNear(r, S.x, S.z); if (!n) continue;
    let t = r.closed ? n.s : clamp(n.s, .3, r.len - .3), q = railAt(r, t);
    const Fx = Math.sin(S.yaw), Fz = Math.cos(S.yaw), Rx = -Fz, Rz = Fx, wx = S.x - q.x, wz = S.z - q.z;
    const cr = q.dx * Fz - q.dz * Fx;   // seno del ángulo entre barra y coche
    let off, lat;
    if (Math.abs(cr) < .35) {   // casi paralela: imán lateral hacia la barra
      lat = -(wx * Rx + wz * Rz); off = 0;
      if (Math.abs(lat) < 3.6 && S.y > q.h - .55 && S.y < q.h + 5) { const k = Math.min(1, dt * 7); S.x += Rx * lat * k; S.z += Rz * lat * k; }
    } else {   // cruzada: dónde corta la barra al eje del coche
      const tc = (wx * Fz - wz * Fx) / cr; off = (wx * q.dz - wz * q.dx) / cr; lat = 0;
      if (Math.abs(tc) > 3) continue; t = r.closed ? t + tc : clamp(t + tc, .3, r.len - .3); q = railAt(r, t);
    }
    if (Math.abs(lat) > 2.8 || Math.abs(off) > 2.4) continue;
    const yb = q.h - .25, vR = (S.vx * q.dx + S.vz * q.dz) * q.dh;   // la barra sube/baja bajo el coche: se compara en relativo
    if (S.vy - vR > 1 || !(S.prevY - vR * dt >= yb - .6 && S.y <= yb + .7)) continue;
    // eje de apoyo: delantero, centro o trasero según dónde cae la barra (en paralelo: cayendo en picado = morro, a medio truco = cola)
    let axle = Math.abs(cr) < .35 ? (S.trick && !S.trick.done ? -1.4 : S.vy < -8 ? 1.4 : 0) : off > .7 ? 1.4 : off < -.7 ? -1.4 : 0;
    if (S.trick && !S.trick.done) { if (S.trick.t / S.trick.T.dur < .5) continue; finishTrick(); }
    grabRail(r, t, q, axle, yb); return true;
  }
  return false;
}
// auto-enganche: yendo rápido y alineado hacia una barra (p. ej. saliendo de una rampa), se sube sola en vez de chocar
function autoRail() {
  if (S.railCd > 0 || S.grind || S.wall || S.lip || S.mag) return false;
  const sp = Math.hypot(S.vx, S.vz); if (sp < 9) return false;
  if (S.trick && !S.trick.done && S.trick.t / S.trick.T.dur < .5) return false;
  const vx = S.vx / sp, vz = S.vz / sp;
  for (const ahead of [0, 1.2, 2.4]) {   // centro y morro: en barras empinadas el morro tropieza antes de que el centro llegue
    const px = S.x + vx * ahead, pz = S.z + vz * ahead;
    for (const r of GR_.near(px, pz, qR)) {
      if (r === S.skipRail || r.sky) continue;
      const n = railNear(r, px, pz); if (!n || n.d > (r.grab && n.s < 14 ? r.grab : 1.4)) continue;   // la entrada de un atajo engancha con más margen
      const q = railAt(r, n.s), cr = q.dx * vz - q.dz * vx; if (Math.abs(cr) > .5) continue;
      const vd = S.vx * q.dx + S.vz * q.dz, dir = Math.sign(vd);
      if (!r.closed && (dir > 0 ? r.len - n.s : n.s) < 2) continue;   // queda barra por delante
      const t = r.closed ? n.s - dir * ahead : clamp(n.s - dir * ahead, .3, r.len - .3), q0 = railAt(r, t), yb = q0.h - .25;
      const rel = q.h - S.y; if (rel < -1.2 || rel > 2.4 || yb - S.y > 1.6) continue;   // a la altura del coche: ni muy alta ni ya por debajo
      if (S.trick && !S.trick.done) finishTrick();
      grabRail(r, t, q0, 0, yb); return true;
    }
  }
  return false;
}
function grabRail(r, t, q, axle, yb) {
  const Fx = Math.sin(S.yaw), Fz = Math.cos(S.yaw);
  {
    const vd = (S.vx - (r.vx || 0)) * q.dx + (S.vz - (r.vz || 0)) * q.dz; let dir = Math.sign(vd);   // en barras que se mueven (tren, ballena...) cuenta la velocidad relativa
    if (Math.abs(vd) < 3) dir = Math.sign(Math.sin(S.yaw) * q.dx + Math.cos(S.yaw) * q.dz) || 1;
    const railYaw = Math.atan2(q.dx * dir, q.dz * dir), a = angDiff(S.yaw, railYaw), slide = Math.abs(a) > .75 && Math.abs(a) < 2.4;
    let spd = Math.max(Math.abs(vd), 11);
    if (S.trick) {   // truco cayendo en barra = acelerón (más fuerte si saltaste desde la propia barra)
      S.railChain = S.railTrick ? (S.railChain || 0) + 1 : 0;   // trucos encadenados de barra en barra sin tocar el suelo: cada uno empuja más
      spd = Math.min(RACE.on ? 64 : RAIL_VMAX, spd + (S.railTrick ? 11 + Math.min(S.railChain, 8) * 2 : 6)); S.boost = .7; pop('¡ACELERÓN!', '#ff1f3d'); AU.sfx('railBoost');
    } else S.railChain = 0;
    if (S.lastRail && S.lastRail !== r) { const p = addCombo('TRANSFER', 300); showTrick('¡TRANSFER!', p); S.trauma = Math.min(1, S.trauma + .15); }   // de una barra a otra sin tocar el suelo
    S.lastRail = null; S.railTrick = false; S.skipRail = null; awardSpin();
    S.grind = { r, dir, t, spd, slide, side: Math.sign(a) || 1, back: Math.abs(a) >= 2.4, axle, bal: rnd(-.2, .2), balV: rnd(-.6, .6), time: 0 };
    S.trick = null; S.vflip = null; S.grounded = false; S.vy = 0; S.x = q.x - Fx * axle; S.z = q.z - Fz * axle; S.y = yb; S.drifting = false;
    const GN = axle > 0 ? (slide ? 'NOSESLIDE' : 'NOSEGRIND') : axle < 0 ? (slide ? 'TAILSLIDE' : '5-0 GRIND') : (slide ? 'BOARDSLIDE' : 'GRIND');
    addCombo(GN, axle ? 200 : 150); S.cat = false;
    if (r.boss) { pop('¡ENCIMA DEL JEFE!', '#ff1f3d'); addCombo('JEFE', 400); } else if (r.sky) { pop(r.label || 'BARRA INFINITA', '#fff'); AU.sfx('sky'); } else if (r.label) { pop(r.label, '#fff'); addCombo(r.comboName, r.comboPts); }
    S.compV += 2; S.trauma = Math.min(1, S.trauma + .15);
    AU.sfx('grindOn', railMat(r), axle);
  }
}
function finishTrick() { const T = S.trick.T; S.trick.done = true; confetti(24); const p = addCombo(T.name, T.pts); showTrick(T.name + (p < T.pts ? ' ↓' : ''), p); S.sinceDone = 0; AU.sfx('trickDone', S.combo.mult); if (mine()) METER.trick(); }
// ---- manual: S+W en el suelo, el coche va a dos ruedas y mantiene vivo el combo ----
function manualStart() { S.manual = { t: 0, bal: rnd(-.15, .15), balV: rnd(-.5, .5) }; showTrick('MANUAL', addCombo('MANUAL', 120)); AU.sfx('manual'); }
function manualStep(dt, thr, brk, hb, vf, sIn) {
  const want = thr && brk && !hb && vf > 6 && !S.drifting;
  if (!S.manual) { if (!want) return false; manualStart(); }
  if (!want) { endManual(true); return false; }
  const m = S.manual; m.t += dt; if (S.combo) S.combo.pts += 90 * dt;
  if (balStep(m, dt, sIn, .9 + m.t * .12)) { endManual(false); return false; }
  return true;
}
function endManual(ok) {
  S.manual = null;
  if (ok) bankCombo(); else { S.trauma = 1; S.compV += 3; loseCombo(); pop('¡TE CAÍSTE DEL MANUAL!', '#ff1f3d'); AU.sfx('manualFall'); }
}
// ---- wallride: tocar en el aire con velocidad cualquier cara vertical con altura (edificios, plataformas, cajas, traseras y laterales de rampas y cuartos de tubo) la recorre unos metros ----
// la pared es una cara: centro (cx, cz), eje a lo largo e, normal n hacia fuera, media longitud half y altura top(a) (a = posición a lo largo del eje)
const WALL_MIN = 2.5;   // altura mínima de una cara para hacer wallride
const turnWallNear = (x, z) => GB.near(x, z, qB3).some(b => b.turn);
const boxFace = (b, alongX, n) => ({ b, n, e: alongX ? [1, 0] : [0, 1], half: alongX ? b.hw : b.hd, top: () => b.h, cx: alongX ? b.x : b.x + n[0] * b.hw, cz: alongX ? b.z + n[1] * b.hd : b.z });
function wallFaces(nx, nz, only) {   // caras candidatas junto al punto (`only`: rodando, solo la de esa caja)
  const out = [];
  for (const b of GB.near(nx, nz, qB3)) {
    if (b.off || b.h - (b.y0 || 0) < WALL_MIN || S.y > b.h - 1.5 || (b.y0 && S.y + 1 < b.y0) || (S.grounded && !b.turn && b !== only)) continue;
    const ex = Math.abs(nx - b.x) - b.hw, ez = Math.abs(nz - b.z) - b.hd;
    if (Math.max(ex, ez) > 3.5 || Math.max(ex, ez) < -.5 || Math.min(ex, ez) > -1) continue;
    const alongX = ez > ex, f = boxFace(b, alongX, alongX ? [0, Math.sign(nz - b.z)] : [Math.sign(nx - b.x), 0]);
    if (f.half < 1.5 && !b.turn) continue;   // postes y barrotes: no
    out.push(f);
  }
  if (S.grounded) return out;
  for (const sf of GS.near(nx, nz, qS3)) {   // rampas y cuartos de tubo: por delante se sube; la trasera y los laterales son pared
    if (sf.off) continue;
    const [u, v] = surfLocal(sf, nx, nz), eu = u - sf.end, ev = Math.abs(v) - sf.w / 2;
    if (u < 0 || Math.max(eu, ev) > 3.5 || Math.max(eu, ev) < -.5 || Math.min(eu, ev) > -1) continue;
    const fw = [sf.s, sf.c], sd = [sf.c, -sf.s];   // ejes u y v en el mundo
    let f;
    if (eu > ev) { const t = surfH(sf, sf.end); f = { n: fw, e: sd, half: sf.w / 2, top: () => t, cx: sf.x + fw[0] * sf.end, cz: sf.z + fw[1] * sf.end }; }
    else { const k = Math.sign(v) || 1, c0x = sf.x + sd[0] * k * sf.w / 2 + fw[0] * sf.end / 2, c0z = sf.z + sd[1] * k * sf.w / 2 + fw[1] * sf.end / 2;
      f = { n: [sd[0] * k, sd[1] * k], e: fw, half: sf.end / 2, top: a => surfH(sf, clamp(a + sf.end / 2, 0, sf.end)), cx: c0x, cz: c0z }; }
    const a = (nx - f.cx) * f.e[0] + (nz - f.cz) * f.e[1];
    if (f.top(a) < WALL_MIN || S.y > f.top(a) - 1.5 || f.half < 1.5) continue;
    out.push(f);
  }
  return out;
}
function wallStart(f, d, spd, vy) {
  if (f.b && f.b.dyn) { f.dx = f.cx - f.b.x; f.dz = f.cz - f.b.z; }   // caja que se mueve: la cara la sigue
  S.airYaw = 0; S.wall = { ...f, d, tx: f.e[0] * d, tz: f.e[1] * d, spd, t: 0 };
  S.vy = vy; S.trick = null; S.vflip = null; S.trauma = Math.min(1, S.trauma + .2);
}
function tryWall(nx, nz, only) {
  if (S.railCd > 0 || S.y < .3 && !only) return false;
  for (const f of wallFaces(nx, nz, only)) {
    const b = f.b, sp = Math.hypot(S.vx, S.vz);
    let vt = S.vx * f.e[0] + S.vz * f.e[1];   // dirección a lo largo de la pared: la de la velocidad, o la del morro si vas casi de frente
    if (b && b.turn) {   // pared de giro: siempre te lleva hacia su lado (aunque llegues de frente o rodando), con un saltito
      const td = f.e[0] ? b.turn[0] : b.turn[1]; if (!td || sp < 5) return false;
      if (S.trick && !S.trick.done) finishTrick();
      S.grounded = false; S.drifting && endDrift(true); S.manual = null;
      wallStart(f, td, Math.max(14, sp * .95), clamp(Math.max(S.vy, 0) * .4 + 3.5, 3.5, 6));
      showTrick('GIRO EN PARED', addCombo('WALLRIDE', 250)); AU.sfx('wallOn');
      return true;
    }
    if (Math.abs(vt) < 6) { const ft = Math.sin(S.yaw) * f.e[0] + Math.cos(S.yaw) * f.e[1]; if (sp < 8 || Math.abs(ft) < .2) return false; vt = Math.sign(ft) * sp; }
    // un barrel roll hacia la pared siempre engancha (cuenta como hecho); otros trucos, a partir de la mitad
    if (S.trick && !S.trick.done) { if (!S.trick.T.lat && S.trick.t / S.trick.T.dur < .5) return false; finishTrick(); }
    if (S.grounded) { S.grounded = false; if (S.drifting) endDrift(true); S.manual = null; }
    const d = Math.sign(vt), spd = Math.max(Math.abs(vt), sp * .85);
    const a = (nx - f.cx) * f.e[0] + (nz - f.cz) * f.e[1], room = Math.max(.6, f.top(a) - 1 - S.y);   // en paredes bajas sube solo hasta cerca del borde
    wallStart(f, d, spd, Math.min(clamp(Math.max(S.vy, 0) + 5 + spd * .15, 7, 13), Math.max(3, Math.sqrt(2 * G * .26 * room))));   // sube por la pared
    showTrick('WALLRIDE', addCombo('WALLRIDE', 250)); AU.sfx('wallOn');
    return true;
  }
  return false;
}
function wallStep(dt) {
  if (S.wall.trk) { trackWallStep(dt); return; }
  const w = S.wall; w.t += dt; w.spd = Math.max(8, w.spd - 4 * dt);
  if (w.dx !== undefined) { w.cx = w.b.x + w.dx; w.cz = w.b.z + w.dz; }
  S.vy -= G * .26 * dt; S.y += S.vy * dt; ceilHit();
  S.x += w.tx * w.spd * dt; S.z += w.tz * w.spd * dt;
  const a = (S.x - w.cx) * w.e[0] + (S.z - w.cz) * w.e[1];
  S.x = w.cx + w.e[0] * a + w.n[0] * .8; S.z = w.cz + w.e[1] * a + w.n[1] * .8;   // pegado a la cara
  S.vx = w.tx * w.spd; S.vz = w.tz * w.spd; S.w = 0;
  S.yaw += angDiff(Math.atan2(w.tx, w.tz), S.yaw) * Math.min(1, dt * 12);
  if (S.combo) S.combo.pts += (100 + w.spd * 2) * dt;
  const wp = V(S.x - w.n[0] * .8, S.y + .7, S.z - w.n[1] * .8);
  for (let i = 0, n = fxN('chispas', 2); i < n; i++) spawn(sparkColor(CAR.cfg, i, CAR.neonHex), wp, V(-S.vx * .2 + w.n[0] * 3 + rnd(-2, 2), rnd(-2, 3), -S.vz * .2 + w.n[1] * 3 + rnd(-2, 2)), .3, .13, { g: 18, basic: true });
  if (pressed.Space) exitWall(true);
  else if (Math.abs(a) > w.half - .5 || w.t > 2 || S.y > w.top(a) - .8 || (w.t > .3 && S.y < groundH(S.x, S.z, S.y + .6) + .4)) exitWall(false);
}
// ---- lianas (atajo de Yucatán): al final de una, salto en arco hasta el principio de la siguiente (se ve el vuelo; antes era un salto instantáneo) ----
const LEAF = [0x5ad06a, 0x3a9a4a, 0x9dff7a, 0x2a7a3a];
function leafBurst(x, y, z, n, vx = 0, vz = 0) { for (let i = 0; i < n; i++) spawn(LEAF[i % 4], V(x + rnd(-1, 1), y + rnd(-.5, 1.5), z + rnd(-1, 1)), V(vx * .3 + rnd(-5, 5), rnd(-1, 6), vz * .3 + rnd(-5, 5)), rnd(.7, 1.3), rnd(.18, .34), { g: 5 }); }
function hopStart(g, L) {
  const t1 = Math.min(2.5, L.len * .2), q = railAt(L, t1), dx = q.x - S.x, dz = q.z - S.z, d = Math.hypot(dx, dz), sp = Math.max(g.spd, 18);
  S.hop = { g, L, t1, t: 0, T: clamp(d / sp, .3, 1.1), x0: S.x, y0: S.y, z0: S.z, x1: q.x, y1: q.h - .25, z1: q.z, top: clamp(d * .16, 1.4, 4) };
  const r = g.r; S.grind = null; S.grounded = false; S.trauma = Math.min(1, S.trauma + .15);
  leafBurst(S.x, S.y + .6, S.z, 26, S.vx, S.vz); AU.sfx('liana');
  showTrick(r.linkName || '¡LIANA!', addCombo(r.linkCombo || 'LIANA', 300));
}
function hopStep(dt) {
  const h = S.hop; h.t += dt; const f = Math.min(1, h.t / h.T), px = S.x, py = S.y, pz = S.z;
  S.x = h.x0 + (h.x1 - h.x0) * f; S.z = h.z0 + (h.z1 - h.z0) * f; S.y = h.y0 + (h.y1 - h.y0) * f + h.top * 4 * f * (1 - f);
  if (dt > 0) { S.vx = (S.x - px) / dt; S.vy = (S.y - py) / dt; S.vz = (S.z - pz) / dt; }
  S.yaw += angDiff(Math.atan2(h.x1 - h.x0, h.z1 - h.z0), S.yaw) * Math.min(1, dt * 10); S.w = 0;
  if (Math.random() < .6) spawn(LEAF[Math.random() * 4 | 0], V(S.x, S.y + .9, S.z), V(rnd(-2, 2), rnd(0, 2), rnd(-2, 2)), .9, .2, { g: 4 });
  if (f < 1) return;
  const g = h.g; S.hop = null; S.grind = g; g.r = h.L; g.t = h.t1; g.dir = 1; g.spd = Math.max(g.spd, 18); g.time = 0;
  leafBurst(S.x, S.y + .6, S.z, 18, S.vx, S.vz); AU.sfx('grindOn', railMat(h.L), g.axle);
}
function exitWall(jump) {
  const w = S.wall; S.wall = null; S.railCd = .25;
  const k = jump ? 9 : 4; S.vx += w.n[0] * k; S.vz += w.n[1] * k;
  if (jump) { S.vy = Math.max(S.vy, 0) + 10; AU.sfx('wallJump'); }
  if (w.trk) {   // salto de pared (paredes de wallride de los circuitos y del borde de la ciudad): empujón hacia delante y truco propio
    if (jump && w.t > .15) { const sp = Math.hypot(S.vx, S.vz) || 1; S.vx += S.vx / sp * 7; S.vz += S.vz / sp * 7; S.boost = Math.max(S.boost, .7); turboKick(1, 'wall'); AU.sfx('wallKick');
      const wp = V(S.x - w.n[0] * 1.1, S.y + .6, S.z - w.n[1] * 1.1); for (let k = 0; k < 30; k++) spawn(k % 3 ? 0xf2c230 : 0xffffff, wp, V(w.n[0] * rnd(4, 12) + rnd(-3, 3), rnd(-2, 7), w.n[1] * rnd(4, 12) + rnd(-3, 3)), rnd(.3, .6), rnd(.12, .26), { g: 20, basic: true });   // chispas y polvo contra la pared
      showTrick('¡SALTO DE PARED!', addCombo('SALTO DE PARED', 300)); if (AUTO.on) AUTO.st.wallJ++; }
    return;
  }
  const a = (S.x - w.cx) * w.e[0] + (S.z - w.cz) * w.e[1]; S.x = w.cx + w.e[0] * a + w.n[0] * 1.05; S.z = w.cz + w.e[1] * a + w.n[1] * 1.05;
}
// ---- paredes de wallride que siguen un trazado (fuera de las curvas de los circuitos y el borde de la ciudad): entras rodando junto a ellas ----
// src: { cl (puntos a 1 m con x, z, dx, dz, y), closed, off (desplazamiento lateral del coche respecto a cl), wsd (lado de la pared respecto al coche, ±1 en la izquierda (-dz, dx)), ok(i) (hay pared), y(i) (suelo) }
const raceWallSrc = sd => { const R = RACE.R; return { cl: R.cl, closed: true, off: sd * (R.HWS - .85), wsd: sd, ok: i => R.edge[R.si(sd)][i] === 2, y: i => R.cl[i].y }; };
function trackWallStart(i, sd, tan, src = raceWallSrc(sd)) {
  const p = src.cl[i], [lx, lz] = [-p.dz, p.dx], so = src.wsd, dir = Math.sign(tan) || 1, sp = Math.hypot(S.vx, S.vz);
  if (S.trick && !S.trick.done) finishTrick();
  S.grounded = false; if (S.drifting) endDrift(true); S.manual = null; S.airYaw = 0; S.trick = null; S.vflip = null;
  S.wall = { trk: true, src, s: i, dir, n: [-lx * so, -lz * so], spd: Math.max(16, sp * .95), t: 0 };
  S.vy = clamp(Math.max(S.vy, 0) * .5 + 6, 6, 11); S.trauma = Math.min(1, S.trauma + .2);
  showTrick('WALLRIDE', addCombo('WALLRIDE', 250)); AU.sfx('wallOn');
  if (AUTO.on && RACE.on) AUTO.st.walls++;
}
function trackWallStep(dt) {
  const w = S.wall, src = w.src, CL = src.cl, N = CL.length; w.t += dt; w.spd = src.long ? Math.max(22, w.spd - 1.5 * dt) : Math.max(10, w.spd - 3 * dt);
  if (src.long) { const gy0 = src.y(clamp(Math.round(w.s), 0, N - 1)); S.vy += ((gy0 + 1.5 - S.y) * 4 - S.vy) * Math.min(1, dt * 5); }   // muro largo de un atajo: se va entero a media altura
  else S.vy -= G * .26 * dt;
  S.y += S.vy * dt;
  w.s += w.dir * w.spd * dt; if (src.closed) w.s = (w.s + N) % N; else if (w.s < 0 || w.s > N - 1) { exitWall(false); return; }
  const i = Math.round(w.s) % N, p = CL[i], lx = -p.dz, lz = p.dx, o = src.off, so = src.wsd, gy = src.y(i);
  S.x = p.x + lx * o; S.z = p.z + lz * o; w.n[0] = -lx * so; w.n[1] = -lz * so;
  const tx = p.dx * w.dir, tz = p.dz * w.dir; S.vx = tx * w.spd; S.vz = tz * w.spd; S.w = 0;
  S.yaw += angDiff(Math.atan2(tx, tz), S.yaw) * Math.min(1, dt * 12);
  if (S.combo) S.combo.pts += (100 + w.spd * 2) * dt;
  const wp = V(S.x - w.n[0] * .9, S.y + .7, S.z - w.n[1] * .9);
  for (let k = 0, n = fxN('chispas', 2); k < n; k++) spawn(sparkColor(CAR.cfg, k, CAR.neonHex), wp, V(-S.vx * .2 + w.n[0] * 3 + rnd(-2, 2), rnd(-2, 3), -S.vz * .2 + w.n[1] * 3 + rnd(-2, 2)), .3, .13, { g: 18, basic: true });
  if (pressed.Space) exitWall(true);
  else if (!src.ok(i) || (!src.long && (w.t > 2.2 || S.y > gy + 4.4 || (w.t > .3 && S.y < gy + .35)))) exitWall(false);
}
// ---- el borde del mapa es una pared de wallride continua (roja y blanca, esquinas redondeadas): oeste y este de punta a punta y el norte, detrás de
// la pista; el sur es el muelle. A la altura de la pista queda abierta a los dos lados: por ahí entra y sale el avión de carga ----
const CWALL = (() => {
  const W = 270.5, Rc = 14, zS = -252, zN = NORTH_LIMIT - 1.5, GAP = [NORTH_LIMIT - 100, NORTH_LIMIT - 40], c = W - Rc, cn = zN - Rc, runs = [];
  let cl;
  const start = () => runs.push(cl = []);
  const seg = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L)); for (let k = 0; k < n; k++) { const t = k / n; cl.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t }); } };
  const arc = (cx, cz, a0, a1) => { const n = Math.round(Math.abs(a1 - a0) * Rc); for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n; cl.push({ x: cx + Math.cos(a) * Rc, z: cz + Math.sin(a) * Rc }); } };
  start(); seg(-W, zS, -W, GAP[0]); cl.push({ x: -W, z: GAP[0] });
  start(); seg(-W, GAP[1], -W, cn); arc(-c, cn, Math.PI, Math.PI / 2); seg(-c, zN, c, zN); arc(c, cn, Math.PI / 2, 0); seg(W, cn, W, GAP[1]); cl.push({ x: W, z: GAP[1] });
  start(); seg(W, GAP[0], W, zS); cl.push({ x: W, z: zS });
  for (const cl of runs) for (let i = 0; i < cl.length; i++) { const a = cl[Math.max(0, i - 1)], b = cl[Math.min(cl.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; cl[i].dx = (b.x - a.x) / d; cl[i].dz = (b.z - a.z) / d; cl[i].y = 0; }
  const stadiumMasts = [];
  // en sentido horario visto desde arriba (oeste → norte → este) la izquierda (-dz, dx) mira hacia fuera: el coche va a la derecha (off < 0)
  for (const cl of runs) for (let i = 0; i < cl.length; i += 2) {
    const p = cl[i], yaw = Math.atan2(p.dx, p.dz), x = p.x - p.dz * .1, z = p.z + p.dx * .1, red = (i >> 2) % 2, eps = red ? .06 : 0;
    const o = part(world, .8 + eps, 5, 2.15, red ? 0xd83a4a : 0xf4f4e8, x, 2.5, z, false); o.rotation.y = yaw;
    const h = part(world, .89 + eps, 5.09, 2.24, 0, x, 2.5, z, false, HULL); h.rotation.y = yaw;
    const b = part(world, .92 + eps, .55, 2.18, 0x585c6a, x, .28, z, false); b.rotation.y = yaw;     // zócalo de hormigón
    const g = part(world, .9 + eps, .16, 2.18, 0, x, 4.98, z, false, glow(0xf2c230)); g.rotation.y = yaw;
    // mástiles con focos de estadio por detrás del muro (hacia fuera: nunca estorban al wallride)
    if (i % 48 === 12 && p.z < WORLD) {   // solo en la ciudad: en el aeropuerto taparían los aviones
      const fx = p.x - p.dz * 2.0, fz = p.z + p.dx * 2.0;
      const fg = new THREE.Group(); fg.position.set(fx, 0, fz); fg.rotation.y = yaw; world.add(fg);
      part(fg, .55, 11.5, .55, 0x383c48, 0, 5.75, 0);
      part(fg, .9, .7, .9, 0x505666, 0, .35, 0, false);
      part(fg, 1.8, .35, .45, 0x2c303a, .65, 11.4, 0, false);
      part(fg, .65, .75, 2.4, 0x2c303a, 1.35, 11.3, 0);
      part(fg, .18, .55, 2.1, 0, 1.72, 11.3, 0, false, glow(0xfff0c4));
      stadiumMasts.push(fg);
    }
  }
  const srcs = runs.map(cl => ({ cl, closed: false, off: -1.3, wsd: 1, ok: i => i > 1 && i < cl.length - 2, y: () => 0 }));
  return { srcs, W, zN, stadiumMasts };
})();
// choque y entrada: el coche no pasa la pared; si llega rodando junto a ella con velocidad, sube solo (como en las curvas de los circuitos)
function cityWallEdge() {
  if (RACE.on || S.wall || S.grind || S.y > 4.6) return;
  if (Math.abs(S.x) < 262 && S.z < CWALL.zN - 9) return;
  let src = null, cl = null, bi = -1, bd = 37;
  for (const q of CWALL.srcs) for (let i = 0; i < q.cl.length; i += 2) { const d = (S.x - q.cl[i].x) ** 2 + (S.z - q.cl[i].z) ** 2; if (d < bd) { bd = d; bi = i; src = q; cl = q.cl; } }
  if (!src || bd > 36) return;
  for (const j of [bi - 1, bi + 1]) if (cl[j]) { const d = (S.x - cl[j].x) ** 2 + (S.z - cl[j].z) ** 2; if (d < bd) { bd = d; bi = j; } }
  const p = cl[bi], lx = -p.dz, lz = p.dx, off = (S.x - p.x) * lx + (S.z - p.z) * lz;   // off < 0: dentro de la ciudad
  if (off < -1.3 || bi < 2 || bi > cl.length - 3) return;
  const vn = S.vx * lx + S.vz * lz, tan = S.vx * p.dx + S.vz * p.dz;
  if (Math.abs(tan) > 12 && vn > .5 && S.railCd <= 0) { trackWallStart(bi, -1, tan, src); return; }   // al salir, un respiro antes de volver a engancharse
  S.x += lx * (-1.3 - off); S.z += lz * (-1.3 - off);
  if (vn > 0) { S.vx -= lx * vn * 1.2; S.vz -= lz * vn * 1.2; if (vn > 5) { S.trauma = Math.min(1, S.trauma + vn / 40); AU.sfx('crash', clamp(vn / 25, .2, .7)); } }
}

function step(dt) {
  const thr = K.KeyW || K.ArrowUp, brk = K.KeyS || K.ArrowDown, hb = K.Space;
  const sIn = JOY.on ? -JOY.x : ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0);   // móvil: giro analógico del joystick táctil
  S.sSm += (sIn - S.sSm) * Math.min(1, dt * (sIn ? 7 : 10));
  if (RACE.on && (pressed.KeyP || pressed.KeyO)) { const p = pressed.KeyP; pressed.KeyP = pressed.KeyO = false; raceRespawn(p); return; }
  if (pressed.KeyP) { pressed.KeyP = false; if (RETO?.again(S)) return; RIV?.cancel(); reset(); N.cur = N.run = N.guide = N.last = null; return; }
  if (pressed.KeyO) { pressed.KeyO = false; restartPiece(); return; }
  if (S.grounded || S.wall) S.skipRail = null;
  if (pressed.Space && S.grounded && !S.grind && !S.lip) AU.sfx('hand');
  S.prevY = S.y; S.railCd = Math.max(0, S.railCd - dt); S.sinceDone += dt;
  S.landSpaceT = Math.max(0, (S.landSpaceT || 0) - dt);
  if (!S.grounded && pressed.Space) S.landSpaceT = .14;   // buffer corto para aterrizaje perfecto con Espacio
  // trucos (suelo, barra o aire) con input buffer de 110 ms para no perder pulsaciones en el labio
  if (pressed.KeyQ) S.trickBuf = { q: true, t: .11 };
  else if (pressed.KeyE) S.trickBuf = { q: false, t: .11 };
  if (JOY.trick) { S.trickBuf = { id: JOY.trick, t: .11 }; JOY.trick = null; }   // móvil: el deslizamiento ya dice qué truco es
  pressed.KeyQ = pressed.KeyE = false;
  if (S.trickBuf) {
    S.trickBuf.t -= dt;
    if (!S.lip && !S.mag && !LOC.ridingApex() && (!S.trick || S.trick.done)) { if (S.wall) exitWall(true); startTrick(S.trickBuf.id || pickTrick(S.trickBuf.q)); S.trickBuf = null; }
    else if (S.trickBuf.t <= 0) S.trickBuf = null;
  }
  // 1 en el aire: abre el paracaídas a mano (u otra vez para soltarlo; entonces no se vuelve a abrir solo hasta tocar algo)
  // pulsado en una barra o pared (justo antes de saltar) se guarda medio segundo y se abre al despegar
  if (pressed.Digit1 || pressed.Numpad1) { pressed.Digit1 = pressed.Numpad1 = false;
    if (S.chute) { S.chute = null; S.chuteCut = true; S.chuteReq = 0; AU.sfx('grindOff'); }
    else S.chuteReq = S.grounded ? 0 : .6; }
  if (S.chuteReq > 0) { S.chuteReq -= dt; if (!S.chute && !S.grounded && !S.grind && !S.wall && !S.lip && !S.mag && !LOC.ridingApex() && !S.vflip && !S.cat && !S.slam) { S.chuteReq = 0; S.chuteCut = false; openChute(); } }
  let fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), rx = -fz, rz = fx;
  let vf = S.vx * fx + S.vz * fz, vl = S.vx * rx + S.vz * rz;
  const spd0 = Math.hypot(vf, vl);
  let hitImp = 0;

  const apexRide = !RACE.on && LOC.ridingApex();
  if (S.grind || S.wall || S.lip || S.mag || apexRide) { S.chute = null; S.apex = null; S.chuteCut = false; }   // barra, pared, tubo o imán: se pliega y la caída se mide de nuevo desde ahí
  if (S.grind) {
    // ---- grind: avanza por la barra, sin perder la dirección ----
    const g = S.grind, r = g.r;
    let q = railAt(r, g.t);
    const boostIdx = r.boosts ? r.boosts.findIndex(b => g.t >= b.a && g.t <= b.b) : -1;
    const inBoost = boostIdx >= 0;
    const maxRailSpd = RACE.on ? 64 : RAIL_VMAX;
    const slope3D = Math.hypot(1, q.dh), sl = r.v3 ? slope3D : 1;   // v3: la velocidad es la de la barra, no la horizontal (caídas casi a plomo)
    const boostCap = r.vtop || clamp(Math.max((r.lift || 18) + 8, (RACE.on ? 40 : 37) / Math.max(1, slope3D * .82)), 24, RACE.on ? 42 : 39);
    if (inBoost) {
      if (g.boostIdx !== boostIdx) {
        g.boostIdx = boostIdx;
        if (g.spd < boostCap) g.spd = Math.min(boostCap, Math.max(g.spd + 6, r.vtop ? 0 : boostCap * .86));
        S.boost = Math.max(S.boost, .85); S.boostL = 1;
        S.trauma = Math.min(1, S.trauma + .22);
        turboKick(1, 'rail'); AU.sfx('railBoost');
        pop('¡NITRO RAÍL!', '#38e8ff'); addCombo('NITRO RAÍL', 250);
      }
      S.boost = Math.max(S.boost, .45); S.boostL = 1;
      if (g.spd < boostCap) g.spd = Math.min(boostCap, g.spd + (r.vtop ? 40 : 14) * dt);
    } else {
      g.boostIdx = -1;
      const gK = S.boost > 0 && q.dh * g.dir > 0 ? .2 : .5;   // el nitro activo amortigua la gravedad en subidas verticales
      const nPush = S.boost > 0 && g.spd < boostCap * .9 ? 6 : 0;
      g.spd = clamp(g.spd + ((thr && g.spd < 75 ? 5 : 0) + nPush - 1.2 - G * q.dh * g.dir * gK - Math.max(0, g.spd - 75) * .08) * dt, 5, maxRailSpd);   // por encima de 75 solo suben los trucos encadenados (y se pierde despacio)
    }
    if (r.lift) g.spd = Math.max(g.spd, r.lift);
    g.t += g.dir * g.spd * dt / sl;   // cuesta abajo acelera
    if (r.closed) g.t = ((g.t % r.len) + r.len) % r.len;
    q = railAt(r, g.t);
    const base = Math.atan2(q.dx * g.dir, q.dz * g.dir) + (g.slide ? g.side * Math.PI / 2 : g.back ? Math.PI : 0);
    S.yaw += angDiff(base, S.yaw) * Math.min(1, dt * 14); S.w = 0;
    S.x = q.x - Math.sin(S.yaw) * g.axle; S.z = q.z - Math.cos(S.yaw) * g.axle; S.y = q.h - .25;
    S.vx = q.dx * g.dir * g.spd / sl; S.vz = q.dz * g.dir * g.spd / sl; S.vy = q.dh * g.dir * g.spd / sl;
    if (S.combo) S.combo.pts += (120 + g.spd * 3) * dt;   // al cruzar la meta en una barra el combo ya está cobrado
    g.time += dt;
    const cp = V(q.x, q.h + .1, q.z);
    if (inBoost) {
      for (let i = 0; i < 5; i++) spawn(i % 3 === 0 ? 0xffffff : i % 2 ? 0x70f8ff : 0x00d4ff, cp, V(-S.vx * .35 + rnd(-4, 4), rnd(1.5, 6), -S.vz * .35 + rnd(-4, 4)), .32, .16, { g: 18, basic: true });
    } else {
      for (let i = 0, n = fxN('chispas', 3); i < n; i++) spawn(sparkColor(CAR.cfg, i, CAR.neonHex), cp, V(-S.vx * .25 + rnd(-3, 3), rnd(1, 5), -S.vz * .25 + rnd(-3, 3)), .35, .13, { g: 22, basic: true });
    }
    const ck = ((r.np || r.cut) && !r.metal && !r.boss && !r.moving ? .5 : 1) * (inBoost ? .45 : 1) * (r.steady || 1);   // cables y tramos nitro: equilibrio más estable
    if (balStep(g, dt, sIn, ck * (1 + g.time * .1 * ck + Math.min(g.spd, 75) / 60))) {   // perdió el equilibrio: cae hacia ese lado
      const k = Math.sign(g.bal) * 6; S.vx += r.vx || 0; S.vz += r.vz || 0; S.grind = null; S.vy = 4; S.railCd = .5; S.vx += rx * k; S.vz += rz * k;
      S.trauma = .8; loseCombo(); pop('¡TE CAÍSTE!', '#ff1f3d'); AU.sfx('grindFall');
    } else if (pressed.Space && r.sqd !== undefined && g.dir > 0 && g.t > r.len * .45 && Math.abs(sIn) < .3) {   // salto recto en la escuadrilla: al avión siguiente
      r.kick.fly();
    } else if (pressed.Space) {   // bajarse de la barra
      const sp = Math.hypot(S.vx, S.vz) || 1, k = -sIn * 7; S.lastRail = r; S.grind = null; S.vy = 7; S.railCd = .3; const ux = -S.vz / sp, uz = S.vx / sp; S.vx += ux * k + (r.vx || 0); S.vz += uz * k + (r.vz || 0); AU.sfx('grindOff');
    } else if (r.link && r.swing && g.t >= r.len) {   // liana: salto en arco hasta la siguiente
      hopStart(g, r.link);
    } else if (r.link && g.t >= r.len) {   // la barra-ascensor desemboca en la barra infinita
      const L = r.link, n = railNear(L, S.x, S.z), q2 = railAt(L, n.s); g.r = L; g.t = n.s; g.dir = Math.sign(S.vx * q2.dx + S.vz * q2.dz) || 1;
      pop(r.linkName || 'BARRA INFINITA', '#fff'); addCombo(r.linkCombo || 'CIELO', 300); AU.sfx('sky');
    } else if (r.brk && r.brk.length && railBroken(r, g.t)) { S.vx += r.vx || 0; S.vz += r.vz || 0; S.lastRail = r; S.grind = null; S.vy = 3.5 + Math.max(0, S.vy); S.railCd = .3; AU.sfx('grindOff'); pop('¡BARRA ROTA!', '#ff1f3d');   // tramo roto: te caes de la barra
    } else if (r.kick && g.dir > 0 && g.t >= r.len && g.spd >= r.kick.minSpd) {   // final con nitro (torre giratoria): salto potente, y si sales mirando a su objetivo te deja dentro
      railKick(r);
    } else if (!r.closed && (g.t <= 0 || g.t >= r.len)) { S.vx += r.vx || 0; S.vz += r.vz || 0; S.lastRail = S.skipRail = r; S.grind = null; S.vy = 3.5 + Math.max(0, S.vy); S.railCd = .05; AU.sfx('grindOff'); }   // al acabarse: otra barra justo delante (otro vagón, otro tramo) se puede coger ya
  } else if (S.hop) {
    hopStep(dt);
  } else if (S.leap) {
    LEAP.car(dt);   // salto de fe (src/leap.js): sin control hasta el final
  } else if (S.mag) {
    magStep(dt);
  } else if (apexRide) {
    if (pressed.Space) S.elevBail = true;
    S.vx = S.vy = S.vz = 0; S.w = 0; S.grounded = false; S.airT = 0; S.drifting = false; S.trick = null; S.vflip = null;
    LOC.apexStep(dt);
  } else if (S.wall) {
    wallStep(dt);
  } else if (S.lip) {
    lipStep(dt, sIn);
  } else {
    if (S.grounded) {
      if (!manualStep(dt, thr, brk, hb, vf, sIn)) {
      if (thr) { if (vf < 0) vf += 30 * dt; else vf += ACC * (1 - clamp(vf / VMAX, 0, 1) ** 2) * dt; }
      if (brk) { if (vf > .5) vf -= 34 * dt; else vf = Math.max(vf - 14 * dt, -12); }
      if (!thr && !brk) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 3.5 * dt);
      }
      vf -= vf * .1 * dt;
      if (S.boost > 0) { const bk = RACE.on ? clamp(1 - Math.max(0, vf - 48) / 20, .15, 1) : 1; vf += (S.boostL === 2 ? 58 : S.boostL === 1 ? 42 : 26) * bk * dt; }
      if (RACE.on && vf > 55) vf -= (vf - 55) * 1.4 * dt;   // resistencia suave por encima de ~200 km/h en circuito
      const spdK = clamp(Math.abs(vf) / 7, 0, 1), hiK = 1 - .38 * clamp(Math.abs(vf) / VMAX, 0, 1);
      let tw = S.sSm * 2.4 * (SET.sens / 100) * spdK * hiK * (vf < -.5 ? -1 : 1) * (S.manual ? .5 : 1);
      if (hb) tw *= 1.8; else if (S.drifting) tw *= 1.4;
      if (S.drifting && S.slip > .85) tw *= clamp((1.25 - S.slip) / .4, -.6, 1);   // contravolante automático: el derrape no se convierte en trompo
      S.w += (tw - S.w) * Math.min(1, dt * (S.drifting || hb ? 5 : 12));
      const wetK = LIGHT_C ? clamp(Math.max(LIGHT_C.wet || 0, LIGHT_C.rain || 0), 0, 1) : 0;
      const gt = (hb ? .8 : S.drifting ? 2.3 * CAR.tune.drift : 13) * (RACE.on ? RACE.grip : AIR.X.slip(S)) * (1 - wetK * .16);   // puesta a punto + mojado en lluvia: derrape más fluido
      S.grip = gt < S.grip ? gt : S.grip + (gt - S.grip) * Math.min(1, dt * 2.5);
      const vl0 = vl; vl *= Math.exp(-S.grip * dt);
      if (vf > 2 && vf < VMAX * 1.05 && S.grip < 12.5) vf += Math.abs(vl0 - vl) * .6;   // al recuperar agarre, la velocidad lateral pasa a la marcha
      if (hb || S.drifting) { const m = spd0 * (1 - (hb ? .12 : .05) * dt); if (vf > 2) vf = Math.sqrt(Math.max(0, m * m - vl * vl)); }
    } else {
      S.spinK = sIn ? Math.min(1, S.spinK + dt * 2.5) : 0;
      if (!S.vflip) S.w += (S.sSm * (1.6 + S.spinK * 4) * (SET.sens / 100) * (S.chute ? .3 : 1) - S.w) * Math.min(1, dt * 5);   // con paracaídas solo se gira despacio
      if (!S.cat) vf -= vf * .05 * dt;
      if (S.chute) { const k = Math.exp(-.8 * dt); vf *= k; vl *= k; }   // el paracaídas frena también en horizontal   // la catapulta no pierde velocidad: cae justo en el destino
    }
    S.vx = fx * vf + rx * vl; S.vz = fz * vf + rz * vl;
    if (RACE.on) { const hs = Math.hypot(S.vx, S.vz); if (hs > RACE_VMAX) { const f = RACE_VMAX / hs; S.vx *= f; S.vz *= f; } }
    if (S.grounded) {   // la gravedad tira cuesta abajo en rampas y tubos
      const [hx, hz] = gradH(S.x, S.z, S.y + .6), g2 = hx * hx + hz * hz;
      if (g2 > .001 && g2 < 40) { S.vx -= G * hx / (1 + g2) * dt; S.vz -= G * hz / (1 + g2) * dt; }
    }
    if (S.vflip) { const v = S.vflip; v.t += dt; const p = clamp(v.t / v.dur, 0, 1); S.yaw = v.from + v.dir * Math.PI * (p * p * (3 - 2 * p)); }
    else { S.yaw += S.w * dt; if (!S.grounded) S.airYaw += S.w * dt; }

    // movimiento con colisiones por ejes
    const ox = S.x, oz = S.z, nx = S.x + S.vx * dt, nz = S.z + S.vz * dt;
    if (autoRail()) { /* se sube a la barra */ }
    else {
      if (S.y < .9 && Math.hypot(S.vx, S.vz) > (megaOn() ? BRK_SP.car : 13)) parkHit(nx, nz);   // coche aparcado: a más de 13 m/s sale volando en vez de pararte (en destrucción masiva, un poco antes)
      const blk = blocked(nx, nz);
      if (blk && (!S.grounded || turnWallNear(nx, nz)) && tryWall(nx, nz)) { /* entra en wallride (en las paredes de giro, también rodando) */ }
      else if (blk && megaOn() && groundWall(blkB, nx, nz)) { /* edificio en diagonal, rodando: wallride */ }
      else if (blk && megaOn() && (blkB ? megaHit(blkB) : blkO && megaThru(blkO))) { S.x = nx; S.z = nz; }   // destrucción masiva: lo atraviesas rompiéndolo
      else if (!blk) { S.x = nx; S.z = nz; }
      else if (blkO?.side && glance(blkO, dt)) { /* roza el costado de una rampa o de una barra: sigue a lo largo */ }
      else if (!blocked(nx, S.z)) { S.x = nx; hitImp = Math.abs(S.vz); S.vz *= -.3; }
      else if (!blocked(S.x, nz)) { S.z = nz; hitImp = Math.abs(S.vx); S.vx *= -.3; }
      else { hitImp = Math.hypot(S.vx, S.vz); S.vx *= -.3; S.vz *= -.3; }
    }
    const open = MODES.active().open;   // sitio sin bordes (el yermo de la primera partida)
    if (!open && Math.abs(S.x) > WORLD) { S.x = clamp(S.x, -WORLD, WORLD); if (Math.abs(S.vx) > 3) BWALL.uHit.value = 1; hitImp = Math.max(hitImp, Math.abs(S.vx)); S.vx *= -.4; }
    // el borde del muelle es un muro a ras de suelo; por el aire (saltos, barra del barco, cable de la grúa) se puede pasar sobre el agua
    const zMin = MODES.active().zMin(S);
    const zMax = RACE.on ? WORLD : NORTH_LIMIT;
    if (!open && (S.z > zMax || S.z < zMin)) { S.z = clamp(S.z, zMin, zMax); if ((S.z >= zMax || S.z <= -470) && Math.abs(S.vz) > 3) BWALL.uHit.value = 1; hitImp = Math.max(hitImp, Math.abs(S.vz)); S.vz *= -.4; }
    if (!open) cityWallEdge();

    // cuarto de tubo: al cruzar la zona casi vertical sale hacia arriba y vuelve a caer en la curva
    if (S.grounded) for (const sf of GS.near(S.x, S.z, qS)) {
      if (sf.k !== 'q') continue; const uL = sf.R * .9, [u0] = surfLocal(sf, ox, oz), [u1, v1] = surfLocal(sf, S.x, S.z);
      if (!(u0 < uL && u1 >= uL && Math.abs(v1) <= sf.w / 2)) continue;
      const vn = S.vx * sf.s + S.vz * sf.c; if (vn < 2) continue;
      const hL = qpH(sf.R, uL), vy = Math.min(44, vn * 1.05 - 2); if (vy < 5) continue;   // cuanto más rápido entras, más alto sales
      if (K.Space) { lipStart(sf, v1); break; }
      S.x -= sf.s * (u1 - uL); S.z -= sf.c * (u1 - uL); S.y = hL;
      S.vy = vy; S.vx -= sf.s * (vn + 1.2); S.vz -= sf.c * (vn + 1.2); S.grounded = false;
      S.vflip = { from: S.yaw, t: 0, dur: 2 * S.vy / G, dir: S.sSm < 0 ? -1 : 1 }; S.w = 0; if (S.drifting) endDrift(true);
      AU.sfx('qp'); break;
    }
    // vertical
    const h = groundH(S.x, S.z, S.y + .6);
    if (S.grounded) {
      if (h < S.y - .15 - Math.max(0, -S.gvy) * dt * 1.5) { S.grounded = false; S.vy = clamp(S.gvy, 0, 24); if (S.drifting) endDrift(true); }
      else { S.gvy = (h - S.y) / dt; S.y = h; }
    }
    if (!S.grounded) {
      S.airT += dt; if (S.apex == null || S.y > S.apex) S.apex = S.y;
      // salto muy alto: a mitad de la caída se abre el paracaídas (no en tubos, catapulta, caída del taller ni con un truco a medias)
      if (!S.chute && !S.chuteCut && S.vy < 0 && !S.vflip && !S.cat && !S.slam && (!S.trick || S.trick.done) && S.apex - h > CHUTE_MIN && S.y < h + (S.apex - h) * .5) openChute();
      if (S.chute) { S.chute.t += dt; S.vy += (CHUTE_VY - S.vy) * Math.min(1, dt * 3.2 * Math.min(1, S.chute.t / .25)); }   // tirón progresivo hasta la velocidad de bajada
      else S.vy -= G * dt;
      S.y += S.vy * dt; ceilHit();
      if (S.trick && !S.trick.done) {
        S.trick.t += dt * CAR.tune.spin;
        if (!S.trick.safeFlash && S.trick.t / S.trick.T.dur >= .82) {   // destello verde/oro: umbral seguro de aterrizaje alcanzado
          S.trick.safeFlash = true;
          const cp = V(S.x, S.y + .7, S.z);
          for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; spawn(k % 2 ? 0x5ad06a : 0xf2c230, cp, V(Math.cos(a) * 6 + S.vx * .5, rnd(1, 3), Math.sin(a) * 6 + S.vz * .5), .25, .18, { basic: true }); }
        }
        if (S.trick.t >= S.trick.T.dur) finishTrick();
      }
      if (!snapRail(dt) && S.y <= h) { if (h < .5 && inWater(S.x, S.z)) { splash(); return; } land(h); }
    } else { S.airT = 0; S.apex = null; S.chute = null; S.chuteCut = false; }
    if (S.grounded && S.y < .5 && inWater(S.x, S.z)) { splash(); return; }
  }
  if (S.grind && S.trick) S.trick = null;
  if (S.manual && !S.grounded) S.manual = null;   // despegó a medio manual: el combo sigue en el aire
  pressed.Space = false;
  S.boost = Math.max(0, S.boost - dt); S.turboCd = Math.max(0, (S.turboCd || 0) - dt);   // cooldown tras lanzar turbo de derrape
  if (S.boost <= 0) S.boostL = 0;

  if (hitImp > 4) {
    S.trauma = Math.min(1, S.trauma + hitImp / 25); S.w += rnd(-1, 1) * hitImp * .08; S.compV += hitImp * .08;
    const p = toWorld(0, .6, 2.3); for (let i = 0; i < 14; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, p, V(rnd(-6, 6), rnd(2, 8), rnd(-6, 6)), .4, .14, { g: 25, basic: true });
    AU.sfx(BWALL.uHit.value > .9 ? 'holoZap' : 'crash', ...(BWALL.uHit.value > .9 ? [S.x, S.y + 1, S.z] : [clamp(hitImp / 25, .2, 1)])); if (S.drifting) endDrift(false);
  }

  // derrape
  fx = Math.sin(S.yaw); fz = Math.cos(S.yaw); vf = S.vx * fx + S.vz * fz; vl = S.vx * -fz + S.vz * fx;
  const spd = Math.hypot(S.vx, S.vz), slip = Math.atan2(Math.abs(vl), vf + .01);   // marcha atrás da > 90°: no es derrape
  let gHC = null; const getGradH = () => gHC || (gHC = gradH(S.x, S.z, S.y + .6));
  S.tapT = Math.max(0, (S.tapT || 0) - dt);
  if (!S.drifting && S.grounded && spd > 9 && vf > 4 && ((slip > .22 && !S.tapT) || (hb && Math.abs(S.sSm) > .3 && slip > .1))) { S.drifting = true; S.driftT = 0; S.turboT = S.tbBank || 0; S.tbBank = 0; S.driftScore = 0; S.noDrift = 0; AU.sfx('driftOn'); }
  if (S.drifting && !S.grounded) endDrift(true);   // en el aire, en barra o en un tubo no se acumula derrape
  if (S.drifting) {
    const [gx, gz] = getGradH();
    if (gx * gx + gz * gz > .1) endDrift(true);   // en rampas/tubos la gravedad empuja de lado: no es un derrape
  }
  if (S.drifting) {
    if (!thr && (S.turboT || 0) > TB_LO) { endDrift(true); }   // soltar W con turbo cargado: se dispara ya
  }
  if (S.drifting) {
    if ((S.driftT < 1.1 && S.driftT + dt >= 1.1) || (S.driftT < 2.6 && S.driftT + dt >= 2.6)) AU.sfx('turboReady', S.driftT < 1.1 ? 1 : 2);
    S.driftT += dt; if (!(S.turboCd > 0)) S.turboT = Math.min(TB_MAX, (S.turboT || 0) + dt * CAR.tune.turbo); S.driftScore += slip * spd * dt * 14; if (S.combo) S.combo.pts += slip * spd * dt * 6;
    if (slip < .1 || spd < 5 || vf < 1 || (slip > 1.35 && !hb)) { S.noDrift += dt; if (S.noDrift > .25) endDrift(true); } else S.noDrift = 0;
  }
  S.slip = S.drifting ? slip : 0;
  // tocar suelo plano cobra el combo, pero con un margen: da tiempo a enlazar con la barra, el salto o el manual siguiente
  if (S.combo && S.grounded && !S.drifting && !S.manual && !S.lip && !S.grind) { const [gx, gz] = getGradH(); if (gx * gx + gz * gz < .1) { S.bankT = (S.bankT || 0) + dt; if (S.bankT > BANK_GRACE) bankCombo(); } } else S.bankT = 0;
  const tT = S.turboT || 0, lvl = !S.drifting ? 0 : tT > TB_HI ? 2 : tT > TB_LO ? 1 : 0;

  // suspensión, inclinación con la superficie y squash
  const aF = (vf - S.prevVf) / Math.max(dt, 1e-3); S.prevVf = vf;
  let pT;
  if (S.vflip) { const p = clamp(S.vflip.t / S.vflip.dur, 0, 1); pT = -(1 - 2 * p) * 1.25; }
  else pT = S.lip ? .45 : S.manual ? -.3 : S.grounded ? clamp(-aF * .0075, -.09, .09) : S.grind ? S.grind.axle * .09 : S.chute ? Math.sin(S.chute.t * 1.7 + 1) * .06 : clamp(-Math.atan2(S.vy, Math.max(spd, 5)) * .5, -.4, .4);
  const lT = S.grind ? S.grind.bal * .45 + Math.sin(performance.now() / 120) * .03 : S.manual ? S.manual.bal * .3 : S.lip ? S.lip.bal * .35 : S.grounded ? clamp(S.w * vf * .0055 + (S.drifting ? -Math.sign(vl) * .05 : 0), -.12, .12) : S.chute ? Math.sin(S.chute.t * 2.3 + 1) * -.08 : 0;
  const CF = CAR.fx;   // cada clase se mueve a su manera (solo lo visual): el truck se mece, el deportivo va duro, las rarezas son de gelatina
  S.pitchV += (CF.k * (pT - S.pitch) - CF.c * S.pitchV) * dt; S.pitch += S.pitchV * dt;
  S.leanV += (CF.k * (lT - S.lean) - CF.c * S.leanV) * dt; S.lean += S.leanV * dt;
  S.compV += (-CF.k * 1.4 * S.comp - CF.c * 1.1 * S.compV) * dt; S.comp += S.compV * dt; S.comp = clamp(S.comp, -.35, .4);
  S.trauma = Math.max(0, S.trauma - dt * 1.6);
  S.launch = thr && vf < 9 && S.grounded ? Math.min(1, S.launch + dt) : 0;
  {
    let tp = 0, tr = 0;
    if (S.grounded) { const [hx, hz] = getGradH(); tp = Math.atan(hx * fx + hz * fz); tr = Math.atan(hx * fz - hz * fx); }
    const k = Math.min(1, dt * (S.grounded ? 16 : 4)); S.surfP += (tp - S.surfP) * k; S.surfR += (tr - S.surfR) * k;
  }

  // ---- VFX ----
  const burn = S.launch > 0 && S.launch < .9 && vf < 9;
  const slide = S.grounded && ((S.drifting && slip > .1) || (hb && spd > 4) || (brk && vf > 14) || burn);
  const wetVfx = LIGHT_C ? clamp(Math.max(LIGHT_C.wet || 0, LIGHT_C.rain || 0), 0, 1) : 0;
  const cvSpray = RACE.on && RACE.def.cover?.spray;
  for (let k = 0; k < 2; k++) {
    const wp = toWorld(k ? -.88 : .88, 0, -1.4);
    if (wetVfx > .25 && S.grounded && spd > 8 && Math.random() < wetVfx * (slide ? .85 : clamp((spd - 8) / 36, .18, .55))) {
      spawn(Math.random() < .45 ? 0xd8f2ff : 0x8ccae8, wp.clone().setY(wp.y + .18), V(-fx * (spd * .28) + rnd(-1.4, 1.4), rnd(1.4, 3.6), -fz * (spd * .28) + rnd(-1.4, 1.4)), rnd(.28, .55), rnd(.16, .34), { g: 16, basic: true });
    }
    // nieve o arena que levantan las ruedas (def.cover.spray): solo efecto, el agarre no cambia
    if (cvSpray && S.grounded && spd > 7) for (let n = fxN('humo', slide ? .8 : clamp((spd - 7) / 45, .08, .4)); n > 0; n--) spawn(cvSpray[Math.random() * cvSpray.length | 0], wp.clone().setY(wp.y + .15), V(-fx * spd * .2 + rnd(-2, 2), rnd(1.2, slide ? 4.6 : 3), -fz * spd * .2 + rnd(-2, 2)), rnd(.35, .7), rnd(.14, .36), { g: 13 });
    if (trailOn()) { if (slide || (S.boost > 0 && S.grounded)) trailSeg(k, wp); else TRL.lift(k); }   // las especiales salen también con el turbo
    if (slide) {
      if (!trailOn()) skidSeg(k, wp);
      for (let n = fxN('humo', (trailOn() ? .1 : .62) * (burn ? .9 : clamp(slip * 2.5 + (hb ? .4 : 0), .25, 1))); n > 0; n--) spawn(wetVfx > .45 ? 0xaad4ec : cvSpray ? cvSpray[n % cvSpray.length | 0] : smokeColor(CAR.cfg, smokeCols), wp.clone().setY(wp.y + .3), V(S.vx * .15 + rnd(-1.5, 1.5), rnd(1, 2.4), S.vz * .15 + rnd(-1.5, 1.5)), rnd(.5, .85), rnd(.38, .7) * (trailOn() ? .55 : 1), { drag: 1.5, grow: true });
      if (lvl) for (let i = 0; i < 2; i++) spawn(lvl === 2 ? (i ? 0xffb030 : 0xff6a20) : (i ? 0x8ad8f0 : 0x3a8af0), wp.clone().setY(wp.y + .15), V(-fx * 6 + rnd(-3, 3), rnd(2, 6), -fz * 6 + rnd(-3, 3)), .3, .14, { g: 20, basic: true });
    } else skLast[k] = null;
  }
  const fl = S.boost > 0 ? (S.boostL ? 5 : 2) : FXK.llama > 1 && thr && spd > 6 ? .7 * (FXK.llama - 1) : 0;   // con MÁS o MUCHO, también al acelerar sin turbo
  if (fl) for (const ex of [exL, exR]) { const p = ex.getWorldPosition(V()), pal = flamePal(CAR.cfg, S.boostL === 1 ? [0xffffff, 0x8ad8f0, 0x3a8af0] : [0xffffff, 0xffe070, 0xff8a20]); for (let i = fxN('llama', fl); i > 0; i--) spawn(pal[Math.random() * 3 | 0], p, V(-fx * 10 + rnd(-1, 1), rnd(0, 1.5), -fz * 10 + rnd(-1, 1)), .18, rnd(.25, .45), { basic: true }); }
  if (CAR.cfg.estela !== 'no' && (FXK.estela > 1 ? spd > 8 : spd > 18 && (S.drifting || S.grind || !S.grounded))) for (const k of [1, -1]) for (let n = fxN('estela', 1); n > 0; n--) spawn(CAR.cfg.estela === 'neon' ? CAR.neonM.color.getHex() : CAR.cfg.estela === 'acento' ? accentOf(CAR.cfg) : CAR.cfg.estela === 'arcoiris' ? _nc2.setHSL(simT * .5 % 1, 1, .6).getHex() : 0xff3040, toWorld(k * .62, .8, -2.25), V(), .28, .15, { basic: true });   // estelas de luz desde los pilotos
  classFx(dt, spd, thr, slide);
  if (!S.grounded && !S.grind && (S.trick || S.vflip)) for (const tp of [tipL, tipR]) spawn(S.trick ? 0xf4f4ff : 0x8ad8f0, tp.getWorldPosition(V()), V(), .35, .22, { basic: true });
  if (spd > 26 && !RACE.done) { const n = (spd - 26) * .12; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = rnd(2.5, 6);
    const p = camera.position.clone().add(V(fx * rnd(6, 22) + Math.cos(a) * r * fz, Math.sin(a) * r * .6 + 1.5, fz * rnd(6, 22) - Math.cos(a) * r * fx));
    if (p.y > .3) spawn(0xffffff, p, V(), .2, .05, { basic: true, yaw: Math.atan2(S.vx, S.vz), stretch: 3 + spd * .06 }); } }

  // cartel al cambiar de distrito
  const md = MODES.active();
  if (md.hasDistricts) { const dN = md.districtAt(S.x, S.z); if (S.dist !== dN) { if (S.dist && (BARRIOS.has(dN) || !ZONES.includes(dN))) zoneMsg(ZNAME[dN]); S.dist = dN; } }   // si es nuevo, su nombre sale en grande

  // decorado pequeño rompible (árboles, farolas, bidones, palés, bolardos): estalla en voxels sin frenar en seco
  const BK = md.brk;   // rompibles del mapa en el que estás (indexados en Grid)
  if (spd > 3 && md.hasBreakables) for (const o of bkGrid(BK).near(S.x, S.z, qBk)) {
    if (o.broken) continue; const dx = o.x - S.x, dz = o.z - S.z, rr = o.r + 1.5;
    if (o.casa ? !inCasa(o, S.x, S.z) || S.y > o.h : dx * dx + dz * dz > rr * rr || S.y > o.h) continue;
    if (spd < BRK_SP.pole && S.grounded && megaOn() && !o.glass && o.h > 3) {   // árboles y farolas: muy despacio te paran, no se rompen
      const d = Math.hypot(dx, dz) || 1, vn = (S.vx * dx + S.vz * dz) / d; if (vn > 0) { S.vx -= dx / d * vn * 1.2; S.vz -= dz / d * vn * 1.2; } continue;
    }
    brkSmash(BK, o);
  }

  // coches aparcados que salieron volando (parkHit): caen y vuelven a su plaza al rato, cuando ya no estás cerca
  if (md.hasBreakables) for (const P of PARKED) {
    if (P.fly) {
      const f = P.fly; f.vy -= 26 * dt; P.g.position.x += f.vx * dt; P.g.position.y = Math.max(0, P.g.position.y + f.vy * dt); P.g.position.z += f.vz * dt;
      if (P.g.position.y > 0) { P.g.rotation.x += f.rx * dt; P.g.rotation.z += f.rz * dt; } else { f.vx *= .9; f.vz *= .9; f.vy = Math.abs(f.vy) > 4 ? -f.vy * .3 : 0; }
      if (megaOn() ? simT - P.t > 10 && Math.hypot(S.x - P.x, S.z - P.z) > 10 : simT - P.t > 30 && Math.hypot(S.x - P.x, S.z - P.z) > 70) { P.fly = null; P.g.position.set(P.x, 0, P.z); P.g.rotation.set(0, P.yaw, 0); P.box.h = 1.45; }
      continue;
    }
  }

  // los jarrones rotos se reponen al rato, cuando ya no estás cerca
  if (md.hasBreakables && simT - glassT.r > .5) { glassT.r = simT; for (const o of bkGlass(BK)) if (o.broken && simT - o.t > 25 && Math.hypot(S.x - o.x, S.z - o.z) > 70) { BK.fix(o); FXL.push([simT, 'B', o]); }
  }
  // destrucción masiva: lo roto vuelve rebobinado a los 10 s (aviso holográfico desde los 8 s), si no estás encima
  // escombros grandes en el camino: los apartas y das un saltito
  if (megaOn() && spd > 6 && simT - (S.pushT || 0) > .25) { const m = DEB.push(S); if (m) { S.pushT = simT; S.vx *= .985; S.vz *= .985; S.trauma = Math.min(1, S.trauma + .15); if (S.grounded && !S.grind && spd > 10) { S.vy = Math.max(S.vy, 2.5 + Math.min(3.5, m)); S.grounded = false; } AU.sfx('smash', 'crate', S.x, .5, S.z, .6); } }
  dxStep();
  const ghosts = [];
  for (let i = MRAIL.length - 1; i >= 0; i--) {   // barras rotas: aviso a los 8 s y vuelven rebobinadas a los 10 s si no estás cerca
    const k = MRAIL[i], age = simT - k.t;
    if (k.asmT) { if (simT - k.asmT > .6) { railHeal(k); MRAIL.splice(i, 1); } continue; }
    if (age < 8) continue;
    if (age < 10 || Math.hypot(S.x - k.x, S.z - k.z) < 6) { if (ghosts.length < 60) ghosts.push(...k.parts); continue; }
    k.asmT = simT; DEB.assemble(k.parts, .6, 0);
  }
  if (md.hasBreakables && MBRK.size) for (const o of MBRK) {
    if (!o.broken) { MBRK.delete(o); continue; }
    if (o.asmT) { if (simT - o.asmT > .6) { BK.fix(o); FXL.push([simT, 'B', o]); o.asmT = 0; MBRK.delete(o); dustRing(o.x, 0, o.z, 6, 2.5, .5); } continue; }
    const age = simT - o.t; if (age < 8) continue;
    const P = o._parts || (o._parts = BK.parts(o)); if (age < 10 || Math.hypot(S.x - o.x, S.z - o.z) < o.r + 5) { if (ghosts.length < 60) ghosts.push(...P); continue; }
    o.asmT = simT; DEB.assemble(P, .6, 0);
  }
  // destrucción masiva: los agujeros y lo roto vuelven a los 10 s si no estás encima ni dentro
  if (MEGA && !md.isRace) for (const a of MEGA.update(simT, S, ghosts)) { const cx = (a[0] + a[3]) / 2, cz = (a[2] + a[5]) / 2; CITYFX?.restoreLed(a); CDET?.restore(a); dustRing(cx, a[1], cz, 14, 5, 1.1); AU.sfx('smash', 'bush', cx, a[1] + 1, cz, .8); }

  // conos
  if (md.hasCones) for (const c of cones) {
    if (!c.g.parent || !c.g.parent.visible) continue;   // conos del otro mapa
    if (!c.fly) { const dx = c.g.position.x - S.x, dz = c.g.position.z - S.z; if (dx * dx + dz * dz < 4.4 && Math.abs(c.g.position.y - S.y) < 1.5 && spd > 2) {
      c.fly = true; c.v.set(S.vx * 1.15 + dx * 2, 5 + spd * .25, S.vz * 1.15 + dz * 2); c.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12));
      score += 50; AU.sfx('smash', 'cone', c.g.position.x, .5, c.g.position.z, .5); for (let i = 0; i < 6; i++) spawn(0xf07a1c, c.g.position, V(rnd(-4, 4), rnd(2, 6), rnd(-4, 4)), .5, .2, { g: 20 }); } }
    else { c.v.y -= G * dt; c.g.position.addScaledVector(c.v, dt); c.g.rotation.x += c.w.x * dt; c.g.rotation.y += c.w.y * dt; c.g.rotation.z += c.w.z * dt;
      const h = groundH(c.g.position.x, c.g.position.z, c.g.position.y + .5); if (c.g.position.y < h) { c.g.position.y = h; c.v.y *= -.35; c.v.x *= .6; c.v.z *= .6; c.w.multiplyScalar(.6); } }
  }

  extrasStep(dt, spd);

  // ---- modelo ----
  S.manK += ((S.manual ? 1 : 0) - S.manK) * Math.min(1, dt * 10);
  let wr = 0; if (S.wall) wr = -Math.sign(Math.cos(S.yaw) * S.wall.n[0] - Math.sin(S.yaw) * S.wall.n[1]) * Math.PI / 2 * .92;   // ruedas contra la pared
  S.wallRoll += (wr - S.wallRoll) * Math.min(1, dt * 14);
  car.position.set(S.x, S.y + S.manK * .42, S.z); car.rotation.y = S.yaw;
  let tR = 0, tP = 0, tY = 0;
  if (S.trick) { const p = S.trick.done ? 1 : clamp(S.trick.t / S.trick.T.dur, 0, 1), e = (1 - (1 - p) ** 2.4) * TAU, T = S.trick.T; tR = (T.roll || 0) * e; tP = (T.pitch || 0) * e; tY = (T.yaw || 0) * e; }
  tilt.rotation.set(S.pitch - S.surfP + tP, tY, S.lean + S.surfR + tR + S.wallRoll);
  if (S.leap) LEAP.tilt(tilt);
  body.scale.set(1 + S.comp * .5, 1 - S.comp, 1 + S.comp * .25); body.position.y = -S.comp * .2;
  { const CF = CAR.fx; body.rotation.set(S.pitch * Math.max(.45, CF.roll) * .7, 0, S.lean * Math.max(.4, CF.roll));   // la carrocería se mece sobre las ruedas
    if (CF.bob && S.grounded) body.position.y += Math.abs(Math.sin(simT * 13)) * CF.bob * clamp(spd / 20, 0, 1); }
  for (const w of wheels) { w.sp.rotation.x += (S.grind ? 0 : vf) * dt / .36; if (w.front) w.piv.rotation.y = S.sSm * .45; }
  tailSet(brk || hb, vf < -.5, groundH(S.x, S.z, S.y + .6));
  S.chV += (((S.chute ? 1 : 0) - S.chK) * (S.chute ? 160 : 90) - (S.chute ? 9 : 16) * S.chV) * dt; S.chK = Math.max(0, S.chK + S.chV * dt); chuteVis(S.chK, S.chute ? S.chute.t : 0);
  const sh = groundH(S.x, S.z, S.y + .6); shadow.position.set(S.x, sh + .05, S.z); shadow.rotation.z = S.yaw; const hk = clamp(1 - (S.y - sh) / 12, .3, 1); shadow.scale.setScalar(.7 + hk * .3); shadow.material.opacity = .5 * hk;

  // ---- cámara ----
  const velYaw = spd > 3 ? Math.atan2(S.vx, S.vz) : S.yaw;
  let dyaw = angDiff(velYaw, S.yaw); if (vf < -1 || S.grind) dyaw = 0;
  if (!S.vflip) camYaw.v += angDiff(S.yaw + dyaw * .55 + (S.grind && S.grind.slide ? -S.grind.side * Math.PI / 2 : 0), camYaw.v) * Math.min(1, dt * 5);
  // altura de referencia: la del último apoyo (suelo, barra, pared). En el aire no sube del todo para que el salto se note, pero nunca se queda más de 6 m por debajo
  const sup = S.grounded || S.grind || S.wall || apexRide, refT = sup ? S.y : clamp(S.camRef, S.y - 6, S.y);
  S.camRef += (refT - S.camRef) * Math.min(1, dt * (sup || refT < S.camRef ? 5 : 8));
  const CC = CAR.fx.cam;   // cámara de la clase: el truck, más alta y lejos para ver por encima; el deportivo, baja y pegada
  const por = clamp((1 - camera.aspect) / .55, 0, 1);   // pantalla en vertical: cámara más lejos, alta y abierta (si no, el coche tapa la calle y no se ven las curvas)
  const dist = (7 * CC.d + Math.min(spd, 58) * .05 + (S.vflip ? 4 : 0) + S.chK * 5) * SET.camD / 100 * (1 + .55 * por), look = V(S.x, S.y + 1.1 * CC.l + S.chK * 2.5, S.z);
  let camY = (S.vflip ? S.camRef + 6 + (S.y - S.camRef) * .45 : S.camRef + 3 * CC.h * SET.camH / 100 + (S.y - S.camRef) * .6) + Math.min(spd, 60) * .014 + 1.8 * por;
  let camAt = a => V(S.x - Math.sin(camYaw.v + a) * dist, camY, S.z - Math.cos(camYaw.v + a) * dist);
  if (S.grind) {   // en barra: detrás según la barra; en curvas cerradas (espiral de la torre) se abre hacia fuera de la curva
    const g = S.grind, at = k => railAt(g.r, g.r.closed ? g.t - g.dir * dist * k : clamp(g.t - g.dir * dist * k, 0, g.r.len));
    // flecha de la curva medida sobre la propia barra (no sobre el coche, que en nose/5-0 va desplazado 1,4 m y fingía una curva) y sin componente a lo largo de ella
    const c0 = at(0), q = at(1), m = at(.5), tx = c0.dx * g.dir, tz = c0.dz * g.dir;
    let nx = m.x - (q.x + c0.x) / 2, nz = m.z - (q.z + c0.z) / 2; const al = nx * tx + nz * tz; nx -= al * tx; nz -= al * tz; const sg = Math.hypot(nx, nz);
    const b = clamp((sg - .2) * 1.2, 0, .95);   // ángulo de apertura según lo cerrada que sea la curva (hasta ~55°)
    if (sg > .01) { nx /= sg; nz /= sg; } camY += b * 3;   // y algo más alta, para ver por encima de las vueltas de la barra
    const bx = (-c0.dx * g.dir * Math.cos(b) + nx * Math.sin(b)) * dist, bz = (-c0.dz * g.dir * Math.cos(b) + nz * Math.sin(b)) * dist;
    camAt = a => V(S.x + bx * Math.cos(a) + bz * Math.sin(a), camY, S.z - bx * Math.sin(a) + bz * Math.cos(a));
  }
  // si detrás hay una torre o un edificio, gira la cámara hacia el lado libre más cercano (p. ej. por fuera de la espiral)
  camNear(S.x, S.z, dist + 4);
  let occT = 0;
  if (segHit(look, camAt(0)) < 1) {   // detrás está tapado: el ángulo libre más cercano al actual
    occT = S.camOcc;
    for (const a of [.4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1].sort((p, q) => Math.abs(p - S.camOcc) - Math.abs(q - S.camOcc) + (Math.abs(p) - Math.abs(q)) * .3))
      if (segHit(look, camAt(a)) >= 1) { occT = a; break; }
  }
  S.camOcc += (occT - S.camOcc) * Math.min(1, dt * 4); if (Math.abs(S.camOcc) < .005) S.camOcc = 0;
  if (S.grind && S.camLast) camPos.add(V(S.x, S.y, S.z).sub(S.camLast));   // en barra suaviza el desfase respecto al coche (si no, en la espiral corta por dentro de la torre)
  S.camLast = V(S.x, S.y, S.z);
  camPos.lerp(camAt(S.camOcc), Math.min(1, dt * 7)); camPos.y = Math.max(camPos.y, groundH(camPos.x, camPos.z, camPos.y) + 1.2);
  pullIn(look, camPos);
  camLook.lerp(V(S.x + fx * 3, S.y + 1.1, S.z + fz * 3), Math.min(1, dt * 10));
  if (apexRide && LOC.apexRide()) apexCam(LOC.apexRide(), dt, por);
  if (S.leap) LEAP.cam(camPos, camLook, dt);   // salto de fe: cámara de cine mientras te lleva
  const tr = S.trauma * S.trauma * SET.shake / 100;
  camera.position.copy(camPos).add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(tr * .6));
  camera.lookAt(camLook); camera.rotateZ(rnd(-1, 1) * tr * .05 + (S.trick && S.trick.T.roll && !S.trick.done ? -S.trick.T.roll * Math.sin(Math.PI * clamp(S.trick.t / S.trick.T.dur, 0, 1)) * .08 : 0));
  const fov = clamp(60 + 20 * por + SET.fov + SET.fish * .35 + Math.min(spd, 60) * .26 + clamp(spd - 60, 0, 60) * .1 + (S.boost > 0 ? (S.boostL === 2 ? 15 : S.boostL === 1 ? 11 : 7) : 0), 45, 92 + 20 * por + SET.fov + SET.fish * .35); camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
  post.uniforms.uVig.value = .28 + (S.boost > 0 ? (S.boostL ? .4 : .25) : 0) + clamp((spd - 30) / 40, 0, .15);
  sky.position.copy(camera.position);

  // ---- HUD ----
  SPDO.speed(Math.round(spd * 3.6));
  if (score > BEST.score) { BEST.score = score; bestDirty = true; }
  if (bestDirty && !S.combo && performance.now() - bestSaveT > 2000) saveBest();
  turboHud(lvl);
  HFX.step(dt, S.combo, clamp((S.bankT || 0) / BANK_GRACE, 0, 1), S.drifting && S.driftT > .3 ? S.driftScore : null, lvl);
  const bm = S.grind || S.manual || S.lip; if (elBal.hidden !== !bm) elBal.hidden = !bm; if (bm) { setSty(elBalN, 'left', (50 + clamp(bm.bal, -1, 1) * 50).toFixed(1) + '%'); setSty(elBalN, 'background', Math.abs(bm.bal) > .7 ? '#d83a4a' : '#f4f4e8'); }

  S.skid = slide ? (S.drifting ? clamp(slip * 1.2 + .15, 0, 1) * clamp(spd / 20, .3, 1) : burn ? .8 : hb ? .6 * clamp(spd / 20, .3, 1) : .45) : 0; S.slipping = burn || (S.grounded && (S.drifting || (hb && spd > 4)));
}
function openChute() {
  S.chute = { t: 0 }; S.chV = 7; S.w *= .3; S.trauma = Math.min(1, S.trauma + .25); AU.sfx('chute');
  pop('¡PARACAÍDAS!', '#f2c230');
}
function land(h) {
  // la velocidad se proyecta sobre la superficie: caer en la curva de un tubo te devuelve hacia abajo con inercia
  if (S.cat) { S.cat = false; S.vx *= .45; S.vz *= .45; }
  const [hx, hz] = gradH(S.x, S.z, S.y + .6); let imp = -S.vy; S.gvy = 0;
  if (hx * hx + hz * hz > .09) {
    const n = V(-hx, 1, -hz).normalize(), v3 = V(S.vx, S.vy, S.vz), d = v3.dot(n);
    if (d < 0) { v3.addScaledVector(n, -d); S.vx = v3.x; S.vz = v3.z; S.gvy = Math.min(0, v3.y); imp = -d; }
  }
  if (S.trick && !S.trick.done && S.trickGnd && S.airT < .35) { S.trick = null; S.vflip = null; }   // salto desde el suelo que la cuesta corta enseguida: no es fallo, el truco se anula sin castigo
  if (S.vflip) S.yaw = S.vflip.from + S.vflip.dir * Math.PI;
  S.y = h; S.vy = 0; S.grounded = true; S.vflip = null; S.lastRail = null;
  if (S.slam) { S.slam = false; S.trauma = 1; S.compV += 2; dustRing(S.x, S.y, S.z, 24, 14, .5); AU.sfx('slam'); }
  // en una rampa o un tubo se toca suelo antes que en el llano: basta con llevar el truco casi a la mitad
  const slopeLand = hx * hx + hz * hz > .09, bad = S.trick && !S.trick.done && S.trick.t / S.trick.T.dur < (slopeLand ? .45 : .82);
  S.compV += clamp(imp, 0, 30) * .09; S.trauma = Math.min(1, S.trauma + clamp(imp / 30, .1, .6));
  dustRing(S.x, S.y, S.z, 16, clamp(imp, 4, 20) * .45, .5);
  if (!bad) AU.sfx('land', clamp(imp / 25, .1, 1));
  if (bad) { S.vx *= .4; S.vz *= .4; S.w += rnd(-3, 3); S.trauma = 1; loseCombo(); pop('¡MAL ATERRIZAJE!', '#ff1f3d'); AU.sfx('badLand'); }
  else if (S.trick && !S.trick.done) finishTrick();
  if (!bad) { awardSpin(); cleanLanding(slopeLand); } else S.airYaw = 0;
  const sp = Math.hypot(S.vx, S.vz);
  if (!bad && S.combo) {
    if ((K.KeyW || K.ArrowUp) && (K.KeyS || K.ArrowDown) && sp > 6) manualStart();
    else if (K.Space && Math.abs(S.sSm) > .3 && sp > 8) driftLink();   // caer derrapando enlaza el combo con el derrape
    // si no, se cobra tras BANK_GRACE en suelo plano (en step)
  }
  else if (!bad && S.airT > .7) { const pts = Math.round(S.airT * 200); score += pts; pop('AIRE +' + pts, '#fff'); }
  S.trick = null; S.airT = 0;
}
// giros libres en el aire (A/D mantenidas): cada media vuelta completa puntúa al caer
function awardSpin() {
  const a = Math.abs(S.airYaw), n = Math.round(a / Math.PI); S.airYaw = 0;
  if (n < 1 || Math.abs(a - n * Math.PI) > .9) return;
  const deg = String(n * 180); showTrick(deg, addCombo(deg, 80 * n * (n + 1)));
}
// aterrizaje perfecto: alineado con la marcha tras truco, en pendiente o tocando Espacio justo al caer → conserva y empuja +14 % de velocidad
function cleanLanding(slopeLand = false) {
  const sp = Math.hypot(S.vx, S.vz);
  if (S.airT < .42 || sp < 6) return;
  const a = Math.abs(angDiff(Math.atan2(S.vx, S.vz), S.yaw)); if (a > .34 && a < Math.PI - .34) return;
  if (!(S.sinceDone <= .45 || S.landSpaceT > 0 || slopeLand)) return;
  S.landSpaceT = 0;
  const target = Math.min(VMAX * 1.15, sp * 1.14);
  if (target > sp) { const f = target / sp; S.vx *= f; S.vz *= f; }
  showTrick('¡ATERRIZAJE PERFECTO!', addCombo('PERFECTO', 250)); S.boost = Math.max(S.boost, .55); S.trauma = Math.min(1, S.trauma + .32); S.compV += 1.4;
  const cp = V(S.x, S.y + .4, S.z);
  for (let k = 0; k < 12; k++) { const ang = k / 12 * TAU; spawn(k % 2 ? 0x5ad06a : 0xf2c230, cp, V(Math.cos(ang) * 9 + S.vx * .3, rnd(1, 3.5), Math.sin(ang) * 9 + S.vz * .3), .32, .22, { basic: true }); }
  AU.sfx('clean');
}
function driftLink() {
  S.drifting = true; S.driftT = 0; S.turboT = 0; S.driftScore = 0; S.noDrift = -.4;
  showTrick('DRIFT', addCombo('DRIFT', 150)); AU.sfx('driftOn');
}
// ---- lip stall: espacio al llegar arriba de un cuarto de tubo te deja en el borde; soltarlo te deja caer dentro ----
const qpAt = (sf, u, v) => [sf.x + sf.s * u + sf.c * v, sf.z + sf.c * u - sf.s * v];
function lipStart(sf, v) {
  [S.x, S.z] = qpAt(sf, sf.dm + .4, v); S.y = sf.Hc; S.vx = S.vz = S.vy = 0; S.w = 0; S.grounded = false; S.airYaw = 0;
  S.yaw = Math.atan2(-sf.s, -sf.c); S.drifting = false; S.grounded = true;
  S.lip = { sf, v, t: 0, bal: rnd(-.15, .15), balV: rnd(-.5, .5) };
  showTrick('LIP STALL', addCombo('LIP STALL', 250)); S.compV += 2; S.trauma = Math.min(1, S.trauma + .2); AU.sfx('lip');
}
function lipStep(dt, sIn) {
  const L = S.lip; L.t += dt; S.vx = S.vz = S.vy = 0;
  if (S.combo) S.combo.pts += 110 * dt;
  if (balStep(L, dt, sIn, 1 + L.t * .25)) lipDrop(false); else if (!K.Space || L.t > 3) lipDrop(true);
}
function lipDrop(ok) {
  const L = S.lip, sf = L.sf, u = sf.dm - .25; S.lip = null;
  [S.x, S.z] = qpAt(sf, u, L.v); S.y = qpH(sf.R, u) + .1; S.vx = -sf.s * 4; S.vz = -sf.c * 4; S.vy = -2; S.railCd = .3; S.airT = 0; S.grounded = false;
  if (!ok) { loseCombo(); pop('¡TE CAÍSTE DEL BORDE!', '#ff1f3d'); S.trauma = .8; AU.sfx('lipFall'); }
}
// ---- cámara del ascensor imán: gira con el gancho por FUERA de la torre (así nunca se cruza el edificio) y en la cima acaba detrás del coche ----
// Todo sale del ángulo, la distancia al eje y la altura, sin perseguir al coche: no puede atravesar la torre ni quedarse atrás.
function apexCam(r, dt, por) {
  const o = r.cam ||= (() => { const x = camPos.x - r.x, z = camPos.z - r.z; return { t: 0, a: r.camA + angDiff(Math.atan2(x, z), r.camA), R: Math.hypot(x, z), y: camPos.y, l: camLook.clone() }; })();
  o.t += dt;
  const CC = CAR.fx.cam, k = smooth(Math.min(1, o.t / 1.3)), kl = smooth(Math.min(1, o.t / .7)), mix = (a, b, t) => a + (b - a) * t;
  const R = mix(Math.min(34, r.r + 11 * SET.camD / 100 * (1 + .35 * por)), 7 * CC.d * SET.camD / 100 * (1 + .55 * por), r.q), H = mix(3.4, 3 * CC.h * SET.camH / 100, r.q) + 1.8 * por;
  const a = mix(o.a, r.camA, smooth(Math.min(1, o.t / .8))), d = mix(o.R, R, k);   // primero se pone detrás y luego se abre
  camPos.set(r.x + Math.sin(a) * d, mix(o.y, S.y + H, k), r.z + Math.cos(a) * d);
  const near = Math.hypot(camPos.x - S.x, camPos.z - S.z); if (near < 6) camPos.y = Math.max(camPos.y, S.y + Math.sqrt(36 - near * near));   // si entras pegado a la torre, pasa por encima del coche y no a través
  camPos.y = Math.max(camPos.y, groundH(camPos.x, camPos.z, camPos.y) + 1.2);
  camLook.copy(o.l).lerp(V(S.x + Math.sin(r.exit) * 3 * r.q, S.y + 1.1, S.z + Math.cos(r.exit) * 3 * r.q), kl);
  camYaw.v = Math.atan2(S.x - camPos.x, S.z - camPos.z); S.camRef = S.y; S.camOcc = 0;   // al soltarte, la cámara normal sigue desde aquí
}
// ---- cámara contra la geometría: segmento coche→cámara contra las cajas cercanas (edificios, torre, contenedores, barco) ----
const camBoxes = [];
function camNear(x, z, r) {
  camBoxes.length = 0;
  for (const b of GB.range(x - r, z - r, x + r, z + r, qB3)) if (b.h > 2.5 && Math.abs(b.x - x) < b.hw + r && Math.abs(b.z - z) < b.hd + r) camBoxes.push(b);
}
function segHit(a, b, pad = .4) {   // fracción del recorrido a→b libre hasta la primera caja (1 = sin choque)
  let best = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, ax = a.x, ay = a.y, az = a.z;
  for (let i = 0; i < camBoxes.length; i++) {
    const o = camBoxes[i], lox = o.x - o.hw - pad, hix = o.x + o.hw + pad, loy = o.y0 ? o.y0 - pad : -1, hiy = o.h + pad, loz = o.z - o.hd - pad, hiz = o.z + o.hd + pad;
    if (ax > lox && ax < hix && az > loz && az < hiz && ay < hiy && ay > loy) continue;   // el coche ya está dentro del margen
    if (hiy < ay + .3 && dy >= 0) continue;   // caja más baja que el coche y la cámara por encima: no puede taparlo
    let t0 = 0, t1 = best, u, v;
    if (Math.abs(dx) < 1e-6) { if (ax < lox || ax > hix) continue; } else { u = (lox - ax) / dx; v = (hix - ax) / dx; if (u > v) { const t = u; u = v; v = t; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
    if (Math.abs(dy) < 1e-6) { if (ay < loy || ay > hiy) continue; } else { u = (loy - ay) / dy; v = (hiy - ay) / dy; if (u > v) { const t = u; u = v; v = t; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-6) { if (az < loz || az > hiz) continue; } else { u = (loz - az) / dz; v = (hiz - az) / dz; if (u > v) { const t = u; u = v; v = t; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
    if (t0 < best) best = t0;
  }
  return best;
}
// repetición (src/replay.js): cajas de colisión estáticas (lo que se mueve no está, en la repetición, donde dice su caja) y lo que
// se ve sin colisión (src/cam-occ.js: edificios lejos de la pista, árboles, decorado), en el rectángulo [x0, x1] × [z0, z1]
const qO = [];
// se recorre la primera vez que hace falta (al abrir la repetición en ese mapa), no al cargarlo; null = hay que recorrerlo
let OCC_CITY = null, occN = 0;   // occN: rompibles que había al recorrerla (al cargarse el aeropuerto se suman los suyos y hay que repetirlo)
function occNow() {
  const md = MODES.active(), bk = md.hasBreakables && md.brk, scan = root => { const L = occScan(root); return occGrid(bk ? occBrk(L, bk) : L); };
  if (RACE.on) { while (!RACE.occ) occWarm(1e3); return RACE.occ; }
  if (!OCC_CITY || occN !== CITY.brk.list.length) { OCC_CITY = scan(cityWorld); occN = CITY.brk.list.length; }
  return OCC_CITY;
}
// el circuito se recorre a trozos durante la carrera: al cruzar la meta la cámara de cine (src/race-cam.js) ya lo tiene, sin tirón
function occWarm(ms) {
  if (RACE.occ) return;
  RACE.occG ||= occSteps(raceGroup);
  for (const e = performance.now() + ms; performance.now() < e;) { const r = RACE.occG.next(); if (r.done) { RACE.occ = occGrid(r.value); RACE.occG = null; return; } }
}
let MOV = [];   // lo grande que se mueve, donde lo pinta ahora la repetición (camMovers, una vez por fotograma)
const camMovers = (x, z) => { MOV = moversAt(occNow().movers, x, z, 160); };
function camVis(x0, z0, x1, z1) {
  camBoxes.length = 0;
  for (const b of MOV) if (b.x + b.hw > x0 && b.x - b.hw < x1 && b.z + b.hd > z0 && b.z - b.hd < z1) camBoxes.push(b);
  for (const b of GB.range(x0, z0, x1, z1, qB3)) if (b.h > 1 && (!b.dyn || (b.h > 8 && b.hw > 1.5 && b.hd > 1.5))) camBoxes.push(b);   // de lo que se mueve, solo lo grande (edificio que se dobla, torre que gira)
  const og = occNow();
  if (og) for (const b of og.range(x0, z0, x1, z1, qO)) if (!b.brk?.broken) camBoxes.push(b);
}
// ¿algo pequeño o plano (banco, toldo, letrero, público) delante del objetivo? Solo en los últimos `r` m hasta la cámara: a lo
// lejos no tapa el coche, pero pegado a la cámara llena la pantalla
const _cc = new THREE.Vector3();
function camClose(car, cam, r = 4) {
  const og = occNow(); if (!og) return false;
  const d = car.distanceTo(cam); _cc.copy(car).sub(cam).multiplyScalar(Math.min(1, r / Math.max(d, .01))).add(cam);
  camBoxes.length = 0;
  for (const b of og.small.range(Math.min(_cc.x, cam.x) - .5, Math.min(_cc.z, cam.z) - .5, Math.max(_cc.x, cam.x) + .5, Math.max(_cc.z, cam.z) + .5, qO)) if (!b.brk?.broken) camBoxes.push(b);
  return camBoxes.length > 0 && segHit(_cc, cam, .25) < 1;
}
// ¿una barra a menos de 1,5 m de la cámara? Son finas y no tapan el coche, pero ahí llenan la pantalla
function camRail(c) {
  for (const b of MOV) if (Math.abs(b.x - c.x) < b.hw + 3 && Math.abs(b.z - c.z) < b.hd + 3 && c.y < b.h + 4 && c.y > (b.y0 || 0) - 3) return true;   // ni pegada a un camión o un avión que se mueve, ni subida en él
  for (const r of GR_.near(c.x, c.z, qR3)) for (const q of r.segs) {
    const u = clamp((c.x - q.ax) * q.dx + (c.z - q.az) * q.dz, 0, q.len), y = q.ah + q.dh * u;
    if (Math.hypot(c.x - q.ax - q.dx * u, c.y - y, c.z - q.az - q.dz * u) < 1.5) return true;
  }
  return false;
}
const qR3 = [];
function pullIn(from, cam) {   // acerca la cámara al coche si algo se interpone (nunca a menos de 1,5 m)
  const h = segHit(from, cam); if (h >= 1) return;
  const d = from.distanceTo(cam); cam.sub(from).multiplyScalar(Math.max(h * .92, Math.min(1, 1.5 / Math.max(d, .01)))).add(from);
}
function splash() {   // caer al mar: chapuzón y vuelta al muelle (o a la orilla del canal)
  const p = V(S.x, .3, S.z), cr = LOC.canalResp(S.x, S.z, S.vx);
  for (let i = 0; i < 34; i++) spawn(i % 3 ? 0x8ad8f0 : 0xffffff, p, V(rnd(-5, 5), rnd(6, 15), rnd(-5, 5)), rnd(.6, 1.1), rnd(.25, .5), { g: 26 });
  AU.sfx('splash');
  if (RACE.on) { raceRescue('¡AL AGUA!'); return; }
  loseCombo(); pop('¡AL AGUA!', '#fff');
  if (cr) { placeAt(cr); S.trauma = .6; return; }
  const nx = N.last && N.last.next; if (nx && Math.hypot(nx.entry.x - S.x, nx.entry.z - S.z) < 260) { placeAt(nx.entry); S.trauma = .6; N.cur = null; N.guide = null; return; }
  S.x = clamp(S.x, -WORLD + 6, WORLD - 6); S.z = -SOUTH_LIMIT + 9; S.y = groundH(S.x, S.z); S.vx = S.vz = S.vy = S.w = 0; S.yaw = 0;
  S.grounded = true; S.trick = S.vflip = S.wall = S.manual = S.grind = S.lip = null; S.airYaw = 0; S.drifting = false; S.trauma = .6; S.camRef = S.y; S.camOcc = 0; S.chute = S.apex = null; S.chK = S.chV = 0;
  camYaw.v = 0; camPos.set(S.x, S.y + 4, S.z - 8); camLook.set(S.x, S.y + 1.1, S.z + 3); teleported = true;
}
const qBk = [];
const bkGrid = bk => bk._g || (bk._g = new Grid(bk.list, brkAABB, 16, 2), bk._g.reindex(), bk._g);
const bkGlass = bk => bk._gl || (bk._gl = bk.list.filter(o => o.glass || o.hydrant || o.vending || o.cafe || o.casa));
const elDx = $('dx'), elDxd = $('dxd'), elDxn = $('dxn'), elFlash = $('tflash'), elLines = $('tlines');
function turboHud(lvl) {
  const cd = S.turboCd > 0, dk = RACE.on && RACE.draft > 0 && !cd && !S.drifting ? clamp(RACE.draft / 1.3, 0, 1) : 0;   // en la estela: la barra se llena de REBUFO
  const dxOn = megaOn() && DX.dmg > 0; if (elDx.hidden === dxOn) elDx.hidden = !dxOn;   // daños en € y combo DESTRUCCIÓN ×N
  if (dxOn) { setTxt(elDxd, 'DAÑOS ' + eur(DX.dmg)); setTxt(elDxn, DX.n >= 2 ? 'DESTRUCCIÓN ×' + DX.n : ''); }
  SPDO.turbo(cd ? S.turboCd / TB_CD : S.drifting ? (S.turboT || 0) / TB_MAX : dk || (S.tbBank || 0) / TB_MAX, cd ? 'cd' : lvl === 2 ? 'l2' : lvl === 1 ? 'l1' : dk ? 'df' : '', cd ? 'ESPERA' : lvl ? '¡SUELTA!' : dk ? 'REBUFO' : 'TURBO');
  setSty(elLines, 'opacity', String(+Math.max(S.boost > 0 && S.boostL ? Math.min(1, S.boost * 1.5) * (S.boostL === 2 ? 1 : .7) : 0, dk * .6).toFixed(2)));
}
// sk: firma propia del golpe ('air' rebufo: blanco y estelas de aire; 'wall' salto de pared: amarillo; 'rail' nitro raíl: azul eléctrico)
const KICK_SK = {
  air: ['radial-gradient(circle,#ffffff00 35%,#e8f8ffcc)', [0xffffff, 0xe8f8ff, 0xa8e8ff]],
  wall: ['radial-gradient(circle,#f2c23000 30%,#ffd040bb)', [0xffffff, 0xf2c230, 0xff9a20]],
  rail: ['radial-gradient(circle,#00d8ff00 28%,#00aaffcc)', [0xffffff, 0x70f8ff, 0x00b8ff]],
};
// salto potente al acabar una barra con nitro (r.kick: v, vy, minSpd y opcionalmente target {x,y,z}, cone y range):
// si sales mirando al objetivo (dentro del cono), el salto se corrige hacia él y cae justo allí
function railKick(r) {
  if (r.kick.fly) return r.kick.fly();
  const K = r.kick, sp = Math.hypot(S.vx, S.vz) || 1, T = K.target;
  let dx = S.vx / sp, dz = S.vz / sp, vh = Math.max(sp, K.v), vy = K.vy, hit = false;
  if (T) {
    const tx = T.x - S.x, tz = T.z - S.z, D = Math.hypot(tx, tz) || 1;
    if ((tx * dx + tz * dz) / D > Math.cos(K.cone) && D < K.range) { dx = tx / D; dz = tz / D; vh = K.v; const t = D / vh; vy = (T.y - S.y + G * t * t / 2) / t; hit = true; }
  }
  S.lastRail = S.skipRail = r; S.grind = null; S.railCd = .4;
  S.yaw = Math.atan2(dx, dz); turboKick(1, 'rail');
  S.vx = dx * vh; S.vz = dz * vh; S.vy = vy; S.w = 0; if (hit) S.chuteCut = true;
  S.boost = Math.max(S.boost, .8); S.boostL = 1; S.trauma = Math.min(1, S.trauma + .4); AU.sfx('railBoost');
  showTrick(hit ? K.hitName : K.name, addCombo(hit ? K.hitCombo : K.combo, hit ? 600 : 300));
}
function turboKick(lv, sk) {   // golpe de turbo: empujón inmediato + destello + anillo de chispas
  const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), sp0 = Math.hypot(S.vx, S.vz);
  const k = (lv === 2 ? 11 : 7) * (RACE.on ? clamp(1 - Math.max(0, sp0 - 48) / 22, .25, 1) : 1);
  S.vx += fx * k; S.vz += fz * k;
  if (RACE.on) { const sp1 = Math.hypot(S.vx, S.vz); if (sp1 > RACE_VMAX) { const f = RACE_VMAX / sp1; S.vx *= f; S.vz *= f; } }
  elFlash.style.background = KICK_SK[sk] ? KICK_SK[sk][0] : lv === 2 ? 'radial-gradient(circle,#ffb03000 30%,#ff6a20aa)' : 'radial-gradient(circle,#8ad8f000 30%,#3a8af0aa)';
  elFlash.style.transition = 'none'; elFlash.style.opacity = 1; void elFlash.offsetWidth; elFlash.style.transition = 'opacity .5s ease-out'; elFlash.style.opacity = 0;
  const c = KICK_SK[sk] ? KICK_SK[sk][1] : lv === 2 ? [0xffffff, 0xffb030, 0xff6a20] : [0xffffff, 0x8ad8f0, 0x3a8af0];
  if (sk === 'air') for (let i = 0; i < 36; i++) { const a = rnd(0, TAU), rr = rnd(.8, 2.2); spawn(c[i % 3], V(S.x + Math.cos(a) * rr, S.y + .7 + Math.sin(a) * rr * .6, S.z + Math.sin(a) * rr * .3), V(-fx * rnd(25, 45) + Math.cos(a) * 3, Math.sin(a) * 2, -fz * rnd(25, 45) + Math.sin(a) * 3), rnd(.3, .5), .14, { basic: true }); }   // estelas de aire hacia atrás
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; spawn(c[i % 3], V(S.x, S.y + .5, S.z), V(Math.cos(a) * 14 - fx * 6, rnd(1, 4), Math.sin(a) * 14 - fz * 6), .3, rnd(.3, .5), { basic: true }); }
}
function endDrift(ok) {
  const linked = !!S.combo;
  if (ok && (S.turboT || 0) > TB_LO) { const lv = S.turboT > TB_HI ? 2 : 1; S.turboCd = TB_CD; S.boost = lv === 2 ? 1.6 : 1; S.boostL = lv; turboKick(lv); S.trauma = Math.min(1, S.trauma + (lv === 2 ? .55 : .4)); AU.sfx('turbo', lv); pop((lv === 2 ? 'TURBO MÁXIMO ' : 'TURBO ') + '+' + fmt(S.driftScore), lv === 2 ? '#ff1f3d' : '#fff'); }
  if (!linked && ok && S.driftT > .5) score += Math.round(S.driftScore);
  S.drifting = false; S.driftT = 0; S.turboT = 0; S.driftScore = 0;
  if (linked && !ok) loseCombo();   // derrape enlazado: un choque lo pierde; si acaba bien, el combo se cobra en el suelo (o sigue si despega)
}

// ---------- navegación: piezas del circuito, minimapa, mapa (Tab), pórticos con récord, guía y reinicios (O / al agua) ----------
// piezas, zonas y circuitos de todo el mapa (ciudad, nudo y aeropuerto)
let PIECES, ZONES, ZFIRST, PIECE_AT;
const ZCOL = { parque: '#5ad06a', centro: '#8ad8f0', poligono: '#ff8a30', puerto: '#e86a8a' }, ZNAME = { ...DISTRICT_NAME };
const sameCell = (a, b) => a[0] === b[0] && a[1] === b[1];
const pieceAt = (x, z) => PIECE_AT.get(Math.round(x / CELL) + ',' + Math.round(z / CELL)) || null;
function linkPieces(pieces, circ) {   // pieza siguiente del circuito (las sueltas apuntan a su vecina)
  for (const p of pieces) {
    let c; if (p.idx >= 0) { const C = circ[p.zone]; c = p.idx < p.n - 1 ? C.cells[p.idx + 1] : C.closed ? C.cells[0] : C.next; }
    else c = circ[p.zone]?.loose?.find(q => sameCell(q[0], p.cell))?.[2] || circ.spurs.to[circ.spurs.cells.findIndex(q => sameCell(q, p.cell))];
    p.next = c ? pieces.find(q => sameCell(q.cell, c)) : null;
  }
}
const firstOf = (pieces, zones) => Object.fromEntries(zones.map(z => [z, pieces.find(p => p.zone === z && p.idx === 0)]));
function useNav(n) { PIECES = n.pieces; ZONES = n.zones; ZFIRST = n.first; PIECE_AT = new Map(PIECES.map(p => [p.cell.join(','), p])); }
const NAV = { pieces: [...CITY.pieces], zones: ['parque', 'centro', 'poligono', 'puerto'] };   // al montar el norte se le suman el nudo y el aeropuerto
linkPieces(NAV.pieces, CIRCUITS); NAV.first = firstOf(NAV.pieces, NAV.zones); useNav(NAV);
// zona del mapa en un punto: barrios de la ciudad, el nudo y zonas del aeropuerto
const areaOf = (x, z) => z < LINK_Z0 ? districtOf(x, z) : AIR.mod.airDistrictOf(x, z);
const ZREC = (() => { try { return JSON.parse(localStorage.getItem('driftflip.zonas')) || {}; } catch (e) { return {}; } })();
if (!(ZREC.v >= 2)) delete ZREC.terminal;
if (!(ZREC.v >= 3)) { delete ZREC.hangares; delete ZREC.carga; }   // circuitos nuevos: su récord empieza de cero
if (!(ZREC.v >= 4)) { delete ZREC.parque; ZREC.v = 4; }
const fmtT = t => t == null ? '—' : Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
const N = { cur: null, vis: false, last: null, run: null, guide: null };
let RIV = null, RETO = null; const METER = createMeter(), GCALL = createGarageCall({ sfx: () => AU.sfx('pieza', 4), track: METER.track });   // rivales con territorio (src/rivals.js): se montan cuando ya existe todo el mapa · medición mínima (src/medir.js)
// pórtico de salida en la primera pieza de cada zona: sin colisión (no estorba), con cartel del récord
const PORT = {};
function drawSign(z) {
  const { cv, tex } = PORT[z], x = cv.getContext('2d');
  x.fillStyle = '#0f0f1b'; x.fillRect(0, 0, 256, 96); x.strokeStyle = ZCOL[z]; x.lineWidth = 6; x.strokeRect(3, 3, 250, 90);
  x.textAlign = 'center'; x.fillStyle = ZCOL[z]; x.font = "30px 'Dela Gothic One', sans-serif"; x.fillText(ZNAME[z], 128, 40);
  x.fillStyle = '#e8c870'; x.font = "18px 'Dela Gothic One', sans-serif"; x.fillText('RÉCORD ' + fmtT(ZREC[z]), 128, 74); tex.needsUpdate = true;
}
function buildPorticos(zones, first, grp) { for (const z of zones) {
  const e = first[z].entry, g = new THREE.Group(), c = parseInt(ZCOL[z].slice(1), 16);
  const px = e.x + Math.sin(e.yaw) * 6, pz = e.z + Math.cos(e.yaw) * 6; g.position.set(px, groundH(px, pz, 1), pz); g.rotation.y = e.yaw; grp.add(g);   // 6 m por delante de la entrada: se cruza al salir
  for (const k of [-1, 1]) { part(g, .5, 5.6, .5, 0x2a2a36, k * 7, 2.8, 0); part(g, .56, .4, .56, c, k * 7, 1, 0, false); }
  part(g, 14.6, .6, .6, c, 0, 5.8, 0);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, 7.6, 0); sign.rotation.y = Math.PI; g.add(sign);
  part(g, 8.3, 3.3, .15, INK, 0, 7.6, .12, false);
  PORT[z] = { cv, tex, g }; drawSign(z);
} }
buildPorticos(ZONES, ZFIRST, world);
FONTS.then(() => Object.keys(PORT).forEach(drawSign));
// flecha guía: solo con un duelo o un reto en marcha (N.guide.riv). La pieza siguiente al ir por libre (N.guide sin riv) se marca nada más que en el minimapa
const ARROW = createArrow(scene);
function placeAt(e) {   // teletransporte limpio a una entrada (parado, mirando hacia la pieza)
  S.x = e.x; S.z = e.z; S.yaw = e.yaw; S.y = groundH(e.x, e.z, e.y ?? 1); S.vx = S.vz = S.vy = S.w = 0;
  S.grounded = true; S.trick = S.vflip = S.wall = S.manual = S.grind = S.lip = S.mag = S.skipRail = S.hop = null; S.cat = S.slam = S.elevBail = false; S.chute = S.apex = null; S.chK = S.chV = 0; S.leap = null;
  S.airYaw = S.airT = S.wallRoll = S.pitch = S.lean = 0; S.drifting = false; S.driftT = S.driftScore = 0; S.trauma = .3; S.camRef = S.y; S.camOcc = 0; S.railCd = .3;
  elBal.hidden = true; skLast[0] = skLast[1] = null; TRL.lift(0); TRL.lift(1);
  camYaw.v = e.yaw; camPos.set(S.x - Math.sin(e.yaw) * 8, S.y + 4, S.z - Math.cos(e.yaw) * 8); camLook.set(S.x + Math.sin(e.yaw) * 3, S.y + 1.1, S.z + Math.cos(e.yaw) * 3); teleported = true; AU.teleport();
}
// modo volar, Intro: el coche sigue en ese punto exacto (en el aire, cae desde ahí). leave() cierra el vuelo; false si no se puede
function dropHere(p, leave) {
  if (RACE.on) { pop('EN CARRERA NO SE PUEDE', '#d83a4a'); AU.sfx('ui', 'click'); return false; }   // sería saltarse la pista
  let x = clamp(p.x, -WORLD + 3, WORLD - 3), z = clamp(p.z, -467, NORTH_LIMIT - 3); const M = 1.6, L = [];
  for (let k = 0; k < 6; k++) {   // dentro de un edificio: a su cara más cercana, a la misma altura
    const b = GB.range(x - M, z - M, x + M, z + M, L).find(b => !b.off && b.h > p.y + .3 && b.h > 1 && !(b.y0 && p.y + 1.5 < b.y0) && Math.abs(x - b.x) < b.hw + M - .01 && Math.abs(z - b.z) < b.hd + M - .01); if (!b) break;
    const dx = b.hw + M - Math.abs(x - b.x), dz = b.hd + M - Math.abs(z - b.z); if (dx < dz) x += (x < b.x ? -1 : 1) * dx; else z += (z < b.z ? -1 : 1) * dz;
  }
  // un tejado en el que no se podía aterrizar aguanta el coche: si no, caería dentro del edificio
  for (const b of GB.range(x, z, x, z, L)) if (!b.off && !b.dyn && b.h >= 3 && b.h <= p.y + .3 && Math.min(b.hw, b.hd) > 1.5 && Math.abs(x - b.x) <= b.hw && Math.abs(z - b.z) <= b.hd) b.top = true;
  leave(); if (isRP()) REPLAY.toggleReplay();
  RIV?.cancel(); RETO?.cancel(); S.combo = null; N.cur = N.run = N.guide = N.last = null; ARROW.hide();
  placeAt({ x, z, yaw: p.yaw, y: p.y });
  if (p.y - S.y > .8) { S.y = p.y; S.grounded = false; S.gvy = 0; S.camRef = p.y; camPos.y = p.y + 4; camLook.y = p.y + 1.1; }
  return true;
}
function restartPiece() {   // O: vuelve a la entrada de la pieza en la que estás
  const p = pieceAt(S.x, S.z) || N.cur; loseCombo(); placeAt(p ? p.entry : CITY.spawn); N.cur = null; N.guide = null;
  if (p) pop('PIEZA ' + (p.idx >= 0 ? (p.idx + 1) + '/' + p.n : ''), '#fff'); AU.sfx('ui', 'part');
}
function pieceDone(c) {
  N.last = c; const R = N.run;
  if (R && R.zone === c.zone && c.idx === R.k + 1) {
    R.k++;
    if (R.k === c.n - 1) {   // circuito completo
      const t = simT - R.t0, rec = ZREC[c.zone] == null || t < ZREC[c.zone];
      if (rec) { ZREC[c.zone] = t; try { localStorage.setItem('driftflip.zonas', JSON.stringify(ZREC)); } catch (e) {} drawSign(c.zone); }
      pop((rec ? '¡RÉCORD ' : 'CIRCUITO ') + ZNAME[c.zone] + (rec ? '! ' : ' ') + fmtT(t), rec ? '#f2c230' : ZCOL[c.zone]); AU.sfx('bank', 1000, rec); N.run = null;
      if (mine()) METER.track('zone_circuit_done', { barrio: c.zone, segundos: +t.toFixed(1), record: rec });
    }
  } else if (c.idx >= 0) N.run = null;
  if (c.next) N.guide = { to: c.next, a: 0, off: 0, t: 0, dead: false };
}
function nav(dt) {
  const p = pieceAt(S.x, S.z);
  if (p && Math.hypot(S.x - p.cx, S.z - p.cz) < 18) {   // pasa por el centro de la pieza
    if (N.cur !== p) { N.cur = p; if (N.run && N.run.zone !== p.zone) N.run = null; if (p.idx === 0) N.run = { zone: p.zone, k: -1, t0: simT }; }
    N.vis = true;
  }
  const c = N.cur;
  if (c && N.vis) { const dx = S.x - c.cx, dz = S.z - c.cz, u = dx * c.dout[0] + dz * c.dout[1], v = dx * c.dout[1] - dz * c.dout[0];
    if (u > 22 && Math.abs(v) < 18) { N.vis = false; pieceDone(c); } }
  const G = N.guide;
  if (G && !G.riv) {
    const e = G.to.entry, dx = e.x - S.x, dz = e.z - S.z, d = Math.hypot(dx, dz), ang = Math.atan2(dx, dz), spd = Math.hypot(S.vx, S.vz);
    const head = spd > 3 ? Math.atan2(S.vx, S.vz) : S.yaw;
    G.off = Math.abs(angDiff(ang, head)) > 1.1 && !S.grind ? G.off + dt : 0; G.t += dt;
    if (G.off > .7 || d < 12 || N.cur === G.to || G.t > 15) G.dead = true;
    if (G.dead) N.guide = null;
  }
}
// minimapa: arriba a la derecha, gira con el coche. Pieza actual, siguiente (contorno amarillo) y barras cercanas
const mmC = $('mmc'), mmX = mmC.getContext('2d'), mmT = $('mmt'), MMS = mmC.width, MMR = 95;
// minimapa: foto aérea real (src/minimap.js), gira con el coche; pieza siguiente en rojo, letras, objetivos y el coche
const MMA = createMinimap({ gl, scene, car, stand: STAND, get S() { return S; }, boxes, pieces: () => PIECES,
  daylightBake: () => {
    const prevLook = RND.getLook(), dayIdx = LOOKS.findIndex(l => l[0] === 'ACTUAL');
    if (dayIdx >= 0 && prevLook !== dayIdx) setLook(dayIdx); INI?.whole(true);   // la foto se hace una vez: con la ciudad entera, aunque se esté generando
    return () => { INI?.whole(false); if (RND.getLook() !== prevLook) setLook(prevLook); };
  } });
function drawMini() {
  const R0 = MMA.R0, s = MMS / (2 * R0), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), o = MMS / 2, x = mmX;
  const P = (X, Z) => { const dx = X - S.x, dz = Z - S.z; return [o + (-dx * fz + dz * fx) * s, o - (dx * fx + dz * fz) * s]; };
  const inV = (a, b, m = 6) => a > -m && a < MMS + m && b > -m && b < MMS + m, INK = '#111', RED = '#ff1f3d';
  x.clearRect(0, 0, MMS, MMS); MMA.base(x, MMS, R0);
  const cur = pieceAt(S.x, S.z) || N.cur, nxt = N.guide && !N.guide.dead ? N.guide.to : cur && cur.next, RN = N.run;
  x.lineCap = x.lineJoin = 'round';
  // territorios: su frontera en el color de cada zona (src/menu.js, los mismos que el mapa del TAB)
  const TZ = MENU.territories(), FAR = R0 * 1.5 + CELL;
  for (const w of [6, 3]) for (const z in TZ) { let any = false; x.beginPath(); for (const [i, j, k, l] of TZ[z].e) { if (Math.abs((i + k) / 2 * CELL - S.x) > FAR || Math.abs((j + l) / 2 * CELL - S.z) > FAR) continue; any = true; x.moveTo(...P(i * CELL, j * CELL)); x.lineTo(...P(k * CELL, l * CELL)); } if (any) { x.strokeStyle = w > 3 ? INK : RIV?.beaten(z) ? RIV.mine : ZCOL[z]; x.lineWidth = w; x.stroke(); } }
  // pieza siguiente: sus barras en rojo y su contorno
  if (nxt) {
    x.strokeStyle = RED; x.lineWidth = 2.6;
    for (let i = nxt.r0; i < nxt.r1; i++) { const r = rails[i]; if (!r || r.own) continue; x.beginPath(); r.segs.forEach((g, k) => { const [a, b] = P(g.ax, g.az); k ? x.lineTo(a, b) : x.moveTo(a, b); const [c, d] = P(g.ax + g.dx * g.len, g.az + g.dz * g.len); x.lineTo(c, d); }); x.stroke(); }
    { x.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], k) => { const [a, b] = P(nxt.cx + u * IN, nxt.cz + v * IN); k ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.setLineDash([5, 4]); x.strokeStyle = RED; x.lineWidth = 2; x.stroke(); x.setLineDash([]); }
  }
  const OUT = '#fff';
  for (const L of EX.letters) if (!L.W.got.has(L.i) && !L.off) { const [a, b] = P(L.x, L.z); if (inV(a, b, 4)) { x.fillStyle = L.W.css; x.fillRect(a - 3, b - 3, 6, 6); x.strokeStyle = OUT; x.lineWidth = 1.5; x.strokeRect(a - 3, b - 3, 6, 6); } }
  for (const [X, Z, c] of [...LOC.markers(), AIR.J.marker(), AIR.H.marker(), ...AIR.Q.markers(), ...AIR.C.markers(), ...AIR.X.markers()]) { const [a, b] = P(X, Z); if (inV(a, b)) { x.beginPath(); x.arc(a, b, 4, 0, TAU); x.fillStyle = c; x.fill(); x.strokeStyle = OUT; x.lineWidth = 1.5; x.stroke(); } }
  if (RIV) for (const m of RIV.marks()) {   // rivales: su emblema; el de tu duelo se queda en el borde aunque salga del mapa
    let [a, b] = P(m.x, m.z); if (m.hot || m.edge) { a = clamp(a, 12, MMS - 12); b = clamp(b, 12, MMS - 12); } else if (!inV(a, b)) continue;
    RIV.drawEmblem(x, m.id, a, b, m.hot || m.edge ? 11 : 8, m.zone === 'cero' ? '#fff' : m.won && !m.hot ? '#ff1f3d' : ZCOL[m.zone]);
  }
  const RT = RETO && !RETO.on && RETO.mark(); if (RT) { const [a, b] = P(RT.x, RT.z); if (inV(a, b)) drawGhost(x, a, b, 20, RT.n, RT.done); }   // la salida del reto del día
  drawIcon(x, 'player', o, o, 24);
  const z = cur ? cur.zone : areaOf(S.x, S.z);
  const txt = t(AIR.X.hud() || (RN ? ZNAME[RN.zone] + ' ' + (RN.k + 1) + '/' + ZFIRST[RN.zone].n + ' · ' + fmtT(simT - RN.t0) : ZNAME[z] + ' · RÉCORD ' + fmtT(ZREC[z])));
  if (mmT.textContent !== txt) mmT.textContent = txt;
  setSty(mmT, 'color', ZCOL[z] || '#fff');
}
// menú del TAB (src/menu.js): mapa de territorios, circuitos, garaje, trofeos y piloto; se monta más abajo, cuando existe todo lo que enseña
const mapEl = $('map');
const ZKEY = '1234567890HM';   // tecla de cada zona en el mapa
function goReto(amigo) { RIV.cancel(); RETO.cancel(); MENU.toggle(false); S.combo = null; N.cur = N.run = N.guide = null; RETO.go(S, amigo); }
// compartir: el enlace se prepara antes, para que copiar o abrir la hoja del móvil salga en el mismo toque (el navegador lo exige)
const SHARE = {
  run: async r => linkOf('r', await packRun({ ...r, name: STATS.name })), car: (n, c) => linkOf('c', packCar(n, c)),
  send: url => { const que = url.includes('#r=') ? 'reto' : 'coche'; METER.once('comparte-' + que); METER.track('link_shared', { que }); return sendLink(url, t(url.includes('#r=') ? '¿ME GANAS? MI FANTASMA TE ESPERA EN DRIFT FLIP' : 'MIRA MI COCHE DE DRIFT FLIP')); },
};
let rtsUrl = null;
function retoReady(on) {   // tras una vuelta que se puede mandar, el botón sale solo unos segundos
  const b = $('rts'); b.hidden = true; rtsUrl = null; const r = on && RETO.share(RETO.last); if (!r) return;
  SHARE.run(r).then(u => { if ($('rtb').hidden || RETO.on) return; rtsUrl = u; b.lastElementChild.textContent = RETO.last ? 'DEVOLVER EL RETO' : 'RETAR A UN AMIGO'; b.hidden = false; }).catch(() => {});
}
$('rts').addEventListener('click', e => { e.stopPropagation(); $('rts').blur(); if (rtsUrl) SHARE.send(rtsUrl).then(r => { if (r === 'copied') pop('¡ENLACE COPIADO!', '#5ad06a'); }); });
function goZone(z) { if (!BARRIOS.has(z)) return; METER.track('map_travel', { barrio: z }); RIV.cancel(); RETO.cancel(); placeAt(RIV.meet(z, ZFIRST[z].entry, RETO.mark())); RETO.arrive(S); S.combo = null; N.cur = N.run = N.guide = null; MENU.toggle(false); zoneMsg(ZNAME[z]); }

// ---------- CIRCUITOS DEL MUNDO (src/circuits.js + src/race.js): carrera de 3 vueltas contra 9 rivales, cada circuito en su escena ----------
const LAPS = 3;
const RACE = { on: false, cls: null, rivCls: null, id: null, def: null, T: null, R: null, riv: null, set: null, city: null, slow: 0, idx: -1, lap: null, lapN: 0, go: null, cd: 0, last: null, cps: 0, back: null, grip: 1, done: null, t: 0, hitCd: 0, rec: {} };
try { const o = JSON.parse(localStorage.getItem('driftflip.circuitos') || '{}'); for (const k in o) if (o[k] && typeof o[k] === 'object') RACE.rec[k] = o[k]; } catch (e) {}
const rk = () => RACE.cls ? RACE.id + '|' + RACE.cls : RACE.id;   // récords: la carrera libre y cada copa de clase, aparte
// último coche montado de cada clase: al entrar en la copa de otra clase te lo pone
const CLSCAR = (() => { try { return JSON.parse(localStorage.getItem('driftflip.porclase')) || {}; } catch (e) { return {}; } })();
function rememberCar() { CLSCAR[CAR.cfg.clase] = { ...CAR.cfg }; try { localStorage.setItem('driftflip.porclase', JSON.stringify(CLSCAR)); } catch (e) {} }
const saveRec = () => { try { localStorage.setItem('driftflip.circuitos', JSON.stringify(RACE.rec)); } catch (e) {} };
const raceGroup = new THREE.Group(); raceGroup.visible = false; scene.add(raceGroup);
const WATER = CITY.water; const CALM_SEA = seaMat({ calm: true });   // el canal y el estanque del parque: agua quieta
const elRace = $('race');
function swapSets(to, index = true) { const cur = { b: boxes.splice(0), s: surfs.splice(0), r: rails.splice(0) }; boxes.push(...to.b); surfs.push(...to.s); rails.push(...to.r); if (index) reindex(); else unindex(); return cur; }
function buildRaceOnce(id) {
  if (RACE.R && RACE.id === id) return;
  if (RACE.R) {   // otro circuito: fuera el anterior (geometrías fusionadas, materiales, texturas y rivales)
    RACE.riv.dispose(); RACE.R.dispose?.();
    raceGroup.traverse(o => { if (o.geometry && o.geometry !== BOX) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    raceGroup.clear(); RACE.R = null;
  }
  const def = CIRCUIT_BY_ID[id], T = TRACK[id];
  const city = swapSets({ b: [], s: [], r: [] }, false); world = raceGroup;
  seedAt('c:' + id);   // cada circuito con su semilla: siempre igual
  const R = buildRace(def, T, { group: raceGroup, part, kicker, slope, platform, qp, railPath, rails, surfs, M: CITY.M, grad, glow, tint, holo: HOLO_M, seed: seedAt });
  boxes.push(...R.solid); buildRails();
  RACE.riv = makeRivals(R, { group: raceGroup, makeCar, part, groundH, railAt, spawn, dust: (x, y, z) => dustRing(x, y, z, 12, 6, .5), sfx: (n, a, ...b) => { if (n === 'honk') AU.sfx('honk', a, ...b); else AU.sfx(n === 'grindOn' ? 'rivalGrind' : 'rivalLand', a.x, a.y, a.z); } });
  Math.random = RAND;
  bake(raceGroup, { geo: BOX, chunk: 160 });   // los rivales y lo que se mueve van marcados como dinámicos
  Object.assign(RACE, { R, id, def, T, grip: def.grip ?? 1, rivCls: null, occ: null, occG: null });
  RACE.set = swapSets(city); world = cityWorld;
  if (def.deco) loadDeco(def, R);
}
// decorado detallado del circuito (src/deco/<id>.js, DISENO.md §17.8): se carga aparte y se monta en cuanto llega, con sus colisiones
function loadDeco(def, R) {
  def.deco().then(m => {
    if (RACE.R !== R) return;   // ya se cambió de circuito
    const out = m.build(R, { group: raceGroup, M: Object.create(CITY.M, { toon: { value: R.toonM } }), anim: f => R.anim.push(f) });
    for (const o of R.lo || []) o.visible = false;   // el dibujo sencillo de las piezas que el detallado redibuja
    if (out?.solids?.length) { if (RACE.on) { boxes.push(...out.solids); reindex(); } else RACE.set.b.push(...out.solids); }
    RACE.occ = RACE.occG = null;   // la cámara de la repetición vuelve a mirar lo que se ve (con el decorado y sin el dibujo sencillo)
  }).catch(e => console.error('decorado ' + def.id, e));
}
function enterRace(id, cls = null) {
  MEGA?.restoreAll(); railRestoreAll(); RIV?.cancel(); RETO?.cancel();
  if (RACE.on && RACE.id !== id) exitRace(true);
  buildRaceOnce(id);
  if (cls && CAR.cfg.clase !== cls) { rememberCar(); CAR.load(CLSCAR[cls] || { clase: cls, ...CLASES[cls].base }); carChanged(); }   // copa: con tu coche de esa clase
  RACE.cls = cls; if (RACE.rivCls !== cls) { RACE.riv.restyle(cls); RACE.rivCls = cls; }
  if (!RACE.on) {
    RACE.back = { x: S.x, z: S.z, yaw: S.yaw };
    RACE.city = swapSets(RACE.set); RACE.on = true;
    cityWorld.visible = false; if (WATER) WATER.visible = false; ground.visible = false; raceGroup.visible = true; ARROW.hide(); EX.word.hide(); N.cur = N.run = N.guide = null;
    elRace.hidden = false;
  }
  setLook(raceLook(RACE.def));   // cada circuito tiene su luz: un estilo de la ciudad con su ajuste
  clearSkids(); clearParts(); REC.clear(); FXL.clear(); AU.reset();
  raceStart(); zoneMsg(RACE.def.name + (cls ? ' · COPA ' + CLASES[cls].label : ''));
}
function exitRace(keep = false) {
  if (!RACE.on) return; if (!RACE.done) raceLeft('sale');
  RACE.set = swapSets(RACE.city); RACE.on = false; RACE.done = null; RACE.slow = 0; if (KP.m) KP.m.visible = false;
  cityWorld.visible = true; if (WATER) WATER.visible = true; ground.visible = true; raceGroup.visible = false; RHUD.hide();
  setLook(RND.getBase()); clearSkids(); clearParts(); REC.clear(); FXL.clear(); AU.reset();
  if (keep) return;
  const b = RACE.back || CITY.spawn; placeAt({ x: b.x, z: b.z, yaw: b.yaw }); S.combo = null; elCombo.hidden = true;
}
const raceId = () => ({ circuito: RACE.id, copa: RACE.cls || 'libre' }), raceLeft = how => METER.track('race_left', { ...raceId(), como: how, vuelta: RACE.lapN + 1, segundos: Math.round(RACE.t - (RACE.t0 || 0)) });
function raceStart() {   // a la parrilla: semáforo, rivales en su sitio, vueltas a cero
  S.combo = null; elCombo.hidden = true;
  placeAt(RACE.R.spawn); RACE.riv.grid();
  Object.assign(RACE, { cd: 3.6, go: null, lap: null, lapN: 0, cps: 0, idx: -1, last: null, done: null, slow: 0, resc: null, best: null, padCd: 0, outT: 0, cutI: null, cutT: 0, draft: 0, launch: 0, thrPrev: false, secMask: 0, curSec: [] });
  for (const h of RACE.R.hoops) { h.cd = 0; h.hitT = 0; }
  for (const r of RACE.riv.list) r.fin = null;
  RACE.t0 = RACE.t; METER.track('race_started', { ...raceId(), clase: CAR.cfg.clase });
  RCAM.reset(); RHUD.reset(); RHUD.count(3); AU.sfx('count', 3);
}
function raceRespawn(start) {   // P: vuelve a empezar la carrera · O: a la pista, donde estabas
  if (start) { if (!RACE.done) raceLeft('reinicia'); raceStart(); return; }
  S.combo = null; elCombo.hidden = true; RACE.resc = null;
  const CL = RACE.T.CL, n = CL.length; let i = RACE.T.near(S.x, S.z, RACE.idx); for (let k = 0; k < n && CL[i].gap; k++) i = (i + 1) % n;
  const p = CL[(i + 2) % n]; placeAt({ x: p.x, z: p.z, yaw: p.h, y: p.y + 1 }); RACE.idx = i; AU.sfx('ui', 'part');
}
// caer al agua, a un hueco o fuera de la pista (casi imposible con la barrera): se pierde el combo y el coche vuela de vuelta a la pista
function raceRescue(msg) {
  if (RACE.resc) return;
  if (S.combo) AU.sfx('lose'); S.combo = null; elCombo.hidden = true;
  // si te caes de un atajo, vuelves al punto de la pista que corresponde a lo que llevabas recorrido de él (ni más adelante ni más atrás)
  const CL = RACE.T.CL, n = CL.length; let i = RACE.cutI != null ? RACE.cutI : RACE.T.near(S.x, S.z, RACE.idx); RACE.cutI = null; for (let k = 0; k < n && CL[i].gap; k++) i = (i + 1) % n;
  if (AUTO.on) AUTO.log(msg); { const ch = cutHere(); AUTO.lastResc = msg + ' (' + S.x.toFixed(0) + ', ' + S.z.toFixed(0) + ', y ' + S.y.toFixed(1) + (ch ? ', atajo ' + Math.round(ch.f * 100) + '%' : '') + ')'; }
  for (let k = 0; k < 40 && CL[(i + 8) % n].gap; k++) i = (i + 1) % n;
  const q = CL[(i + 8) % n], T = 1.05;
  const c = sparkColor(CAR.cfg, 0, CAR.neonHex);
  for (let k = 0; k < 40; k++) spawn(k % 3 ? c : 0xffffff, V(S.x, S.y + .6, S.z), V(rnd(-7, 7), rnd(3, 12), rnd(-7, 7)), rnd(.5, .9), rnd(.2, .45), { g: 22, basic: k % 2 === 0 });
  S.y = Math.max(S.y, .4);
  const dx = q.x - S.x, dz = q.z - S.z, dy = q.y + .4 - S.y;
  S.grind = S.wall = S.lip = S.mag = S.manual = S.trick = S.vflip = S.chute = S.hop = null; S.drifting = false; S.driftT = S.turboT = S.driftScore = 0;
  S.grounded = false; S.cat = true; S.railCd = T + .4; S.apex = null; S.airYaw = 0; S.w = 0;
  S.vx = dx / T; S.vz = dz / T; S.vy = (dy + .5 * G * T * T) / T; S.yaw = q.h;
  RACE.resc = { t: 0, yaw: q.h, i: (i + 8) % n }; RACE.slow = .18; S.trauma = Math.min(1, S.trauma + .5);
  pop(msg, '#fff'); AU.sfx('ui', 'part'); RHUD.flash('#fff');
}
function rescueStep(dt) {
  const r = RACE.resc; r.t += dt; S.yaw = r.yaw; S.w = 0; S.trick = null; S.vflip = null; S.chute = null;
  for (let k = 0; k < 3; k++) spawn([0xffffff, 0xffe070, 0x8ad8f0][k], V(S.x + rnd(-.8, .8), S.y + .5 + rnd(-.4, .4), S.z + rnd(-.8, .8)), V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), .45, rnd(.2, .35), { basic: true });
  if (S.grounded || S.grind || r.t > 2.4) {
    const q = RACE.T.CL[r.i], v = 24; RACE.resc = null; S.cat = false;
    if (!S.grounded && !S.grind) placeAt({ x: q.x, z: q.z, yaw: q.h, y: q.y + 1 });
    S.vx = q.dx * v; S.vz = q.dz * v; S.boost = Math.max(S.boost, .5);
    dustRing(S.x, S.y, S.z, 18, 9, .7);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; spawn(k % 2 ? 0xffe070 : 0xffffff, V(S.x, S.y + .3, S.z), V(Math.cos(a) * 12, rnd(1, 4), Math.sin(a) * 12), .35, .35, { basic: true }); }
    pop('¡DE VUELTA!', '#fff'); AU.sfx('land');
  }
}
// barrera de la pista: empuja hacia dentro conservando la velocidad a lo largo (desvía, no frena); contra la pared de una curva, wallride
function raceEdge(dt) {
  const R = RACE.R, CL = R.cl;
  if (S.grind || S.wall || S.lip || S.mag || S.hop || RACE.resc) return;
  const i = RACE.T.near(S.x, S.z, RACE.idx), p = CL[i], lx = -p.dz, lz = p.dx, off = (S.x - p.x) * lx + (S.z - p.z) * lz, a = Math.abs(off), sd = Math.sign(off) || 1;
  const e = R.edge[R.si(sd)][i];
  if (a > R.HWS + 2.2) {   // fuera de la pista (solo por una abertura o al soltarse de un atajo): si toca el suelo de fuera, de vuelta a la pista
    const ch = cutHere();
    if (ch) {   // dentro del pasillo de un atajo: solo si te caes de su tablero (al suelo de debajo)
      if (S.grounded && S.y < ch.y - 2.5) { RACE.outT += dt; if (RACE.outT > .5) { RACE.outT = 0; raceRescue('¡FUERA DEL ATAJO!'); } } else RACE.outT = 0;
      return;
    }
    const ed = R.edge[R.si(sd)], N = CL.length; let nearOpen = false; for (let d = -45; d <= 45 && !nearOpen; d += 3) nearOpen = !ed[(i + d + N) % N];   // junto a una abertura se vuelve por ella
    if (!nearOpen && S.grounded && S.y < p.y + .8) { RACE.outT += dt; if (RACE.outT > .35) { RACE.outT = 0; raceRescue('¡FUERA DE PISTA!'); } } else RACE.outT = 0;
    return;
  }
  RACE.outT = 0;
  if (!e || a <= R.lim || S.y < p.y - 1.5 || S.y > p.y + 32) return;
  const vn = (S.vx * lx + S.vz * lz) * sd, tan = S.vx * p.dx + S.vz * p.dz;
  if (e === 2 && Math.abs(tan) > 14 && vn > 1.5 && S.y < p.y + 3.2) { trackWallStart(i, sd, tan); return; }
  S.x -= lx * sd * (a - R.lim); S.z -= lz * sd * (a - R.lim);
  if (vn <= 0) return;
  S.vx -= lx * sd * vn * 1.25; S.vz -= lz * sd * vn * 1.25;   // rebote suave: lo que iba hacia fuera se pierde, lo que va a lo largo se queda
  if (S.grounded) { const dir = Math.sign(tan) || 1; S.yaw += angDiff(Math.atan2(p.dx * dir, p.dz * dir), S.yaw) * clamp(vn * .05, 0, .5); }
  if (vn > 5) {   // roce fuerte: chispas a lo largo de la barrera, la valla holográfica se enciende
    const cp = V(S.x + lx * sd * 1.1, S.y + .6, S.z + lz * sd * 1.1);
    for (let k = 0; k < 16; k++) spawn(k % 3 ? 0xffe070 : 0xffffff, cp, V(p.dx * tan * .3 + rnd(-3, 3), rnd(1, 6), p.dz * tan * .3 + rnd(-3, 3)), .4, .14, { g: 25, basic: true });
    S.trauma = Math.min(1, S.trauma + vn / 40);
    if (AUTO.on) AUTO.st.hits++;
    if (R.holo[i]) { BWALL.uHit.value = 1; AU.sfx('holoZap', S.x, S.y + 1, S.z); } else AU.sfx('crash', clamp(vn / 25, .2, .7));
  }
}
// índice de la pista en el que estás: en un atajo, el que corresponde a lo recorrido de él (si no, el más cercano saltaría adelante y atrás
// y el puesto parpadearía); tras soltarte del atajo se conserva hasta que vuelves a tocar la pista; durante el rescate, el punto al que vuelas
function raceIdx(prev) {
  const CL = RACE.T.CL, n = CL.length;
  if (RACE.resc) return RACE.resc.i;
  if (S.leap) return LEAP.idx();
  const g = S.grind, ref = g && g.r.cutRef;
  if (ref) { const c = ref.c, f = clamp((ref.off + clamp(g.t, 0, g.r.len)) / c.len, 0, 1), d = ((c.s1 - c.s0) % n + n) % n; RACE.cutI = Math.round(c.s0 + d * f) % n; RACE.cutT = simT; return RACE.cutI; }
  const j = RACE.T.near(S.x, S.z, prev);
  {   // atajos con mecánica propia (tablero, muro, camino): fuera de la pista, lo recorrido de su línea
    const ch = cutHere(), p = CL[j];
    if (ch && Math.hypot(S.x - p.x, S.z - p.z) > RACE.R.HWS + .5) { const c = ch.c, d = ((c.s1 - c.s0) % n + n) % n; RACE.cutI = Math.round(c.s0 + d * ch.f) % n; RACE.cutT = simT; return RACE.cutI; }
  }
  if (RACE.cutI != null) {
    const p = CL[j], off = Math.hypot(S.x - p.x, S.z - p.z);
    if (off > RACE.R.HWS + 2 && simT - RACE.cutT < 6) return RACE.cutI;
    RACE.cutI = null;
  }
  return j;
}
// en qué atajo con mecánica propia estás (DISENO.md §18.5): el punto más cercano de su línea si estás dentro de su pasillo (una vez por paso)
function cutHere() {
  if (cutHere.t === simT && cutHere.x === S.x) return cutHere.v; cutHere.t = simT; cutHere.x = S.x;
  let best = null;
  for (const c of RACE.R.cuts) {
    const L = c.path; if (!L) continue; let bi = -1, bd = 1e18;
    for (let i = 0; i < L.length; i += 4) { const d = (L[i].x - S.x) ** 2 + (L[i].z - S.z) ** 2; if (d < bd) { bd = d; bi = i; } }
    if (bd > (c.hw + 12) ** 2) continue;
    for (let i = Math.max(0, bi - 4); i <= Math.min(L.length - 1, bi + 4); i++) { const d = (L[i].x - S.x) ** 2 + (L[i].z - S.z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const d = Math.sqrt(bd), p = L[bi]; if (d > c.hw + 2.5 || (best && d > best.d)) continue;
    best = { c, i: bi, d, f: bi / (L.length - 1), y: p.y, off: (S.x - p.x) * -p.dz + (S.z - p.z) * p.dx };
  }
  return cutHere.v = best;
}
// muro del atajo del puerto (kind 'wall'): pegado a él con velocidad, wallride largo; no se atraviesa
function cutWallEdge() {
  if (S.wall || S.grind || S.hop || RACE.resc) return;
  const ch = cutHere(); if (!ch || !ch.c.wall) return;
  const src = ch.c.wall, L = src.cl, p = L[ch.i], tan = S.vx * p.dx + S.vz * p.dz;
  if (!src.ok(ch.i) || S.y > p.y + 3.5) return;
  if (ch.off < -.35 && tan > 8 && S.railCd <= 0) { trackWallStart(ch.i, -1, tan, src); return; }
  if (ch.off < -1.05) { const lx = -p.dz, lz = p.dx, vn = S.vx * lx + S.vz * lz; S.x += lx * (-1.05 - ch.off); S.z += lz * (-1.05 - ch.off); if (vn < 0) { S.vx -= lx * vn; S.vz -= lz * vn; } }
}
// rebufo: pegado detrás de un rival (3–22 m, en su estela) el aire empuja; al segundo y pico, ¡REBUFO! (turbo y combo)
function raceDraft(dt) {
  const sp = Math.hypot(S.vx, S.vz); let on = false;
  if (sp > 20 && S.grounded && RACE.go !== null && !RACE.resc) {
    const fx = S.vx / sp, fz = S.vz / sp;
    for (const r of RACE.riv.list) { const dx = r.x - S.x, dz = r.z - S.z, al = dx * fx + dz * fz, la = Math.abs(dx * fz - dz * fx); if (al > 3 && al < 22 && la < 2.4 && Math.abs(r.y - S.y) < 1.5) { on = true; break; } }
  }
  if (RACE.draft < 0) { RACE.draft = Math.min(0, RACE.draft + dt); return; }   // recién lanzado: un respiro
  if (!on) { RACE.draft = Math.max(0, RACE.draft - dt * 2); return; }
  RACE.draft += dt; S.vx += S.vx / sp * 5 * dt; S.vz += S.vz / sp * 5 * dt;
  // líneas de aire: de la cola del rival hacia el coche, más cuantas más cargado (y el viento silba: audio.js)
  const kq = clamp(RACE.draft / 1.3, 0, 1);
  for (let k = 0; k < 2 + kq * 3; k++) { const a = rnd(0, TAU), rr = rnd(1, 2.6) * (1.2 - kq * .4); spawn(k % 3 ? 0xffffff : 0xbfeaff, V(S.x + Math.cos(a) * rr + S.vx * .12, S.y + .7 + Math.sin(a) * rr * .6, S.z + Math.sin(a) * rr + S.vz * .12), V(-S.vx * .7, 0, -S.vz * .7), .28, .07 + kq * .06, { basic: true }); }
  if (RACE.draft > 1.3) {
    RACE.draft = -2.5; S.boostL = Math.max(S.boostL || 0, 1); S.boost = Math.max(S.boost, 1); turboKick(1, 'air'); AU.sfx('draftGo'); AU.sfx('turbo', 1);
    showTrick('¡REBUFO!', addCombo('REBUFO', 150)); if (AUTO.on) AUTO.st.draft++;
  }
}
function raceSlow(dt) { if (MSLOW.t > 0) { MSLOW.t -= dt; return dt * (MSLOW.t > .15 ? .3 : .65); } if (!RACE.on || RACE.slow <= 0) return dt; RACE.slow -= dt; return dt * (RACE.slow > .12 ? .25 : .6); }   // cámara lenta del choque
const ordinal = n => n + 'º';
const MEDAL = ['', 'ORO', 'PLATA', 'BRONCE'], MEDAL_C = ['', '#f2c230', '#c8ccd8', '#c8844a'];
function raceProg() {   // metros de pista recorridos desde la salida (para la clasificación)
  const n = RACE.T.N, i = RACE.idx < 0 ? RACE.T.near(S.x, S.z) : RACE.idx, f = ((i - RACE.R.startS) % n + n) % n;
  return RACE.lap === null ? (f > n / 2 ? f - n : f) : RACE.lapN * RACE.R.L + f;
}
function racePlace() { const me = raceProg(); return 1 + RACE.riv.list.filter(r => RACE.riv.prog(r) > me).length; }
const hexNum = c => typeof c === 'string' ? parseInt(c.slice(1), 16) : c;
// real: paso sin cámara lenta. El cronómetro de carrera (RACE.clk) cuenta tiempo real: la cámara lenta de un choque no regala décimas
// rampas que se leen (DISENO.md §18.11): el labio de la rampa a la que vas late con un halo que crece y se apaga
const KP = { m: null };
function kickPulse() {
  if (!KP.m) { KP.m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xfff6b0, transparent: true, opacity: .6, depthWrite: false, fog: false })); scene.add(KP.m); }
  const m = KP.m; let best = null, bd = 55 * 55;
  if (RACE.on && !RACE.resc && !S.grind && !S.hop) { const sp = Math.hypot(S.vx, S.vz) || 1, fx = S.vx / sp, fz = S.vz / sp, h = Math.atan2(fx, fz); for (const k of RACE.R.kicks) { const dx = k.x - S.x, dz = k.z - S.z, d = dx * dx + dz * dz; if (d < bd && dx * fx + dz * fz > 5 && Math.abs(k.y - S.y) < 6 && Math.abs(angDiff(k.yaw, h)) < .7) { bd = d; best = k; } } }
  m.visible = !!best; if (!best) return;
  const fin = RACE.lapN === LAPS - 1 && !RACE.done;
  const ph = (simT * (fin ? 3.8 : 2.5)) % 1, d = Math.sqrt(bd);
  m.material.color.setHex(fin ? 0xffb840 : 0xfff6b0);
  m.position.set(best.x, best.y + .1, best.z); m.rotation.y = best.yaw; m.scale.set(best.w + .4 + ph * (fin ? 2.1 : 1.4), .25 + ph * (fin ? .9 : .6), .5 + ph * .5); m.material.opacity = (1 - ph) * (fin ? .9 : .75) * clamp(1.5 - d / 55, 0, 1);
}
function raceStep(dt, real = dt) {
  kickPulse(); if (RACE.go !== null && !RACE.occ) occWarm(1.5);
  RACE.clk = (RACE.clk || 0) + real;
  const R = RACE.R, CL = RACE.T.CL;
  if (RACE.cd > 0) {   // semáforo: 3 (3.6..2.6), 2 (2.6..1.6), 1 (1.6..0.6), ¡YA! · boost si aceleras en la 2ª mitad del segundo 2 (1.6..2.1)
    const before = Math.ceil(RACE.cd - .6); RACE.cd -= dt; const now = Math.ceil(RACE.cd - .6);
    const sp = R.spawn; S.x = sp.x; S.z = sp.z; S.vx = S.vz = 0;
    const thr = !!(K.KeyW || K.ArrowUp);
    if (thr && !RACE.thrPrev) {
      if (RACE.cd <= 2.1 && RACE.cd > 1.55) {
        RACE.launch = 1; AU.sfx('turboReady', 2);
        const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), p = V(S.x - fx * 2.1, S.y + .5, S.z - fz * 2.1);
        for (let k = 0; k < 14; k++) spawn(k % 2 ? 0xf2c230 : 0x5ad06a, p, V(-fx * rnd(6, 14) + rnd(-2, 2), rnd(1, 4), -fz * rnd(6, 14) + rnd(-2, 2)), .35, .2, { basic: true });
      } else if (RACE.cd > 2.1) RACE.launch = -1;
    }
    RACE.thrPrev = thr;
    if (RACE.launch === 1 && thr && Math.random() < .35) {
      const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
      spawn(0xf2c230, V(S.x - fx * 2.2 + rnd(-.4, .4), S.y + .45, S.z - fz * 2.2 + rnd(-.4, .4)), V(-fx * rnd(5, 10), rnd(.5, 2), -fz * rnd(5, 10)), .22, .16, { basic: true });
    }
    RHUD.sweet(RACE.launch === 1 ? 2 : (RACE.cd <= 2.1 && RACE.cd > 1.6 ? 1 : 0));
    if (now !== before && now >= 1) { RHUD.count(now); AU.sfx('count', now); }
    if (RACE.cd <= 0) {
      RACE.go = RACE.clk; RHUD.count(0); AU.sfx('count', 0);
      if (RACE.launch === 1 && thr) {
        const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
        S.vx = fx * 18; S.vz = fz * 18; S.boost = 1.25; S.boostL = 1; turboKick(1);
        pop('¡SALIDA PERFECTA!', '#f2c230'); AU.sfx('turbo', 2);
      } else AU.sfx('turbo', 1);
    }
  }
  if (RACE.resc) rescueStep(dt); else if (!LEAP.race(dt)) { raceEdge(dt); cutWallEdge(); }   // salto de fe: ni barrera ni rescates
  {   // atajos con mecánica propia: su nombre al entrar; en el puente colgante (wind), ráfagas de lado que se anuncian con jirones de niebla
    const ch = RACE.resc ? null : cutHere(); RACE.gust = 0;
    if (ch && ch.c.name && ch.f > .02 && ch.f < .5 && RACE.cutIn !== ch.c) { RACE.cutIn = ch.c; pop('¡' + ch.c.name + '!', '#f2c230'); }
    if (!ch && simT - (RACE.cutOut || 0) > 3) RACE.cutIn = null; if (ch) RACE.cutOut = simT;
    if (ch && (ch.c.kind === 'deck' || ch.c.kind === 'trail') && !S.grounded && !S.grind && !S.wall && !S.hop && S.y > ch.y - 1.5) {   // en el aire sobre el atajo: en el aire no se gira, así que la línea te lleva (gira la velocidad hacia ella y te acerca al centro)
      const p = ch.c.path[ch.i], sp = Math.hypot(S.vx, S.vz) || 1, h = Math.atan2(S.vx, S.vz), dh = angDiff(Math.atan2(p.dx, p.dz), h);
      if (Math.abs(dh) < 1.2) { const a = clamp(dh, -1.6 * dt, 1.6 * dt), lx = -p.dz, lz = p.dx, pull = clamp(-ch.off * 1.5, -6, 6) * dt; S.vx = Math.sin(h + a) * sp + lx * pull; S.vz = Math.cos(h + a) * sp + lz * pull; S.yaw += a; }
    }
    if (ch && ch.c.wind && !S.grind) {
      const T = 4.2, k = Math.floor(simT / T), fr = (simT % T) / T, dir = k % 2 ? 1 : -1, g = fr < .45 ? Math.sin(Math.PI * fr / .45) ** 2 : 0, pre = fr > .8 ? (fr - .8) / .2 : 0;
      const p = ch.c.path[ch.i], lx = -p.dz, lz = p.dx; RACE.gust = Math.max(g, pre * .3);
      const wk = clamp((ch.f - .1) / .15, 0, 1) * clamp((.95 - ch.f) / .1, 0, 1);   // ni al entrar ni al salir: el viento sopla en mitad del puente
      S.vx += lx * dir * g * wk * ch.c.wind * dt; S.vz += lz * dir * g * wk * ch.c.wind * dt;
      const nd = (k + (fr > .8 ? 1 : 0)) % 2 ? 1 : -1;   // los jirones van del lado del que vendrá (o viene) la ráfaga
      for (let q = 0; q < RACE.gust * 4; q++) { const a = rnd(-12, 12), h = rnd(-.5, 3); spawn(q % 2 ? 0xf4f0e8 : 0xd8d0c4, V(S.x + p.dx * a - lx * nd * 9, S.y + h, S.z + p.dz * a - lz * nd * 9), V(lx * nd * rnd(14, 22) + S.vx * .8, rnd(-.5, .5), lz * nd * rnd(14, 22) + S.vz * .8), .7, rnd(.2, .4), { basic: true }); }
    }
  }
  for (const r of RACE.riv.list) if (r.warnNew) { r.warnNew = false; if (Math.hypot(r.x - S.x, r.z - S.z) < 14) pop('¡CUIDADO: ' + r.name + '!', r.def.col); }   // BRASA avisa antes de echarse encima
  RACE.hitCd = Math.max(0, RACE.hitCd - dt); RACE.padCd = Math.max(0, RACE.padCd - dt);
  const hit = RACE.riv.collide(S, !!(S.grind || S.wall || S.lip || S.mag || RACE.resc || S.leap));
  if (hit) {   // choque con un rival: más suave (poca cámara lenta, empujón corto) y con mucho más efecto
    if (RACE.clk - (RACE.slowAt ?? -9) > 4) { RACE.slow = .28; RACE.slowAt = RACE.clk; }   // con 9 rivales los golpes se encadenan: una cámara lenta cada 4 s como mucho
    S.trauma = Math.min(1, S.trauma + hit.J / 28); S.w += rnd(-1, 1) * hit.J * .03; S.compV += hit.J * .05;
    const p = V(hit.x, hit.y, hit.z), rc = hexNum(hit.r.def.col), mine = sparkColor(CAR.cfg, 0, CAR.neonHex);
    for (let i = 0; i < 36; i++) spawn([0xffffff, 0xffe070, rc, mine][i % 4], p, V(rnd(-10, 10), rnd(2, 11), rnd(-10, 10)), .6, rnd(.12, .22), { g: 25, basic: true });
    for (let i = 0; i < 10; i++) spawn(i % 2 ? rc : 0xffffff, p, V(rnd(-6, 6), rnd(4, 10), rnd(-6, 6)), rnd(.7, 1.1), rnd(.25, .4), { g: 30 });   // lascas de pintura
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; spawn(i % 2 ? rc : 0xffffff, p, V(Math.cos(a) * 14, .5, Math.sin(a) * 14), .22, .3, { basic: true }); }   // onda del golpe
    dustRing(hit.x, hit.y - .6, hit.z, 10, 7, .55); RHUD.flash(hit.r.def.col);
    AU.sfx('crash', clamp(hit.J / 16, .35, 1)); pop('¡CHOQUE CON ' + hit.r.name + '!', hit.r.def.col); score += Math.round(hit.J * 10);
  }
  if (RACE.hitCd <= 0 && !S.leap) for (const f of R.hits) {   // animales del circuito (ñus, hipopótamos): te lanzan por los aires, nunca te frenan
    const h = f(S); if (!h) continue;
    RACE.hitCd = .5; RACE.slow = .12; S.trauma = Math.min(1, S.trauma + .3);
    if (S.grounded || S.vy < 4) { S.grounded = false; S.manual = null; if (S.drifting) endDrift(true); S.vy = h.launch || 11; S.y += .15; S.apex = null; }
    const p = V(h.x, S.y + .6, h.z); for (let i = 0; i < 18; i++) spawn(i % 2 ? 0xd8b880 : 0xffffff, p, V(rnd(-6, 6), rnd(2, 8), rnd(-6, 6)), .6, .3, { g: 20, drag: 2 });
    AU.sfx('wallJump'); showTrick(h.name, addCombo(h.combo || h.name, h.pts || 200)); break;
  }
  if (RACE.padCd <= 0 && S.grounded) for (const pd of R.pads) {   // aceleradores: al menos a su velocidad, mirando hacia la pista
    const ux = S.x - pd.x, uz = S.z - pd.z, u = ux * pd.dx + uz * pd.dz, v = -ux * pd.dz + uz * pd.dx;
    if (Math.abs(u) > pd.L / 2 || Math.abs(v) > pd.w / 2 || Math.abs(S.y - pd.y) > 1.5) continue;
    const vf = S.vx * pd.dx + S.vz * pd.dz, vl = -S.vx * pd.dz + S.vz * pd.dx, nv = Math.max(vf, pd.v);
    S.vx = pd.dx * nv - pd.dz * vl * .3; S.vz = pd.dz * nv + pd.dx * vl * .3; S.yaw += angDiff(Math.atan2(pd.dx, pd.dz), S.yaw) * .6;
    RACE.padCd = .6; if (pd.soft) { const c = V(S.x, S.y + .4, S.z); for (let k = 0; k < 10; k++) spawn(k % 2 ? 0xf2c230 : 0xffffff, c, V(-pd.dx * rnd(8, 16) + rnd(-2, 2), rnd(0, 2), -pd.dz * rnd(8, 16) + rnd(-2, 2)), .3, .15, { basic: true }); AU.sfx('turboReady', 1); break; }
    S.boost = Math.max(S.boost, .6); turboKick(1); AU.sfx('turbo', 1); break;
  }
  // aros aéreos en los saltos grandes (K.kick2 / dk): recargan media barra de turbo y suman combo
  for (const hp of R.hoops) {
    if (hp.cd > 0) continue;
    const dx = S.x - hp.x, dy = S.y + .7 - hp.y, dz = S.z - hp.z;
    if (dx * dx + dy * dy + dz * dz > hp.r * hp.r) continue;
    hp.cd = 3; hp.hitT = .45;
    S.turboCd = 0; S.turboT = Math.min(TB_MAX, (S.turboT || 0) + TB_MAX * .5);
    const sp = Math.hypot(S.vx, S.vz) || 1; S.vx += S.vx / sp * 4; S.vz += S.vz / sp * 4;
    S.boost = Math.max(S.boost, .65); S.trauma = Math.min(1, S.trauma + .22);
    const c = V(hp.x, hp.y, hp.z);
    for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; spawn(k % 2 ? 0x3ad8ff : 0xf2c230, c, V(Math.cos(a) * 11 + S.vx * .3, Math.sin(a) * 11, S.vz * .3), .45, .24, { basic: true }); }
    showTrick('¡ARO AÉREO!', addCombo('ARO', 300)); AU.sfx('sky');
  }
  // vueltas: cruzar la meta tras pasar por los 3 puntos de control + parciales por sector (S1, S2, S3)
  const n = CL.length, prev = RACE.idx, i = raceIdx(prev); RACE.idx = i;
  if (RACE.go !== null) for (const r of RACE.riv.list) if (r.fin == null && RACE.riv.prog(r) >= LAPS * R.L) r.fin = RACE.clk - RACE.go;   // tiempo de cada rival al cruzar la meta
  raceDraft(dt);
  if (prev >= 0 && RACE.go !== null) {
    const d = ((i - prev) % n + n) % n, st = R.startS, crossed = c => { const k = ((c - prev) % n + n) % n; return k > 0 && k <= d; };
    if (d > 0 && d < n * .4) {
      [.25, .5, .75].forEach((q, b) => { if (crossed((st + Math.round(n * q)) % n)) RACE.cps |= 1 << b; });
      if (RACE.lap !== null && !RACE.done) {
        const rc = RACE.rec[rk()] || {}, goldLap = medalTimes(RACE.T)[0] / LAPS;
        [.333, .667].forEach((q, si) => {
          if (!(RACE.secMask & (1 << si)) && crossed((st + Math.round(n * q)) % n)) {
            RACE.secMask |= 1 << si;
            const tSec = RACE.clk - RACE.lap; RACE.curSec[si] = tSec;
            const ref = rc.sec?.[si] ?? goldLap * ((si + 1) / 3);
            RHUD.split(si + 1, tSec - ref, rc.sec?.[si] == null);
          }
        });
      }
      if (crossed(st)) {
        if (RACE.lap !== null && RACE.cps === 7 && !RACE.done) {   // tras la meta ya no cuentan vueltas ni récords
          const t = RACE.clk - RACE.lap, rc = RACE.rec[rk()] || (RACE.rec[rk()] = {}), rec = rc.lap == null || t < rc.lap; RACE.last = t; RACE.lapN++; if (AUTO.on) AUTO.st.laps.push(+t.toFixed(1));
          RACE.curSec[2] = t;
          const ref3 = rc.sec?.[2] ?? (medalTimes(RACE.T)[0] / LAPS);
          if (RACE.lapN < LAPS) RHUD.split(3, t - ref3, rc.sec?.[2] == null);
          if (RACE.best == null || t < RACE.best) RACE.best = t;
          if (rec) { rc.lap = t; rc.sec = RACE.curSec.slice(); saveRec(); }
          if (RACE.lapN === LAPS) {   // meta: puesto y tiempo total
            const tot = RACE.clk - RACE.go, pl = racePlace(), me = raceProg(); bankCombo();   // el combo que llevabas se cobra
            for (const r of RACE.riv.list) r.fin = RACE.riv.prog(r) > me ? Math.min(r.fin ?? tot, tot) : null;   // la lista de tiempos cuadra con tu puesto
            if (mine()) { STATS.add('carreras'); if (pl === 1) STATS.add('victorias'); }
            const best = rc.total == null || tot < rc.total; RACE.done = { place: pl, total: tot, rec: best, lapRec: rec };
            const MT = medalTimes(RACE.T), md = MT.findIndex(t => tot <= t) + 1; Object.assign(RACE.done, { medal: md, mt: MT, newMedal: md > 0 && (rc.medal == null || md < rc.medal) }); if (RACE.done.newMedal) rc.medal = md;
            if (md > 0) {   // medalla: confeti de su color y fanfarria (más larga cuanto mejor)
              const cc = [0, 0xf2c230, 0xd8dce6, 0xd08a4a][md]; AU.sfx('medal', md);
              for (let k = 0; k < (RACE.done.newMedal ? 90 : 40); k++) { const a = rnd(0, TAU), v = rnd(3, 9); spawn(k % 3 ? cc : 0xffffff, V(S.x, S.y + 2, S.z), V(Math.cos(a) * v + S.vx * .6, rnd(8, 18), Math.sin(a) * v + S.vz * .6), rnd(1.2, 2.2), rnd(.18, .32), { g: 9 }); }
            }
            METER.track('race_ended', { ...raceId(), clase: CAR.cfg.clase, puesto: pl, segundos: +tot.toFixed(1), medalla: ['ninguna', 'oro', 'plata', 'bronce'][md], record: best });
            if (pl <= 3) finishCannons(pl);
            RACE.slow = .9; RHUD.flash('#fff'); RCAM.reset(); AUTO.k = -1;   // cruce a cámara lenta: desde aquí conduce AUTO.cruise y filma RCAM
            if (AUTO.on) AUTO.finish();
            if (best) rc.total = tot; if (rc.place == null || pl < rc.place) rc.place = pl; saveRec();
            RHUD.end(RACE.done); if (!(md > 0)) AU.sfx('finish', pl);   // con medalla ya suena su fanfarria
          } else {
            RHUD.lap(t, rec);
            if (RACE.lapN === LAPS - 1 && !RACE.done) { RHUD.finalLap(); RHUD.flash('#ff1f3d'); AU.sfx('finalLap'); } else AU.sfx('bank', 1000, rec);   // última vuelta: su propia campana (no se apila con la de vuelta)
          }
        }
        RACE.lap = RACE.clk; RACE.cps = 0; RACE.secMask = 0; RACE.curSec = [];
      }
    }
  }
  // aviso lateral/trasero de rivales cercanos (especialmente BRASA) y zona de rebufo delante
  if (RACE.go !== null && !RACE.done && !RACE.resc) {
    const sp = Math.hypot(S.vx, S.vz), fx = sp > 2 ? S.vx / sp : Math.sin(S.yaw), fz = sp > 2 ? S.vz / sp : Math.cos(S.yaw);
    const items = [];
    for (const r of RACE.riv.list) {
      const dx = r.x - S.x, dz = r.z - S.z, al = dx * fx + dz * fz, la = dx * fz - dz * fx;
      if (Math.abs(r.y - S.y) > 3.5) continue;
      if (al > 3 && al < 22 && Math.abs(la) < 3.4 && sp > 18 && S.grounded) {
        items.push({ d: al - 100, cls: 'draft', col: '#3ad8ff', txt: `▲ REBUFO · ${r.name} ${Math.round(al)} M` });
      } else if (al < 2 && al > -22 && Math.abs(la) < 9) {
        const side = la > 1.2 ? '◀ ' : la < -1.2 ? '▶ ' : '▼ ';
        const ram = r.def.aggr && (r.warn > 0 || Math.abs(al) < 10);
        items.push({ d: Math.abs(al) - (ram ? 50 : 0), cls: ram ? 'ram' : 'near', col: r.def.col, txt: `${side}${r.name} ${Math.max(1, Math.round(-al))} M${ram ? ' !' : ''}` });
      }
    }
    RHUD.radar(items.sort((a, b) => a.d - b.d).slice(0, 2));   // los dos que más importan: rebufo, BRASA y el más cercano
  } else RHUD.radar([]);
  // caer al vacío (por un hueco o una abertura): de vuelta a la pista
  const ty = CL[i].y;
  if (!RACE.resc && !S.grind && !S.hop && !cutHere() && (ty > 2.5 || CL[i].gap) && ((S.grounded && S.y < ty - 3) || S.y < ty - 5)) raceRescue('¡AL VACÍO!');
  RHUD.step(dt);
}
function finishCannons(pl) {   // podio: cañones de confeti a los dos lados de la meta
  const p = RACE.T.CL[RACE.R.startS], W = RACE.R.HWS, C = [0xff1f3d, 0xffffff, 0xf2c230, 0x3ad8ff];
  for (const s of [-1, 1]) for (let k = 0; k < (pl === 1 ? 70 : 35); k++) {
    const u = rnd(4, 13), f = rnd(-2, 12);
    spawn(C[k % 4], V(p.x - p.dz * s * W, p.y + 1.5, p.z + p.dx * s * W), V(p.dz * s * u + p.dx * f, rnd(9, 20), -p.dx * s * u + p.dz * f), rnd(1.6, 3), rnd(.18, .34), { g: 9, drag: .7, basic: true });
  }
}
// ---- interfaz de carrera y minimapa (src/race-hud.js) + piloto automático / ?autotest (src/autotest.js) ----
const LEAP = createLeaps({ RACE, getS: () => S, G, pop: (t, c) => pop(t, c), showTrick: (n, p) => showTrick(n, p), addCombo: (n, p) => addCombo(n, p), sfx: (n, ...a) => AU.sfx(n, ...a), spawn: (...a) => spawn(...a), endDrift: ok => endDrift(ok), groundH: (x, z, y) => groundH(x, z, y), camPos, camLook, actorCtx: () => ({ M: CITY.M, group: raceGroup }) });
const { AUTO, ATS } = createAutotest({ RACE, WORLD_CIRCUITS, K, getS: () => S, getSimT: () => simT, clearHitstop: () => { hitstop = 0; }, angDiff, medalTimes, MEDAL, raceProg, raceRespawn, raceSlow, step, record: dt => REPLAY.record(dt), raceStep, updParts, enterRace, placeAt, cutHere });
const RCAM = createRaceCam({ RACE, camera, sky, post, car, getS: () => S, V, clamp, rnd, groundH, camVis, camClose, camRail, camMovers, segHit });   // cámara de cine tras la meta
const { RHUD, drawRaceMini } = createRaceHud({ $, RACE, LAPS, MEDAL, MEDAL_C, fmtT, pop, setTxt, racePlace, raceProg, MMS, mmX, RHW, rails, getS: () => S, TAU });
const ALBUM = createAlbum();
const ownOf = (i, j) => { const z = PIECE_AT.get(i + ',' + j)?.zone || areaOf(i * CELL, j * CELL); return z === 'runway' ? 'pistas' : z; };   // la pista de despegue va con la plataforma
const MENU = createMenu({
  album: ALBUM, riv: () => RIV, reto: { info: () => RETO.info(), mark: () => RETO.mark(), go: goReto, get friend() { return RETO.friend; }, share: a => RETO.share(a), forget: () => RETO.setFriend(null) },
  share: { run: r => SHARE.run(r), car: (n, c) => SHARE.car(n, c), send: u => SHARE.send(u) },
  backup: { make: async () => (await import('./backup.js')).makeBackup(ALBUM), read: async f => (await import('./backup.js')).readBackup(f), apply: async b => (await import('./backup.js')).applyBackup(b, ALBUM) },
  carne: async () => { const md = [0, 0, 0, 0]; for (const c of WORLD_CIRCUITS) for (const k of ['', ...Object.keys(CLASES)]) md[RACE.rec[k ? c.id + '|' + k : c.id]?.medal || 0]++; const I = RETO.info();
    return (await import('./carne.js')).makeCarne({ name: STATS.name, car: snapCar(CAR.cfg, { clear: true }), pts: STATS.get('pts'), fmt, medals: md.slice(1), zones: ZONES.map(z => [z, ZCOL[z], RIV.beaten(z)]),
      rows: [['MEJOR COMBO', fmt(BEST.combo)], ['DISTANCIA', fmt(STATS.get('m') / 1000) + ' KM'], ['VELOCIDAD MÁXIMA', STATS.get('kmh') + ' KM/H'], ['DAÑOS CAUSADOS', fmt(STATS.get('eur')) + ' €'], ['RIVALES VENCIDOS', RIV.count() + '/12'], ['MEJOR RACHA', String(I.max)]] }); },
  el: mapEl, sfx: n => AU.sfx('ui', n), fmt, fmtT, t, inRace: () => RACE.on, stats: STATS, best: BEST, classes: CLASES, medals: MEDAL,
  canOpen: () => running && !SEL.on && !PHOTO?.ph && garageEl.hidden && !GR.on && setEl.hidden && !isRP() && !CREATOR?.paused,
  onOpen: () => { STATS.score(score, mine()); for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; },
  nav: { cell: CELL, keys: ZKEY, zones: () => ZONES, pieces: () => PIECES, color: z => ZCOL[z], name: z => ZNAME[z], rec: z => ZREC[z], at: (x, z) => pieceAt(x, z)?.zone || areaOf(x, z), go: goZone, own: ownOf, seen: z => BARRIOS.has(z), count: () => BARRIOS.count },
  photo: () => MMA.photo(), car: () => S, snap: () => snapCar(CAR.cfg, { clear: true }),
  words: () => [{ title: 'LETRAS DE LA CIUDAD', ...EX.W }, { title: 'LETRAS DEL AEROPUERTO', ...EX.WA }], missing: () => EX.letters.filter(L => !L.W.got.has(L.i) && !L.off).map(L => ({ x: L.x, z: L.z, css: L.W.css })),
  circuits: {
    list: WORLD_CIRCUITS, rec: k => RACE.rec[k] || {},
  },
  garage: { ...garageEl.cars, open: () => { MENU.toggle(false); garageEl.cars.open(); } },
  world: () => { MENU.toggle(false); openSel(true); }, settings: () => { MENU.toggle(false); toggleSet(true); },
});

// ---------- bucle ----------
let last = performance.now(), running = false;
const start = $('start');
function toggleMega() {   // X: apaga o enciende la DESTRUCCIÓN MASIVA (al recargar vuelve encendida)
  if (RACE.on) { pop('EN CARRERA NO HAY DESTRUCCIÓN MASIVA', '#fff'); return; }
  MEGA_ON.v = !MEGA_ON.v; METER.track('destruction_toggled', { encendida: MEGA_ON.v });
  pop(MEGA_ON.v ? '¡DESTRUCCIÓN MASIVA!' : 'DESTRUCCIÓN MASIVA · NO', MEGA_ON.v ? '#ff1f3d' : '#fff'); AU.sfx('ui', 'click');
}
$('qk').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: b.dataset.key, key: b.dataset.key.slice(3).toLowerCase() })); });   // accesos rápidos: hacen lo mismo que su tecla
// ---------- menú de ajustes ----------
// vista previa del estilo: el fotograma que acaba de pintar el juego (detrás del menú), recortado a 16:9
const setPvC = $('setPv'), setPvX = setPvC.getContext('2d');
function setPv() { setTimeout(() => requestAnimationFrame(() => { const c = gl.domElement, W = c.width, H = c.height, h = Math.min(H, W * 9 / 16), w = h * 16 / 9; setPvX.drawImage(c, (W - w) / 2, (H - h) / 2, w, h, 0, 0, setPvC.width, setPvC.height); }), 40); }   // con reloj y no con otro fotograma: el mando abre AJUSTES dentro de frame() y se copiaría antes de pintar
const setEl = $('set'), fmtSet = (k, v) => k === 'fish' ? (v ? v + '%' : 'NO') : k === 'fov' ? (v > 0 ? '+' : '') + v + '°' : v + '%';
function setLookLabel() { return RND.cycle.active ? `${lookCtl.name} · ${RND.cycle.phaseName}` : lookCtl.name; }
const CALS = ['AUTO', 'ALTA', 'MEDIA', 'BAJA'];
RND.quality.choose(SET.cal);
// borrar el progreso: el primer toque avisa de lo que se pierde y el segundo borra
function armReset(on) { $('setZ').classList.toggle('sure', on); $('setZ').textContent = on ? 'SÍ, BORRAR TODO' : 'DEBUG · BORRAR PROGRESO'; $('setWn').hidden = !on; }
function syncSet() { armReset(false); $('setLook').textContent = setLookLabel(); $('setCal').textContent = 'CALIDAD · ' + CALS[SET.cal]; sndLabel(); setPv(); for (const i of setEl.querySelectorAll('input')) { i.value = SET[i.dataset.k]; i.nextElementSibling.textContent = fmtSet(i.dataset.k, SET[i.dataset.k]); } }
let setWas = null; const setNow = () => ({ ...SET, sonido: !AU.muted, estilo: lookCtl.name });   // qué se ha tocado, para medirlo al cerrar
function toggleSet(on = setEl.hidden) { setEl.hidden = !on; if (on) syncSet(); if (on) setWas = setNow(); else if (setWas) { const a = setWas, b = setNow(), cambios = Object.keys(b).filter(k => a[k] !== b[k]); setWas = null; if (cambios.length) METER.track('settings_changed', { cambios, ...Object.fromEntries(cambios.map(k => ['a_' + k, b[k]])) }); } for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; AU.sfx('ui', on ? 'open' : 'close'); }
setEl.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; SET[k] = +e.target.value; e.target.nextElementSibling.textContent = fmtSet(k, SET[k]); applySet(); });
setEl.addEventListener('click', e => { e.stopPropagation(); const sure = $('setZ').classList.contains('sure'); if (e.target.id === 'setZ') { AU.sfx('ui', 'click'); if (sure) import('./backup.js').then(m => m.resetProgress(ALBUM)); else armReset(true); return; } if (sure) armReset(false); const cb = e.target.closest('[data-cal]'); if (cb) { SET.cal = (SET.cal + +cb.dataset.cal + CALS.length) % CALS.length; RND.quality.choose(SET.cal); applySet(); syncSet(); AU.sfx('ui', 'click'); return; } const lb = e.target.closest('[data-look]'); if (lb) { lookCtl.step(+lb.dataset.look); $('setLook').textContent = setLookLabel(); setPv(); AU.sfx('ui', 'click'); return; } if (e.target.closest('#setSnd')) { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', key: 'm' })); return; } if (e.target.id === 'setR') { Object.assign(SET, SET_DEF); syncSet(); applySet(); AU.sfx('ui', 'click'); } else if (e.target.id === 'setX' || e.target === setEl) toggleSet(false); });
start.querySelector('[data-set]')?.addEventListener('click', e => { e.stopPropagation(); toggleSet(true); });
start.addEventListener('click', () => { start.hidden = true; running = true; AU.init(); engineStart(); });
// sonido: encendido de serie y desde el primer clic o tecla (antes no deja el navegador); la preferencia (M) se recuerda entre visitas; el motor arranca (motor de arranque) la primera vez que se oye en marcha
function sndLabel() { const b = $('setSnd'); b.lastChild.textContent = AU.muted ? 'SONIDO · NO' : 'SONIDO · SÍ'; b.classList.toggle('on', !AU.muted); const m = $('selM'); m.classList.toggle('off', AU.muted); m.setAttribute('aria-label', AU.muted ? 'ACTIVAR SONIDO' : 'QUITAR SONIDO'); }   // botones de sonido de AJUSTES y del menú (tecla M)
sndLabel();
function engineStart() { if (!AU.muted && !AU.started && AU.ctx) { AU.started = true; AU.sfx('start'); } }
{ let on = true; try { on = localStorage.getItem('driftflip.sonido') !== '0'; } catch (e) {} AU.setMuted(!on); sndLabel(); }
for (const n of ['pointerup', 'keydown']) addEventListener(n, () => AU.init(), { once: true });
$('selM').addEventListener('click', e => { e.stopPropagation(); e.currentTarget.blur(); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', key: 'm' })); });
addEventListener('keydown', e => {
  if (PHOTO?.ph) return;
  if (running && !SEL.on && garageEl.hidden && !GR.on && mapEl.hidden && setEl.hidden && e.target.tagName !== 'INPUT') {   // modo creador (J): sus teclas van primero
    if (e.code === 'KeyJ' && !e.repeat) { openCreator(); return; }
    if (CREATOR?.on && CREATOR.key(e)) { e.preventDefault(); return; }
  }
  if (e.code === 'KeyC' && e.target.tagName !== 'INPUT' && garageEl.hidden && !GR.on && mapEl.hidden) { toggleSet(); return; }
  if (!setEl.hidden) { if (e.code === 'Escape') toggleSet(false); if (e.code !== 'KeyM') { e.stopImmediatePropagation(); return; } }   // con ajustes abiertos solo vale M (sonido): nada llega al menú de detrás
  if (isRP() && !PHOTO?.ph && !PHOTO?.fly && e.target.tagName !== 'INPUT') {   // repetición: pausa y fotograma a fotograma
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) REPLAY.setPause(); return; }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); REPLAY.stepBy((e.code === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? .5 : 1 / 30)); return; }
  }
  if (e.code === 'KeyV' && isRP() && !PHOTO?.ph) { REPLAY.recVideo(); return; }
  if (e.code === 'KeyT' && isRP() && !PHOTO?.ph) { nextFilt(); return; }
  if (e.code === 'KeyG' && !running && !SEL.on) start.click();   // abrir el taller también arranca el juego
  if (e.code === 'KeyB' && !e.repeat && running && !isRP() && e.target.tagName !== 'INPUT') { AU.sfx('claxon', CAR.cfg.claxon); if (!RACE.on) CITYFX?.scarePigeons(S.x, S.z, 36); }   // sin autorrepetición: mantener B no apila bocinazos   // claxon elegido en el taller
  if (e.code === 'KeyM' && !e.repeat) { AU.init(); const muted = AU.toggle(); try { localStorage.setItem('driftflip.sonido', muted ? '0' : '1'); } catch (er) {} sndLabel(); if (!muted && running) engineStart(); }
  if (e.code === 'F9' && RACE.on && running) { e.preventDefault(); if (AUTO.on) AUTO.stop(); else AUTO.start(); pop(AUTO.on ? 'PILOTO AUTOMÁTICO' : 'PILOTO MANUAL', '#fff'); return; }
  if (e.code === 'KeyK') toggleLines();
  if (e.code === 'KeyX' && !e.repeat && running && !isRP() && e.target.tagName !== 'INPUT' && garageEl.hidden && !GR.on && mapEl.hidden) toggleMega();
  if ((e.code === 'KeyL' || (e.code === 'Escape' && isRP())) && running && !PHOTO?.fly && !PHOTO?.ph && garageEl.hidden && !GR.on) REPLAY.toggleReplay();
  if (!running && !SEL.on && !start.hidden && (e.code === 'KeyW' || e.code === 'Space')) start.click();
  if (e.code === 'KeyZ' && running && !PHOTO?.ph && !PHOTO?.fly && !isRP() && garageEl.hidden && !GR.on && mapEl.hidden) { if (RACE.on) openSel(true); else MENU.toggle(true, 'mapa'); }   // el mapa de la ciudad; en carrera, el globo, que es donde se eligen los circuitos
});
addEventListener('resize', resize); resize();
// voz del motor del coche montado (el taller la cambia con carChanged)
AU.setCar(CAR.cfg); AU.setClock(() => simT);
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if (!AU.muted) AU.init(); }, { once: true, passive: true });   // con el sonido encendido de otras veces, la música del menú entra con el primer gesto
// ---- clics de los menús: muesca al pasar por encima de un botón (o al llegar con el tabulador), al arrastrar un deslizador, y clic en todo botón que no traiga ya su sonido.
// Los botones .hud (salvo los paneles del taller, circuitos y meta) y los táctiles son mandos de juego, no menús: se quedan fuera
{
  const btnOf = e => { const b = e.target.closest?.('button, input[type=range], [role=button]'); return b && !b.disabled && !b.closest('.hud:not(#garage, #mycars, #rend), #tc') ? b : null; };
  const keyOf = b => b.id + JSON.stringify(b.dataset) + (b.getAttribute('aria-label') || '') + b.textContent;   // el taller repinta sus botones a cada cambio: el mismo botón repintado bajo el ratón no vuelve a sonar (ni el que llega solo, con el ratón quieto)
  let over = null, px = -1, py = -1;
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { capture: true, passive: true });
  addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = btnOf(e), k = b && keyOf(b); if (k && k !== over && !e.buttons && (e.clientX !== px || e.clientY !== py)) AU.sfx('tick', 'hover'); over = k; }, { capture: true, passive: true });
  addEventListener('focusin', e => { const b = btnOf(e); if (b && b.matches(':focus-visible')) AU.sfx('tick', 'move', 1); });
  addEventListener('input', e => { const i = e.target; if (i.type === 'range') AU.sfx('tick', 'slide', (i.value - i.min) / (i.max - i.min || 1)); }, true);
  addEventListener('click', e => { if (!btnOf(e) || e.target.type === 'range') return; const t = performance.now() / 1000; setTimeout(() => { if (!((AU.uiAt || 0) >= t)) AU.sfx('ui', 'click'); }); }, true);
}
// ---------- taller: el coche flota quieto en el sitio, cámara orbital con el ratón y los controles siguen animándolo ----------
const GR = { lift: 0, yaw: 0, pitch: .12, dist: 10, spin: 0, trick: null, drag: null, on: false, tgt: null };
// vista de cada pestaña del taller: [giro respecto al morro, inclinación, distancia] (carrocería, aero, ruedas, pintura, serigrafía, luces, cabina, motor)
const GR_VIEW = [[.8, .15, 10], [Math.PI - .6, .35, 9], [Math.PI / 2, .22, 8.5], [2.2, .3, 10], [-Math.PI / 2, .12, 9], [.25, .1, 8.5], [Math.PI - .3, .9, 8], [Math.PI + .7, .08, 8.5]];
addEventListener('pointerdown', e => { if (!garageEl.hidden && !e.target.closest?.('#garage,#mycars,#circ,#tc')) { GR.drag = [e.clientX, e.clientY]; GR.tgt = null; } });
addEventListener('pointermove', e => { if (!GR.drag) return; GR.yaw -= (e.clientX - GR.drag[0]) * .008; GR.pitch = clamp(GR.pitch + (e.clientY - GR.drag[1]) * .006, -.35, 1.3); GR.drag = [e.clientX, e.clientY]; });
addEventListener('pointerup', () => { GR.drag = null; });
addEventListener('wheel', e => { if (!garageEl.hidden && !e.target.closest?.('#garage,#mycars,#circ')) { GR.dist = clamp(GR.dist * (1 + Math.sign(e.deltaY) * .1), 4, 16); GR.tgt = null; e.preventDefault(); } }, { passive: false });
function garageStep(dt) {
  const open = !garageEl.hidden;
  if (!GR.on) {   // entrar: parar el coche en el suelo y olvidar estados de movimiento
    AU.sfx('garageIn'); GR.on = true; GR.was = { ...CAR.cfg }; GR.hu = CAR.cfg.huella; GR.yaw = camYaw.v + Math.PI * .8; GR.pitch = .12; GR.trick = null; GR.spin = 0; GR.tgt = null;
    S.grind = null; S.trick = null; S.vflip = null; S.drifting = false; S.combo = null; S.manual = null; S.wall = null; S.lip = null; S.airYaw = 0; S.wallRoll = 0; elBal.hidden = true; S.vx = S.vz = S.vy = S.w = 0; S.chute = S.apex = null; S.chK = S.chV = 0; chuteVis(0);
    S.y = groundH(S.x, S.z, S.y + .6); S.grounded = true; S.pitch = S.lean = 0;
    // taller limpio: fuera textos temporales (turbo +N, trucos…) y efectos de pantalla que se quedarían congelados
    HFX.clear(); setSty(elLines, 'opacity', '0'); elFlash.style.transition = 'none'; elFlash.style.opacity = 0; S.boost = 0; S.trauma = 0;
  }
  const thr = K.KeyW, brk = K.KeyS, hb = K.Space;   // en el taller las flechas eligen pieza: se prueba con WASD
  const sIn = (K.KeyA ? 1 : 0) - (K.KeyD ? 1 : 0);
  S.sSm += (sIn - S.sSm) * Math.min(1, dt * (sIn ? 7 : 10));
  for (const [code, q] of [['KeyQ', true], ['KeyE', false]]) if (pressed[code] && open && !GR.trick) { GR.trick = { T: TR[pickTrick(q)], t: 0 }; AU.sfx('trick', trickAxis(GR.trick.T)); }
  pressed.KeyQ = pressed.KeyE = pressed.Space = pressed.KeyP = pressed.KeyO = false;
  GR.spin = hb ? GR.spin * Math.exp(-6 * dt) : clamp(GR.spin + ((thr ? 40 : 0) - (brk ? 30 : 0)) * dt - GR.spin * .6 * dt, -12, 60);   // velocidad virtual de las ruedas
  GR.lift += ((open ? 3.2 : 0) - GR.lift) * Math.min(1, dt * 4);
  if (!open) {   // salir: caída en picado desde donde flota y aterrizaje con golpe (lo resuelve la física normal)
    const h = groundH(S.x, S.z, S.y + .6); S.y = h + GR.lift; S.grounded = false; S.vy = -30; S.airT = 0; S.slam = true;
    { const a = GR.was || {}, b = CAR.cfg, piezas = Object.keys(b).filter(k => a[k] !== b[k]); if (piezas.length) METER.track('car_changed', { clase: b.clase, piezas, cambia_clase: a.clase !== b.clase }); }   // solo qué partes, no los textos de serigrafía
    GR.on = false; GR.lift = 0; GR.trick = null; GR.show = null; GR.demo = null; TRL.clear(); demoT = 0; camPos.copy(camera.position); return false;
  }
  let tR = 0, tP = 0, tY = 0;
  if (GR.trick) { const T = GR.trick.T; GR.trick.t += dt; const p = clamp(GR.trick.t / T.dur, 0, 1), e = (1 - (1 - p) ** 2.4) * TAU; tR = (T.roll || 0) * e; tP = (T.pitch || 0) * e; tY = (T.yaw || 0) * e; if (p >= 1) GR.trick = null; }
  const lT = S.sSm * -.055 * clamp(GR.spin / 20, 0, 1) + (hb ? S.sSm * .07 : 0), pT = thr ? -.035 : brk ? .04 : 0;
  S.leanV += (140 * (lT - S.lean) - 11 * S.leanV) * dt; S.lean += S.leanV * dt;
  S.pitchV += (140 * (pT - S.pitch) - 11 * S.pitchV) * dt; S.pitch += S.pitchV * dt;
  const t = performance.now() / 1000, bob = Math.sin(t * 1.6) * .08;
  if (GR.show != null) { GR.show += dt; const p = clamp(GR.show / 1.1, 0, 1); tY += (1 - (1 - p) ** 3) * TAU; if (p >= 1) GR.show = null; }   // vuelta de escaparate
  car.position.set(S.x, S.y + GR.lift + bob, S.z); car.rotation.y = S.yaw + (hb ? S.sSm * .35 : 0);
  tilt.rotation.set(S.pitch + tP, tY, S.lean + tR); body.scale.set(1, 1, 1); body.position.y = 0; body.rotation.set(0, 0, 0);
  GR.st = (GR.st ?? .65) + ((sIn || .65) - (GR.st ?? .65)) * Math.min(1, dt * 7);   // ruedas giradas en reposo: pose de catálogo
  for (const w of wheels) { w.sp.rotation.x += GR.spin * dt / .36; if (w.front) w.piv.rotation.y = GR.st * .45; }
  tailSet(brk || hb, brk && GR.spin < -1, null);
  const fx = Math.sin(car.rotation.y), fz = Math.cos(car.rotation.y);
  if (thr && GR.spin > 25) for (const ex of [exL, exR]) spawn(flamePal(CAR.cfg, [0xffffff, 0xffe070, 0xff8a20])[Math.random() * 3 | 0], ex.getWorldPosition(V()), V(-fx * 8 + rnd(-1, 1), rnd(0, 1.5), -fz * 8 + rnd(-1, 1)), .15, rnd(.2, .4), { basic: true });
  if (hb && GR.spin > 4) for (const k of [1, -1]) if (Math.random() < .5) spawn(smokeColor(CAR.cfg, smokeCols), toWorld(k * .88, -GR.lift - bob, -1.4).setY(S.y + GR.lift + bob + .1), V(rnd(-1, 1) - fx * 2, rnd(.5, 1.5), rnd(-1, 1) - fz * 2), rnd(.5, .8), rnd(.3, .55), { drag: 1.5, grow: true });
  if (GR.trick) for (const tp of [tipL, tipR]) spawn(0xf4f4ff, tp.getWorldPosition(V()), V(), .35, .22, { basic: true });
  const sh = groundH(S.x, S.z, S.y + .6); shadow.position.set(S.x, sh + .05, S.z); shadow.rotation.z = car.rotation.y; shadow.scale.setScalar(.9 + bob); shadow.material.opacity = .62;
  if (GR.tgt) {   // pestaña nueva: la cámara gira suave hasta su vista (arrastrar o la rueda la sueltan)
    const [dy, tp, td] = GR.tgt, k = Math.min(1, dt * 4), da = ((S.yaw + dy - GR.yaw) % TAU + TAU * 1.5) % TAU - Math.PI;
    GR.yaw += da * k; GR.pitch += (tp - GR.pitch) * k; GR.dist += (td - GR.dist) * k;
    if (Math.abs(da) < .005 && Math.abs(tp - GR.pitch) < .005 && Math.abs(td - GR.dist) < .02) GR.tgt = null;
  }
  const c = V(S.x, S.y + GR.lift * .55 + .6, S.z), d = GR.dist * Math.cos(GR.pitch);
  const cp = c.clone().add(V(Math.sin(GR.yaw) * d, Math.sin(GR.pitch) * GR.dist, Math.cos(GR.yaw) * d));
  cp.y = Math.max(cp.y, groundH(cp.x, cp.z, cp.y) + .5);
  camNear(c.x, c.z, GR.dist + 3);
  for (let k = 1; k <= 4 && segHit(c, cp) < 1; k++) { const pa = Math.min(1.3, GR.pitch + k * .3), dd = GR.dist * Math.cos(pa); cp.set(c.x + Math.sin(GR.yaw) * dd, c.y + Math.sin(pa) * GR.dist, c.z + Math.cos(GR.yaw) * dd); }   // pared detrás: mira desde más arriba
  camera.position.lerp(cp, Math.min(1, dt * (open ? 8 : 3))); pullIn(c, camera.position); camera.lookAt(c);
  camera.fov += (55 - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); sky.position.copy(camera.position);
  post.uniforms.uVig.value = .28; SPDO.speed(0);
  demoT += dt;
  if (GR.demo != null) {   // huella recién elegida: se dibuja una rosquilla de muestra en el suelo, bajo el coche
    for (let i = 0; i < 2; i++) { GR.demo += dt * 1.7; for (const k of [0, 1]) { const r = k ? 3.1 : 4.7, x = S.x + Math.sin(GR.demo) * r, z = S.z + Math.cos(GR.demo) * r; trailSeg(k, V(x, groundH(x, z, S.y + .6), z), false); } }
    if (GR.demo > TAU * 1.5) { GR.demo = null; TRL.lift(0); TRL.lift(1); }
  }
  S.skid = hb && GR.spin > 4 ? .5 : 0;
  return true;
}
// ---------- repetición y exportación a vídeo (src/replay.js) ----------
REPLAY = createReplay({
  getCreator: () => CREATOR, REC, FXL, canvas, camera, sky, post, pressed, V, clamp, rnd, TAU, groundH, camVis, camClose, camRail, camMovers, segHit,
  clearParts, spawn, frac: DEB.frac, skSet, trSet: TRL.set, ZERO, getBrk: () => MODES.active().brk,
  worldSnap: () => MODES.active().snapWorld(),
  applyWorld: w => MODES.active().applyWorld(w),
  getCarNodes: () => ({ car, tilt, body, wheels, tailM, shadow }),
  tailSet, TAIL_BRK, chuteVis, getS: () => S, getSimT: () => simT, addSimT: dt => (simT += dt),
  AU, homeLook, setLook, resetFilt, syncPrevPose, $,
});
// estado para el sonido: coche (o la repetición) + oyente (cámara) + modo activo (WorldMode)
const _cd = new THREE.Vector3();
const spaceAt = createAcoustics(GB), SPACE0 = { cov: 0, wall: 0, pass: 0 };
function audioFrame(dt) {
  const garage = !garageEl.hidden || GR.on, fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
  const paused = !isRP() && (!mapEl.hidden || !setEl.hidden || !!PHOTO.ph || !!CREATOR?.paused);   // mapa, ajustes o foto: el juego se para y su sonido también
  const spd = paused ? 0 : Math.hypot(S.vx, S.vz);
  const tk = !S.grounded && !S.grind && S.trick && !S.trick.done ? Math.sin(Math.PI * clamp(S.trick.t / S.trick.T.dur, 0, 1)) : GR.trick ? .6 : 0;
  const bm = S.grind || S.manual || S.lip;
  const c = { spd: garage ? 0 : spd, vf: paused ? 0 : S.vx * fx + S.vz * fz, thr: !paused && !!(K.KeyW || K.ArrowUp), grounded: paused || S.grounded, grind: !paused && !!S.grind, wall: !paused && !!S.wall, slipping: !paused && !!S.slipping, boost: paused ? 0 : S.boost, garage, spin: GR.spin, paused,
    neutral: RACE.on && RACE.cd > 0 || !!DFILM?.on,   // semáforo: el coche no se mueve, pero el pedal revoluciona el motor
    skid: paused ? 0 : S.skid || 0, gMat: S.grind ? railMat(S.grind.r) : 0, gSpd: S.grind ? S.grind.spd : 0, gSlide: S.grind && S.grind.slide, wallSpd: S.wall && !paused ? S.wall.spd : 0,
    rot: paused ? 0 : Math.min(1, tk + (S.grounded || S.grind || S.wall || garage ? 0 : Math.abs(S.w) / 6) + (S.vflip ? .3 : 0)), air: !paused && !S.grounded && !S.grind && !S.wall && !garage, balT: bm ? clamp((Math.abs(bm.bal) - .55) / .45, 0, 1) : 0, draft: RACE.on ? Math.max(RACE.draft > 0 ? clamp(RACE.draft / 1.3, 0, 1) : 0, RACE.gust || 0) : 0 };
  camera.getWorldDirection(_cd); const P = car.position, L = camera.position, md = MODES.active();
  const holo = [[WORLD - P.x, WORLD, P.z], [WORLD + P.x, -WORLD, P.z], [NORTH_LIMIT - P.z, P.x, NORTH_LIMIT], [P.z + 470, P.x, -470]].sort((p, q) => p[0] - q[0])[0];   // muro del límite más cercano
  const sp = isRP() || paused || garage ? SPACE0 : spaceAt(S), surf = md.isRace ? { sabana: 1, alpes: 2 }[RACE.id] || 0 : 0;   // acústica del sitio y firme (1 tierra, 2 nieve)
  const env = { lx: L.x, ly: L.y, lz: L.z, lfx: _cd.x, lfz: _cd.z, cx: P.x, cy: P.y + .6, cz: P.z, replay: isRP(), frozen: garage || hitstop > 0 || paused || !!DFILM?.on, garage, paused, race: md.isRace,
    cov: sp.cov, wall: sp.wall, pass: sp.pass, surf, wet: LIGHT_C ? Math.max(LIGHT_C.wet || 0, LIGHT_C.rain || 0) : 0, hold: isRP() && !!REPLAY.state.pause, slow: RACE.slow > 0 || MSLOW.t > 0,
    rain: LIGHT_C ? (LIGHT_C.rain || 0) : 0, night: LIGHT_C ? (LIGHT_C.night ?? (LIGHT_C.win ? 1 : 0)) : 0,
    holo: md.isRace ? null : { x: holo[1], y: P.y + 2, z: holo[2], d: holo[0] },
    ...md.audioEnv(L, S, magPos), day: dayNow(), intro: INI && INI.phase !== 'fin' ? (INI.film ? 'genesis' : 'yermo') : '', hush: INI?.phase === 'listo', music: !(RACE.on && RACE.cd > 0), mult: S.combo ? S.combo.mult : 0, finalLap: RACE.on && RACE.lapN === LAPS - 1 && !RACE.done };
  AU.update(dt, c, env, REPLAY.state ? REPLAY.state.t : simT);
}
// ================= EXTRAS: rampas hidráulicas, carteles rompibles, letras D-R-I-F-T-F-L-I-P y modo foto =================
// (var: reset() los consulta antes de que exista este bloque)
var EX = null;
// cartel rompible en el aire (los de la ciudad y los del aeropuerto): p = { x, y, z, yaw, sc?, col?, ci? }
const SIGN_SC = [[0xd83a4a, 0xf4f4e8], [0x3a8ae8, 0xf2c230], [0x5ad06a, 0x0f0f1b], [0xe86a8a, 0xf4f4e8], [0xf2c230, 0x0f0f1b]];
const SIGN_ADS = [
  ['DRIFT FLIP', 'ドリフト・フリップ', '#d83a4a', '#f4f4e8', '#f2c230'],
  ['TURBO 99', 'スーパーブースト', '#2570d8', '#f2c230', '#ffffff'],
  ['TOUGE APEX', '峠ドリフト', '#38b860', '#0f0f1b', '#f4f4e8'],
  ['RAMEN GO!', 'ラーメン横丁', '#e45a84', '#f8f4ec', '#0f0f1b'],
  ['MEGA GRIND', 'メガグラインド', '#f2c230', '#0f0f1b', '#d83a4a'],
];
const SIGN_MATS = SIGN_ADS.map(([t1, t2, bg, fg, ac], idx) => {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace;
  const draw = () => {
    const x = cv.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 256, 128);
    // franjas diagonales estilo póster arcade japonés
    x.fillStyle = ac; x.globalAlpha = .28;
    for (let i = -2; i < 6; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 26, 0); x.lineTo(i * 64 - 18, 128); x.lineTo(i * 64 - 44, 128); x.fill(); }
    x.globalAlpha = 1;
    // marco de tinta y banda inferior de contraste
    x.strokeStyle = '#0f0f1b'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 120);
    x.fillStyle = idx === 2 || idx === 4 ? '#0f0f1b' : '#0f0f1b';
    x.fillRect(10, 82, 236, 36);
    x.fillStyle = ac; x.fillRect(10, 12, 236, 8);
    // titular grande y subtítulo en katakana
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = "34px 'Dela Gothic One', sans-serif";
    x.fillStyle = '#0f0f1b'; x.fillText(t1, 131, 55);
    x.fillStyle = fg; x.fillText(t1, 128, 52);
    x.font = "18px 'Dela Gothic One', sans-serif";
    x.fillStyle = idx === 1 || idx === 4 ? '#f2c230' : '#f4f4e8';
    x.fillText(t2, 128, 100);
    tex.needsUpdate = true;
  };
  draw(); FONTS.then(draw);
  return new THREE.MeshBasicMaterial({ map: tex });
});
function makeSign(p, i, grp) {
  const k = p.sc || 1, ci = p.col ?? p.ci ?? i % SIGN_SC.length, g = new THREE.Group(), [c1, c2] = SIGN_SC[ci], gh = groundH(p.x, p.z, p.y), ph = p.y - gh - 1.2 * k;
  part(g, 4.6 * k, 2.4 * k, .25 * k, c1, 0, 0, 0);
  part(g, 4.78 * k, .18 * k, .34 * k, 0x262834, 0, 1.26 * k, 0, false);                             // marco superior
  part(g, 4.78 * k, .18 * k, .34 * k, 0x262834, 0, -1.26 * k, 0, false);                            // marco inferior
  for (const sx of [-1.4 * k, 1.4 * k]) {                                                           // focos superiores
    part(g, .32 * k, .16 * k, .65 * k, 0x262834, sx, 1.42 * k, .22 * k, false);
    part(g, .26 * k, .12 * k, .2 * k, 0xfff0b8, sx, 1.32 * k, .48 * k, false, glow(0xfff0b8));
  }
  for (const x of [-1.9 * k, 1.9 * k]) part(g, .18 * k, ph, .18 * k, 0x525666, x, -1.2 * k - ph / 2, 0);
  g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; g.userData.dyn = true; grp.add(g);
  const parts = partsOfGroup(g, HULL);   // sus cajas, para partirlo en placas al romperlo
  // póster gráfico en ambas caras (añadido tras leer parts para que al romperse vuelen las placas vóxel limpias)
  const sm = SIGN_MATS[ci % SIGN_MATS.length], geo = new THREE.PlaneGeometry(4.46 * k, 2.26 * k);
  for (const sd of [1, -1]) { const pl = new THREE.Mesh(geo, sm); pl.position.z = sd * (.14 * k); if (sd < 0) pl.rotation.y = Math.PI; g.add(pl); }
  return { ...p, sc: k, ci, g, cols: [c1, c2], broken: false, t: 0, parts };
}
// ================= LOCURAS 2 (src/locuras2.js): puente levadizo, ballena, dirigible, monorraíl, torre giratoria y barrio pinball =================
seedAt('g:loc'); const LOC = makeLocuras2({ scene, world: cityWorld, part, mat, glow, HULL, BOX, RAIL, railPath, rails, boxes, surfs, kicker, drawPoly, anchors: CITY.anchors, addCombo, showTrick, pop,
  sfx: (...a) => AU.sfx(...a), spawn, V, SOUTH_LIMIT, grad, ringPath, pathAt, rnd, S: () => S, waterMat: CALM_SEA, carPos: () => car.position });
CITYFX = createCityFx({ world: cityWorld, fx: CITY.fx, skyBeacons, stadiumMasts: CWALL.stadiumMasts, LOC, BOX, mat, HULL, spawn, V, rnd, addCombo, showTrick, sfx: (...a) => AU.sfx(...a), fmt, waterMat: CALM_SEA });
// detalle fino de fachadas, vecinos y ventanas que se encienden una a una: módulo aparte (src/city-detail.js)
const CITY_BOXES = [...boxes], CITY_RAILS = [...rails], CITY_SURFS = [...surfs];   // copia: al entrar en un circuito, las listas cambian
Promise.all([import('./city-detail.js'), WORLD_READY]).then(([m]) => {
  CDET = m.createCityDetail({ world: cityWorld, M: CITY.M, grad, fx: CITY.fx, boxes: CITY_BOXES, rails: CITY_RAILS, railNear, surfs: CITY_SURFS });
  RND.setWin(CITY.win, m.windowsByDusk(CITY.win));
}).catch(e => console.warn('detalle de la ciudad:', e));
if (LIGHT_C) CITYFX.setNight(clamp(Math.max(LIGHT_C.night || 0, LIGHT_C.lamp || 0, (LIGHT_C.head?.[1] || 0) / 2), 0, 1), LIGHT_C.night != null ? clamp(LIGHT_C.night, 0, 1) : (LIGHT_C.win ? 1 : 0));
setTimeout(() => { for (const c of WORLD_CIRCUITS) c.deco?.().catch(() => {}); }, 4000);   // los decorados de los circuitos se bajan ya, sin prisa (así están al entrar)
Promise.all([import('./drones.js'), WORLD_READY]).then(([m]) => {   // espectáculo de drones sobre Hongyadong: se carga aparte y monta los coches cuando le tocan
  DRONES = m.createDrones({ world: cityWorld, classes: Object.keys(CLASES), fmt, mine: () => CAR.cfg, cfgOf: cl => CLSCAR[cl] || { clase: cl, ...CLASES[cl].base }, mkCar: cfg => makeCar(part, { cfg, persist: false }) });
  if (LIGHT_C) DRONES.setNight(LIGHT_C.night != null ? clamp(LIGHT_C.night, 0, 1) : (LIGHT_C.win ? 1 : 0));
});
const inWater = (x, z) => MODES.active().waterAt(x, z);   // mar y canal del puerto · agua de los circuitos
function extrasReset() { if (!EX) return; for (const s of [...EX.signs, ...AIR.signs]) if (s.broken) { s.broken = false; s.g.visible = true; } }
seedAt('g:ex'); EX = (() => {
  const busy = (x, z, r) => boxes.some(b => Math.abs(b.x - x) < b.hw + r && Math.abs(b.z - z) < b.hd + r)
    || surfs.some(s => Math.hypot(s.x - x, s.z - z) < r + 10) || rails.some(q => { const n = railNear(q, x, z); return n && n.d < r; }) || onRoad(x, z);
  const spread = (cands, n, seed = []) => {   // muestreo del punto más lejano: reparte por toda la ciudad
    const out = [...seed]; cands = cands.slice();
    while (out.length < n && cands.length) {
      let bi = 0, bd = -1;
      cands.forEach((c, i) => { const d = out.length ? Math.min(...out.map(o => Math.hypot(o.x - c.x, o.z - c.z))) : 1e9; if (d > bd) { bd = d; bi = i; } });
      out.push(cands.splice(bi, 1)[0]);
    }
    return out;
  };
  // ---- rampas hidráulicas: planas en la calle; se levantan cuando te acercas ----
  const cand = [];
  for (const c of [-120, -40, 40, 120]) for (let t = -168; t <= 168; t += 12) {
    if (Math.abs(Math.abs(t) - 40) < 18) continue;
    const dir = (t / 12 | 0) % 2 ? 1 : -1;
    if (!busy(c, t, 7)) cand.push({ x: c, z: t, yaw: dir > 0 ? 0 : Math.PI });
    if (!busy(t, c, 7)) cand.push({ x: t, z: c, yaw: dir > 0 ? Math.PI / 2 : -Math.PI / 2 });
  }
  const L = 8, H = 2.8;
  const pops = (FIX.pops?.map(([x, z, yaw]) => ({ x, z, yaw })) || spread(cand, 6)).map(p => {   // sitios congelados en src/fixed.js
    const sx = Math.sin(p.yaw), cz = Math.cos(p.yaw);
    kicker(p.x - sx * L / 2, p.z - cz * L / 2, p.yaw, 6, L, H);
    const s = surfs.at(-1), g = world.children.at(-1); s.pop = true; g.userData.dyn = true;
    // franjas de aviso amarillas y negras en el suelo, alrededor de la plataforma
    for (let i = -2; i <= 2; i++) part(world, 1, .04, .5, i % 2 ? INK : RAIL, p.x + Math.cos(p.yaw) * i * 1.2 - sx * (L / 2 + .6), .02, p.z - Math.sin(p.yaw) * i * 1.2 - cz * (L / 2 + .6), false);
    const o = { ...p, s, g, k: .05, up: false }; s.H = H * o.k; g.scale.y = o.k; return o;
  });
  // ---- carteles en el aire, al final de los saltos (rampas con hueco delante) ----
  const SC = [[0xd83a4a, 0xf4f4e8], [0x3a8ae8, 0xf2c230], [0x5ad06a, 0x0f0f1b], [0xe86a8a, 0xf4f4e8], [0xf2c230, 0x0f0f1b]];
  const sc = [];
  for (const s of surfs) {
    if (s.k !== 'k') continue; const top = s.b + (s.pop ? H : s.H); if (top - s.b < 1.8) continue;
    const ex = s.x + s.s * s.L, ez = s.z + s.c * s.L; if (groundH(ex + s.s * 2.5, ez + s.c * 2.5) > top - 1) continue;   // rampa que sube a otro nivel, no salto
    const d = 7 + (top - s.b) * .3, x = ex + s.s * d, z = ez + s.c * d, y = top + 1.3;   // donde pasa el coche a velocidad normal
    if (groundH(x, z) > y - 3.2 || boxes.some(b => b.h > y - 3 && Math.abs(b.x - x) < b.hw + 4 && Math.abs(b.z - z) < b.hd + 4)) continue;
    sc.push({ x, z, y, yaw: s.yaw });
  }
  // carteles gigantes que pide una pieza (sitio fijo); los normales no se ponen cerca
  const big = CITY.anchors.filter(a => a.type === 'bigsign').map(a => ({ x: a.x, z: a.z, y: a.y, yaw: a.yaw, sc: 2.6, col: a.col }));
  const magA = CITY.anchors.find(a => a.type === 'crane'), clear = c => !big.some(b => Math.hypot(b.x - c.x, b.z - c.z) < 20) && !(magA && Math.hypot(magA.gx - c.x, magA.gz - c.z) < 16);   // ni junto al gigante ni bajo el imán
  const free = FIX.signs?.map(([x, y, z, yaw, ci]) => followRamp({ x, y, z, yaw, ci })) || spread(sc.filter(clear), 22).map((p, i) => ({ ...p, ci: (i + big.length) % SC.length }));   // congelados en src/fixed.js
  const signs = [...big, ...free].map((p, i) => makeSign(p, i, world));
  // ---- letras: D R I F T F L I P sobre barras repartidas por la ciudad (la primera, en la barra infinita) ----
  const WORD = 'DRIFTFLIP';
  const word = (w, key, css, prize) => { let got = new Set(); try { got = new Set(JSON.parse(localStorage.getItem(key)) || []); } catch (e) {} return { w, key, css, prize, got }; };
  const W = word(WORD, 'driftflip.letras', '#ff1f3d', 10000), WA = word('AEROPUERTO', 'driftflip.letras.aeropuerto', '#18b8e8', 15000);   // la del norte se coloca al montar el aeropuerto (airLetters)
  const rc = rails.filter(r => !r.own && !r.moving && !r.boss && r.len > 6).map(r => { const m = railAt(r, r.len / 2); return { x: m.x, z: m.z, h: m.h }; });
  const sk = railAt(RING, RING.len * .37), spots = FIX.letters?.map(([x, z, h]) => ({ x, z, h })) || spread(rc, WORD.length, [{ x: sk.x, z: sk.z, h: sk.h }]);   // congeladas en src/fixed.js
  // una I va en el aire, en el vuelo de la catapulta de la grúa imán (la del polígono, si cayó allí; si no, la segunda)
  const catI = CRANE ? ([2, 7].find(i => districtOf(spots[i].x, spots[i].z) === 'poligono') ?? 7) : -1;
  const letters = spots.map((p, i) => {
    return { ...p, i, W, ch: WORD[i], col: 0xff2f55, a: W.got.has(i) ? 0 : 1, y: p.h + 1.9, cat: i === catI, up: i === catI ? 0 : undefined, key: -1 };
  });
  // aviso para quien edita el mapa: carteles congelados sin su rampa debajo y letras sin su barra (pasa si se cambia una pieza)
  for (const s of free) if (!sc.some(c => Math.hypot(c.x - s.x, c.z - s.z) < 3)) console.warn('Drift Flip: cartel congelado sin su rampa en', s.x.toFixed(1), s.z.toFixed(1), '(src/fixed.js)');
  letters.forEach(L => { if (!L.cat && L.i && !rails.some(r => { const n = railNear(r, L.x, L.z); return n && n.d < 1.5 && Math.abs(n.h - L.h) < 1.5; })) console.warn('Drift Flip: letra', WORD[L.i], 'congelada sin su barra en', L.x.toFixed(1), L.z.toFixed(1), '(src/fixed.js)'); });
  const word_ = createWordFx($('wfx'), { sfx: (...a) => AU.sfx(...a), fmt });   // la palabra solo sale unos segundos, al coger una letra (entera, en TROFEOS)
  return { pops, signs, letters, word: word_, W, WA };
})();
await stage(.65, RAND);
// ================= EL NORTE: el nudo (src/city-link.js) y el aeropuerto (src/airport.js), que se cargan aparte y se montan con la ciudad ya terminada =================
// Va en airGroup, dentro del mundo de la ciudad: se ve, se oculta y se graba con ella. Se construye con las listas vacías y al final se suman a las de la ciudad.
const airGroup = new THREE.Group(); airGroup.userData.dyn = airGroup.userData.still = true; cityWorld.add(airGroup);
// carteles del aeropuerto: al final de cada salto (rampa con hueco delante), sin amontonarse; más los gigantes que piden las piezas
function airSigns(A) {
  const cand = [];
  for (const s of surfs) {
    if (s.k !== 'k' || s.dyn) continue; const top = s.b + s.H; if (top - s.b < 1.8) continue;
    const ex = s.x + s.s * s.L, ez = s.z + s.c * s.L; if (groundH(ex + s.s * 2.5, ez + s.c * 2.5, top) > top - 1) continue;
    const d = 7 + (top - s.b) * .3, x = ex + s.s * d, z = ez + s.c * d, y = top + 1.3;
    if (groundH(x, z, y) > y - 3.2 || boxes.some(b => b.h > y - 3 && !(b.y0 > y + 2) && Math.abs(b.x - x) < b.hw + 4 && Math.abs(b.z - z) < b.hd + 4)) continue;
    cand.push({ x, z, y, yaw: s.yaw });
  }
  const big = A.anchors.filter(a => a.type === 'bigsign').map(a => ({ x: a.x, z: a.z, y: a.y, yaw: a.yaw, sc: 2.6, col: a.col })), free = [];
  for (const c of cand) if (!big.some(b => Math.hypot(b.x - c.x, b.z - c.z) < 20) && !free.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 34)) free.push({ ...c, ci: (free.length + big.length) % SIGN_SC.length });
  return [...big, ...free].map((p, i) => makeSign(p, i, airGroup));
}
{
  AIR.mod = await AIR_MOD; Object.assign(ZCOL, AIR.mod.AIR_COL); Object.assign(ZNAME, AIR.mod.AIR_NAME);
  const { buildAirport, makeJumbo, makeLinkTrain, AIR_ZONES, LINK_ZONES, AIR_CIRCUITS_W, AIR_ZC, LINK_CIRCUIT } = AIR.mod;
  const city = swapSets({ b: [], s: [], r: [] }, false), nCone = cones.length; world = airGroup;
  const A = AIR.A = buildAirport({ world: airGroup, boxes, surfs, rails, grad, railPath, arcPts, seedAt });
  for (const b of boxes) if (b.z > LINK_Z0) b.st = 1;
  for (const [x, z] of A.cones) cone(x, z);
  fixRails(rails, railGeo, AIR_RAILS);
  buildRails();
  AIR.signs = airSigns(A);
  seedAt('a:jumbo'); AIR.J = makeJumbo({ world: airGroup, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL, addCombo, showTrick, pop, sfx: (...a) => AU.sfx(...a), spawn, V, zc: AIR_ZC, S: () => S });
  AIR.T = makeLinkTrain({ world: airGroup, part, glow, BOX, bake, HULL, boxes, deckCars: VISTAS.deckCars, sfx: (...a) => AU.sfx(...a), S: () => S });
  AIR.Q = AIR.mod.makeSquadron({ world: airGroup, part, glow, BOX, bake, railPath, rails, addCombo, showTrick, sfx: (...a) => AU.sfx(...a), spawn, V, grab: grabRail, railAt, kickFx: () => { turboKick(1, 'rail'); AU.sfx('railBoost'); }, S: () => S });
  AIR.V = AIR.mod.makeTerminalLife({ world: airGroup, part, glow, BOX, bake, boxes, rails, railAt, mat, S: () => S });
  AIR.C = AIR.mod.makeConvoys({ world: airGroup, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL, sfx: (...a) => AU.sfx(...a), anchors: A.anchors, S: () => S });
  AIR.Y = AIR.mod.makeYardLife({ world: airGroup, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL, sfx: (...a) => AU.sfx(...a), S: () => S });
  AIR.B = AIR.mod.makeBarrioLife({ world: airGroup, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL, sfx: (...a) => AU.sfx(...a), S: () => S });
  AIR.H = AIR.mod.makeStories({ world: airGroup, part, glow, BOX, bake, railPath, rails, drawPoly, mat, RAIL, HULL, addCombo, showTrick, sfx: (...a) => AU.sfx(...a), S: () => S });
  AIR.E = AIR.mod.makeEdges({ world: airGroup, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL });
  AIR.X = AIR.mod.makeEvents({ world: airGroup, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL, addCombo, showTrick, pop, sfx: (...a) => AU.sfx(...a), spawn, V, jumbo: AIR.J, squad: AIR.Q, train: AIR.T, S: () => S });
  AIR.O = AIR.mod.makeAround({ world: airGroup, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL, S: () => S });
  if (LIGHT_C) AIR.O.setNight(LIGHT_C.night ?? (LIGHT_C.win ? 1 : 0));
  const zones = ['nudo', ...AIR_ZONES, ...LINK_ZONES], r0 = city.r.length;
  for (const p of A.pieces) { p.r0 += r0; p.r1 += r0; }   // sus barras van detrás de las de la ciudad
  NAV.pieces.push(...A.pieces); NAV.zones.push(...zones); linkPieces(NAV.pieces, { ...CIRCUITS, ...AIR_CIRCUITS_W, nudo: LINK_CIRCUIT, spurs: { cells: [...CIRCUITS.spurs.cells, ...AIR.mod.AIR_SPURS_W.cells], to: [...CIRCUITS.spurs.to, ...AIR.mod.AIR_SPURS_W.to] } });
  NAV.first = firstOf(NAV.pieces, NAV.zones); useNav(NAV);
  const before = new Set(airGroup.children); buildPorticos(zones, ZFIRST, airGroup); const gates = airGroup.children.filter(o => !before.has(o));
  for (const g of [...cones.slice(nCone).map(c => c.g), ...AIR.signs.map(s => s.g)]) bake(g, { geo: BOX });
  bake(airGroup, { geo: BOX, chunk: 160 }); rebake(airGroup);
  joinBrk(CITY.brk, A.brk);
  // carteles, pórticos y conos son grupos sueltos (muchas llamadas de dibujo): van por zonas de 160 m que se ocultan de lejos (AIR.cull)
  const lots = new Map();
  const lot = (o, far) => {
    const cx = Math.round(o.position.x / 160) * 160, cz = Math.round(o.position.z / 160) * 160, k = [cx, cz, far, o.parent.id].join();
    let L = lots.get(k); if (!L) { L = new THREE.Group(); L.userData.dyn = true; o.parent.add(L); lots.set(k, L); L.userData.at = [cx, cz, far]; }
    L.add(o);
  };
  for (const c of cones) if (c.g.parent === airGroup || c.g.parent === cityWorld) lot(c.g, 220);
  for (const o of [...EX.signs.map(s => s.g), ...AIR.signs.map(s => s.g), ...gates]) if (o?.parent === airGroup || o?.parent === cityWorld) lot(o, 420);
  // lo pequeño y suelto (coches, faroles, adornos con movimiento) deja de dibujarse cuando ocuparía 2 o 3 píxeles: desde el aeropuerto, la ciudad queda a casi 1 km.
  // Se apaga con la capa de la malla y no con visible, que lo usa cada cosa para lo suyo
  // El contorno de tinta (4,5 cm, material por detrás) se apaga antes: a 130 m no llega ni a un cuarto de píxel
  // La lista se hace con el juego ya arrancado: antes, casi todo lo que hay en ella desaparece al fusionarse
  let SMALL = null; const small = L => { for (const w of [cityWorld, airGroup]) w.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.car || o.geometry.userData.sizes) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const s = o.geometry.boundingSphere, r = s.radius + s.center.length(), ink = o.material.side === THREE.BackSide && !o.material.map;
    if (ink) L.push([o, s.center, 130 + s.radius]); else if (o.parent !== w && r < 9) L.push([o, s.center, Math.max(420, r * 190)]);
  }); return L; };
  let cullK = 0;
  const cullSmall = () => { const p = camera.position, n = SMALL.length; for (let k = Math.ceil(n / 12); k--;) { const [o, c, far] = SMALL[cullK = (cullK + 1) % n]; o.layers.mask = _V1.copy(c).applyMatrix4(o.matrixWorld).distanceToSquared(p) < far * far ? 1 : 0; } };
  const _V1 = new THREE.Vector3(), cullMoving = cullCopies(airGroup);
  AIR.cull = () => { if (_booted) { SMALL ||= small([]); cullSmall(); } const p = camera.position; cullMoving(p); for (const L of lots.values()) { const [x, z, far] = L.userData.at; L.visible = Math.hypot(p.x - x, p.z - z) < far; } };
  skinAll(airGroup);   // la misma textura que la ciudad (src/floor.js)
  const north = swapSets(city, false); world = cityWorld;
  boxes.push(...north.b); surfs.push(...north.s); rails.push(...north.r);
  airGroup.updateMatrixWorld(true); for (const o of airGroup.children) if (!o.userData.dyn) o.traverse(q => { if (!q.userData.dyn) q.matrixAutoUpdate = false; });
}
// ---- letras de AEROPUERTO, de la más fácil a la más difícil: cada una va sobre una barra señalada, y muchas se mueven con ella ----
{
  const by = l => rails.find(r => r.label === l), WA = EX.WA, RS = [[rails.find(r => r.bag), .25], [by('¡AVIÓN RODANDO!'), .5], [by('¡TREN DEL AEROPUERTO!'), .6], [by('¡CORREO AÉREO!'), .6], [AIR.H.ring, null], [by('¡AVIÓN COLGADO!'), .5], [by('¡LOMO DEL AVIÓN!'), .55], [by('¡LANZAMIENTO!'), .5], [by('¡TIROLINA A LA TERMINAL!'), .45], [rails.find(r => r.sqd === 0), .6]];
  RS.forEach(([r, f], i) => {
    if (!r) { console.warn('Drift Flip: letra', WA.w[i], 'de AEROPUERTO sin su barra'); return; }
    const at = f == null ? railNear(r, 200, 837).s : r.len * f, L = { i, W: WA, ch: WA.w[i], col: 0x2fd8ff, a: WA.got.has(i) ? 0 : 1, rail: r, at, x: 0, y: 0, z: 0, key: -1 };
    EX.letters.push(L); letterPos(L);
  });
  EX.holo = makeHoloLetters(cityWorld, EX.letters, FONTS);
}
// mapa terminado: rejillas de colisión y fusión del decorado estático en mallas por zona (de ~3.300 mallas a unas decenas)
reindex();
bake(cityWorld, { geo: BOX, chunk: 160 }); rebake(cityWorld);
// lo que se mueve de una pieza (conos, carteles, rampas hidráulicas, jefe y sus patas, grúa) también se fusiona, pero dentro de su grupo
Math.random = RAND;   // mundo terminado: a partir de aquí (chispas, sonidos, tráfico...) vuelve el azar normal
for (const g of [...cones.map(c => c.g), ...EX.signs.map(s => s.g), ...EX.pops.map(p => p.g), ...(CRANE ? [CRANE.head] : [])]) bake(g, { geo: BOX });
// y lo que son muchas piezas móviles, en unas pocas mallas con sus grupos como huesos (rig.js): el bicho, los coches aparcados (una por aparcamiento),
// todo el tráfico y los postes de los carteles (el panel, con su textura, va aparte)
rig([BOSS.g], { margin: 6 });
for (const cls of new Set(PARKED.map(P => P.cls))) for (const m of rig(PARKED.filter(P => P.cls === cls).map(P => P.g), { parent: cityWorld, margin: 40, rigid: true })) m.userData.car = true;
TRAFFIC.fuse(cityWorld);
for (const s of EX.signs) for (const o of s.g.children) if (o.material.map) o.userData.noRig = true;
rig(EX.signs.map(s => s.g), { parent: cityWorld, margin: Infinity, rigid: true });
setShore(WATER.material, shoreTex([-304, -480, 304, -282], null, boxes.filter(b => b.z - b.hd < -283 && (b.y0 || 0) < 2 && !b.dyn)));   // espuma alrededor de cascos y muelles
const SEALIFE = seaLife({ parent: cityWorld, toon: CITY.M.toon, part });
const GLASS = REAL_GLASS ? createGlassEnv({ gl, scene, sky, sun, keep: [cityWorld, ground, WATER], stand: STAND }) : null;   // lo que reflejan los rascacielos
skinAll(cityWorld, [airGroup, car]);   // textura de la ciudad en lo que no son coches (src/floor.js)
splitMats(cityWorld);   // cada tipo de malla con su material: así Three.js no cambia de sombreador a mitad de fotograma (src/still.js)
// lo quieto no recalcula su matriz en cada fotograma
cityWorld.updateMatrixWorld(true); for (const o of cityWorld.children) if (!o.userData.dyn) o.traverse(q => { if (!q.userData.dyn) q.matrixAutoUpdate = false; });

const guideTo = (k, aim, p) => { if (!k) { if (N.guide?.riv) N.guide = null; } else if (N.guide?.riv === k && N.guide.p === p) N.guide.to.entry = aim; else N.guide = { riv: k, p, to: { ...p, entry: aim }, off: 0, t: 0, dead: false }; };   // flecha por el recorrido de un duelo o del reto; k: de quién es · p: la pieza que toca (el minimapa la marca)
const COURSEFX = createCourseFx({ portrait: () => camera.aspect < 1, group: cityWorld, cell: CELL, pieces: () => PIECES, surfs, rails, boxes, railAt, drawEmblem: (...a) => RIV.drawEmblem(...a) });
if (!/[?&]autotest/.test(location.search)) DFILM = createDuelFilm({ scene, camera, sky, S: () => S, pressed, touch: IS_TOUCH, sfx: (...a) => AU.sfx(...a), duck: (k, d) => AU.duckMusic(k, d), emblem: id => RIV.emblemSvg(id), holo: dt => COURSEFX.grow(dt),
  near: v => { camera.near = RND.post.uniforms.uNear.value = v; },
  grid: o => { const g = o.grid?.(); if (g) { placeAt(g); o.h = g.yaw; } const h = o.h; S.yaw = camYaw.v = h; S.vx = S.vz = S.w = S.trauma = S.camOcc = 0; MSLOW.t = 0; camPos.set(S.x - Math.sin(h) * 7, S.y + 3.2, S.z - Math.cos(h) * 7); camLook.set(S.x + Math.sin(h) * 3, S.y + 1.1, S.z + Math.cos(h) * 3); syncPrevPose(); },   // los dos en la salida, mirando al recorrido, y él un poco por detrás (line, en src/rivals.js)
  go: h => { S.vx = Math.sin(h) * 15; S.vz = Math.cos(h) * 15; } });
const filmKit = { film: o => { if (DFILM) return DFILM.start(o); const g = o.grid?.(); if (g) placeAt(g); }, unfilm: () => DFILM?.stop(), name: z => ZNAME[z] };
RIV = createRivals({ ...filmKit, hush: () => BARRIOS.title || EX.word.on, solo: () => EX.word.on, fx: COURSEFX, group: cityWorld, makeCar, part, pieces: () => PIECES, boxes, rails, groundH, gravity: G, railAt, ring: RING, spawn, V, angDiff, sfx: (...a) => AU.sfx(...a), pop, traffic: TRAFFIC, healRails: () => { railRestoreAll(); casasUp(); }, casa: casaRival, meter: METER, stats: STATS,
  slow: (x, y, z, soft) => { if (soft) MSLOW.t = Math.max(MSLOW.t, .35); else bigHit(x, y, z, 1); }, score: n => { score += n; }, color: z => ZCOL[z] || '#fff', inside: (x, z) => pieceAt(x, z)?.zone,
  el: { hud: $('duel'), card: $('riv') }, changed: () => {},
  guide: guideTo });
RETO = createReto({ ...filmKit, fx: COURSEFX, color: z => ZCOL[z], group: cityWorld, makeCar, part, riv: RIV, spawn, V, angDiff, placeAt, sfx: (...a) => AU.sfx(...a), pop, healRails: () => { MEGA?.restoreAll(); railRestoreAll(); casasUp(); }, score: n => { score += n; }, meter: METER, stats: STATS, guide: guideTo, groundH, cfg: () => CAR.cfg, tilt: () => tilt.rotation, name: z => ZNAME[z], btn: $('rtb'), ready: retoReady });
$('rtb').addEventListener('pointerdown', e => { e.preventDefault(); RETO.again(S); });
// quién puede hablar ahora mismo (src/car-talk.js): solo los jefes de zona, los que ya has vencido y el de tu duelo
const TALK = createCarTalk({ group: scene, S: () => S, cars: () => {
  if (RACE.on) return [];
  if (RIV.duel || RETO.on || RIV.ring) return RIV.duel ? [{ ref: RIV.duel.r, o: RIV.duel.r.C.car, h: 2 }] : [];
  return RIV.list.filter(r => r.on && r.C && RIV.beaten(r.z)).map(r => ({ ref: r, o: r.C.car, h: 2.2, name: r.def.name, color: ZCOL[r.z] || '#fff', line: r.def.say[3] }));
} });
// barrios por descubrir (src/barrios.js): el MAPA enseña solo los que ya has pisado
const BARRIOS = createBarrios({ zones: () => ZONES, own: ownOf, cells: z => PIECES.filter(p => p.zone === z).map(p => p.cell), known: z => ZREC[z] != null || RIV.beaten(z), color: z => ZCOL[z] || '#fff', name: z => ZNAME[z], boss: z => RIV.def(z), snap: cfg => snapCar(cfg, { clear: true }), cell: CELL, group: cityWorld, post, el: $('bnew'), sfx: (...a) => AU.sfx(...a) });
gl.compile(BARRIOS.mesh, camera, scene);   // que no se compile al entrar en el primer barrio, con el coche en marcha
// el parque está cerrado hasta que corres contra CHISPA. Quien ya conoce otro barrio lo tiene abierto
const parkShut = () => mine() && (!RIV.won.n || !!RIV.won.pend) && !ZONES.some(z => z !== 'parque' && BARRIOS.has(z)); let shutT = 0;
function parkFence(dt) {
  const r = RIV.where('parque'); if (!r) return; const v = COURSEFX.fence(dt, parkShut(), S, { zone: 'parque', P: r.T.P, color: ZCOL.parque }); shutT -= dt; if (v < 4) return;
  S.trauma = Math.min(1, S.trauma + v / 25); AU.sfx('holoZap', S.x, S.y + 1, S.z); if (S.drifting) endDrift(false); if (shutT <= 0 && !RIV.duel && !BARRIOS.title) { shutT = 2; pop('ANTES, CORRE CONTRA CHISPA', ZCOL.parque); }
}
const barrioNow = () => { const z = barrioAt(); return z && z !== 'parque' && parkShut() ? null : z; };   // la calle de alrededor es del parque mientras está cerrado
const barrioAt = () => mine() && !RACE.on && !MODES.over && (!INI || INI.over) && !DFILM?.on && !RIV.duel && !RIV.ring && !RETO.on && !EX.word.on ? pieceAt(S.x, S.z)?.zone || ownOf(Math.round(S.x / CELL), Math.round(S.z / CELL)) : null;
const MODES = createModes({ CITY, AIR, RACE, WORLD, SOUTH_LIMIT, districtOf, areaOf, TRAFFIC, loco, LOC, BOSS, CRANE, BENDS, EX, smooth, railNear, RING, clamp, drawMini, drawRaceMini, RIV: () => RIV, RETO: () => RETO });
MEGA = createMega({ scene, BOX, grad, HULL, boxes, GB, D: DEB, getStat: z => MODES.active().stat?.(z),
  onBrk: R => { const md = MODES.active(), BK = md.hasBreakables && md.brk; if (!BK) return; for (const o of bkGrid(BK).range(R[0] - 1, R[2] - 1, R[3] + 1, R[5] + 1, [])) if (!o.broken && o.h > R[1] && o.x + o.r > R[0] && o.x - o.r < R[3] && o.z + o.r > R[2] && o.z - o.r < R[5]) brkSmash(BK, o); } });

function letterPos(L) { const q = railAt(L.rail, L.at); L.off = !!L.rail.off || q.h > 300; L.x = q.x; L.y = q.h + 1.9; L.z = q.z; }   // sobre su barra, vaya donde vaya
function lettersFx(dt) {   // en cada fotograma (también en la repetición): posición, flotar y deshacerse al cogerla
  const k = 1 - Math.exp(-dt * 16);
  for (const L of EX.letters) {
    if (L.a <= 0) continue; if (!L.W.got.has(L.i)) { if (L.rail) letterPos(L); continue; }
    L.a = Math.max(0, L.a - dt / LET_T); if (L.a < .3 || running === false) continue;   // cogida: se viene con el coche, por encima, hasta que se va en un hilo de luz
    L.x += (car.position.x + S.vx * .06 - L.x) * k; L.y += (car.position.y + 2.6 - L.y) * k; L.z += (car.position.z + S.vz * .06 - L.z) * k;
  }
  EX.holo.update(simT);
}
function extrasStep(dt, spd) {
  const md = MODES.active();
  if (md.isRace) return;
  // rampas hidráulicas
  if (md.hasPops) for (const p of EX.pops) {
    const d = Math.hypot(S.x - p.x, S.z - p.z), up = d < 48;
    const k = clamp(p.k + (up ? 2.2 : -1.2) * dt, .05, 1);
    if (up && !p.up && k > .1) { AU.sfx('magGrab', p.x, 1, p.z); p.up = true; } else if (!up && k < .1) p.up = false;
    if (k !== p.k) { p.k = k; p.s.H = 2.8 * k; p.g.scale.y = k; }
  }
  // carteles: se rompen al atravesarlos y suman al combo
  for (const s of md.signs) {
    if (s.broken) { if (simT - s.t > 30 && Math.hypot(S.x - s.x, S.z - s.z) > 80) { s.broken = false; s.g.visible = true; FXL.push([simT, 'C', s]); } continue; }
    const dx = S.x - s.x, dz = S.z - s.z, a = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), l = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw);
    if (Math.abs(a) > 1.6 || Math.abs(l) > 3.2 * s.sc || Math.abs(S.y + .7 - s.y) > 2.2 * s.sc || spd < 4) continue;
    s.broken = true; s.t = simT; s.g.visible = false; FXL.push([simT, 'c', s]);
    const p = addCombo('CARTEL', s.sc > 1 ? 600 : 250); showTrick(s.sc > 1 ? '¡CARTELAZO!' : '¡CARTEL ROTO!', p); S.trauma = Math.min(1, S.trauma + .3 * s.sc); hitstop = Math.max(hitstop, .05 * s.sc);
    AU.sfx('smash', 'crate', s.x, s.y, s.z, 1.6 * s.sc);
    DEB.frac(s.parts, { x: S.x, z: S.z, vx: S.vx, vz: S.vz, gy: s.y - 1.2 * s.sc - 3 }, { size: 2 * s.sc, H: 4 * s.sc, k: 1.1 });   // el cartel se parte en placas grandes y los postes en tramos
    for (let i = 0; i < 8; i++) spawn(s.cols[i % 2], V(s.x + rnd(-2, 2) * s.sc, s.y + rnd(-1, 1) * s.sc, s.z), V(S.vx * rnd(.3, .7) + rnd(-4, 4), rnd(2, 6), S.vz * rnd(.3, .7) + rnd(-4, 4)), rnd(.6, 1), rnd(.12, .25), { g: 26 });
  }
  // letras
  if (md.hasLetters) for (const L of EX.letters) {
    if (L.W.got.has(L.i)) continue;
    if (L.cat && !S.mag && !S.cat && L.key !== CRANE.n) { L.key = CRANE.n; const q = catSpot(CRANE.cat[CRANE.n % CRANE.cat.length]); L.x = q.x; L.y = q.y; L.z = q.z; }   // sigue al próximo destino de la grúa
    if (L.rail) letterPos(L);
    if (L.off || Math.hypot(S.x - L.x, S.y + .6 - L.y - (L.cat ? 0 : .5), S.z - L.z) > 3.6) continue;   // la letra es grande: rozarla vale
    const Q = L.W, at = V(L.x, L.y, L.z); Q.got.add(L.i); BARRIOS.hide(); if (mine()) METER.track('letter_found', { palabra: Q.w, lleva: Q.got.size, total: Q.w.length }); try { localStorage.setItem(Q.key, JSON.stringify([...Q.got])); } catch (e) {}
    if (mine()) EX.word.show({ w: Q.w, got: Q.got, i: L.i, css: Q.css, prize: Q.prize, fly: LET_T * LET_FLY, at: () => { const p = V(L.x, L.y + 2.2, L.z).project(camera), ok = p.z < 1; return { x: ok ? clamp((p.x + 1) / 2, .05, .95) * innerWidth : innerWidth / 2, y: ok ? clamp((1 - p.y) / 2, .08, .9) * innerHeight : innerHeight / 2 }; } });
    for (let i = 0; i < 30; i++) spawn(i % 3 ? L.col : 0xffffff, at, V(S.vx * .5 + rnd(-6, 6), rnd(2, 8), S.vz * .5 + rnd(-6, 6)), rnd(.6, 1.1), rnd(.18, .38), { g: 12, basic: true });
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; spawn(i % 4 ? L.col : 0xffffff, at, V(S.vx * .7 + Math.cos(a) * 13, rnd(-.5, 1), S.vz * .7 + Math.sin(a) * 13), rnd(.35, .6), rnd(.14, .26), { basic: true, drag: 2 }); }   // anillo que se abre
    S.trauma = Math.min(1, S.trauma + .22);
    if (Q.got.size === Q.w.length) { score += Q.prize; AU.sfx('sky'); } else score += 500;
    AU.sfx('letra');
  }
}

// ---------- modo foto (F) y modo volar (N) (src/photo.js) ----------
// ---- estudio del modo foto: esconde el mundo; fondo liso, suelo que se difumina y reflejo del coche (copia invertida) ----
const STUDIO = new THREE.Group(); STUDIO.visible = false; scene.add(STUDIO);
const STD_COL = [[0xeceef4, 0xd4d6e0], [0x14141c, 0x0a0a10], [0xd83a4a, 0xa82434], [0x3a64c8, 0x2a4898], [0x8ee0c4, 0x62b89c]];
const stdFloor = new THREE.Mesh(new THREE.CircleGeometry(14, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .78, depthWrite: false, fog: false }));
STUDIO.add(stdFloor);
let stdMirror = null, stdSave = null;
function studio(i) {
  if (i < 0) {   // fuera: todo como estaba
    if (!stdSave) return;
    for (const [o, v] of stdSave.vis) o.visible = v;
    scene.background = stdSave.bg; RND.setStudio(false);   // y vuelve la luz (y la niebla) que había
    if (stdMirror) { stdMirror.removeFromParent(); stdMirror = null; }
    STUDIO.visible = false; stdSave = null; rim.position.copy(RIM0); return;
  }
  if (!stdSave) {
    stdSave = { vis: [], bg: scene.background };
    for (const o of scene.children) if (o !== car && o !== shadow && o !== STUDIO && !o.isLight && !(o.parent?.isLight)) { stdSave.vis.push([o, o.visible]); o.visible = false; }
    RND.setStudio(true);   // focos de estudio (src/render.js), antes de copiar el coche para el reflejo
    const gy = groundH(car.position.x, car.position.z, car.position.y + .6);
    STUDIO.position.set(car.position.x, gy + .02, car.position.z); STUDIO.visible = true;
    stdCopy();
  }
  const [bg, fl] = STD_COL[i % STD_COL.length]; scene.background = new THREE.Color(bg); stdFloor.material.color.setHex(fl);
}
function stdCopy() {   // el reflejo es una copia quieta: se rehace si cambian las luces
    const y = STUDIO.position.y; stdMirror?.removeFromParent(); FXC.pop = POP_ON ? 1 : 0; CAR.setPop(FXC.pop);
    stdMirror = car.clone(true); stdMirror.matrixAutoUpdate = false; car.updateMatrixWorld(true);
    stdMirror.matrix.makeScale(1, -1, 1).setPosition(0, 2 * y, 0).multiply(car.matrixWorld);   // reflejo respecto al suelo del estudio
    stdMirror.traverse(o => { if (o.isSprite) o.visible = false; }); stdMirror.children.forEach(c => c.material === beam.material && (c.visible = false));
    scene.add(stdMirror);
}
const photoLights = m => { if (PHL === m) return; PHL = m; if (LIGHT_C) applyLights(LIGHT_C); tailSet(...tailArg); if (stdMirror) stdCopy(); };
// lo que el sombreador de la foto sabe del coche: su caja y sus ruedas, en sus ejes, y hacia dónde va (barrido)
function photoCar(len) {
  const u = post.uniforms, box = new THREE.Box3(), b = new THREE.Box3(), m = new THREE.Matrix4(); car.updateMatrixWorld(true); u.uCarM.value.copy(car.matrixWorld); const inv = u.uCarI.value.copy(car.matrixWorld).invert();
  car.traverseVisible(o => { if (!o.isMesh || o === beam || o.material.blending === THREE.AdditiveBlending) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
  u.uBxA.value.copy(box.min).addScalar(-.08); u.uBxB.value.copy(box.max).addScalar(.08); u.uBxA.value.y = Math.max(box.min.y, .0) + .04;
  wheels.slice(0, 4).forEach((w, i) => { const p = w.piv.getWorldPosition(V()), y = p.y, s = w.cam.getWorldScale(V()); p.applyMatrix4(inv); u.uWh.value[i].set(p.x, p.y, p.z, w.piv.visible && w.cam.visible ? .38 * s.y : 0); });
  const mv = !isRP() && Math.hypot(S.vx, S.vz) > 4, d = mv ? V(S.vx, 0, S.vz) : V(0, 0, 1).transformDirection(car.matrixWorld); u.uPan.value.copy(d.normalize().multiplyScalar(len)); u.uMot.value = len ? 1 : 0;
}
const photoInfo = () => {   // para los marcos: tu coche por su nombre (el del garaje, el de fábrica o su clase) y dónde está
  let L = []; try { L = JSON.parse(localStorage.getItem('driftflip.presets') || '[]'); } catch {}
  const eq = p => Object.keys(CAR.cfg).every(k => p.cfg[k] === undefined || p.cfg[k] === CAR.cfg[k]), f = L.find(eq) || FACTORY.find(p => p.cfg.clase === CAR.cfg.clase && eq(p)), cls = CLASES[CAR.cfg.clase].label;
  return { car: f?.name || 'MI COCHE', cls, place: photoPlace() };
};
const photoPlace = () => RACE.on ? CIRCUIT_BY_ID[RACE.id].name : ZNAME[pieceAt(car.position.x, car.position.z)?.zone || areaOf(car.position.x, car.position.z)] || 'CIUDAD';
// el foco principal va con la cámara (alto y a su izquierda) y el de recorte por detrás: gires lo que gires, el lado que se ve está iluminado
const studioAim = yaw => { sun.position.set(Math.sin(yaw - .6) * 100, 95, Math.cos(yaw - .6) * 100); rim.position.set(Math.sin(yaw + 2.5) * 90, 55, Math.cos(yaw + 2.5) * 90); };
const RIM0 = rim.position.clone();
// HD del modo foto: 1 en el visor, 2 al disparar (más grande; src/photo.js la reduce y así suaviza los bordes)
const photoHD = (m, fish) => RND.setHD(!m ? null : m > 1 ? { h: IS_TOUCH ? 1920 : 2160, mp: IS_TOUCH ? 6 : 16, fish } : { h: clamp(Math.round(innerHeight * devicePixelRatio), 720, IS_TOUCH ? 1080 : 1440), mp: IS_TOUCH ? 3 : 8, fish });
// qué sale en la foto (src/caza.js): lo mira contra los edificios quietos, no contra lo que se mueve
const qH = [], huntClear = (a, b, all) => {
  camBoxes.length = 0;
  if (all) for (const o of occNow().range(Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), qO)) if (!o.brk?.broken) camBoxes.push(o);
  for (const o of GB.range(Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), qH)) if (!o.dyn && !o.off && o.h > 2.5) camBoxes.push(o);
  return segHit(a, b, 0) >= 1;
};
PHOTO = createPhoto({
  album: ALBUM, hunt: CAZA, place: photoPlace, dropHere, info: photoInfo, lights: photoLights, carFx: photoCar,
  scan: createHunt({ camera, car, clear: huntClear, G: { city: cityWorld, air: airGroup, BOSS, LOC, CRANE, AIR, SEA: SEALIFE, get DRONES() { return DRONES; }, party: () => !RACE.on && !isRP() && CCITY.step === 3 && CCITY.sky > .5 && RND.filtName() === 'NATURAL' } }),
  canvas, phEl: $('ph'), rpfEl: $('rpf'), scene, camera, sky, camPos, car, K, pressed, V, clamp, groundH,
  AU, homeLook, filtLook, setLook, nextFilt, resetFilt, pop,
  canOpen: () => running && garageEl.hidden && !GR.on && mapEl.hidden && setEl.hidden && (!isRP() || (REPLAY.setPause(true), REPLAY.state.pause)),   // en la repetición: la pausa y foto de ese instante
  isReplay: isRP, wheels, post, studio, studioAim, hd: photoHD, present,
  stepTime: () => { resetFilt(); stepSkyTime(1 / 16); },
  timeLabel: skyTimeLabel,
});
// ---------- modo creador (J): grabar vídeos para redes mientras juegas (src/creator.js, cargado aparte la primera vez) ----------
let crLoad = null;
function openCreator() {
  if (CREATOR) { CREATOR.toggle(); return; }
  crLoad ??= import('./creator.js').then(m => {
    const raceBox = $('race'), cdBox = $('rcd');
    const carSet = () => { AU.setCar(CAR.cfg); if (LIGHT_C) applyLights(LIGHT_C); };
    CREATOR = m.createCreator({
      glCanvas: canvas, setOut: RND.setOut, AU, CAR, FXK, clamp, isRP, replay: () => REPLAY,
      filt: d => nextFilt(d), filtName: RND.filtName, resetLook: () => { resetFilt(); setLook(homeLook()); },
      // sin guardar ni tocar tu coche de cada clase; en una copa, otra clase la vuelve libre (sin aviso: saldría en el vídeo)
      loadCar: (cfg, random) => { if (random) CAR.random(true); else CAR.load(cfg, true); carSet(); if (RACE.on && RACE.cls && CAR.cfg.clase !== RACE.cls) RACE.cls = null; },
      restoreCar: cfg => { CAR.load(cfg); carSet(); },   // guarda: el aleatorio pudo dejar otro en driftflip.car
      swapFx: () => {   // al cambiar de coche: nube de humo y un «puf»
        const p = car.position; AU.sfx('puff', p.x, p.y, p.z); if (isRP()) return;
        for (let i = 0; i < 28; i++) spawn(smokeCols[i % 3], V(p.x + rnd(-1.6, 1.6), p.y + rnd(.2, 1.8), p.z + rnd(-2.2, 2.2)), V(rnd(-4, 4), rnd(1, 3.5), rnd(-4, 4)), rnd(.45, .8), rnd(.5, .95), { drag: 2.2, grow: true });
      },
      clearKeys: () => { for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; },
      hud: () => ({   // lo que enseña el HUD de siempre, para dibujarlo en el vídeo
        spd: SPDO.value, pts: fmt(score),
        ...HFX.video(),
        race: RACE.on && !raceBox.hidden ? `${$('rPos').textContent}${$('rSuf').textContent} ${raceBox.querySelector('.rp small').textContent} · ${raceBox.querySelector('.rl').textContent} · ${$('rTime').textContent}` : '',
        cd: RACE.on && !cdBox.hidden ? $('rcdN').textContent : '',
      }),
    });
    CREATOR.toggle();
  }).catch(() => { crLoad = null; });
}
// botones de la repetición (móvil): ◀ ▶ fotograma a fotograma (mantener = avanza seguido), pausa y foto de ese instante
{
  const rpc = $('rpc'); let hold = null;
  const act = a => { if (a === 'b' || a === 'f') REPLAY.stepBy(a === 'b' ? -1 / 30 : 1 / 30); else if (a === 'p') REPLAY.setPause(); else if (a === 'ph') PHOTO.togglePhoto(true); };
  rpc.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const a = b.dataset.a; act(a); AU.sfx('ui', 'click');
    if (a === 'b' || a === 'f') { clearInterval(hold); let n = 0; hold = setInterval(() => { if (++n > 6) act(a); }, 40); } });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) rpc.addEventListener(ev, () => { clearInterval(hold); hold = null; });
}

let MAP_ID = 'ciudad';
function enterCity() {   // desde el selector: a la ciudad (sale del circuito si hace falta), en la salida
  MEGA?.restoreAll(); railRestoreAll();
  if (RACE.on) exitRace();
  clearSkids(); clearParts(); REC.clear(); FXL.clear(); AU.reset(); ARROW.hide(); N.cur = N.run = N.guide = N.last = null;
  placeAt(CITY.spawn); S.combo = null; elCombo.hidden = true; S.dist = null;
  MAP_ID = 'ciudad'; try { localStorage.setItem('driftflip.mundo', MAP_ID); } catch (e) {}
}
// ================= MAPA DEL MUNDO (src/selector.js): al empezar y con Z, globo voxel con un diorama de cada mapa para elegir dónde conducir =================
const selEl = $('sel'), selFl = $('selfl');
await stage(.8, RAND);
const SEL = makeSelector({ scene, camera, part, bake, BOX, glow, sky, grad, GLOBE: await GLOBE_P });
try { const m = localStorage.getItem('driftflip.mundo'); if (CIRCUIT_BY_ID[m]) MAP_ID = m; } catch (e) {}
let selFirst = true, FIRST = isFirst();   // FIRST: en el menú solo existe la CIUDAD y al entrar toca el yermo (DISENO.md §25)
const INI_MOD = FIRST ? import('./inicio.js') : null;
// coche de cada clase para su tarjeta: el que llevas si es de esa clase, si no el último que montaste de ella (el mismo que te pondrá la copa)
const clsThumbs = {};
function clsThumb(cl) { const cfg = CAR.cfg.clase === cl ? CAR.cfg : CLSCAR[cl] || { clase: cl, ...CLASES[cl].base }, k = JSON.stringify(cfg); return clsThumbs[k] ??= snapCar(cfg, { clear: true, dir: CUP_DIR, k: .66, frames: CUP_N, pose: cupPose }); }
// tarjetas de copa: 10 fotogramas en marcha (vuelta entera de rueda, la carrocería cabecea y bota dos veces); quieto se ve el primero
const CUP_N = 10;
// trofeo del gran premio en vóxeles: tira de 16 fotogramas dando una vuelta entera (la tarjeta lo hace girar)
const TRO_N = 16;
let troUrl = null;
function trophyThumb() {
  if (troUrl) return troUrl;
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const GO = 0xf2c230, GD = 0xc8901a, GL = 0xffe680, WD = 0x3a2a24, ST = 0xe8e8f0;
  part(spin, 2.2, .5, 2.2, WD, 0, .25, 0); part(spin, 1.8, .5, 1.8, 0x5a3e30, 0, .75, 0); part(spin, 1.2, .14, .06, GL, 0, .62, 1.12, false);   // peana con placa
  part(spin, .9, .3, .9, GD, 0, 1.15, 0); part(spin, .4, .9, .4, GO, 0, 1.75, 0); part(spin, .8, .2, .8, GD, 0, 2.25, 0);   // pie
  part(spin, 1.3, .3, 1.3, GO, 0, 2.5, 0); part(spin, 1.8, .7, 1.8, GO, 0, 2.95, 0); part(spin, 2.2, .7, 2.2, GO, 0, 3.6, 0); part(spin, 2.4, .2, 2.4, GL, 0, 4.0, 0);   // copa
  part(spin, 1.9, .14, 1.9, GD, 0, 4.06, 0, false);   // hueco de la copa
  for (const sx of [1, -1]) { part(spin, .3, .25, .3, GO, sx * 1.3, 3.75, 0); part(spin, .3, .9, .3, GO, sx * 1.5, 3.35, 0); part(spin, .3, .25, .3, GO, sx * 1.3, 2.95, 0); }   // asas
  part(spin, .26, 1.0, .26, GL, -.6, 3.3, 1.12, false);   // brillo
  part(spin, .5, .5, .14, ST, 0, 3.3, 1.12, false); part(spin, .16, .16, .16, ST, 0, 4.6, 0);   // estrella del frente y chispa arriba
  troUrl = snapObj(g, { clear: true, dir: new THREE.Vector3(.15, .35, 1).normalize(), k: .62, frames: TRO_N, pose: (_, f, N) => { spin.rotation.y = f / N * Math.PI * 2; } });
  return troUrl;
}
function cupPose(c, f, N) { const a = f / N * Math.PI * 2; for (const w of c.wheels) w.sp.rotation.x = -a; c.body.position.y = Math.abs(Math.sin(a)) * .035; c.body.rotation.x = Math.sin(a * 2) * .012; c.tilt.rotation.z = .02; }
const CUP_DIR = new THREE.Vector3(-7.5, 2.2, 5.2).normalize();   // tres cuartos delantero, casi de lado: el coche mira a la derecha, como saliendo de su casilla
SEL.card = (I, i, nope) => {
  const c = selEl.querySelector('.card'); c.classList.toggle('lock', !I.play);
  c.querySelector('.kana').textContent = I.kana; c.querySelector('h2').textContent = I.name; c.querySelector('.desc').textContent = I.desc; c.querySelector('.stats').textContent = I.stats + (CIRCUIT_BY_ID[I.id] ? (RACE.rec[I.id]?.medal ? ' · MEDALLA DE ' + MEDAL[RACE.rec[I.id].medal] : ' · ORO EN ' + fmtT(medalTimes(TRACK[I.id])[0])) : '');
  {   // cartel del récord en el cielo del globo
    const r = RACE.rec[I.id] || {}, cups = Object.keys(CLASES).map(cl => RACE.rec[I.id + '|' + cl]?.medal).filter(Boolean);
    const cupTxt = cups.length ? ' · COPAS ' + cups.length + '/' + Object.keys(CLASES).length : '';   // medallas de las copas de clase
    const sg = !CIRCUIT_BY_ID[I.id] ? { top: 'PASEO LIBRE', big: '98 PIEZAS', sub: 'SIN CRONO · 10 ZONAS', col: '#f2c230' }
      : r.medal ? { top: 'MEDALLA DE ' + MEDAL[r.medal], big: fmtT(r.total), sub: (r.place ? ordinal(r.place) + ' PUESTO' : '') + (r.lap != null ? ' · VUELTA ' + fmtT(r.lap) : ''), col: MEDAL_C[r.medal] }
      : r.total != null ? { top: 'SIN MEDALLA', big: fmtT(r.total), sub: 'ORO EN ' + fmtT(medalTimes(TRACK[I.id])[0]), col: '#8a8aa0' }
      : { top: 'SIN CORRER', big: 'A ESTRENAR', sub: 'ORO EN ' + fmtT(medalTimes(TRACK[I.id])[0]), col: '#0f0f1b' };
    if (CIRCUIT_BY_ID[I.id]) sg.sub += cupTxt; SEL.setSign(FIRST ? null : sg);
  }
  optEl.hidden = true; selEl.classList.remove('opt', 'p4');   // cambiar de sitio cierra sus modos
  optHint.textContent = CIRCUIT_BY_ID[I.id] ? 'ENTRAR' : 'JUGAR';
  c.querySelector('[data-s=go]').textContent = !I.play ? 'PRÓXIMAMENTE' : CIRCUIT_BY_ID[I.id] ? 'ENTRAR' : !selFirst && I.id === MAP_ID ? 'SEGUIR AQUÍ' : 'JUGAR';
  fitSel();
  selEl.querySelector('.dots').innerHTML = SELI.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('');
  if (nope) { c.classList.remove('nope'); void c.offsetWidth; c.classList.add('nope'); AU.sfx('lose'); } else { const n = SELI.length, d = (i - selPrev + n) % n; AU.sfx('tick', 'move', d && d <= n / 2 ? 1 : -1); }
  selPrev = i;
};
let selPrev = 0;   // sitio anterior del globo: la muesca suena más aguda hacia delante y más grave hacia atrás
SEL.onHover = () => AU.sfx('tick', 'hover'); SEL.onGo = () => { AU.sfx('ui', 'go'); AU.sfx('dive'); };
const SELI = ISLANDS.map((_, k) => k);
// el nombre y la kana del póster se encogen hasta caber en una línea (el póster se estrecha con la ventana y los nombres largos no caben)
function fitSel() {
  if (selEl.hidden) return;
  for (const el of selEl.querySelectorAll('.card .kana, .card h2')) {
    el.style.fontSize = '';
    const cw = el.clientWidth, sw = el.scrollWidth;
    if (cw > 0 && sw > cw + 1) {
      let f = Math.max(14, Math.floor(parseFloat(getComputedStyle(el).fontSize) * (cw / sw)));
      el.style.fontSize = f + 'px';
      while (f > 14 && el.scrollWidth > el.clientWidth + 1) { f -= 2; el.style.fontSize = f + 'px'; }
    }
  }
}
addEventListener('resize', fitSel);
// ---- ENTRAR en un circuito: un poco de zoom y de la isla salen 6 líneas, cada una a una tarjeta de modo:
// el gran premio (tu coche) y la copa de cada clase. Tarjeta = coche renderizado que se sale de su casilla (idle; acelera al señalarla), nombre, récord e icono de medalla
const optEl = $('selopt'), optBox = optEl.querySelector('.oc'), optHint = selEl.querySelector('.hint .ek');
let optSel = 0;
const CLS_ACC = { deportivo: 0xff8a30, truck: 0xe0483a, clasico: 0xf2d27a, rarezas: 0xff4ac0 };   // color del holograma de cada islita
function optCard(cls, name, sub, rec, img, tro) { const m = rec.medal; return `<button data-opt="${cls}"><s class="sp"></s><s class="fx"></s><u class="car${tro ? ' tro' : ''}"><img alt="" src="${img}"></u><span><b>${name}</b><small>${sub}</small></span>${m ? icon('medal-' + m, 'md') : '<i class="md no"></i>'}</button>`; }
function openOpt(I) {
  const def = CIRCUIT_BY_ID[I.id]; if (!def) return false;
  const g = RACE.rec[I.id] || {}, best = r => r.total != null ? 'MEJOR ' + fmtT(r.total) : null;
  optBox.innerHTML = optCard('', 'GRAN PREMIO', best(g) || 'TU COCHE · ORO EN ' + fmtT(medalTimes(TRACK[I.id])[0]), g, trophyThumb(), true)
    + Object.keys(CLASES).map(cl => { const r = RACE.rec[I.id + '|' + cl] || {}; return optCard(cl, CLASES[cl].label, 'COPA · ' + (best(r) || CLS_TAG[cl]), r, clsThumb(cl)); }).join('');
  SEL.opt = true; SEL.setSign(null);
  SEL.setIslets(Object.keys(CLASES).map(cl => ({ obj: makeCar(part, { cfg: CAR.cfg.clase === cl ? CAR.cfg : CLSCAR[cl] || { clase: cl, ...CLASES[cl].base }, persist: false }).car, acc: CLS_ACC[cl] || 0xffffff })));
  optEl.classList.remove('in', 'out'); optEl.hidden = false; selEl.classList.add('opt', 'p4');
  selEl.querySelector('[data-s=go]').textContent = 'JUGAR'; optHint.textContent = 'JUGAR'; optSel = 0; optHl(0); layoutOpt(); void optEl.offsetWidth; optEl.classList.add('in'); AU.sfx('ui', 'open');
  return true;
}
function closeOpt() { selEl.classList.remove('p4'); SEL.select(SEL.index); AU.sfx('ui', 'close'); }   // vuelve al póster del sitio (y su cartel); quita las islitas
function optHl(k) { if (k !== optSel) { const n = optBox.children.length; AU.sfx('tick', 'move', (k - optSel + n) % n <= n / 2 ? 1 : -1); } optSel = k; SEL.optHl = k; [...optBox.children].forEach((b, j) => b.classList.toggle('hl', j === k)); }
function optGo(k) { const b = optBox.children[k]; if (!b) return; optEl.classList.add('out'); selEl.classList.remove('p4'); SEL.confirm(b.dataset.opt || null); }
function layoutOpt() {   // ficha en el póster: solo la del modo señalado, grande, encima de los botones (◀ ▶ cambian de modo); las islitas del cielo señalan cuál
  const row = selEl.querySelector('.card .row').getBoundingClientRect(), f = n => n.toFixed(1);
  for (const b of optBox.children) b.style.cssText = `left:${f(row.left + 6)}px;top:${f(row.top - b.offsetHeight - 26)}px;width:${f(row.width - 10)}px;--dx:-40px`;
}
optBox.addEventListener('pointerover', e => { const b = e.target.closest('[data-opt]'); if (b) optHl([...optBox.children].indexOf(b)); });
optBox.addEventListener('click', e => { const b = e.target.closest('[data-opt]'); if (!b) return; e.stopPropagation(); b.blur(); optGo([...optBox.children].indexOf(b)); });
SEL.onEnter = openOpt; SEL.onOptBack = closeOpt; SEL.onOptPick = k => { optHl(k); optGo(k); }; SEL.onOptHover = k => { if (k !== optSel) optHl(k); };
SEL.onOptKey = e => {   // dentro del sitio: ←→ ↑↓ recorren gran premio e islitas, ENTER juega, ESC/RETROCESO vuelve
  const c = e.code, n = optBox.children.length;
  if (c === 'Escape' || c === 'Backspace') closeOpt();
  else if (c === 'ArrowUp' || c === 'KeyW' || c === 'ArrowLeft' || c === 'KeyA') optHl((optSel + n - 1) % n);
  else if (c === 'ArrowDown' || c === 'KeyS' || c === 'ArrowRight' || c === 'KeyD') optHl((optSel + 1) % n);
  else if (c === 'Enter' || c === 'Space') optGo(optSel);
  else return false;
  return true;
};
selEl.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; e.stopPropagation(); const a = b.dataset.s;
  const n = SELI.length; if (SEL.opt && (a === 'prev' || a === 'next')) { const m = optBox.children.length; optHl((optSel + (a === 'prev' ? m - 1 : 1)) % m); } else if (a === 'prev') SEL.select((SEL.index + n - 1) % n); else if (a === 'next') SEL.select((SEL.index + 1) % n); else if (a === 'go') { b.blur(); if (SEL.opt) optGo(optSel); else SEL.enter(); } else if (a === 'back') SEL_BACK(); });
function openSel(back = false) {
  RIV?.cancel(); RETO?.cancel();
  running = false; mapEl.hidden = true; for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false;
  selEl.hidden = false; requestAnimationFrame(fitSel); selEl.classList.toggle('back', back); selFl.classList.remove('go'); document.body.classList.add('sel'); start.hidden = true;
  scene.fog.near = 420; scene.fog.far = 1500; SEL.solo = FIRST; selEl.classList.toggle('uno', FIRST); SEL.open(FIRST ? 'ciudad' : MAP_ID, { back }); AU.sfx('ui', 'open'); worldFilm();
}
// la primera vez que el globo sale con los circuitos (la segunda que se va al mundo), se añaden uno a uno. ?mundo la repite
const FILMK = 'driftflip.globo', filmQ = /[?&]mundo\b/.test(location.search), capEl = selEl.querySelector('.cap'); let filmSeen = false; try { filmSeen = !!localStorage.getItem(FILMK) && !filmQ; } catch (e) { filmSeen = true; }
function worldFilm() {
  if (FIRST || filmSeen || /^#[rc]=/.test(location.hash) || /[?&](autotest|piezas)/.test(location.search)) return;
  filmSeen = true; const done = () => { try { localStorage.setItem(FILMK, '1'); } catch (e) {} };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
  const back = SEL.index; selEl.classList.add('cine'); selEl.classList.remove('fin'); SEL.setSign(null); SEL.select(0); SEL.setSign(null);
  const cap = (a, b, c, col) => { capEl.innerHTML = '<small></small><b></b><p></p>'; [a, b, c].forEach((s, i) => { capEl.children[i].textContent = s; }); capEl.style.setProperty('--c', col); capEl.style.setProperty('--n', b.length); capEl.classList.remove('go'); void capEl.offsetWidth; capEl.classList.add('go'); };
  const dots = n => { capEl.nextElementSibling.innerHTML = SELI.slice(1).map((_, k) => `<i${k < n ? ' class="on"' : ''}></i>`).join(''); };
  dots(0); cap('世界', 'EL MUNDO SE ABRE', 'NUEVOS CIRCUITOS', '#f2c230');
  SEL.startFilm((ev, k, n) => {
    if (ev === 'fly') { capEl.classList.remove('go'); AU.sfx('tick', 'move', 1); }
    else if (ev === 'hit') { const I = ISLANDS[k]; cap(I.kana, I.name, 'CIRCUITO ' + k + '/' + (n - 1), '#' + SEL.acc(k).toString(16).padStart(6, '0')); dots(k); AU.sfx('sitio', k - 1); }
    else { selEl.classList.add('fin'); cap('準備完了', (n - 1) + ' CIRCUITOS', 'ELIGE DÓNDE CORRER', '#ff1f3d'); AU.sfx('medal', 1); }
  }, () => { done(); selEl.classList.remove('cine', 'fin'); capEl.classList.remove('go'); SEL.select(back); requestAnimationFrame(fitSel); });
}
function closeSel() { selEl.classList.remove('cine', 'fin'); optEl.hidden = true; for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; SEL.close(); selEl.hidden = true; document.body.classList.remove('sel'); setLook(RND.getLook()); camera.fov = 62; camera.updateProjectionMatrix(); }
function SEL_BACK() { closeSel(); running = true; }
SEL.onBack = SEL_BACK;
const selPick = (id, cls = null) => {
  if (FIRST && INI_MOD) { FIRST = false; INI_MOD.then(m => startFirst(m)).catch(e => { console.error('primera partida', e); selPick('ciudad'); }); return; }
  const same = id === MAP_ID && !selFirst, circ = CIRCUIT_BY_ID[id]; closeSel();
  if (circ) { if (!same || !RACE.on || RACE.cls !== cls) enterRace(id, cls); MAP_ID = id; try { localStorage.setItem('driftflip.mundo', id); } catch (e) {} }   // circuito: carrera desde la parrilla
  else if (!same || selFirst || RACE.on) enterCity();
  if (!circ) MMA.photo();   // la foto del minimapa, bajo el destello del viaje: si no, paraba el juego 0,1 s al dar la primera acelerada
  selFl.classList.remove('go'); void selFl.offsetWidth; selFl.classList.add('go');
  AU.init(); AU.sfx('travel'); zoneMsg(circ ? circ.name + (cls ? ' · COPA ' + CLASES[cls].label : '') : 'CIUDAD');
  if (selFirst) { selFirst = false; start.hidden = false; fitStart(); } else running = true;
};
SEL.onPick = selPick;
// ---------- primera partida (src/inicio.js): el yermo es otro sitio, con las listas de piezas vacías; la ciudad espera guardada y sin tocar ----------
// la ciudad se prepara mientras conduces por el yermo, a trocitos: primero lo que ya se ve ahí, luego sus sombreadores (los compila el
// navegador en segundo plano) y al final sus mallas, unas pocas por fotograma. Hacerlo de golpe paraba el juego varias décimas.
const WARM = (() => {
  let rt = null, ready = false, kids = null, progs = null, n = 0, wait = 0; const cam = new THREE.PerspectiveCamera(100, 1, 1, 9000); cam.position.set(0, 2600, 0); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  function shot(list) {   // dibuja a 1×1 solo esas mallas, con el mismo formato que la pantalla (si no, la tarjeta las prepara otra vez)
    if (!rt) { rt = new THREE.WebGLRenderTarget(1, 1, { stencilBuffer: true }); rt.depthTexture = depthTex(); }
    const old = gl.getRenderTarget(), hid = [], roots = [cityWorld, WATER], vis = roots.map(o => o.visible);
    const hide = (o, keep) => { if (o.visible && !o.isLight && !keep) { o.visible = false; hid.push(o); } };
    for (const o of scene.children) hide(o, roots.includes(o)); if (list) for (const o of cityWorld.children) hide(o, list.has(o));
    STAND.visible = true; for (const o of roots) o.visible = true; gl.setRenderTarget(rt); gl.render(scene, cam); gl.setRenderTarget(old); STAND.visible = false;
    roots.forEach((o, i) => { o.visible = vis[i]; }); for (const o of hid) o.visible = true;
  }
  return {
    start(first) {
      ready = false; kids = progs = null; n = 0; const comp = o => gl.compileAsync(o, camera, scene).catch(() => {});
      const K = [...cityWorld.children], next = () => { if (!K.length) { ready = true; return; } Promise.all(K.splice(0, 12).map(comp)).then(() => setTimeout(next, 30)); };   // por tandas: solo preparar los textos de todos ya paraba el juego
      comp(first).then(() => comp(WATER)).then(next);
    },
    step(dt) {   // un trocito
      if (!ready || (wait -= dt) > 0) return; progs ||= [...gl.info.programs];
      if (progs.length) { const p = progs.pop(); p.getUniforms(); p.getAttributes(); return; }
      kids ||= cityWorld.children.filter(o => o.visible); if (n >= kids.length) return;
      shot(new Set(kids.slice(n, n + 6))); n += 6; wait = .05;
    },
    get left() { return !ready ? -1 : (progs?.length ?? 99) + (kids ? Math.max(0, kids.length - n) : 99); },
    all() { shot(null); rt.dispose(); rt = null; },   // lo que falte, con el cartel puesto
  };
})();
const FIRST_BACK = 28;   // metros entre donde apareces tras la primera partida y CHISPA
function startFirst(m) {
  closeSel(); selFirst = false; start.hidden = true; MODES.over = 'yermo';
  const city = swapSets({ b: [], s: [], r: [] }); cityWorld.visible = WATER.visible = BWALL_G.visible = false; ARROW.hide(); N.cur = N.run = N.guide = null;
  const cut = (L, o) => { const i = L.indexOf(o); if (i >= 0) { L.splice(i, 1); reindex(); } };
  setLook(LOOKS.findIndex(l => l[0] === 'ACTUAL'));   // de día, sin tocar el estilo guardado
  INI = m.createInicio({ scene, camera, part, ground, K, pressed, BOX, grad, sky, drawPoly, railAt, target: RND.target, touch: IS_TOUCH, cityRoots: [cityWorld, WATER], S: () => S, sfx: (...a) => AU.sfx(...a),
    pose: () => car.position, camYaw: () => Math.atan2(car.position.x - camera.position.x, car.position.z - camera.position.z),
    addRail: pts => { railPath(pts); const r = rails.at(-1); r.own = true; reindex(); return r; },
    addRamp: (g, ...a) => { const w = world; world = g; kicker(...a); world = w; reindex(); return surfs.at(-1); },
    addBox: b => { boxes.push(b); reindex(); },
    cut: p => { if (p.rail) cut(rails, p.rail); if (p.surf) cut(surfs, p.surf); if (p.box) cut(boxes, p.box); },
    burst: (x, y, z, c, n) => { for (let i = 0; i < n; i++) spawn(i % 3 ? c : 0xffffff, V(x + rnd(-.8, .8), y, z + rnd(-.8, .8)), V(S.vx * .6 + rnd(-4, 4), rnd(1, 6), S.vz * .6 + rnd(-4, 4)), rnd(.3, .6), rnd(.1, .22), { basic: true, g: 12 }); },
    ring: (x, z) => { for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; spawn(i % 3 ? 0x35d8ff : 0xffffff, V(x + Math.cos(a) * 1.5, .2, z + Math.sin(a) * 1.5), V(Math.cos(a) * 9, rnd(1, 5), Math.sin(a) * 9), rnd(.4, .8), rnd(.12, .26), { basic: true, g: 6 }); } },
    smash: (p, bricks) => {
      S.vx *= .86; S.vz *= .86; S.trauma = Math.min(1, S.trauma + .55); AU.sfx('smash', 'concrete', S.x, S.y + 1, S.z, 2); AU.sfx('crash', .75); dustRing(S.x, S.y, S.z, 14, 7, .8); bigHit(S.x, S.y + 1, S.z, 1);
      DEB.frac(bricks, { x: S.x, z: S.z, vx: S.vx, vz: S.vz, gy: 0 }, { size: 1.5, H: p.box.h, max: 60, life: 5 }); showTrick('¡PARED ROTA!', addCombo('PARED', 500));
    },
    photo: () => { if (!IS_TOUCH) MMA.photo(); },
    warm: WARM.all, prep: WARM.step,
    near: v => { camera.near = RND.post.uniforms.uNear.value = v; },
    compile: WARM.start,
    toCity: () => {
      swapSets(city); MODES.over = null; cityWorld.visible = WATER.visible = BWALL_G.visible = true; RND.cycle.setTime(.23); setLook(RND.getBase()); RND.cycle.setTime(.23); score = 0; enterCity();
      const e = CITY.spawn; placeAt({ x: e.x - Math.sin(e.yaw) * FIRST_BACK, z: e.z - Math.cos(e.yaw) * FIRST_BACK, yaw: e.yaw });   // CHISPA espera en la salida de su circuito: tú, bastante más atrás, con sitio para coger carrerilla
    },
    end: () => { zoneMsg('CIUDAD'); RIV.meet('parque', { x: S.x, y: S.y, z: S.z, yaw: S.yaw }); },   // CHISPA espera a la vista (DISENO.md §20.7)
    music: { ready: () => AU.musicReady(), drop: left => AU.musicDrop(left) },
  });
  placeAt(INI.origin); clearSkids(); clearParts(); REC.clear(); FXL.clear(); AU.reset();
  selFl.classList.remove('go'); void selFl.offsetWidth; selFl.classList.add('go'); AU.init(); AU.sfx('travel'); running = true; engineStart();
}
function selStep(dt) { const p = SEL.step(dt); if (!optEl.hidden) layoutOpt(); selFl.style.opacity = p > .55 ? ((p - .55) / .45).toFixed(3) : ''; }
// la ventana de instrucciones siempre cabe en pantalla: se escala si hace falta
function fitStart() {
  const b = start.firstElementChild; if (!b || start.hidden) return; b.style.zoom = '';
  const k = Math.min(1, innerHeight * .96 / b.offsetHeight, innerWidth * .97 / b.offsetWidth); b.style.zoom = k < 1 ? Math.max(.6, k).toFixed(3) : '';   // por debajo del 60 % no se lee: entonces se desplaza
}
addEventListener('resize', fitStart);
openSel(false);
// ---------- enlaces compartidos: la invitación, encima del menú de inicio ----------
addEventListener('hashchange', () => { if (/^#[rc]=/.test(location.hash)) location.reload(); });   // pegado con el juego ya abierto: se empieza de cero, que lo jugado se guarda al salir
if (!/[?&](autotest|piezas)/.test(location.search)) readLink().then(L => {
  if (!L) return; const sfx = n => { AU.init(); AU.sfx('ui', n); }, city = () => { FIRST = false; selPick('ciudad'); start.hidden = true; running = true; engineStart(); };
  if (L.run) { const r = L.run; RETO.setFriend(r); METER.track('invite_opened', { que: 'reto' }); showInvite({ html: runHtml(r, ZNAME[COURSES[r.i][0]], ghostSvg('!', false)), sfx, acts: [['ACEPTAR EL RETO', () => { METER.track('invite_accepted', { que: 'reto' }); city(); goReto(true); }], ['LUEGO', null]] }); }
  else if (L.car) { const c = L.car, G = garageEl.cars, keep = () => G.add(c.name, c.cfg);
    METER.track('invite_opened', { que: 'coche' }); showInvite({ html: carHtml(c, snapCar(c.cfg, { clear: true })), sfx, acts: [['GUARDAR Y CONDUCIRLO', () => { METER.track('invite_accepted', { que: 'coche' }); if (![...G.list(), ...G.factory].some(p => G.worn(p.cfg)) && !G.worn(c.cfg)) G.save(); keep(); G.wear(c.cfg); city(); }], ['SOLO GUARDAR', keep], ['AHORA NO', null]] }); }   // el que llevabas, si no estaba guardado, también se guarda
  else showInvite({ html: badHtml(), sfx, acts: [['JUGAR', null]] });
});

let miniT = 0, physAcc = 0;
const prevP = { ok: false, x: 0, y: 0, z: 0, yaw: 0, cx: 0, cy: 0, cz: 0, lx: 0, ly: 0, lz: 0, rollZ: 0 };
const curP = { x: 0, y: 0, z: 0, yaw: 0, cx: 0, cy: 0, cz: 0, lx: 0, ly: 0, lz: 0, rollZ: 0 };
function syncPrevPose() {
  physAcc = 0; prevP.ok = true;
  prevP.x = curP.x = S.x; prevP.y = curP.y = S.y + S.manK * .42; prevP.z = curP.z = S.z; prevP.yaw = curP.yaw = S.yaw;
  prevP.cx = curP.cx = camPos.x; prevP.cy = curP.cy = camPos.y; prevP.cz = curP.cz = camPos.z;
  prevP.lx = curP.lx = camLook.x; prevP.ly = curP.ly = camLook.y; prevP.lz = curP.lz = camLook.z;
  prevP.rollZ = curP.rollZ = 0;
}
function savePrevPose() {
  if (!prevP.ok) { syncPrevPose(); return; }
  prevP.x = curP.x; prevP.y = curP.y; prevP.z = curP.z; prevP.yaw = curP.yaw;
  prevP.cx = curP.cx; prevP.cy = curP.cy; prevP.cz = curP.cz;
  prevP.lx = curP.lx; prevP.ly = curP.ly; prevP.lz = curP.lz;
  prevP.rollZ = curP.rollZ;
}
function snapCurPose() {
  curP.x = S.x; curP.y = S.y + S.manK * .42; curP.z = S.z; curP.yaw = S.yaw;
  curP.cx = camPos.x; curP.cy = camPos.y; curP.cz = camPos.z;
  curP.lx = camLook.x; curP.ly = camLook.y; curP.lz = camLook.z;
  curP.rollZ = S.trick && S.trick.T.roll && !S.trick.done ? -S.trick.T.roll * Math.sin(Math.PI * clamp(S.trick.t / S.trick.T.dur, 0, 1)) * .08 : 0;
}
function interpPose(a) {
  if (!prevP.ok) return;
  const x = prevP.x + (curP.x - prevP.x) * a, y = prevP.y + (curP.y - prevP.y) * a, z = prevP.z + (curP.z - prevP.z) * a;
  const yaw = prevP.yaw + angDiff(curP.yaw, prevP.yaw) * a;
  car.position.set(x, y, z); car.rotation.y = yaw;
  shadow.position.x = x; shadow.position.z = z; shadow.rotation.z = yaw;
  const cx = prevP.cx + (curP.cx - prevP.cx) * a, cy = prevP.cy + (curP.cy - prevP.cy) * a, cz = prevP.cz + (curP.cz - prevP.cz) * a;
  const lx = prevP.lx + (curP.lx - prevP.lx) * a, ly = prevP.ly + (curP.ly - prevP.ly) * a, lz = prevP.lz + (curP.lz - prevP.lz) * a;
  const tr = S.trauma * S.trauma * SET.shake / 100;
  camera.position.set(cx + rnd(-1, 1) * tr * .6, cy + rnd(-1, 1) * tr * .6, cz + rnd(-1, 1) * tr * .6);
  camera.lookAt(lx, ly, lz);
  camera.rotateZ(rnd(-1, 1) * tr * .05 + prevP.rollZ + (curP.rollZ - prevP.rollZ) * a);
  sky.position.copy(camera.position);
}
// tras la meta el jugador ya no conduce: durante el paso de física las teclas son las del piloto automático y luego vuelven las suyas
// (así, lo que tenga pulsado al repetir la carrera sigue valiendo). Solo pasa P (repetir)
function takeOver() {
  const u = { K: { ...K }, joy: JOY.on };
  for (const k in K) K[k] = false; for (const k in pressed) if (k !== 'KeyP') pressed[k] = false; JOY.on = false; JOY.trick = null;
  AUTO.cruise(FIXED_DT); return u;
}
function giveBack(u) { for (const k in K) K[k] = u.K[k] || false; JOY.on = u.joy; }
const PAD = createPad({   // mando (src/pad.js)
  K, S: () => S, sel: () => SEL.on, photo: () => !!PHOTO.ph, replay: () => isRP(), running: () => running, auto: () => AUTO.on || RACE.done, rumble: () => SET.rum / 100,
  blocked: () => AU.blocked(), pop,
});
// en qué sección se está ahora mismo, para medir cuánto se usa cada una (src/medir.js). Una sección nueva se añade aquí
const USE = { section: '', driving: false, v: 0, phase: null, quality: 0 }; let recWas = false;
function usage() {
  const rec = !!CREATOR?.rec; if (rec && !recWas) METER.track('video_recorded', { con: 'creador' }); recWas = rec;
  const ini = INI && !INI.over ? INI : null, panel = !setEl.hidden ? 'ajustes' : SEL.on ? FIRST ? 'inicio' : 'mundo' : !running ? 'instrucciones' : PHOTO.ph ? 'foto' : PHOTO.fly ? 'volar' : isRP() ? 'repeticion' : !mapEl.hidden ? 'menu_' + MENU.section : CREATOR?.paused ? 'creador_panel' : !garageEl.hidden || GR.on ? 'taller' : '';
  USE.section = panel || (ini ? 'primera_partida' : RACE.on ? RACE.done ? 'carrera_meta' : 'carrera' : RIV.ring ? 'duelo_cero' : RIV.duel ? 'duelo' : RETO.on ? 'reto' : CREATOR?.on ? 'creador' : 'ciudad');
  USE.driving = !panel && mine(); USE.v = Math.hypot(S.vx, S.vz); USE.phase = ini ? ini.phase : null; USE.quality = RND.quality.level; return USE;
}
function frame(now) {
  if (shown < 3 && ++shown === 3) { loaded(); METER.loaded(); }   // con dos fotogramas ya pintados, fuera la pantalla de carga
  if (ATS.run) { ATS.frame(); last = now; requestAnimationFrame(frame); return; }   // ?autotest: solo simulación, sin dibujar
  const raw = (now - last) / 1000, dt = Math.max(0, Math.min(.05, raw)); last = now;   // el primer rAF puede llegar con un now anterior a last
  PAD.step(dt); METER.tick(raw, usage()); GCALL.step(dt, USE.section);
  const rp = isRP(), ph = PHOTO.ph, fly = PHOTO.fly, md = MODES.active(); if (INI?.over) INI = null;
  post.uniforms.uFish.value = SEL.on || !running ? 0 : ph ? +!!PHOTO.fx.fish : !fly && garageEl.hidden && !GR.on && !RACE.done ? SET.fish / 100 : 0;   // ojo de pez: foto o ajuste de conducción
  RND.quality.tick(raw, running && !SEL.on && !rp && !ph && mapEl.hidden && setEl.hidden && garageEl.hidden && !GR.on && !CREATOR?.paused && !INI?.lock && !DFILM?.on);
  if (SEL.on) { physAcc = 0; prevP.ok = false; selStep(dt); }   // mapa del mundo: islas, cámara propia
  else if (running) {
    if (ph) { physAcc = 0; PHOTO.photoCam(dt); }   // modo foto: todo congelado (también sobre una repetición en pausa)
    else if (fly) { physAcc = 0; PHOTO.flyCam(dt); }   // modo volar: coche congelado, cámara libre (también sobre una repetición en pausa)
    else if (rp) { physAcc = 0; prevP.ok = false; REPLAY.replayStep(dt); }
    else if (hitstop > 0 && garageEl.hidden && !GR.on) { physAcc = 0; hitstop -= dt; }   // hitstop: todo congelado un instante
    else if (!mapEl.hidden || !setEl.hidden || CREATOR?.paused) { physAcc = 0; /* mapa, ajustes o panel del modo creador abiertos: pausa */ }
    else if ((!garageEl.hidden || GR.on) && garageStep(dt)) { physAcc = 0; prevP.ok = false; }
    else {
      if (teleported) { teleported = false; syncPrevPose(); }
      physAcc = DFILM?.on ? 0 : Math.min(physAcc + dt, FIXED_DT * 4);   // presentando un duelo, el mundo espera
      while (physAcc >= FIXED_DT) {
        savePrevPose();
        if (AUTO.on) AUTO.drive(FIXED_DT);
        INI?.pre();
        const sd = raceSlow(FIXED_DT), endK = RACE.done && takeOver();
        step(sd); REPLAY.record(sd); STATS.score(score, mine()); if (mine()) { const v = Math.hypot(S.vx, S.vz); STATS.drive(v, sd); STATS.max('kmh', Math.round(v * 3.6)); }
        if (endK) giveBack(endK);
        if (RACE.on) raceStep(sd, FIXED_DT); else if (!INI || INI.over) { parkFence(sd); RIV.step(sd, S, RETO.quiet); RETO.step(sd, S); nav(sd); } else INI.post(sd);
        if (teleported) { teleported = false; syncPrevPose(); break; }
        snapCurPose();
        physAcc -= FIXED_DT;
        if (hitstop > 0) { physAcc = 0; break; }
      }
      interpPose(physAcc / FIXED_DT); if (!RACE.on && !MODES.over) { const k = clamp(physAcc / FIXED_DT, 0, 1); RIV.draw(k); RETO.draw(k); ARROW.draw(dt, !!N.guide?.riv && !EX.word.on, car, S, N.guide?.to.entry, COURSEFX.bad); if (DFILM?.on) ARROW.hide(); }
      DFILM?.step(dt); INI?.draw(dt); { const z = barrioNow(); if (BARRIOS.step(dt, z, S)) METER.track('district_discovered', { barrio: z, lleva: BARRIOS.count }); }
      if (RACE.done) RCAM.step(RACE.slow > 0 ? dt * .6 : dt);
    }
    if (!rp) COURSEFX.tick(dt); TALK.step(dt, !rp && !PHOTO?.ph && !DFILM?.on && (!INI || INI.over) && !BARRIOS.title && !EX.word.on, camera); COURSEFX.show(!rp && !PHOTO?.ph); if (rp || PHOTO?.ph) ARROW.hide();   // en la repetición y en las fotos, sin hologramas
    if (!rp && !IS_TOUCH && (!INI || INI.over)) { miniT -= dt; if (miniT <= 0) { miniT = .033; md.drawMini(); } }
  }
  else { physAcc = 0; prevP.ok = false; camYaw.v += dt * .15; camera.position.set(S.x + Math.sin(camYaw.v) * 9, S.y + 3.2, S.z + Math.cos(camYaw.v) * 9); camera.lookAt(S.x, S.y + .8, S.z); car.position.set(S.x, S.y, S.z); sky.position.copy(camera.position); }
  if (!rp && !ph && !(hitstop > 0) && !md.isRace && !SEL.on) md.updateWorld(dt, running ? S : null, running && garageEl.hidden && !GR.on);
  if (md.isRace && !rp && !ph && !(hitstop > 0) && mapEl.hidden && setEl.hidden && running && garageEl.hidden && !GR.on) {
    const rdt = RACE.slow > 0 ? dt * .3 : dt; RACE.t += rdt;
    if (RACE.cd <= 0) RACE.riv.update(rdt, { x: S.x, z: S.z, p: raceProg(), on: RACE.go !== null && !RACE.done });
    for (const f of RACE.R.anim) f(RACE.t, rdt, RACE.riv.list, S, camera);   // lo que se mueve en el circuito (hipopótamos, ñus, globos, tranvía…)
  }
  { const pdt = ph || (hitstop > 0 && !rp) || (rp && REPLAY.state.pause) ? 0 : RACE.slow > 0 || MSLOW.t > 0 ? dt * .3 : dt; updParts(pdt); DEB.update(pdt); }
  carFx(dt);
  post.uniforms.uSea.value = cityWorld.visible && !RACE.on ? -283 : -1e6;
  RAIN.step(ph || (rp && REPLAY.state.pause) ? 0 : dt, SEL.on || !garageEl.hidden || GR.on ? 0 : LIGHT_C?.rain || 0, LIGHT_C, running ? S.y : 0, RND.quality.level);
  if (!running || SEL.on) BARRIOS.warm(dt);
  if (running) audioFrame(dt); else AU.idle(dt, SEL.on ? null : { scene: RACE.on ? 'race' : 'city', id: 'race:' + RACE.id, on: !RACE.on, day: dayNow() });   // selector o pantalla de inicio: calla el mundo y suena el menú
  poolStep();
  if (cityWorld.visible && !RACE.on && !SEL.on && !INI?.film) GLASS?.tick(dt);
  if (BARRIOS.on && mapEl.hidden && setEl.hidden && garageEl.hidden && !GR.on && !ph) BARRIOS.draw(dt, car.position, running && !SEL.on && !rp && !RACE.on);
  BWALL.uCar.value.set(S.x, S.y + .6, S.z); BWALL.uT.value = now / 1000; BWALL.uHit.value = Math.max(0, BWALL.uHit.value - dt * 1.5);
  { const pA = .5 + .5 * Math.sin(now * .009), pB = 1 - pA; BOOST_M_A.color.copy(_bc1).lerp(_bc2, pA); BOOST_M_B.color.copy(_bc1).lerp(_bc2, pB); }
  present();
  CREATOR?.compose(dt);   // modo creador: el fotograma con su formato, la marca y el HUD de vídeo (lo que se graba)
  if (ph && ph.snap) { ph.snap = false; PHOTO.savePhoto(); METER.track('photo_taken', { en: isRP() ? 'repeticion' : RACE.on ? 'carrera' : 'ciudad' }); }
  requestAnimationFrame(frame);
}
_booted = true; worldReady();
await stage(.9);
let shown = 0; last = performance.now();
requestAnimationFrame(frame);
import('./touch.js');   // controles táctiles: simulan teclas, así que van cuando ya hay quien las oiga
if (import.meta.env.DEV || /[?&](debug|autotest)/.test(location.search) || location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
  window.__dbg = { get DFILM() { return DFILM; }, TALK, WARM, GLASS, PAD, JOY, K, SHARE, readLink, get RIV() { return RIV; }, get RETO() { return RETO; }, ALBUM, CCITY, FLOOR, SEALIFE, RCAM, TRL, snapCar, bodySet, BARRIOS, get CDET() { return CDET; }, HFX, addCombo, showTrick, bankCombo, loseCombo, pop, get MEGA() { return MEGA; }, DEB, get simT() { return simT; }, MODES, ATS, AUTO, AU, AIR, airGroup, placeAt, get PIECES_() { return PIECES; }, get SEL() { return SEL; }, get INI() { return INI; }, pick: id => { FIRST = false; selPick(id); }, LOC, gl, GB, GS, GRail: GR_, groundH, EX, get PH() { return PHOTO.ph; }, PHOTO, RACE, enterRace, exitRace, PORT, PIECES, N, ARROW, COURSEFX, scene, rails, RING, BENDS, CRANE, BOSS, surfs, camNear, segHit, railAt, get S() { return S; }, get RP() { return REPLAY.state; }, get REPLAY() { return REPLAY; }, REC, FXL, boxes, tryWall, GR, CAR, car, camera, set: o => Object.assign(S, o), K, pressed, pressT, TRAFFIC, brk: CITY.brk, AU, CITY, PARKED, RND, get CITYFX() { return CITYFX; }, get DRONES() { return DRONES; }, setLook, LOOKS };
}
// ?piezas: parrilla de miniaturas de cada pieza en cada clase (revisar encajes de un vistazo tras cada cambio)
if (/[?&]piezas/.test(location.search)) {
  closeSel(); selFirst = false; start.hidden = true;
  const pv = document.createElement('div'); pv.id = 'piezas'; document.body.append(pv);
  let job = 0;
  const show = cl => {
    const P = CLASES[cl].p, my = ++job, todo = [];
    pv.innerHTML = '<div class="hd"><h2>PIEZAS</h2>' + Object.keys(CLASES).map(c => `<button data-c="${c}"${c === cl ? ' class="on"' : ''}>${CLASES[c].label}</button>`).join('') + '</div>'
      + Object.entries(P).filter(([, l]) => l && l.length > 1).map(([k, l]) => `<h3>${k}</h3><div class="g">` + l.map(v => { todo.push({ clase: cl, ...CLASES[cl].base, ...(k === 'cuerpo' ? bodySet(cl, v) : {}), [k]: v }); return `<figure><img alt="" data-i="${todo.length - 1}"><figcaption>${v}</figcaption></figure>`; }).join('') + '</div>').join('');
    const imgs = pv.querySelectorAll('img[data-i]'); let i = 0;
    const step = () => { if (my !== job) return; for (const t = performance.now(); i < todo.length && performance.now() - t < 12; i++) imgs[i].src = snapCar(todo[i]); if (i < todo.length) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  pv.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) show(c.dataset.c); });
  show(new URLSearchParams(location.search).get('piezas') || 'deportivo');
}
if (/[?&]autotest/.test(location.search)) { closeSel(); selFirst = false; running = true; start.hidden = true;
  if (/autotest=ciudad/.test(location.search)) import('./flow-test.js').then(m => {   // recorridos de la ciudad en vez de carreras
    const FT = m.createFlowTest({ K, getS: () => S, step, clearHitstop: () => { hitstop = 0; }, placeAt, railAt, rails, surfs, boxes, reindex, PIECES });
    FT.begin(); ATS.frame = FT.frame; ATS.run = true;
  });
  else if (/autotest=circuitos/.test(location.search)) import('./circuit-test.js').then(m => {   // circuitos de zona enteros
    const CT = m.createCircuitTest({ K, getS: () => S, step: dt => { step(dt); teleported = false; }, clearHitstop: () => { hitstop = 0; }, placeAt, NAV, reindex, boxes, surfs, rails }); CT.begin(); ATS.frame = CT.frame; ATS.run = true;
  });
  else if (/autotest=duelos/.test(location.search)) import('./duel-test.js').then(m => {   // duelos con los rivales de la ciudad
    const DT2 = m.createDuelTest({ K, getS: () => S, step: dt => { step(dt); nav(dt); teleported = false; }, clearHitstop: () => { hitstop = 0; }, placeAt, RIV, RETO, reindex, boxes, surfs, rails, ring: RING, railAt }); DT2.begin(); ATS.frame = DT2.frame; ATS.run = true;
  });
  else ATS.begin();
}
