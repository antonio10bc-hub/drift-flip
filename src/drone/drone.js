// Drift Flip · el modo dron, regalo de CERO (DISENO.md §30): la X engancha tu coche a una carcasa con cuatro rotores y vuelas de verdad por la ciudad, con misiles.
// Se ve con shell.js, dispara con missiles.js y enseña los mandos con drone-hud.js. Mientras vuelas, fly() sustituye a la conducción en drive.js; al soltarlo el coche cae con la física de siempre.
import { TOP } from '../game/constants.js';
import { SET } from '../game/saved.js';
import { V } from '../core/vec.js';
import { clamp, rnd, smooth, TAU } from '../core/math.js';
import { S, K, pressed, RACE, GR, LIVE } from '../game/state.js';
import { JOY } from '../input/mobile.js';
import { createShell } from './shell.js';
import { dronNow, dronFly, skinNow, setSkin } from './drone-list.js';
import { makeCar } from '../car/car.js';
import { createMissiles } from './missiles.js';
import { createFoes } from './foes.js';
import { createGraze } from './graze.js';
import { createDroneHud } from './drone-hud.js';
import { createRun } from './run.js';
import { createFlyGuide } from './fly-guide.js';

const CALM = { lv: 0, boss: 0 };
const ON = 1.5, OFF = .55, REV = 18, R3 = 2.9, HIGH = 1.7, HOVER = 1.5, PUSH = .14, SLIDE = 2.7, ARC = 1.7, WIND = .24, OUT = 5.6, HOLD = .35, HULLS = 3;   // s de montar y de soltar · m/s marcha atrás · m de radio con los rotores puestos · alto del coche con rotores · m sobre el suelo, como poco · s que tarda el tonel en dar su empujón, lo que se frena y m que sube en arco · rad que coge de carrerilla hacia el otro lado y rad/s con los que sale, que el muelle frena pasándose un poco · s con la R pulsada hasta que empieza a cargarse el misil enorme · misiles que aguanta. Lo que cambia de un dron a otro, en drone-list.js

