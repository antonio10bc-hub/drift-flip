// Drift Flip · LA TORRE DE CONTROL y LA ESCUADRILLA: la locura del aeropuerto (DISENO.md §9.5 y §12.1). Coordenadas del mundo.
// La torre: una espiral con tracción sube a la terraza (88 m) y de ella salen dos bajadas: la tirolina a la cubierta de la terminal y EL LANZAMIENTO,
// una barra que cae casi a plomo y endereza abajo a casi 400 km/h (r.vtop: tope propio del nitro; r.v3: velocidad medida a lo largo de la barra).
// La escuadrilla: cada PERIOD segundos pasan seis aviones en fila junto a la torre, rodean el aeropuerto y acaban sobre la cubierta. Al salir del
// lanzamiento, si hay un avión a tiro, el salto se corrige hacia el último que alcances (cuantos más queden por delante, más larga la cadena);
// de cada lomo se salta al siguiente y el primero te deja en la cubierta. Un truco a medias al llegar hace fallar el enganche.
import * as THREE from 'three';
import { AIR_DZ } from './city.js';

const TAU = Math.PI * 2, G = 34, YEL = 0xf2c230, WHITE = 0xf0f2f4, INK = 0x0f0f1b, RED = 0xd83a4a;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const TOWER = { x: -150, z: 934 + AIR_DZ, top: 88 };
const DIR = -.35;   // giro del lanzamiento respecto al este: converge con la fila de aviones
const AE = -Math.PI / 2 + DIR, OX = Math.cos(AE) * 5, OZ = Math.sin(AE) * 5;   // la espiral acaba aquí, mirando ya al lanzamiento
const LAUNCH = [];  // trazado del lanzamiento [x, z, altura]
{
  let u = 4, y = TOWER.top + .25, a = 0; const P = [[u, y]], arc = (R, a1, n) => { const a0 = a; for (let i = 1; i <= n; i++) { const b = a0 + (a1 - a0) * (i - .5) / n, L = R * Math.abs(a1 - a0) / n; u += Math.cos(b) * L; y += Math.sin(b) * L; P.push([u, y]); } a = a1; };
  const run = L => { u += Math.cos(a) * L; y += Math.sin(a) * L; P.push([u, y]); };
  run(11); arc(12, -1.36, 10); run(17); arc(40, .07, 20); run(13); run(13);
  for (const [q, h] of P) LAUNCH.push([TOWER.x + OX + Math.cos(DIR) * q, TOWER.z + OZ + Math.sin(DIR) * q, h]);
}

