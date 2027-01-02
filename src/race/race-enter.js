// Drift Flip · entrar y salir de un circuito: montaje de la escena, parrilla, récords y coche de cada clase.
import { newSectors } from './sectors.js';
import * as THREE from 'three';
import { seaMat } from '../render/sea.js';
import { makeCar } from '../car/car.js';
import { CLASES } from '../car/classes.js';
import { buildRace } from './race.js';
import { makeRivals } from './racers.js';
import { CIRCUIT_BY_ID, TRACK } from './circuits.js';
import { bake } from '../core/bake.js';
import { $ } from '../core/dom.js';
import { seedAt } from '../core/seed.js';
import { S, N, RACE, LIVE } from '../game/state.js';

export function createRaceEnter({
  RAND, RND, scene, grad, BOX, glow, part, setLook, raceLook, ground, cityWorld, boxes, surfs, rails, reindex, unindex, platform, kicker, slope, tint,
  qp, railPath, railAt, buildRails, groundH, CITY, CAR, carChanged, REC, FXL, spawn, dustRing, clearSkids, clearParts, AU, railRestoreAll, elCombo,
  zoneMsg, METER, ARROW, placeAt, LATE,
}) {
  const LAPS = 3;
  try { const o = JSON.parse(localStorage.getItem('driftflip.circuitos') || '{}'); for (const k in o) if (o[k] && typeof o[k] === 'object') RACE.rec[k] = o[k]; } catch (e) {}
  const rk = () => RACE.cls ? RACE.id + '|' + RACE.cls : RACE.id;   // récords: la carrera libre y cada copa de clase, aparte
  // último coche montado de cada clase: al entrar en la copa de otra clase te lo pone
  const CLSCAR = (() => { try { return JSON.parse(localStorage.getItem('driftflip.porclase')) || {}; } catch (e) { return {}; } })();
  function rememberCar() { CLSCAR[CAR.cfg.clase] = { ...CAR.cfg }; try { localStorage.setItem('driftflip.porclase', JSON.stringify(CLSCAR)); } catch (e) {} }
  // en la copa de otra clase corres con un coche prestado: el tuyo se guarda aparte y vuelve al salir. Si se cierra el juego a medias, al abrirlo ya sale el tuyo (src/car/car.js lee antes 'mio')
  let own = null; const OWNK = 'driftflip.mio'; try { localStorage.removeItem(OWNK); } catch (e) {}
  function setOwn(c) { own = c; try { if (c) localStorage.setItem(OWNK, JSON.stringify(c)); else localStorage.removeItem(OWNK); } catch (e) {} }
  function ownBack() { if (!own) return; const c = own; setOwn(null); CAR.load(c); carChanged(); }
  function cupCar(cls) {   // el coche con el que se corre: el tuyo si es de la clase (o es carrera libre); si no, el último que llevaste de ella
    if (!cls || (own || CAR.cfg).clase === cls) { ownBack(); return; }
    if (CAR.cfg.clase === cls) return;
    if (!own) { rememberCar(); setOwn({ ...CAR.cfg }); } CAR.load(CLSCAR[cls] || { clase: cls, ...CLASES[cls].base }); carChanged();
  }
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
    const city = swapSets({ b: [], s: [], r: [] }, false); LIVE.world = raceGroup;
    seedAt('c:' + id);   // cada circuito con su semilla: siempre igual
    const R = buildRace(def, T, { group: raceGroup, part, kicker, slope, platform, qp, railPath, rails, surfs, M: CITY.M, grad, glow, tint, holo: LIVE.HOLO_M, seed: seedAt });
    boxes.push(...R.solid); buildRails();
    RACE.riv = makeRivals(R, { group: raceGroup, makeCar, part, groundH, railAt, spawn, dust: (x, y, z) => dustRing(x, y, z, 12, 6, .5), sfx: (n, a, ...b) => { if (n === 'honk') AU.sfx('honk', a, ...b); else AU.sfx(n === 'grindOn' ? 'rivalGrind' : 'rivalLand', a.x, a.y, a.z); } });
    Math.random = RAND;
    bake(raceGroup, { geo: BOX, chunk: 160 });   // los rivales y lo que se mueve van marcados como dinámicos
    Object.assign(RACE, { R, id, def, T, grip: def.grip ?? 1, rivCls: null, occ: null, occG: null });
    RACE.set = swapSets(city); LIVE.world = cityWorld;
    if (def.deco) loadDeco(def, R);
  }
  // decorado detallado del circuito (src/race/deco/<id>.js, DISENO.md §17.8): se carga aparte y se monta en cuanto llega, con sus colisiones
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
    LIVE.MEGA?.restoreAll(); railRestoreAll(); LIVE.RIV?.cancel(); LIVE.RETO?.cancel(); LATE.RESULT.hide(); if (LATE.AUTO.on) LATE.AUTO.stop();
    if (RACE.on && RACE.id === id && !RACE.done) raceLeft('reinicia');
    if (RACE.on && RACE.id !== id) exitRace(true);
    buildRaceOnce(id);
    RACE.cls = cls; cupCar(cls); if (RACE.rivCls !== cls) { RACE.riv.restyle(cls); RACE.rivCls = cls; }
    if (!RACE.on) {
      RACE.back = { x: S.x, z: S.z, yaw: S.yaw };
      RACE.city = swapSets(RACE.set); RACE.on = true;
      cityWorld.visible = false; if (WATER) WATER.visible = false; ground.visible = false; raceGroup.visible = true; ARROW.hide(); LIVE.EX.word.hide(); N.cur = N.run = N.guide = null;
      elRace.hidden = false;
    }
    setLook(raceLook(RACE.def));   // cada circuito tiene su luz: un estilo de la ciudad con su ajuste
    clearSkids(); clearParts(); REC.clear(); FXL.clear(); AU.reset();
    raceStart(); zoneMsg(RACE.def.name + (cls ? ' · COPA ' + CLASES[cls].label : ''));
  }
  function exitRace(keep = false) {
    if (!RACE.on) return; if (!RACE.done) raceLeft('sale'); if (LATE.AUTO.on) LATE.AUTO.stop();   // el piloto automático no sigue conduciendo en la ciudad
    RACE.set = swapSets(RACE.city); RACE.on = false; RACE.done = null; RACE.slow = 0; if (LATE.KP.m) LATE.KP.m.visible = false;
    cityWorld.visible = true; if (WATER) WATER.visible = true; ground.visible = true; raceGroup.visible = false; LATE.RHUD.hide();
    setLook(RND.getBase()); clearSkids(); clearParts(); REC.clear(); FXL.clear(); AU.reset();
    if (keep) return; ownBack();
    const b = RACE.back || CITY.spawn; placeAt({ x: b.x, z: b.z, yaw: b.yaw }); S.combo = null; elCombo.hidden = true;
  }
  const raceId = () => ({ circuito: RACE.id, copa: RACE.cls || 'libre' }), raceLeft = how => METER.track('race_left', { ...raceId(), como: how, vuelta: RACE.lapN + 1, segundos: Math.round(RACE.t - (RACE.t0 || 0)) });
  const CD = 3.6, CD_AGAIN = 2.6;   // segundos de semáforo: la primera vez desde el 3; al reintentar, desde el 2
  function raceStart(again) {   // a la parrilla: semáforo, rivales en su sitio, vueltas a cero
    S.combo = null; elCombo.hidden = true;
    placeAt(RACE.R.spawn); RACE.riv.grid();
    Object.assign(RACE, { cd: again ? CD_AGAIN : CD, go: null, lap: null, lapN: 0, cps: 0, idx: -1, last: null, done: null, again: false, slow: 0, resc: null, best: null, padCd: 0, outT: 0, cutI: null, cutT: 0, draft: 0, launch: 0, thrPrev: false, secMask: 0, curSec: [], secs: newSectors() });
    for (const h of RACE.R.hoops) { h.cd = 0; h.hitT = 0; }
    for (const r of RACE.riv.list) r.fin = null;
    RACE.t0 = RACE.t; METER.track('race_started', { ...raceId(), clase: CAR.cfg.clase });
    LATE.GHOST.reset(); LATE.RCAM.reset(); LATE.RHUD.reset(); LATE.RHUD.count(again ? 2 : 3); AU.sfx('count', again ? 2 : 3);
  }
  function raceRespawn(start) {   // P: vuelve a empezar la carrera · O: a la pista, donde estabas
    if (start) { if (!RACE.done) raceLeft('reinicia'); raceStart(true); return; }
    S.combo = null; elCombo.hidden = true; RACE.resc = null;
    const CL = RACE.T.CL, n = CL.length; let i = RACE.T.near(S.x, S.z, RACE.idx); for (let k = 0; k < n && CL[i].gap; k++) i = (i + 1) % n;
    const p = CL[(i + 2) % n]; placeAt({ x: p.x, z: p.z, yaw: p.h, y: p.y + 1 }); RACE.idx = i; AU.sfx('ui', 'part');
  }

  return { LAPS, rk, CLSCAR, rememberCar, keepCar: () => setOwn(null), saveRec, raceGroup, WATER, CALM_SEA, swapSets, enterRace, exitRace, raceId, raceRespawn };
}