export function createDrone({ scene, camera, CAR, tilt, body, grad, HULL, GB, groundH, edges, ROOF, spawn, dustRing, AU, pop, bankCombo, addCombo, showTrick, DX, wreck, megaShock, megaOn, garageEl, isRP, LCARS, front, part, snapObj, LATE }) {
  const RUN = createRun({ AU, DX, LCARS, front, cero: () => LIVE.RIV?.cero, prize: () => { if (skinNow() === null) { setSkin(false); gift = 2.6; } } }); let gift = 0;   // gift: s hasta ponerte los colores de CERO, la primera vez que cae su gigante
  const shell = createShell({ tilt, body, wheels: CAR.wheels, grad, HULL }), FOES = createFoes({ scene, camera, grad, HULL, SOLID: shell.SOLID, GB, groundH, TOP, spawn, dustRing, AU, pop, score, hurt, DX, rolling: () => rollT < 1, log: RUN.add, say: RUN.say }), GRAZE = createGraze({ scene, GB, spawn, AU, pay }), MIS = createMissiles({ foes: FOES, tilt, scene, camera, grad, HULL, GB, groundH, spawn, dustRing, AU, wreck, megaShock, megaOn }), HUD = createDroneHud({ pad: i => LATE.PAD.name(i) });
  let on = false, k = 0, hide = false, rise = 0, cd = 0, side = 0, mouse = false, tick = 0, topT = 0, cPts = 0, cT = 0, had = null;
  let roll = 0, rollT = 1, next = 0, ac = 0, sway = 0, lag = 0, arc = 0, tT = 0, tCd = 0, dash = false, tapW = -1e4, rT = 0, tic = 0, revT = 0, hp = HULLS, inv = 0, F = dronFly();   // inv: s que no te pueden volver a dar · tonel en marcha: lado, por dónde va (0..1) y el que espera · aceleración hacia delante, que no cambia de golpe · m/s de lado que lleva del tonel, que la cámara no sigue de golpe · m que se queda atrás la cámara · altura del arco · turbo que queda, lo que falta para el siguiente, si se ha pedido y cuándo se pulsó la W · s con la R pulsada y avisos de carga que han sonado
  const GUIDE = createFlyGuide({ scene, camera, sfx: (...a) => AU.sfx(...a), burst: (x, y, z, c, n) => { for (let i = 0; i < n; i++) spawn(c, V(x, y, z), V(rnd(-5, 5) + S.vx, rnd(-2, 5) + S.vy, rnd(-5, 5) + S.vz), rnd(.25, .5), rnd(.1, .2), { basic: true }); }, end: () => HUD.tip(),
    pad: () => ({ u: LATE.PAD.name(0), n: LATE.PAD.name(5), q: LATE.PAD.name(2), e: LATE.PAD.name(1), m: LATE.PAD.name(4), w: `${LATE.PAD.name(7)} ${LATE.PAD.name(7)}` }) });
  function score(name, pts) { RUN.add('', pts); showTrick(name, addCombo(name, pts)); refill(1.5); }
  function refill(s) { if (tCd > 0) tCd = Math.max(.001, tCd - s); }
  function pay(q, r) { score(r ? 'RASANTE CON TONEL' : 'RASANTE', Math.round((60 + 140 * q) * (r ? 2 : 1))); if (r) refill(1); nitro(r ? .8 : .35 + .2 * q, r ? 2 : 1); if (r) LIVE.hitstop = Math.max(LIVE.hitstop || 0, .05); }
  function nitro(s, lv) { tT = Math.max(tT, s); S.boost = tT; S.boostL = Math.max(S.boostL, lv); LATE.turboKick(lv); AU.sfx('turbo', lv); S.pitchV += lv; S.trauma = Math.min(1, S.trauma + .12 * lv); }   // un golpe de turbo que no gasta el tuyo
  function hurt(v) {   // un misil de CERO: empujón y una raya menos; a la tercera, el dron se rompe y el coche cae. null: se han ido, como nuevo
    if (!v) { hp = HULLS; return; } if (inv > 0) return; inv = 1.4; hp--; HUD.hit(); S.trauma = 1; LIVE.hitstop = Math.max(LIVE.hitstop || 0, .05); S.vx += v.x * .25; S.vz += v.z * .25; S.pitchV -= 3; S.leanV += rnd(-4, 4); AU.sfx('crash', 1);
    if (hp <= 0) { burst(V(S.x, S.y + .8, S.z), 40, 14); FOES.calm(); toggle(false); pop('¡TE HAN DERRIBADO!', '#ff4257'); RUN.say('derribo'); }
  }
  const near = [], at = V(), own = () => !!LIVE.RIV?.ceroDone;
  const free = () => own() && LIVE.running && !RACE.on && !LATE.MODES.over && !LIVE.INI && !LIVE.RIV.busy && !LIVE.RETO?.on && !LATE.TOUR.phase && !isRP() && garageEl.hidden && !GR.on && !S.leap;
  function burst(p, n, s) { for (let i = 0; i < n; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, p, V(rnd(-s, s) + S.vx * .6, rnd(0, s), rnd(-s, s) + S.vz * .6), rnd(.2, .45), rnd(.1, .22), { basic: true, g: 18 }); }
  function toggle(v = !on) {
    if (v === on) return; if (v && !free()) { if (own()) { AU.sfx('ui', 'no'); pop('AQUÍ NO PUEDES VOLAR', '#fff'); } return; }
    on = v; F = dronFly(); hp = HULLS; GRAZE.clear(); if (on) { FOES.wait(4); RUN.start(); } else { FOES.stop(); RUN.end(true); } ac = sway = lag = arc = rT = tT = tCd = 0; dash = false; S.boost = S.boostL = 0; HUD.set(on); mouse = false; if (on) { GUIDE.start(); if (!GUIDE.on) HUD.tip(); } else GUIDE.stop();
    if (on) { shell.make(); rise = S.grounded ? 3.5 : 0; if (S.combo) bankCombo(); AU.sfx('dronOn'); }
    else { S.grounded = false; S.airT = 0; S.apex = S.y; S.chute = null; S.chuteCut = false; S.camRef = S.y; MIS.show(false); AU.sfx('dronOff'); burst(V(S.x, S.y + .8, S.z), 16, 7); }
  }
  // edificios: el dron es un cilindro que resbala por las paredes. Devuelve con cuánta fuerza ha dado
  function solid(dt) {
    let imp = 0; const R = .9 + (R3 - .9) * k;
    for (const b of GB.near(S.x, S.z, near)) {
      const y0 = b.y0 || 0; if (b.h < S.y + .7 || y0 > S.y + HIGH) continue;
      const cx = clamp(S.x, b.x - b.hw, b.x + b.hw), cz = clamp(S.z, b.z - b.hd, b.z + b.hd); let dx = S.x - cx, dz = S.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue;
      if (S.prevY + HIGH <= y0 + .05) { S.y = y0 - HIGH; if (S.vy > 6) imp = Math.max(imp, S.vy * .6); S.vy = Math.min(0, S.vy); continue; }   // por debajo de una losa: techo
      let push = R - d; if (d < .01) { const ex = b.hw - Math.abs(S.x - b.x), ez = b.hd - Math.abs(S.z - b.z); dx = ex < ez ? Math.sign(S.x - b.x) || 1 : 0; dz = dx ? 0 : Math.sign(S.z - b.z) || 1; d = 1; push = Math.min(ex, ez) + R; }
      dx /= d; dz /= d; const vn = S.vx * dx + S.vz * dz, m = Math.min(push, Math.max(6, -vn * 1.05) * dt); S.x += dx * m; S.z += dz * m;
      if (vn < 0) { S.vx -= dx * vn * 1.25; S.vz -= dz * vn * 1.25; imp = Math.max(imp, -vn); }
    }
    return imp > 5 ? imp * .7 : 0;
  }
  // un paso de vuelo, en vez del de conducir. Devuelve la fuerza del golpe, como rollStep
  function fly(dt, { thr, brk, sIn }) {
    S.prevY = S.y; S.sinceDone += dt; if (S.grounded) { rise = 3.5; S.grounded = false; }
    S.grind = S.wall = S.lip = S.mag = S.hop = S.manual = S.vflip = S.chute = S.trick = S.trickBuf = S.cat = null; S.apex = null; S.airT = 0; S.chuteCut = true; S.boost = tT; S.boostL = tT > 0 ? 2 : 0; S.camRef = S.y;
    const a = clamp((k - .55) / .4, 0, 1), up = (K.Space ? 1 : 0) - (K.ShiftLeft || K.ShiftRight ? 1 : 0); if (up) rise = 0;
    F = dronFly(); S.w += (S.sSm * 2 * F.turn * (SET.sens / 100) * a - S.w) * Math.min(1, dt * 5.5); S.yaw += S.w * dt;
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), vf = S.vx * fx + S.vz * fz; revT = brk && !thr && vf < 1 ? revT + dt : brk && vf < 1 ? revT : 0; const want = tT > 0 ? F.fast : thr ? F.go : brk && (vf >= 1 || revT > .3) ? -REV : 0,   // frenar para del todo; marcha atrás, si se sigue pisando
      vl = S.vx * -fz + S.vz * fx;
    ac += ((want - vf) * (tT > 0 ? 2.6 : want === F.go && vf > F.go ? .8 : want ? 1.7 : 1) * (a || .5) - ac) * Math.min(1, dt * F.resp * (!want && ac * vf > 0 ? 18 : 4.5));   // los motores tardan un poco en empujar y en frenar: eso es el peso
    const f = vf + ac * dt, sg = Math.sign(sway); sway = sg * clamp(vl * sg, 0, Math.abs(sway));   // contra una pared, el empujón del tonel se acaba ahí
    const sw = sway * Math.exp(-SLIDE * dt), l = (vl - sway) * Math.exp(-1.6 * dt) + sw; sway = sw; lag += (sway * .62 - lag * 2.6) * dt; S.vx = fx * f - fz * l; S.vz = fz * f + fx * l;
    let vT = up * F.lift * a; if (rise > 0 && a > 0) { vT = 5.5; rise -= Math.max(0, S.vy) * dt; }
    S.vy += (vT - S.vy) * Math.min(1, dt * 3); S.x += S.vx * dt; S.z += S.vz * dt; S.y += S.vy * dt;
    let imp = Math.max(solid(dt), edges()); if (k >= 1) GRAZE.step(dt, R3, HIGH, rollT < 1, imp > 1);
    const wet = LATE.inWater(S.x, S.z), h = groundH(S.x, S.z, S.y + .6), lo = (k > .55 ? HOVER * a : 0) + (wet ? Math.max(h, 1.2) : h);
    if (S.y < lo) { S.y = S.y < h ? h : Math.min(lo, S.y + 9 * dt); S.vy = Math.max(0, S.vy); }
    if (S.y > TOP) { S.y = TOP; if (S.vy > 2) { ROOF.hit(); AU.sfx('holoZap', S.x, S.y + 2, S.z); if (topT <= 0) { topT = 4; pop('TECHO DE VUELO', '#8ad8f0'); } } S.vy = -3; }
    topT -= dt; S.pT = clamp(ac * .0064, -.5, .28) + clamp(vf * .003, -.08, .1); S.lT = -S.sSm * .3 * clamp(.35 + Math.abs(vf) / 30, 0, 1);
    // turbo: doble W (o su botón). Un golpe y un segundo largo a toda velocidad; la barra de abajo enseña cuánto falta para el siguiente
    tT = Math.max(0, tT - dt); if (tCd > 0 && (tCd = Math.max(0, tCd - dt)) === 0) AU.sfx('turboReady', 1);
    const go = dash && k > .9 && tCd <= 0; if (dash && !go) AU.sfx('ui', 'no'); dash = false; if (go) { tT = F.tb; tCd = F.wait; S.boost = tT; S.boostL = 2; LATE.turboKick(2); AU.sfx('turbo', 2); S.pitchV += 2.4; S.trauma = Math.min(1, S.trauma + .4); }
    // tonel: Q a la izquierda, E a la derecha, o deslizar hacia ese lado. Da la vuelta entera y aparta unos metros; otro pulsado a medias sale al acabar
    const tk = JOY.trick, q = pressed.KeyQ || tk && (tk === 'front' || tk.endsWith('L')), e = pressed.KeyE || tk && (tk === 'back' || tk.endsWith('R')), shot = pressed.KeyR; pressed.KeyQ = pressed.KeyE = pressed.KeyR = pressed.Digit1 = false; JOY.trick = null;
    if (k > .9) {
      if (q || e) next = q ? -1 : 1;
      if (next && rollT >= 1) { roll = next; next = rollT = 0; if (S.y - h < 4 && up >= 0) { rise = Math.max(rise, 2.5); S.vy = Math.max(S.vy, 7); } AU.sfx('tonel'); }   // cerca del suelo se levanta, para que los rotores no lo toquen
      if (rollT * F.roll < PUSH) { const v = roll * F.dodge * dt / PUSH; sway += v; S.vx -= fz * v; S.vz += fx * v; }
      const y = rollT < 1 ? Math.sin(Math.PI * rollT) ** 2 * ARC : 0; S.y += y - arc; arc = y;   // un tonel de verdad da la vuelta alrededor de una línea: sube y vuelve a su altura
      if (rollT < .9 && tick % 2 === 0) for (const i of [0, 1, 2, 3]) spawn(i % 2 ? 0xffffff : 0x8fe8ff, shell.arm(i), V(S.vx * .25, S.vy * .25, S.vz * .25), rnd(.28, .42), .3, { basic: true });   // las puntas dejan la espiral dibujada
      GUIDE.use('w', tT > 0); GUIDE.use('u', up > 0); GUIDE.use('n', up < 0); GUIDE.use('q', !!q || !!K.KeyQ); GUIDE.use('e', !!e || !!K.KeyE); GUIDE.use('m', !!(shot || K.KeyR || mouse));
    }
    // misiles: la R o el clic. Mantener el clic repite; mantener la R carga el enorme, que sale al soltarla si ya estaba listo
    cd -= dt;
    if (k > .9) { if (tick++ % 2 === 0) MIS.look(V(S.x, S.y + .8, S.z), S.yaw); if ((shot || mouse) && cd <= 0 && MIS.fire(shell.pod(side))) { side ^= 1; cd = F.cd; S.pitchV -= .5; } }
    if (k > .9 && K.KeyR && !MIS.busy) {
      rT += dt; const c = clamp((rT - HOLD) / F.load, 0, 1); MIS.charge(c);
      if (c > tic / 8) { tic++; if (tic > 8) { AU.sfx('misilListo'); S.trauma = Math.min(1, S.trauma + .25); burst(V(S.x, S.y - .4, S.z), 14, 7); } else AU.sfx('misilCarga', tic); }
      if (c >= 1) { tic = 9; S.trauma = Math.max(S.trauma, .2); }
    } else if (rT) {
      if (k > .9 && rT >= HOLD + F.load && !MIS.busy) { MIS.fireBig(); ac = 0; S.vx -= fx * 11; S.vz -= fz * 11; S.pitchV -= 3.2; S.compV += 1.2; S.trauma = Math.min(1, S.trauma + .35); } else MIS.charge(0);
      rT = tic = 0;
    }
    if (S.combo) { if (S.combo.pts !== cPts) { cPts = S.combo.pts; cT = 0; } else if ((cT += dt) > 2.5) bankCombo(); }   // en el aire no hay suelo que lo cobre: se cobra al dejar de romper
    if (h > S.y - 9 && Math.random() < .5 * k) { const g = rnd(0, TAU), r = rnd(2, 4); spawn(wet ? 0xd8f0ff : 0xe8e6e0, V(S.x + Math.cos(g) * r, h + .15, S.z + Math.sin(g) * r), V(Math.cos(g) * 9, rnd(.3, 1.2), Math.sin(g) * 9), .5, rnd(.15, .35), { drag: 2, grow: true }); }   // el aire de los rotores levanta polvo
    return imp;
  }
  function step(dt) {   // en cada paso de física, antes de conducir o volar
    if (inv > 0) inv -= dt;
    if (gift > 0 && (gift -= dt) <= 0) { setSkin(true); pop('¡LOS COLORES DE CERO SON TUYOS!', '#ff4257'); AU.sfx('letraFull'); if (on) { shell.make(); burst(V(S.x, S.y + .8, S.z), 40, 14); dustRing(S.x, S.y, S.z, 22, 12, .9); } }
    if (own() !== had) HUD.own(had = own());
    if (on && !free()) toggle(false); const k0 = k; k = clamp(k + (on ? dt / ON : -dt / OFF), 0, 1); shell.pose(k, LIVE.simT, hide); HUD.step(dt); RUN.step(dt); MIS.step(dt); if (k >= 1) GUIDE.step(dt); if (rollT < 1 && (rollT = Math.min(1, rollT + dt / F.roll)) === 1) S.leanV += roll * OUT; MIS.show(on && k > .9);
    if (on) { shell.clacs.forEach((c, i) => { if (k0 < c && k >= c) { AU.sfx('dronClac', i); burst(shell.arm(i), 12, 6); S.trauma = Math.min(1, S.trauma + .16); S.compV += .6; } }); if (k0 < 1 && k >= 1) dustRing(S.x, groundH(S.x, S.z, S.y + .6), S.z, 22, 12, .9); }
    if (on) FOES.step(dt, k < 1 || GUIDE.on || !LIVE.running); HUD.war(on && FOES.n, hp, HULLS, FOES.threat, on ? FOES.level : 0, FOES.boss);
    ROOF.show(k > 0 && S.y > TOP - 45);
  }
  addEventListener('keydown', e => {   // doble W
    if (!on || e.repeat || e.target.tagName === 'INPUT' || !garageEl.hidden || LIVE.PHOTO?.ph || isRP() || LIVE.DFILM?.on) return;
    if (e.code === 'DronTurbo') dash = true; else if (e.code === 'KeyW' || e.code === 'ArrowUp') { const t = performance.now(); if (t - tapW < 320) { dash = true; tapW = -1e4; } else tapW = t; }
  });
  addEventListener('keydown', e => {
    if (e.code === 'KeyX' && !e.repeat && !garageEl.hidden && e.target.tagName !== 'INPUT') { garageEl.offDron(); return; }
    if (e.code !== 'KeyX' || e.repeat || !own() || e.target.tagName === 'INPUT' || !LIVE.running || LIVE.PHOTO?.ph || LIVE.PHOTO?.fly || isRP() || LIVE.CREATOR?.on || LATE.SEL.on || ['map', 'set', 'garage'].some(i => !document.getElementById(i).hidden) || LIVE.DFILM?.on) return;
    toggle();
  });
  document.getElementById('c').addEventListener('pointerdown', e => { if (on && e.pointerType === 'mouse' && e.button === 0) mouse = true; }); for (const n of ['pointerup', 'blur']) addEventListener(n, () => { mouse = false; });
  // en el taller, con los drones delante: el elegido se monta en el coche y da vueltas. Otro coche u otro dron lo vuelven a montar
  let pk = 0, pid = '', pt = 0, was = 0;   // was: lo montado que estaba al cerrar el taller
  function drop() { toggle(false); garageEl.close(); }   // soltarlo desde el taller abierto en el aire: se cierra y el coche cae
  function preview(dt, show) {
    if (!show) { was = on ? 0 : pk; if (pk) { if (on) { k = pk; shell.make(); } pk = 0; pid = ''; shell.pose(on ? k : 0, LIVE.simT); } return; }
    const id = dronNow() + skinNow() + Object.values(CAR.cfg).join();
    if (on && !pk) { pk = Math.max(k, .01); pid = id; rollT = 1; next = ac = sway = lag = arc = tT = rT = tic = 0; GUIDE.clean(); FOES.hide(); MIS.show(false); ROOF.show(false); }   // abierto volando: sigue puesto, no se vuelve a montar
    const p0 = pk; if (id !== pid) { if (!pid.startsWith(dronNow())) { pk = 0; AU.sfx('dronOn'); } pid = id; shell.make(); }
    pk = Math.min(1, pk + dt / ON); shell.pose(pk, pt += dt); if (pk < 1 || p0 < 1) shell.clacs.forEach((c, i) => { if (p0 < c && pk >= c) AU.sfx('dronClac', i); });
  }
  // el taller se ha cerrado en el suelo con un dron puesto: se sale con él, ya montado (o acabando de montarse)
  function wear() { const k0 = was; was = 0; if (!k0) return false; toggle(true); if (!on) return false; k = k0; shell.pose(k, LIVE.simT); return true; }
  return {
    preview, toggle, drop, wear, unwear: () => AU.sfx('dronOff'), fly, step, TOP, shell, MIS, FOES, RUN, get hp() { return hp; },
    get on() { return on; }, get k() { return k; }, get own() { return own(); },
    get war() { return on ? { lv: FOES.level, boss: FOES.boss ? FOES.rage ? 2 : 1 : 0 } : CALM; },   // para la música
    shot() {   // tu coche con su dron puesto, para la imagen del récord (src/share/chaos-card.js)
      const c = makeCar(part, { cfg: CAR.cfg, persist: false }), s = createShell({ tilt: c.tilt, body: c.body, wheels: c.wheels, grad, HULL }); s.make(); s.pose(1, 0);
      try { return snapObj(c.car, { clear: true, trim: true, px: [960, 600], dir: V(-5, 3.4, 8).normalize() }, c); } finally { s.group.traverse(o => o.geometry?.dispose()); c.dispose(); }
    },
    get roll() {   // giro del tonel, para dibujarlo (drive-view.js): se recuesta hacia el otro lado, da la vuelta y llega con velocidad, que remata el muelle
      if (rollT >= 1) return 0; if (rollT < .16) return -roll * WIND * smooth(rollT / .16);
      const u = (rollT - .16) / .84, u2 = u * u, u3 = u2 * u; return roll * (-WIND * (2 * u3 - 3 * u2 + 1) + 3 * (u3 - 2 * u2 + u) + TAU * (3 * u2 - 2 * u3) + OUT * F.roll * .84 * (u3 - u2));
    },
    get turbo() { return on ? { k: 1 - tCd / F.wait, wait: tCd > 0, run: tT > 0 } : null; },   // para la barra (src/drive/boost.js)
    get sway() { return sway; }, get lag() { return on ? lag : 0; },
    draw(dt) { MIS.draw(); FOES.draw(dt); GRAZE.show(true); GUIDE.draw(dt, tilt.getWorldPosition(at)); }, clean(photo) { if (!photo) FOES.hide(); GRAZE.show(false); HUD.war(0); MIS.show(false); ROOF.show(false); GUIDE.clean(); },   // fotos y repetición: sin mira ni rejilla; los de CERO, solo en la foto (photo)
    pose(v, t) { shell.pose(v, t, hide); }, get shown() { return shell.group.visible || hide; },   // repetición y fotos
    get hide() { return hide; }, set hide(v) { if (v === hide || v && !shell.group.visible) return; hide = v; shell.hide(v); },   // solo se esconde lo que se veía
    park() { if (!on && !k) return; if (on) HUD.set(on = false); RUN.end(false); RUN.clean(); GUIDE.stop(); GUIDE.clean(); FOES.stop(); GRAZE.clear(); HUD.war(0); k = 0; rollT = 1; next = ac = sway = lag = arc = tT = tCd = rT = tic = 0; S.boost = S.boostL = 0; shell.pose(0, 0); MIS.clear(); ROOF.show(false); },   // de golpe: taller, circuitos y menú de mundos
  };
}
