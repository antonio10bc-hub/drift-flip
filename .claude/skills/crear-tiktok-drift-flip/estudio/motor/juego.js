// ADAPTADOR: el único sitio que sabe cómo se llaman las cosas dentro del juego.
// Si el juego cambia y `tiktok.mjs revisar` se queja, se arregla AQUÍ (ALIAS o la función afectada), no en las escenas.
const M = window.__m;
M.vivo = M['game/state'].LIVE;   // los valores sueltos de la partida van dentro de un objeto (src/game/state.js)
export const ALIAS = { simT: ['vivo', 'simT'], running: ['vivo', 'running'], selFirst: ['vivo', 'selFirst'], LIGHT_C: ['vivo', 'LIGHT_C'], TRACK: ['race/circuits', 'TRACK'] };   // nombre que usa el estudio -> [módulo de src/, nombre nuevo]. Ej.: spawn: ['particles', 'emit']

export const CONTRATO = {   // nombre: [para qué, imprescindible]
  THREE: ['biblioteca 3D', 1], scene: ['escena', 1], camera: ['cámara', 1], canvas: ['lienzo del juego', 1], present: ['dibuja un fotograma con el acabado del juego', 1],
  RND: ['tamaño de salida, estilos de luz', 1], setLook: ['cambiar la luz', 1], LOOKS: ['lista de estilos de luz', 0], post: ['viñeta', 0], sky: ['cielo que sigue a la cámara', 0], V: ['vector corto', 0],
  CAR: ['coche del jugador', 1], car: ['malla del jugador', 1], tilt: ['inclinación', 1], body: ['carrocería', 1], wheels: ['ruedas', 1], shadow: ['sombra', 1],
  FACTORY: ['catálogo de vehículos', 1], makeCar: ['crea vehículos', 1], part: ['crea cajas con contorno', 1], rig: ['registra mallas móviles', 1], S: ['estado físico', 1], K: ['teclas', 1],
  spawn: ['partículas', 1], updParts: ['avanza partículas', 1], clearParts: ['borra partículas', 1], clearSkids: ['borra huellas', 1], TRL: ['estelas', 0], trailSeg: ['tramo de estela', 0], carFx: ['efectos del coche', 0], tailSet: ['pilotos', 0], exL: ['escape izq.', 0], exR: ['escape der.', 0], FXK: ['cantidad de efectos', 0], applyLights: ['luces del coche', 0], LIGHT_C: ['luces', 0],
  RACE: ['circuito', 1], enterRace: ['entrar en un circuito', 1], closeSel: ['cerrar el menú', 1], groundH: ['altura del suelo', 0], simT: ['reloj', 1], running: ['jugando', 0], selFirst: ['primer menú', 0], start: ['pantalla de inicio', 0],
  TRACK: ['trazados por id', 1], AU: ['sonido', 1], audioFrame: ['sonido por fotograma', 1],
};
function donde(k) {
  if (ALIAS[k]) return ALIAS[k]; const orden = ['game', ...Object.keys(M).filter(m => m !== 'game')];
  const m = orden.find(m => M[m] && k in M[m]); return m && [m, k];
}
const G = new Proxy({}, { get: (_, k) => { const d = donde(k); return d ? M[d[0]][d[1]] : undefined; }, set: (_, k, v) => { const d = donde(k); if (d) try { M[d[0]][d[1]] = v; } catch {} return true; } });
export default G;
export const falta = () => Object.entries(CONTRATO).filter(([k]) => { try { return G[k] === undefined; } catch { return true; } }).map(([k, [q, imp]]) => ({ nombre: k, para: q, imprescindible: !!imp }));

// un nombre que ya no está en game.js y aparece con valores distintos en varios módulos no se adivina: se fija en ALIAS
export const dudosos = () => Object.keys(CONTRATO).filter(k => !ALIAS[k] && !(M.game && k in M.game)).flatMap(k => { const ms = Object.keys(M).filter(m => k in M[m]); return new Set(ms.map(m => M[m][k])).size > 1 ? [`«${k}» está en ${ms.join(', ')} y no coincide: fija cuál es en ALIAS`] : []; });