// K: kit del aeropuerto (airport.js) ya en coordenadas del mundo
export function buildTower(K) {
  const { B, setT, solid, deco, paint, arrow, rail, rails, anchors } = K, { x: X, z: Z, top } = TOWER;
  setT(X, Z, 0, 1);
  // fuste con costillas, sala de control acristalada y terraza (losa: por debajo se pasa)
  solid(9, 72, 9, 0xe4e8ee, 0, 0); for (const s of [-1, 1]) { deco(1.2, 72, 9.4, 0xc4cad4, s * 2.6, 36, 0, 0, false); deco(9.4, 72, 1.2, 0xc4cad4, 0, 36, s * 2.6, 0, false); }
  for (let y = 9; y < 72; y += 9) deco(9.6, .7, 9.6, y % 18 ? 0x3a8ae8 : RED, 0, y, 0, 0, false);
  deco(13, 3, 13, 0xd0d6de, 0, 73, 0); deco(17, 2, 17, 0xe4e8ee, 0, 75, 0); solid(18, 9, 18, 0x2a3a5a, 0, 0, 76.5, true, true);
  for (let k = -8; k <= 8; k += 4) for (const s of [-1, 1]) { deco(.5, 8, .3, WHITE, k, 80.5, s * 9.05, 0, false); deco(.3, 8, .5, WHITE, s * 9.05, 80.5, k, 0, false); }
  for (const s of [-1, 1]) { deco(16, .5, .2, 0xffe29c, 0, 79, s * 9.1, 0, false, true); deco(.2, .5, 16, 0xffe29c, s * 9.1, 79, 0, 0, false, true); }
  solid(23, 1.6, 23, 0xb8bec8, 0, 0, top - 1.6, true, true); deco(23.2, .4, 23.2, RED, 0, top - 1.2, 0, 0, false);
  for (const s of [-1, 1]) { deco(23.2, .3, .3, YEL, 0, top, s * 11.5, 0, false, true); deco(.3, .3, 23.2, YEL, s * 11.5, top, 0, 0, false, true); }
  deco(9, .04, 9, 0x5a5e66, 0, top + .03, 0, 0, false); deco(6, .04, 6, YEL, 0, top + .06, 0, Math.PI / 4, false);
  // antenas y radar en la esquina que no estorba (la gira makeSquadron)
  solid(1, 8, 1, 0x5a5e66, -9.5, 9.5, top); deco(.3, 9, .3, RED, -9.5, top + 12, 9.5); deco(.8, .8, .8, 0xff3030, -9.5, top + 16.8, 9.5, 0, false, true);
  setT(0, 0, 0, 1);
  // SUBIDA: entra recta por el sur y da cuatro vueltas con tracción; la última se abre y entra en la terraza
  const R = 14, N = 96, pts = [[X - 24, Z - R, 1], [X - 12, Z - R, 1.2]];
  const A1 = TAU * 4 + DIR, at = t => { const a = -Math.PI / 2 + t * A1, k = clamp((t - .86) / .14, 0, 1), q = R - (R - 5) * k * k * (3 - 2 * k); return [X + Math.cos(a) * q, Z + Math.sin(a) * q, 1.4 + (top - .2) * Math.min(1, t / .87) - .9 * k]; };
  for (let i = 0; i <= N; i++) pts.push(at(i / N));
  const up = rail(pts, true); Object.assign(up, { lift: 30, metal: true, steady: .5, label: '¡A LA TORRE!', comboName: 'TORRE', comboPts: 300, straight: true });
  up.boosts = [{ a: up.len * .06, b: up.len * .16 }, { a: up.len * .45, b: up.len * .55 }];
  up.kick = { minSpd: 0, stop: true };   // te deja frenado en la terraza (makeSquadron)
  for (let i = 5; i < N * .84; i += 6) { const [px, pz, h] = at(i / N), ex = X - px, ez = Z - pz, D = Math.hypot(ex, ez); B.box(.3, .3, R - 4.5, 0x5a6070, px + ex / D * (R - 4.5) / 2, h - .4, pz + ez / D * (R - 4.5) / 2, Math.atan2(ex, ez), false); }   // ménsulas al fuste
  arrow(X - 30, Z - R, Math.PI / 2); paint(10, .3, YEL, X - 32, Z - R - 2.6); paint(10, .3, YEL, X - 32, Z - R + 2.6);
  // LANZAMIENTO
  const L = rail(LAUNCH.map(p => [...p]), true); Object.assign(L, { metal: true, straight: true, steady: .5, v3: true, vtop: 108, label: '¡LANZAMIENTO!', comboName: 'LANZAMIENTO', comboPts: 500, launch: true });
  L.boosts = [{ a: 15, b: L.len - .5 }];
  for (const f of [.42, .62, .86]) { const [px, pz, h] = LAUNCH[Math.floor(f * (LAUNCH.length - 1))]; for (const s of [-1, 1]) { const qx = px - Math.sin(DIR) * s * 2.2, qz = pz + Math.cos(DIR) * s * 2.2; B.box(.9, h - 1, .9, 0x8a92a0, qx, (h - 1) / 2, qz, -DIR); K.boxes.push({ x: qx, z: qz, hw: .45, hd: .45, h: h - 1, floor: false }); } B.box(.6, .6, 5.2, 0x8a92a0, px, h - 1, pz, -DIR); }
  // TIROLINA a la cubierta de la terminal
  const zip = [], a0 = [X + 3, Z - 10, top + .25], b0 = [-66, 728 + AIR_DZ, 16]; for (let i = 0; i <= 14; i++) { const t = i / 14; zip.push([a0[0] + (b0[0] - a0[0]) * t, a0[1] + (b0[1] - a0[1]) * t, a0[2] + (b0[2] - a0[2]) * t - Math.sin(t * Math.PI) * 9]); }
  Object.assign(rail(zip, true), { label: '¡TIROLINA A LA TERMINAL!', comboName: 'TIROLINA', comboPts: 300, straight: true });
  anchors.push({ type: 'tower', x: X, z: Z });
  return L;
}

