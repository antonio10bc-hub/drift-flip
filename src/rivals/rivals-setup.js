// Drift Flip · duelos de barrio, reto del día, su presentación de cine y los coches que hablan.
import { createCourseFx } from './course-fx.js';
import { createCarTalk } from './car-talk.js';
import { makeCar } from '../car/car.js';
import { CELL } from '../city/city-grid.js';
import { createRivals } from './rivals.js';
import { createReto } from './reto.js';
import { createDuelFilm } from './duel-film.js';
import { createFinalFilm } from './final-film.js';
import { createBossTalk } from './boss-talk.js';
import { angDiff } from '../core/math.js';
import { V } from '../core/vec.js';
import { $ } from '../core/dom.js';
import { G } from '../game/constants.js';
import { S, pressed, N, RACE, LIVE } from '../game/state.js';

export function setupRivals({
  RND, scene, camera, IS_TOUCH, part, sky, cityWorld, boxes, surfs, rails, railAt, groundH, RING, TRAFFIC, CAR, tilt, spawn, AU, casaRival, casasUp,
  MSLOW, railRestoreAll, bigHit, camPos, camLook, camYaw, pop, STATS, ZCOL, ZNAME, pieceAt, METER, placeAt, retoReady, LCARS, front, LATE,
}) {
  const guideTo = (k, aim, p) => { if (!k) { if (N.guide?.riv) N.guide = null; } else if (N.guide?.riv === k && N.guide.p === p) N.guide.to.entry = aim; else N.guide = { riv: k, p, to: { ...p, entry: aim }, off: 0, t: 0, dead: false }; };   // flecha por el recorrido de un duelo o del reto; k: de quién es · p: la pieza que toca (el minimapa la marca)
  const COURSEFX = createCourseFx({ portrait: () => camera.aspect < 1, group: cityWorld, cell: CELL, pieces: () => LIVE.PIECES, surfs, rails, boxes, railAt, drawEmblem: (...a) => LIVE.RIV.drawEmblem(...a) });
  const near = v => { camera.near = RND.post.uniforms.uNear.value = v; }, FILMS = !/[?&]autotest/.test(location.search);
  const talk = FILMS && createBossTalk({ AU, LCARS, front, pressed, pad: i => LATE.PAD.name(i) }), CEROC = '#ff4257';   // los jefes hablan
  const duelFilm = FILMS && createDuelFilm({ scene, camera, sky, S: () => S, pressed, touch: IS_TOUCH, sfx: (...a) => AU.sfx(...a), duck: (k, d) => AU.duckMusic(k, d), emblem: id => LIVE.RIV.emblemSvg(id), sign: (...a) => LATE.CARTEL.put(...a), holo: dt => COURSEFX.grow(dt),
    near,
    grid: o => { const g = o.grid?.(); if (g) { placeAt(g); o.h = g.yaw; } const h = o.h; S.yaw = camYaw.v = h; S.vx = S.vz = S.w = S.trauma = S.camOcc = 0; MSLOW.t = 0; camPos.set(S.x - Math.sin(h) * 7, S.y + 3.2, S.z - Math.cos(h) * 7); camLook.set(S.x + Math.sin(h) * 3, S.y + 1.1, S.z + Math.cos(h) * 3); LATE.syncPrevPose(); },   // los dos en la salida, mirando al recorrido, y él un poco por detrás (line, en src/rivals/rivals.js)
    go: h => { S.vx = Math.sin(h) * 15; S.vz = Math.cos(h) * 15; } });
  // te sube a una barra, ya deslizando
  const mount = (r, t, dir, spd) => { const q = railAt(r, t), yaw = Math.atan2(q.dx * dir, q.dz * dir); placeAt({ x: q.x, z: q.z, y: q.h + 1, yaw }); Object.assign(S, { y: q.h - .25, camRef: q.h, grounded: false, trauma: 0, vx: Math.sin(yaw) * spd, vz: Math.cos(yaw) * spd, railChain: 0, lastRail: null, railTrick: false, grind: { r, dir, t: ((t % r.len) + r.len) % r.len, spd, slide: false, side: 1, back: false, axle: 0, bal: 0, balV: 0, time: 0 } }); hold(yaw); };
  const hold = h => { const D = 7 + Math.max(0, (S.grind?.spd || 0) - 30) * .07; camYaw.v = h; S.trauma = S.camOcc = 0; S.camLast = null; S.camRef = S.y; camPos.set(S.x - Math.sin(h) * D, S.y + 3.2, S.z - Math.cos(h) * D); camLook.set(S.x + Math.sin(h) * 3, S.y + 1.1, S.z + Math.cos(h) * 3); LATE.syncPrevPose(); };
  const finFilm = FILMS && createFinalFilm({ scene, camera, sky, S: () => S, pressed, touch: IS_TOUCH, sfx: (...a) => AU.sfx(...a), duck: (k, d) => AU.duckMusic(k, d), near, railAt, spawn, V, hold, talk: lines => talk.start({ def: LIVE.RIV.cero, color: CEROC, lines }), talking: () => talk.busy, hush: () => talk.stop(), horn: () => AU.sfx('claxon', LIVE.RIV.cero.cfg.claxon), cast: (o, dt) => LIVE.RIV.cast(o, dt) });
  if (FILMS) { const A = [talk, duelFilm, finFilm]; LIVE.DFILM = { talk, start: o => { if (o.habla) talk.start({ def: o.habla, color: o.color, lines: o.lines, delay: .42, cine: true, done: () => duelFilm.start({ ...o, lead: 0 }) }); else duelFilm.start(o); }, final: o => { duelFilm.stop(); talk.stop(); finFilm.start(o); }, step(dt) { for (const f of A) f.step(dt); }, stop() { for (const f of A) f.stop(); }, key(e) { for (const f of A) f.key(e); }, skip() { for (const f of A) f.skip(); }, get on() { return talk.on || duelFilm.on || finFilm.on; }, get busy() { return talk.busy || duelFilm.busy || finFilm.on; }, get t() { return finFilm.on ? finFilm.t : duelFilm.t; }, fin: finFilm }; }
  const finale = o => { if (finFilm) return LIVE.DFILM.final(o); o.mount?.(); o.done(); };
  const filmKit = { film: o => { if (LIVE.DFILM) return LIVE.DFILM.start(o); const g = o.grid?.(); if (g) placeAt(g); }, unfilm: () => LIVE.DFILM?.stop(), says: o => talk && talk.start(o), name: z => ZNAME[z], result: { show: o => LATE.RESULT.show(o), ready: (id, cfg) => LATE.RESULT.ready(id, cfg) }, rookie: () => LATE.rookie() };   // el cartel de fin de carrera (src/hud/result.js) · rookie: aún no ha ganado a CHISPA
  LIVE.RIV = createRivals({ ...filmKit, scene, camera, body: () => { let o = tilt; while (o.parent !== scene) o = o.parent; return o; }, hush: () => LATE.BARRIOS.title || LATE.RESULT.on || LIVE.EX.word.on, solo: () => LIVE.EX.word.on, fx: COURSEFX, group: cityWorld, makeCar, part, pieces: () => LIVE.PIECES, boxes, rails, groundH, gravity: G, railAt, ring: RING, ring2: () => rails.find(r => r.vuelta), mount, finale, tip: k => finFilm && finFilm.tip(k), car: () => S, spawn, V, angDiff, sfx: (...a) => AU.sfx(...a), pop, traffic: TRAFFIC, healRails: () => { railRestoreAll(); casasUp(); }, casa: casaRival, meter: METER, stats: STATS,
    slow: (x, y, z, soft) => { if (soft) MSLOW.t = Math.max(MSLOW.t, .35); else bigHit(x, y, z, 1); }, score: n => { LIVE.score += n; }, color: z => ZCOL[z] || '#fff', inside: (x, z) => pieceAt(x, z)?.zone,
    el: { hud: $('duel'), card: $('riv') }, changed: z => LATE.TOUR.won(z),
    guide: guideTo });
  LIVE.RETO = createReto({ ...filmKit, fx: COURSEFX, color: z => ZCOL[z], group: cityWorld, part, riv: LIVE.RIV, spawn, V, angDiff, placeAt, sfx: (...a) => AU.sfx(...a), pop, healRails: () => { LIVE.MEGA?.restoreAll(); railRestoreAll(); casasUp(); }, score: n => { LIVE.score += n; }, meter: METER, stats: STATS, guide: guideTo, groundH, cfg: () => CAR.cfg, tilt: () => tilt.rotation, name: z => ZNAME[z], btn: $('rtb'), ready: retoReady });
  $('rtb').addEventListener('pointerdown', e => { e.preventDefault(); LIVE.RETO.again(S); });
  // quién puede hablar ahora mismo (src/rivals/car-talk.js): solo los jefes de zona, los que ya has vencido y el de tu duelo
  const TALK = createCarTalk({ group: scene, S: () => S, cars: () => {
    if (RACE.on) return [];
    if (LIVE.RIV.duel || LIVE.RETO.on || LIVE.RIV.ring) return LIVE.RIV.duel ? [{ ref: LIVE.RIV.duel.r, o: LIVE.RIV.duel.r.C.car, h: 2 }] : [];
    return LIVE.RIV.list.filter(r => r.on && r.C && LIVE.RIV.beaten(r.z)).map(r => ({ ref: r, o: r.C.car, h: 2.2, name: r.def.name, color: ZCOL[r.z] || '#fff', line: r.def.say[3] }));
  } });

  return { COURSEFX, TALK };
}