export const { THREE } = G, TAU = Math.PI * 2, PI = Math.PI, FPS = 60, W = 1080, H = 1920;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, sm = t => { t = clamp(t); return t * t * (3 - 2 * t); }, out3 = t => 1 - (1 - clamp(t)) ** 3;
export const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// azar con semilla: el mismo vídeo sale igual siempre, aunque se rendericen los planos por separado
let semilla = 7; export const R0 = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 4294967296; };
export const una = (F, k, c, f) => { if (c && !F[k]) { F[k] = 1; f(); } };   // hace f una sola vez cuando se cumple c
export const rnd = (a = 0, b = 1) => a + R0() * (b - a);

let vt = 100, T = null, DIA, base = 0, trauma = 0, recta = null; export const reloj = { get t() { return vt; } };
const { camera, spawn } = G;

// ---- mapa: un circuito (id de CIRCUITS) o 'ciudad' ----
export async function entrar(mapa, look) {
  if (mapa !== 'ciudad' && !(mapa in G.TRACK)) throw new Error(`no existe el mapa «${mapa}». Hay: ciudad, ${Object.keys(G.TRACK).join(', ')}`);
  window.__VID = true; await new Promise(r => setTimeout(r, 200));
  G.closeSel(); G.selFirst = false; G.running = true; if (G.start) G.start.hidden = true;
  await document.fonts.load("40px 'Dela Gothic One'", 'AÑ¡¿º×');
  if (mapa !== 'ciudad') {
    G.enterRace(mapa); const R = G.RACE; for (let i = 0; i < 100 && !(R.R && (!R.R.lo || R.R.lo.every(o => !o.visible))); i++) await new Promise(r => setTimeout(r, 100));
    T = R.T; for (const r of R.riv?.list || []) { r.C.car.visible = false; if (r.sh) r.sh.visible = false; for (const m of r.rig || []) m.visible = false; }
  }
  G.RND.setOut({ w: W, h: H, lines: H / 2 }); performance.now = () => vt * 1000; Math.random = R0; if (G.FXK) G.FXK.humo = 1;
  if (look) { const i = G.LOOKS?.findIndex(l => l[0] === look) ?? -1; if (i < 0) throw new Error(`no existe la luz «${look}». Hay: ${G.LOOKS?.map(l => l[0]).join(', ')}`); DIA = i; } else DIA = G.RND.getLook();
}
// Camino: s = metros a lo largo, off = metros a un lado. En un circuito es su trazado; en la ciudad (o donde quieras), una recta.
export const usaRecta = (x, z, h, y = 0) => { recta = { x, z, h, y }; };
export function P(s, off = 0) {
  if (recta) { const { x, z, h, y } = recta, dx = Math.sin(h), dz = Math.cos(h); return { x: x + dx * s - dz * off, z: z + dz * s + dx * off, y: y + .05, h, dx, dz, lx: -dz, lz: dx, k: 0 }; }
  if (!T) throw new Error('en la ciudad hay que llamar antes a usaRecta(x, z, rumbo)');
  const N = T.N, f = ((s % N) + N) % N, i = Math.floor(f), k = f - i, a = T.CL[i], b = T.CL[(i + 1) % N]; let dh = b.h - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  const h = a.h + dh * k, dx = Math.sin(h), dz = Math.cos(h); return { x: a.x + (b.x - a.x) * k - dz * off, z: a.z + (b.z - a.z) * k + dx * off, y: a.y + (b.y - a.y) * k + .05, h, dx, dz, lx: -dz, lz: dx, k: a.k };
}
export const at = (s, off, y) => { const p = P(s, off); return V(p.x, p.y + y, p.z); };

