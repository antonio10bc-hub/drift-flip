// Drift Flip · estado para el sonido en cada fotograma: coche (o la repetición), oyente (cámara) y sitio.
import * as THREE from 'three';
import { createAcoustics } from './acoustics.js';
import { NORTH_LIMIT } from '../city/city-grid.js';
import { clamp } from '../core/math.js';
import { WORLD } from '../game/constants.js';
import { S, K, RACE, GR, LIVE } from '../game/state.js';
import { railMat } from '../drive/trick-list.js';

export function createSoundFrame({ mapEl, setEl, camera, GB, magPos, car, garageEl, isRP, AU, MSLOW, dayNow, LAPS, LATE }) {
  // estado para el sonido: coche (o la repetición) + oyente (cámara) + modo activo (WorldMode)
  const _cd = new THREE.Vector3();
  const spaceAt = createAcoustics(GB), SPACE0 = { cov: 0, wall: 0, pass: 0 };
  function audioFrame(dt) {
    const garage = !garageEl.hidden || GR.on, fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
    const paused = !isRP() && (!mapEl.hidden || !setEl.hidden || !!LIVE.PHOTO.ph || !!LIVE.CREATOR?.paused);   // mapa, ajustes o foto: el juego se para y su sonido también
    const spd = paused ? 0 : Math.hypot(S.vx, S.vz);
    const tk = !S.grounded && !S.grind && S.trick && !S.trick.done ? Math.sin(Math.PI * clamp(S.trick.t / S.trick.T.dur, 0, 1)) : GR.trick ? .6 : 0;
    const bm = S.grind || S.manual || S.lip;
    const c = { dron: paused || garage || LIVE.DFILM?.on && !LIVE.DRONE?.on ? 0 : LIVE.DRONE?.k || 0, spd: garage ? 0 : spd, vf: paused ? 0 : S.vx * fx + S.vz * fz, thr: !paused && !!(K.KeyW || K.ArrowUp), grounded: paused || S.grounded, grind: !paused && !!S.grind, wall: !paused && !!S.wall, slipping: !paused && !!S.slipping, boost: paused ? 0 : S.boost, garage, spin: GR.spin, paused,
      neutral: RACE.on && RACE.cd > 0 || !!LIVE.DFILM?.on,   // semáforo: el coche no se mueve, pero el pedal revoluciona el motor
      skid: paused ? 0 : S.skid || 0, gMat: S.grind ? railMat(S.grind.r) : 0, gSpd: S.grind ? S.grind.spd : 0, gSlide: S.grind && S.grind.slide, wallSpd: S.wall && !paused ? S.wall.spd : 0,
      rot: paused ? 0 : Math.min(1, tk + (S.grounded || S.grind || S.wall || garage ? 0 : Math.abs(S.w) / 6) + (S.vflip ? .3 : 0)), air: !paused && !S.grounded && !S.grind && !S.wall && !garage, balT: bm ? clamp((Math.abs(bm.bal) - .55) / .45, 0, 1) : 0, draft: RACE.on ? Math.max(RACE.draft > 0 ? clamp(RACE.draft / 1.3, 0, 1) : 0, RACE.gust || 0) : 0 };
    camera.getWorldDirection(_cd); const P = car.position, L = camera.position, md = LATE.MODES.active();
    const holo = [[WORLD - P.x, WORLD, P.z], [WORLD + P.x, -WORLD, P.z], [NORTH_LIMIT - P.z, P.x, NORTH_LIMIT], [P.z + 470, P.x, -470]].sort((p, q) => p[0] - q[0])[0];   // muro del límite más cercano
    const sp = isRP() || paused || garage ? SPACE0 : spaceAt(S), surf = md.isRace ? { sabana: 1, alpes: 2 }[RACE.id] || 0 : 0;   // acústica del sitio y firme (1 tierra, 2 nieve)
    const env = { lx: L.x, ly: L.y, lz: L.z, lfx: _cd.x, lfz: _cd.z, cx: P.x, cy: P.y + .6, cz: P.z, replay: isRP(), frozen: garage || LIVE.hitstop > 0 || paused || !!LIVE.DFILM?.on, garage, paused, race: md.isRace,
      cov: sp.cov, wall: sp.wall, pass: sp.pass, surf, wet: LIVE.LIGHT_C ? Math.max(LIVE.LIGHT_C.wet || 0, LIVE.LIGHT_C.rain || 0) : 0, hold: isRP() && !!LIVE.REPLAY.state.pause, slow: RACE.slow > 0 || MSLOW.t > 0,
      rain: LIVE.LIGHT_C ? (LIVE.LIGHT_C.rain || 0) : 0, night: LIVE.LIGHT_C ? (LIVE.LIGHT_C.night ?? (LIVE.LIGHT_C.win ? 1 : 0)) : 0,
      holo: md.isRace ? null : { x: holo[1], y: P.y + 2, z: holo[2], d: holo[0] },
      ...md.audioEnv(L, S, magPos), duel: md.isRace || !LIVE.RIV ? '' : LIVE.RIV.ring || LIVE.DFILM?.on && !LIVE.RIV.duel && LIVE.RIV.boss.on ? 'cero' : LIVE.RIV.duel ? 'duelo:' + LIVE.RIV.duel.r.def.id : LIVE.RETO?.run ? 'duelo' : LIVE.DRONE?.war.boss ? 'cero' : '', fase: LIVE.RIV?.ring ? LIVE.RIV.ring.i + 1 : LIVE.DRONE?.war.boss || 0, war: md.isRace ? 0 : LIVE.DRONE?.war.lv || 0, day: dayNow(), intro: LIVE.INI && LIVE.INI.phase !== 'fin' ? (LIVE.INI.film ? 'genesis' : 'yermo') : '', hush: LIVE.INI?.phase === 'listo', music: !(RACE.on && RACE.cd > 0), mult: S.combo ? S.combo.mult : 0, finalLap: RACE.on && RACE.lapN === LAPS - 1 && !RACE.done };
    if (!md.isRace && LIVE.RIV) AU.musicNear(LIVE.RIV.rival);
    AU.update(dt, c, env, LIVE.REPLAY.state ? LIVE.REPLAY.state.t : LIVE.simT);
  }

  return { audioFrame };
}
