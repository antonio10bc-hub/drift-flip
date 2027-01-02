// Drift Flip · taller: el coche flota quieto en el sitio, cámara orbital y mandos que lo animan.
import * as THREE from 'three';
import { smokeColor, flamePal } from './car-colors.js';
import { SMOKE_COLS as smokeCols } from '../render/particles.js';
import { TAU, clamp, rnd, angDiff, smooth } from '../core/math.js';
import { V } from '../core/vec.js';
import { setSty } from '../core/dom.js';
import { S, K, pressed, GR, LIVE } from '../game/state.js';
import { trickAxis, TR, pickTrick } from '../drive/trick-list.js';
import { MOB } from '../input/mobile.js';
import { toWorld } from './car-space.js';

export function createGarageView({
  camera, post, sky, groundH, CAR, car, tilt, body, wheels, tipL, tipR, exL, exR, tailSet, chuteVis, garageEl, shadow, spawn, TRL, trailSeg, AU,
  camPos, elBal, SPDO, HFX, PORTAL, INTRO, elFlash, elLines, METER,
}) {
  // ---------- taller: el coche flota quieto en el sitio, cámara orbital con el ratón y los controles siguen animándolo ----------
  const OPEN = [.85, .4, 9], SWING = .8;   // vista al abrir (tres cuartos, algo desde arriba) y segundos que tarda la cámara en dar la vuelta hasta ella
  // desde dónde se ve cada pieza: [giro respecto al morro, inclinación, distancia]. Las que no salen se ven desde OPEN
  const VIEW = Object.fromEntries([
    [[Math.PI - .6, .35, 9], 'aleron paraT faldones escape'], [[Math.PI - .3, .9, 8], 'cabina colgante'],
    [[Math.PI / 2, .22, 8.5], 'ruedas neumatico llantaC pinzaC discos altura caida via'],
    [[2.2, .3, 10], 'pintura acabado patron patronC techoC acento lunas'], [[-Math.PI / 2, .12, 9], 'vinilo serLado serCapo serTecho serC dorsal banda placa'],
    [[.25, .1, 8.5], 'faros faroC pilotos extra neon estela neonC neonModo'], [[Math.PI + .7, .08, 8.5], 'motor turbo petardeo claxon humo chispas llama huella tDer tGir tTur'], [[.6, .16, 15], 'holo'], [[.6, .42, 15], 'dron'],
  ].flatMap(([v, ks]) => ks.split(' ').map(k => [k, v])));
  const first = (air = GR.air) => air ? VIEW.dron : OPEN;   // lo primero que se ve: abierto volando, el dron entero
  let seen = OPEN;
  const garageLook = (k, tab) => { const v = VIEW[k] || OPEN; if (tab || v !== seen) GR.tgt = seen = v; };   // al cambiar de fila solo gira si la pieza se ve desde otro lado
  addEventListener('pointerdown', e => { if (!garageEl.hidden && !e.target.closest?.('#garage,#mycars,#circ,#tc')) { GR.drag = [e.clientX, e.clientY]; GR.tgt = null; } });
  addEventListener('pointermove', e => { if (!GR.drag) return; GR.yaw -= (e.clientX - GR.drag[0]) * .008; GR.pitch = clamp(GR.pitch + (e.clientY - GR.drag[1]) * .006, -.35, 1.3); GR.drag = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { GR.drag = null; });
  addEventListener('wheel', e => { if (!garageEl.hidden && !e.target.closest?.('#garage,#mycars,#circ')) { GR.dist = clamp(GR.dist * (1 + Math.sign(e.deltaY) * .1), 4, 16); GR.tgt = null; e.preventDefault(); } }, { passive: false });
  // el coche cabe entero entre los dos paneles: cuanto más estrecho es el hueco o más grande el coche, más lejos se pone la cámara. Va aparte de
  // GR.dist, así que la rueda del ratón sigue acercando lo que se quiera
  const cars = document.getElementById('mycars'), _b = new THREE.Box3(), _m = new THREE.Matrix4(), _bb = new THREE.Box3(); let size = 2.5, sizeOf = '', far = 1;
  function carSize() {   // radio en planta de lo que está montado
    const id = Object.values(CAR.cfg).join(); if (id === sizeOf) return size; sizeOf = id;
    car.updateMatrixWorld(true); _b.makeEmpty(); const inv = tilt.matrixWorld.clone().invert();
    body.traverseVisible(o => { if (!o.isMesh || o.material.transparent) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _b.union(_bb.copy(o.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(inv, o.matrixWorld))); });
    return size = _b.isEmpty() ? 2.5 : Math.hypot(_b.max.x - _b.min.x, _b.max.z - _b.min.z) / 2;
  }
  function fit() {   // volando, los rotores también tienen que caber
    return fitCar() * ((LIVE.DRONE?.on || garageEl.worn) && garageEl.extra !== 'dron' ? 1.4 : 1);
  }
  function fitCar() {
    const a = garageEl.offsetLeft + garageEl.offsetWidth, b = cars && cars.offsetWidth ? cars.offsetLeft : innerWidth, m = innerWidth / 2, half = Math.min(m - a, b - m); if (half < 60) return garageEl.extra ? 1.5 : 1;   // en el móvil los paneles no van a los lados: EXTRAS sale por abajo
    return Math.max(1, (carSize() * innerHeight / 2 / (half * .94 * Math.tan(55 * Math.PI / 360)) + 1) / OPEN[2]);
  }
  const holoOn = () => CAR.cfg.holo !== 'ninguna' && !!LIVE.RIV?.ceroDone;   // la proyección, cuando ya es tuya
  function garageStep(dt) {
    const open = !garageEl.hidden; LIVE.DRONE?.preview(dt, open && (LIVE.DRONE.on || garageEl.worn && !GR.air));
    if (!GR.on) {   // entrar: parar el coche en el suelo y olvidar estados de movimiento
      AU.sfx('garageIn'); GR.on = true; GR.was = { ...CAR.cfg }; GR.hu = CAR.cfg.huella; GR.pitch = .12; GR.trick = null; GR.spin = 0; GR.tgt = null; seen = first(!!LIVE.DRONE?.on);
      S.grind = null; S.trick = null; S.vflip = null; S.drifting = false; S.combo = null; S.manual = null; S.wall = null; S.lip = null; S.airYaw = 0; S.wallRoll = 0; elBal.hidden = true; S.vx = S.vz = S.vy = S.w = 0; S.chute = S.apex = null; S.chK = S.chV = 0; chuteVis(0);
      const h0 = groundH(S.x, S.z, S.y + .6); GR.air = !!LIVE.DRONE?.on; GR.lift = GR.air ? clamp(S.y - h0, 0, 3.2) : 0;   // volando se queda donde está: S.y pasa a ser el suelo que tendría debajo
      S.y = GR.air ? S.y - GR.lift : h0; S.grounded = true; S.pitch = S.lean = 0;
      // taller limpio: fuera textos temporales (turbo +N, trucos…) y efectos de pantalla que se quedarían congelados
      HFX.clear(); setSty(elLines, 'opacity', '0'); elFlash.style.transition = 'none'; elFlash.style.opacity = 0; S.boost = 0; S.trauma = 0;
      // de donde esté la cámara a la vista del taller, girando alrededor del coche por el lado corto
      const v = V(camera.position.x - S.x, camera.position.y - S.y - .6, camera.position.z - S.z), d = Math.max(3, v.length()), y0 = Math.atan2(v.x, v.z);
      far = fit();
      GR.op = { t: 0, y0, p0: Math.asin(clamp(v.y / d, -1, 1)), d0: d / far, dy: angDiff(S.yaw + first()[0], y0) }; INTRO.open();
    }
    INTRO.step(dt); PORTAL.set(open, holoOn() && (GR.tgt?.[2] ?? GR.dist) > 12); car.userData.floor = S.y;
    const thr = K.KeyW, brk = K.KeyS, hb = K.Space;   // en el taller las flechas eligen pieza: se prueba con WASD
    const sIn = (K.KeyA ? 1 : 0) - (K.KeyD ? 1 : 0);
    S.sSm += (sIn - S.sSm) * Math.min(1, dt * (sIn ? 7 : 10));
    for (const [code, q] of [['KeyQ', true], ['KeyE', false]]) if (pressed[code] && open && !GR.trick) { GR.trick = { T: TR[pickTrick(q)], t: 0 }; AU.sfx('trick', trickAxis(GR.trick.T)); }
    pressed.KeyQ = pressed.KeyE = pressed.Space = pressed.KeyP = pressed.KeyO = false;
    GR.spin = hb ? GR.spin * Math.exp(-6 * dt) : clamp(GR.spin + ((thr ? 40 : 0) - (brk ? 30 : 0)) * dt - GR.spin * .6 * dt, -12, 60);   // velocidad virtual de las ruedas
    if (open || !GR.air) GR.lift += ((open ? 3.2 : 0) - GR.lift) * Math.min(1, dt * 4);
    if (!open) { let wear = false;   // salir: caída en picado desde donde flota y aterrizaje con golpe (lo resuelve la física normal)
      const h = groundH(S.x, S.z, S.y + .6); S.y = GR.air ? S.y + GR.lift : h + GR.lift; S.grounded = false; S.vy = GR.air ? 0 : -30; S.airT = 0; S.slam = !GR.air; if (GR.air) { S.apex = S.y; S.camRef = S.y; } else wear = garageEl.worn;   // en el aire: sigue volando o, si ya no lleva el dron, cae con la física de siempre
      { const a = GR.was || {}, b = CAR.cfg, piezas = Object.keys(b).filter(k => a[k] !== b[k]); if (piezas.length) METER.track('car_changed', { clase: b.clase, piezas, cambia_clase: a.clase !== b.clase }); }   // solo qué partes, no los textos de serigrafía
      GR.on = false; GR.op = null; INTRO.close(); PORTAL.set(false); GR.lift = 0; GR.trick = null; GR.show = null; GR.demo = null; TRL.clear(); LIVE.demoT = 0; camPos.copy(camera.position);
      if (wear && LIVE.DRONE.wear()) { S.vy = 0; S.slam = false; }   // con el dron elegido aquí: sales volando desde donde flotaba el coche
      return false;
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
    if (GR.tgt) {   // pestaña o pieza de otro lado: la cámara gira suave hasta su vista (arrastrar o la rueda la sueltan)
      const [dy, tp, td] = GR.tgt, k = Math.min(1, dt * 4), da = ((S.yaw + dy - GR.yaw) % TAU + TAU * 1.5) % TAU - Math.PI;
      GR.yaw += da * k; GR.pitch += (tp - GR.pitch) * k; GR.dist += (td - GR.dist) * k;
      if (Math.abs(da) < .005 && Math.abs(tp - GR.pitch) < .005 && Math.abs(td - GR.dist) < .02) GR.tgt = null;
    }
    if (GR.drag || !open) GR.op = null;
    if (GR.op) { const o = GR.op, O = first(), td = O[2] * (camera.aspect < 1 && !GR.air ? 1.35 : 1); o.t += dt; const k = smooth(Math.min(1, o.t / SWING)); GR.yaw = o.y0 + o.dy * k; GR.pitch = o.p0 + (O[1] - o.p0) * k; GR.dist = o.d0 + (td - o.d0) * k; }
    const F = fit(); far += ((INTRO.on ? Math.max(far, F) : F) - far) * Math.min(1, dt * 6);   // mientras pasan coches a toda velocidad, solo se aleja
    const c = V(S.x, S.y + GR.lift * .55 + .6 + (!holoOn() ? 0 : clamp((GR.dist - 10) / 5, 0, 1) * 1.3), S.z), D = GR.dist * far, up = MOB ? (far - 1) * D * .28 : 0, d = D * Math.cos(GR.pitch);
    const cp = c.clone().add(V(Math.sin(GR.yaw) * d, Math.sin(GR.pitch) * D, Math.cos(GR.yaw) * d));
    const g = groundH(cp.x, cp.z, S.y + 1); cp.y = Math.max(cp.y, (g < S.y + 3 ? g : S.y) + .5);   // una azotea no es suelo: la cámara se queda a su altura, dentro del edificio si hace falta
    if (GR.op) { camera.position.copy(cp); if (GR.op.t >= SWING) GR.op = null; } else camera.position.lerp(cp, Math.min(1, dt * (open ? 8 : 3)));   // lo que tape no la mueve: se abre un portal (src/render/portal.js)
    c.y -= up; camera.lookAt(c);
    camera.fov += (55 - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); sky.position.copy(camera.position);
    post.uniforms.uVig.value = .28; SPDO.speed(0);
    LIVE.demoT += dt;
    if (GR.demo != null) {   // huella recién elegida: se dibuja una rosquilla de muestra en el suelo, bajo el coche
      for (let i = 0; i < 2; i++) { GR.demo += dt * 1.7; for (const k of [0, 1]) { const r = k ? 3.1 : 4.7, x = S.x + Math.sin(GR.demo) * r, z = S.z + Math.cos(GR.demo) * r; trailSeg(k, V(x, groundH(x, z, S.y + .6), z), false); } }
      if (GR.demo > TAU * 1.5) { GR.demo = null; TRL.lift(0); TRL.lift(1); }
    }
    S.skid = hb && GR.spin > 4 ? .5 : 0;
    return true;
  }

  return { garageLook, garageStep };
}