// ---- vehículos ----
export const cfg = n => { const f = G.FACTORY.find(f => f.name === n); if (!f) throw new Error(`no existe el vehículo «${n}»: mira tiktok.mjs inventario`); return f.cfg; };
export const ACT = {};
export function actor(key, c) {   // vehículo extra, además del protagonista
  const C = G.makeCar(G.part, { cfg: c, persist: false }); C.headM?.color.setHex(0xfff6d8); C.tailM?.color.setHex(0xff2030);
  for (const h of ['h', 't', 'r']) for (const sp of C.halo?.[h] || []) sp.material.opacity = 0;
  const sh = G.shadow.clone(); sh.material = G.shadow.material.clone(); G.scene.add(C.car, sh); G.rig([C.car]);
  C.car.userData.dyn = true; const a = { key, C, car: C.car, tilt: C.tilt, body: C.body, wheels: C.wheels, sh, big: c.clase === 'rarezas' ? 1.5 : 1 }; hide(a); return ACT[key] = a;
}
export const hide = a => { a.car.visible = a.sh.visible = false; };
export const HERO = { key: 'hero', C: G.CAR, car: G.car, tilt: G.tilt, body: G.body, wheels: G.wheels, sh: G.shadow, big: 1 };
export const load = c => { G.CAR.load(c, true); G.AU.setCar?.(G.CAR.cfg); G.S.grind = null; G.S.skid = 0; G.K.KeyW = true; G.applyLights?.(G.LIGHT_C); hide(HERO); HERO.car.scale.setScalar(1); };
// coloca un vehículo: {x,y,z,yaw} + pitch, roll, spin, gy (suelo), v (velocidad), dt, air, drift, boost, steer, lean, bob
export function pose(a, o) {
  const gy = o.gy ?? o.y; a.car.visible = a.sh.visible = true; a.car.position.set(o.x, o.y, o.z); a.car.rotation.y = o.yaw;
  a.tilt.rotation.set(o.pitch || 0, o.spin || 0, o.roll || 0); a.body.rotation.set((o.bp || 0), 0, o.lean || 0); a.body.position.y = o.bob || 0;
  for (const w of a.wheels) { w.sp.rotation.x += (o.v || 0) * (o.dt || 1 / 60) / .36; if (w.front) w.piv.rotation.y = o.steer || 0; }
  const k = clamp(1 - (o.y - gy) / 12, .3, 1); a.sh.position.set(o.x, gy + .06, o.z); a.sh.rotation.z = o.yaw; a.sh.scale.setScalar((.7 + k * .3) * a.big); a.sh.material.opacity = .5 * k;
  if (a === HERO) { const S = G.S; S.x = o.x; S.y = o.y; S.z = o.z; S.yaw = o.yaw; S.vx = Math.sin(o.vh ?? o.yaw) * (o.v || 0); S.vz = Math.cos(o.vh ?? o.yaw) * (o.v || 0); S.grounded = !o.air; S.drifting = !!o.drift; S.boost = o.boost ? 1 : 0; }
}
const HH = .75;   // el origen del coche está en el suelo: en el aire se gira sobre su centro
export function fly(s, off, y, o) { const p = P(s, off), c = Math.cos(o.pitch || 0) * Math.cos(o.roll || 0), sp = Math.sin(o.pitch || 0); pose(HERO, { ...p, x: p.x - p.dx * sp * HH, z: p.z - p.dz * sp * HH, y: p.y + y + HH * (1 - c), gy: p.y, yaw: p.h + (o.yw || 0), v: o.v || 0, dt: 1 / 60, air: 1, ...o }); return p; }
export const L2W = (a, x, y, z) => { const c = Math.cos(a.car.rotation.y), s = Math.sin(a.car.rotation.y), p = a.car.position; return V(p.x + x * c + z * s, p.y + y, p.z - x * s + z * c); };

// ---- atrezo para escenas que no están en el juego ----
export const caja = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); return m; };   // color plano, sin sombra
export const grupo = () => { const g = new THREE.Group(); g.userData.dyn = true; G.scene.add(g); return g; };
export const pieza = (g, w, h, d, c, x, y, z, contorno = true) => G.part(g, w, h, d, c, x, y, z, contorno);   // caja con el material y el contorno del juego