// ===================== LA ESCUADRILLA =====================
const N = 6, GAP = 62, V = 40, PERIOD = 105, FIRST = 38, LEN = 30;
const X0 = -1050, ZA = 898 + AIR_DZ, ZB = 640 + AIR_DZ, XC = 110, RC = (ZA - ZB) / 2, SA = XC - X0, SB = SA + Math.PI * RC, SEND = SB + 900;
const LEAD = 2.4;   // s desde que arrancas en la terraza hasta el final del lanzamiento
const LIFE = (SEND + N * GAP) / V;
const lerpK = (v, a, b) => clamp((v - a) / (b - a), 0, 1), sm = k => k * k * (3 - 2 * k);
function pathAt(s, o = {}) {   // posición y rumbo a s metros del principio: recta junto a la torre, media vuelta y recta sobre la cubierta
  if (s < SA) { o.x = X0 + s; o.z = ZA; o.yaw = Math.PI / 2; }
  else if (s < SB) { const a = (s - SA) / RC; o.x = XC + Math.sin(a) * RC; o.z = ZA - RC + Math.cos(a) * RC; o.yaw = Math.PI / 2 + a; }
  else { o.x = XC - (s - SB); o.z = ZB; o.yaw = Math.PI * 1.5; }
  const st = s - (-150 - X0);   // metros desde la torre
  o.y = 43 + 60 * (1 - sm(lerpK(st, -800, -120))) - 17 * lerpK(st, 0, 640) + 70 * sm(lerpK(st, 830, 1500)); o.roll = s > SA && s < SB ? .22 * sm(Math.min(1, (s - SA) / 60, (SB - s) / 60)) : 0;
  return o;
}
export function makeSquadron(H) {
  const { world, part, glow, BOX, bake, railPath, rails, addCombo, showTrick, sfx, spawn, V: V3, grab, railAt, kickFx } = H, S = H.S;
  // un avión: el lomo queda a y = 0, con su barra amarilla; morro hacia +z
  const g = new THREE.Group(), P = (w, h, d, c, x, y, z, hull, m) => part(g, w, h, d, c, x, y, z, hull, m);
  P(3.6, 3.6, 24, WHITE, 0, -2.2, 0); P(3, 3, 3, WHITE, 0, -2.4, 13.2); P(1.8, 1.8, 1.6, WHITE, 0, -2.7, 15.2); P(2.6, 2.8, 4, WHITE, 0, -1.9, -13.6);
  P(3.7, .9, 24, RED, 0, -3, 0, false); P(2.4, .7, .4, 0x2a3a5a, 0, -1.6, 14.6, false);
  for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) P(4.2, .5, 6 - k * 1.3, k === 2 ? RED : WHITE, s * (3.8 + k * 4.1), -2.9, 1 - k * 1.7); P(1.7, 1.7, 3.6, 0xd8dce4, s * 5.4, -4, 2.6); P(.5, 4, 3, RED, s * 4.4, .4, -13.8); }
  P(9.4, .4, 2.8, WHITE, 0, -1.2, -13.8); P(.3, .3, LEN, YEL, 0, .5, 0, true, glow(YEL)); for (const z of [-12, -4, 4, 12]) P(.2, .8, .2, INK, 0, 0, z, false);
  bake(g, { geo: BOX }); g.updateMatrixWorld(true);
  const inst = []; g.traverse(o => { if (!o.isMesh) return; const m = new THREE.InstancedMesh(o.geometry, o.material, N); m.userData.dyn = m.userData.noMini = true; m.frustumCulled = false; m.renderOrder = o.renderOrder; m.userData.base = o.matrixWorld.clone(); inst.push(m); world.add(m); });
  const planes = Array.from({ length: N }, (_, k) => {
    const H2 = LEN / 2; railPath([[0, -H2, 500], [0, 0, 500], [0, H2, 500]], false, true); const r = rails.at(-1);
    Object.assign(r, { own: true, moving: true, dyn: true, steady: .6, metal: true, vx: 0, vz: 0, sqd: k, off: true }); r.kick = { minSpd: 0, fly: () => fly(r) };
    return { k, r, o: {} };
  });
  // semáforo y contador de la terraza, y radar que gira
  const lampG = new THREE.Group(); lampG.userData.dyn = true; world.add(lampG); const T0 = TOWER.top;
  lampG.position.set(TOWER.x + 9.6, T0, TOWER.z + 3.4); lampG.rotation.y = -Math.PI / 2;
  part(lampG, .5, 6.6, .5, 0x2a2a36, 0, 3.3, 0); part(lampG, 5.4, 2.6, .5, 0x1a1a24, 0, 6.6, 0);
  const LM = [0xff3030, 0xffb820, 0x4aff6a].map((c, i) => { const m = new THREE.MeshBasicMaterial({ color: c, fog: false }); const o = new THREE.Mesh(BOX, m); o.scale.set(1.1, 1.1, .3); o.position.set(-1.7 + i * 1.7, 7.1, .3); o.userData.dyn = true; lampG.add(o); return { m, c: new THREE.Color(c) }; });
  const cv = document.createElement('canvas'); cv.width = 96; cv.height = 32; const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1), new THREE.MeshBasicMaterial({ map: tex, fog: false })); scr.position.set(0, 5.9, .27); scr.userData.dyn = true; lampG.add(scr); bake(lampG, { geo: BOX });
  let shown = null; const write = (s, c) => { if (s === shown) return; shown = s; const x = cv.getContext('2d'); x.fillStyle = '#0a0a12'; x.fillRect(0, 0, 96, 32); x.fillStyle = c; x.font = "26px 'Dela Gothic One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 48, 17); tex.needsUpdate = true; };
  const rad = new THREE.Group(); rad.userData.dyn = true; rad.position.set(TOWER.x - 9.5, T0 + 8.4, TOWER.z + 9.5); world.add(rad); part(rad, 7, 1.8, .5, 0xe4e8ee, 0, .6, .6); part(rad, 7, .3, .6, RED, 0, 1.6, .6, false); bake(rad, { geo: BOX });

  const J = { t: PERIOD - FIRST, on: false, warned: false }, E = LAUNCH.at(-1);
  let sq = null, run = null;   // sq: vuelo corregido en marcha { p, t, end }; run: cadena { n, first }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _o = {};
  const sOf = (k, t) => t * V - k * GAP;
  const spot = (k, t, u, o = _o) => { pathAt(sOf(k, t), o); return { x: o.x + Math.sin(o.yaw) * u, y: o.y + .5, z: o.z + Math.cos(o.yaw) * u }; };   // punto a u metros del centro del lomo
  const place = dt => {
    const live = J.t < LIFE; if (live !== J.on) { J.on = live; for (const m of inst) m.visible = live; }
    for (const { k, r, o } of planes) {
      const s = sOf(k, J.t); r.off = !live || s < 0; pathAt(Math.max(0, s), o); const y = r.off ? 500 : o.y, H2 = LEN / 2, sn = Math.sin(o.yaw), cs = Math.cos(o.yaw);
      r.segs.forEach((g, i) => { const u = -H2 + i * H2, ax = o.x + sn * u, az = o.z + cs * u; if (!i && dt > 0) { const vx = (ax - g.ax) / dt, vz = (az - g.az) / dt; if (Math.abs(vx) + Math.abs(vz) < 200) { r.vx = vx; r.vz = vz; } } g.ax = ax; g.az = az; g.ah = y + .5; g.dx = sn; g.dz = cs; });
      r.minx = o.x - 19; r.maxx = o.x + 19; r.minz = o.z - 19; r.maxz = o.z + 19;
      if (live) { _q.setFromEuler(_e.set(0, o.yaw, o.roll)); _m.compose(_p.set(o.x, y, o.z), _q, _s); for (const m of inst) m.setMatrixAt(k, _M.multiplyMatrices(_m, m.userData.base)); }
    }
    if (live) for (const m of inst) m.instanceMatrix.needsUpdate = true;
  }, _M = new THREE.Matrix4();
  // ¿a qué avión se llega saliendo de (x, y, z) hacia (dx, dz) dentro de `wait` s? El de más atrás que esté a tiro: la cadena más larga
  function aim(x, y, z, dx, dz, wait, from = N - 1) {
    if (J.t + wait > LIFE) return null;
    for (let k = from; k >= 0; k--) for (let T = .4; T <= 1.5; T += .05) {
      const p = spot(k, J.t + wait + T, -LEN / 2 + 2.5), ex = p.x - x, ez = p.z - z, D = Math.hypot(ex, ez), vh = D / T;
      if (vh < 58 || vh > 125 || (ex * dx + ez * dz) / D < .82 || Math.abs(p.y - y) > 26) continue;
      return { k, T };
    }
    return null;
  }
  const takeoff = (vx, vy, vz) => { const s = S(); s.lastRail = s.skipRail = s.grind?.r || null; s.grind = null; s.grounded = false; s.vx = vx; s.vy = vy; s.vz = vz; s.w = 0; s.yaw = Math.atan2(vx, vz); s.chuteCut = true; kickFx(); s.boost = Math.max(s.boost, .8); s.boostL = 1; s.trauma = Math.min(1, s.trauma + .3); };
  const steer = (tx, ty, tz, t) => { const s = S(); s.vx = (tx - s.x) / t; s.vz = (tz - s.z) / t; s.vy = (ty - s.y + G * t * t / 2) / t; };
  function toPlane(k, T, rel) { const s = S(); sq = { p: planes[k], t: T, rel }; takeoff(s.vx, 0, s.vz); s.railCd = T + .2; const p = spot(k, J.t + T, -LEN / 2 + 2.5); steer(p.x, p.y - .25, p.z, T); }
  // fin del LANZAMIENTO
  function launch(r) {
    const s = S(), sp = Math.hypot(s.vx, s.vz) || 1, dx = s.vx / sp, dz = s.vz / sp, a = sp > 60 && aim(s.x, s.y, s.z, dx, dz, 0);
    if (a) { run = { n: 0, first: a.k + 1 }; toPlane(a.k, a.T, 48); showTrick('¡A POR LOS AVIONES!', addCombo('LANZAMIENTO', 500)); sfx('catapult', s.x, s.y, s.z); return; }
    takeoff(dx * sp, 11, dz * sp); s.railCd = .4; showTrick('¡SALTO DE LA TORRE!', addCombo('SALTO DE LA TORRE', 400)); sfx('catapult', s.x, s.y, s.z);
  }
  // fin de un lomo: al siguiente avión, o a la cubierta de la terminal
  function fly(r) {
    const s = S(), k = r.sqd, rel = s.grind.spd, o = planes[k].o;
    if (k > 0) {
      const D = GAP - LEN + 2.5 + Math.max(0, LEN / 2 - (s.grind.t - LEN / 2)), T = clamp(D / Math.max(rel, 42), .42, 1);
      s.vx += r.vx; s.vz += r.vz; toPlane(k - 1, T, rel); return true;
    }
    const full = run && run.n >= N; s.vx += r.vx; s.vz += r.vz; const sp = Math.hypot(s.vx, s.vz) || 1;
    const tx = clamp(s.x + s.vx / sp * 60, -80, 85), tz = 596 + AIR_DZ, D = Math.hypot(tx - s.x, tz - s.z);
    if (D < 230) { const T = clamp(D / 62, 1.1, 2.6); takeoff(s.vx, 0, s.vz); s.railCd = .5; steer(tx, 15.6, tz, T); sq = { end: true, t: T, tx, tz }; } else { takeoff(s.vx * .8, 9, s.vz * .8); s.railCd = .4; }
    if (full) showTrick('¡ESCUADRILLA COMPLETA!', addCombo('ESCUADRILLA COMPLETA', 3000)); else showTrick('¡SALTO DEL AVIÓN!', addCombo('PARACAIDISTA', 800));
    run = null; return true;
  }
  const UP = rails.find(r => r.kick?.stop), yawL = Math.atan2(Math.cos(DIR), Math.sin(DIR));
  UP.kick.fly = () => { const s = S(); s.lastRail = s.skipRail = UP; s.grind = null; s.railCd = .3; s.vx = Math.sin(yawL) * 6; s.vz = Math.cos(yawL) * 6; s.vy = 2; s.w = 0; s.yaw = yawL; sfx('grindOff'); showTrick('¡TORRE DE CONTROL!', addCombo('TORRE DE CONTROL', 300)); };
  const LR = rails.find(r => r.launch); LR.kick = { minSpd: 0, fly: () => launch(LR) };
  function update(dt, live) {
    J.t += dt; if (J.t >= PERIOD) { J.t = 0; J.warned = false; }
    place(dt); rad.rotation.y += dt * 1.6;
    const s = S(), near = s && s.z > 374 + AIR_DZ;
    if (live && !J.warned && J.t < 3) { J.warned = true; if (near) { sfx('horn', TOWER.x, 40, TOWER.z); showTrick('¡ESCUADRILLA A LA VISTA!', null); } }
    // semáforo: ámbar mientras vienen (cuenta atrás), verde con los aviones que alcanzas si te tiras ya
    if (s && Math.hypot(s.x - TOWER.x, s.z - TOWER.z) < 90) {
      const a = J.on && aim(E[0], E[2], E[1], Math.cos(DIR), Math.sin(DIR), LEAD), full = (-60 - X0 + (N - 1) * GAP) / V - LEAD, left = Math.ceil(full - J.t), mode = a ? 2 : J.on && left > 0 ? 1 : 0;
      LM.forEach((l, i) => l.m.color.copy(l.c).multiplyScalar(i === mode && (i === 0 || J.t % .5 < .34) ? 1 : .16));
      write(a ? '×' + (a.k + 1) : mode === 1 ? left + 's' : '—', a ? '#4aff6a' : mode === 1 ? '#ffb820' : '#ff3030');
    }
    if (!live || !s) { sq = null; return; }
    if (J.on) for (const { r, o, k } of planes) if (!r.off && Math.hypot(o.x - s.x, o.z - s.z) < 220 && Math.random() < .5) for (const w of [-1, 1]) spawn(k % 3 ? k % 3 > 1 ? 0xffffff : 0xff4a5a : 0x4ac8ff, V3(o.x - Math.sin(o.yaw) * 6 + Math.cos(o.yaw) * w * 5.4, o.y - 4, o.z - Math.cos(o.yaw) * 6 - Math.sin(o.yaw) * w * 5.4), V3(0, .6, 0), 1.8, 1.1, { drag: 1, grow: true });
    if (!sq) return;
    if (s.grind || s.wall || s.grounded || s.chute) { sq = null; return; }
    sq.t -= dt;
    if (sq.end) { if (sq.t > .15) steer(sq.tx, 15.6, sq.tz, sq.t); else sq = null; return; }
    const { p, rel } = sq, tr = s.trick;
    if (sq.t > dt * 1.5) { const q = spot(p.k, J.t + sq.t, -LEN / 2 + 2.5); steer(q.x, q.y - .25, q.z, sq.t); return; }
    sq = null; if (tr && !tr.done && tr.t / tr.T.dur < .5) { s.railCd = .3; return; }   // truco a medias: se pasa de largo
    const q = railAt(p.r, 2.5); s.lastRail = null; s.railCd = 0; s.yaw = Math.atan2(q.dx, q.dz); s.vx = q.dx * (V + rel); s.vz = q.dz * (V + rel);
    grab(p.r, 2.5, q, 0, q.h - .25); s.grind.spd = clamp(s.grind.spd, 44, 72); s.grind.bal *= .4;
    if (run) { run.n++; showTrick(run.n > 1 ? '¡AVIÓN ' + run.n + '!' : '¡ENCIMA DEL AVIÓN!', addCombo('ESCUADRILLA', 300 + 150 * run.n)); }
  }
  J.on = true; place(0);
  return { J, planes, aim, update, get flying() { return sq; }, get run() { return run; },
    next: () => { const w = (-60 - X0 + (N - 1) * GAP) / V - LEAD, now = J.t > w - 1.5 && J.t < w + 3; return { t: now ? 0 : J.t <= w ? w - J.t : PERIOD - J.t + w, now }; },   // s hasta el mejor momento para tirarse de la torre (panel de salidas)
    markers: () => J.on ? planes.filter(p => !p.r.off).map(p => [p.o.x, p.o.z, '#ff8a9a']) : [],
    snap(a) { a.push(J.t); }, show(w, i) { J.t = w[i]; place(0); return i + 1; } };
}