// ---- efectos (partículas del juego) ----
export const FX = {
  trail(gap = false) { if (!G.TRL) return; for (let k = 0; k < 2; k++) { if (gap) { G.TRL.lift(k); continue; } const p = L2W(HERO, k ? -.88 : .88, 0, -1.4); G.trailSeg(k, p); for (let i = 0; i < 2; i++) spawn([0xffe070, 0xff8a20, 0xff4a10][rnd(0, 3) | 0], p.clone().setY(p.y + .15), V(rnd(-2, 2), rnd(2, 5.5), rnd(-2, 2)), rnd(.35, .8), rnd(.12, .3), { basic: true, g: -2 }); } },
  flame(n = 5, pal = [0xffffff, 0xffe070, 0xff8a20]) { const car = HERO.car; car.updateWorldMatrix(true, true); const y = car.rotation.y, fx = Math.sin(y), fz = Math.cos(y); for (const ex of [G.exL, G.exR]) { if (!ex) continue; const p = ex.getWorldPosition(V()); for (let i = 0; i < n; i++) spawn(pal[rnd(0, 3) | 0], p, V(-fx * 11 + G.S.vx * .55 + rnd(-1, 1), rnd(0, 1.5), -fz * 11 + G.S.vz * .55 + rnd(-1, 1)), .2, rnd(.28, .5), { basic: true }); } },
  sparks(p, n, vx = 0, vz = 0, pal = [0xffffff, 0xffe070, 0xffb030]) { for (let i = 0; i < n; i++) spawn(pal[rnd(0, 3) | 0], p, V(vx + rnd(-5, 5), rnd(2, 9), vz + rnd(-5, 5)), rnd(.3, .7), rnd(.08, .18), { basic: true, g: 22 }); },
  ring(p, pal, n = 36, v = 15, vx = 0, vz = 0) { for (let i = 0; i < n; i++) { const a = i / n * TAU; spawn(pal[i % pal.length], p.clone(), V(Math.cos(a) * v + vx, rnd(1, 4), Math.sin(a) * v + vz), .4, rnd(.3, .55), { basic: true }); } },
  smoke(a, n = 1) { for (let i = 0; i < n; i++) spawn([0xffffff, 0xf4f6fa, 0xe8ecf2][rnd(0, 3) | 0], L2W(a, rnd(-1, 1), .3, -1.6), V(rnd(-1.5, 1.5), rnd(1, 2.4), rnd(-1.5, 1.5)), rnd(.5, .85), rnd(.4, .7), { drag: 1.5, grow: true }); },
  streaks(yaw, n = 4, c = 0xffffff) { const fx = Math.sin(yaw), fz = Math.cos(yaw); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = rnd(2.6, 7), q = camera.position.clone().add(V(fx * rnd(6, 26) + Math.cos(a) * r * fz, Math.sin(a) * r * .8 + 1, fz * rnd(6, 26) - Math.cos(a) * r * fx)); spawn(c, q, V(), .2, .06, { basic: true, yaw, stretch: rnd(4, 9) }); } },
  firework(p, c, n = 70) { for (let i = 0; i < n; i++) { const u = rnd(-1, 1), a = rnd(0, TAU), r = Math.sqrt(1 - u * u), v = rnd(24, 31); spawn(i % 4 ? c : 0xffffff, p.clone(), V(Math.cos(a) * r * v, u * v, Math.sin(a) * r * v), rnd(1, 1.7), rnd(1, 1.7), { basic: true, g: 7, drag: 1.3 }); } },
  bits(p, n = 40, v = 14, pal = [0xffe23a, 0xffffff, 0xffc21a]) { for (let i = 0; i < n; i++) spawn(pal[i % pal.length], p.clone(), V(rnd(-v, v), rnd(2, v), rnd(-v, v)), rnd(.7, 1.4), rnd(.3, .65), { basic: true, g: 9, drag: 1.6 }); },
  dust(p, n = 30, v = 9) { for (let i = 0; i < n; i++) spawn([0xffffff, 0xe8e4f0, 0xd0ccdc][i % 3], p.clone(), V(rnd(-v, v), rnd(1, 5), rnd(-v, v)), rnd(.5, .9), rnd(.6, 1.2), { drag: 2, grow: true }); },
  fire(p, n = 4) { for (let i = 0; i < n; i++) spawn([0xffe070, 0xff8a20, 0xff4a10][rnd(0, 3) | 0], p.clone().add(V(rnd(-.8, .8), 0, rnd(-1.4, 1.4))), V(rnd(-.6, .6), rnd(2.5, 6), rnd(-.6, .6)), rnd(.35, .7), rnd(.25, .55), { basic: true, g: -2 }); },
};

// ---- cámara ----
export const shake = k => { trauma = Math.min(1, Math.max(trauma, k)); };
export function cam(pos, look, fov = 60, roll = 0) {
  const tr = trauma * trauma; camera.position.set(pos.x + rnd(-1, 1) * tr * .7, pos.y + rnd(-1, 1) * tr * .7, pos.z + rnd(-1, 1) * tr * .7); camera.lookAt(look.x, look.y, look.z); camera.rotateZ(roll + rnd(-1, 1) * tr * .05);
  camera.fov = fov; camera.updateProjectionMatrix(); G.sky?.position.copy(camera.position);
}
export const view = (s, off, y, s2, off2, y2, fov, roll = 0) => cam(at(s, off, y), at(s2, off2, y2), fov, roll);   // cámara y objetivo en metros del camino
export const orbit = (o, h, ang, dist, up, fov, { ahead = 0, ly = .9, roll = 0, side = 0 } = {}) => { const a = h + ang; cam(V(o.x - Math.sin(a) * dist, o.y + up, o.z - Math.cos(a) * dist), V(o.x + Math.sin(h) * ahead - Math.cos(h) * side, o.y + ly, o.z + Math.cos(h) * ahead + Math.sin(h) * side), fov, roll); };
export const enPantalla = v => { camera.updateMatrixWorld(); v = v.clone().project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };

// ---- lo que llama el director ----
export function reiniciar(s) { G.setLook(DIA); G.clearSkids(); G.clearParts(); for (const k in ACT) hide(ACT[k]); trauma = 0; semilla = s; G.simT = base += 20; G.TRL?.lift(0); G.TRL?.lift(1); HERO.car.scale.setScalar(1); }
export function antes(dt) { vt += dt; trauma = Math.max(0, trauma - dt * 1.9); }
export function despues(dt, extra) { G.simT = G.simT + dt; G.updParts(dt); extra?.(dt); if (HERO.car.visible) { G.carFx?.(dt); G.tailSet?.(false, false, null); } for (const f of (T && G.RACE.R?.anim) || []) f(vt, dt, [], G.S, camera); if (G.post?.uniforms?.uVig) G.post.uniforms.uVig.value = .1; }
export function salida() { G.RND.setOut({ w: W, h: H, lines: H / 2 }); }
export function dibujar() { G.present(); return G.canvas; }

// ---- inventario: listas con nombre de cualquier módulo, sin saber de antemano cuáles hay ----
export function inventario() {
  const out = {}, vistos = new Set(), nom = o => { if (typeof o === 'string') return o; if (Array.isArray(o)) return typeof o[0] === 'string' ? o[0] : null; if (o && typeof o === 'object') for (const k of ['name', 'nombre', 'label', 'title', 'titulo', 'id', 'n']) if (typeof o[k] === 'string' && o[k]) return o[k]; return null; };
  for (const [m, x] of Object.entries(M)) for (const k of Object.keys(x)) { let v; try { v = x[k]; } catch { continue; } if (!v || typeof v !== 'object' || vistos.has(v) || v.isObject3D || v.isMaterial || v.isBufferGeometry || ArrayBuffer.isView(v)) continue; vistos.add(v);
    const esL = Array.isArray(v), e = esL ? v : Object.getPrototypeOf(v) === Object.prototype ? Object.entries(v) : null; if (!e || e.length < 3 || e.length > 400) continue;
    const l = esL ? e.map(nom) : e.map(([q, o]) => o && typeof o === 'object' && nom(o) ? nom(o) : null), ok = l.filter(s => s && s.length < 60 && /\p{L}{2}/u.test(s) && !/\.\.|^[#.\d]|[\/(;=]/.test(s)); if (ok.length < 3 || ok.length < e.length * .7) continue; out[m + '.' + k] = [...new Set(ok)]; }
  if (G.AU?.SFX) out['audio.SFX (sonidos)'] = Object.keys(G.AU.SFX); return out;
}
