// Drift Flip · navegación: piezas y barrios, récords de zona, pórticos, flecha guía, teletransporte y circuito en marcha.
import { createArrow } from '../rivals/course-fx.js';
import * as THREE from 'three';
import { districtOf, DISTRICT_NAME, NORTH_LIMIT, LINK_Z0, CELL, CIRCUITS } from './city-grid.js';
import { INK } from '../render/looks.js';
import { createMeter } from '../medir.js';
import { createGarageCall } from '../hud/garage-call.js';
import { clamp, angDiff } from '../core/math.js';
import { WORLD } from '../game/constants.js';
import { S, N, RACE, AIR, LIVE } from '../game/state.js';

export function createNav({ FONTS, scene, part, GB, groundH, CITY, isRP, skLast, TRL, AU, camPos, camLook, camYaw, elBal, pop, mine, loseCombo }) {
  // ---------- navegación: piezas del circuito, minimapa, mapa (Tab), pórticos con récord, guía y reinicios (O / al agua) ----------
  // piezas, zonas y circuitos de todo el mapa (ciudad, nudo y aeropuerto)
  const ZCOL = { parque: '#5ad06a', centro: '#8ad8f0', poligono: '#ff8a30', puerto: '#e86a8a' }, ZNAME = { ...DISTRICT_NAME };
  const sameCell = (a, b) => a[0] === b[0] && a[1] === b[1];
  const pieceAt = (x, z) => LIVE.PIECE_AT.get(Math.round(x / CELL) + ',' + Math.round(z / CELL)) || null;
  function linkPieces(pieces, circ) {   // pieza siguiente del circuito (las sueltas apuntan a su vecina)
    for (const p of pieces) {
      let c; if (p.idx >= 0) { const C = circ[p.zone]; c = p.idx < p.n - 1 ? C.cells[p.idx + 1] : C.closed ? C.cells[0] : C.next; }
      else c = circ[p.zone]?.loose?.find(q => sameCell(q[0], p.cell))?.[2] || circ.spurs.to[circ.spurs.cells.findIndex(q => sameCell(q, p.cell))];
      p.next = c ? pieces.find(q => sameCell(q.cell, c)) : null;
    }
  }
  const firstOf = (pieces, zones) => Object.fromEntries(zones.map(z => [z, pieces.find(p => p.zone === z && p.idx === 0)]));
  function useNav(n) { LIVE.PIECES = n.pieces; LIVE.ZONES = n.zones; LIVE.ZFIRST = n.first; LIVE.PIECE_AT = new Map(LIVE.PIECES.map(p => [p.cell.join(','), p])); }
  const NAV = { pieces: [...CITY.pieces], zones: ['parque', 'centro', 'poligono', 'puerto'] };   // al montar el norte se le suman el nudo y el aeropuerto
  linkPieces(NAV.pieces, CIRCUITS); NAV.first = firstOf(NAV.pieces, NAV.zones); useNav(NAV);
  // zona del mapa en un punto: barrios de la ciudad, el nudo y zonas del aeropuerto
  const areaOf = (x, z) => z < LINK_Z0 ? districtOf(x, z) : AIR.mod.airDistrictOf(x, z);
  const ZREC = (() => { try { return JSON.parse(localStorage.getItem('driftflip.zonas')) || {}; } catch (e) { return {}; } })();
  if (!(ZREC.v >= 2)) delete ZREC.terminal;
  if (!(ZREC.v >= 3)) { delete ZREC.hangares; delete ZREC.carga; }   // circuitos nuevos: su récord empieza de cero
  if (!(ZREC.v >= 4)) { delete ZREC.parque; ZREC.v = 4; }
  const fmtT = t => t == null ? '—' : Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
  const METER = createMeter(), GCALL = createGarageCall({ sfx: () => AU.sfx('pieza', 4), track: METER.track });   // medición mínima (src/medir.js) y la llamada del taller
  // pórtico de salida en la primera pieza de cada zona: sin colisión (no estorba), con cartel del récord
  const PORT = {};
  function drawSign(z) {
    const { cv, tex } = PORT[z], x = cv.getContext('2d');
    x.fillStyle = '#0f0f1b'; x.fillRect(0, 0, 256, 96); x.strokeStyle = ZCOL[z]; x.lineWidth = 6; x.strokeRect(3, 3, 250, 90);
    x.textAlign = 'center'; x.fillStyle = ZCOL[z]; x.font = "30px 'Dela Gothic One', sans-serif"; x.fillText(ZNAME[z], 128, 40, 236);
    x.fillStyle = '#e8c870'; x.font = "18px 'Dela Gothic One', sans-serif"; x.fillText(ZREC[z] == null ? 'MARCA TU RÉCORD' : 'RÉCORD ' + fmtT(ZREC[z]), 128, 74); tex.needsUpdate = true;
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
  buildPorticos(LIVE.ZONES, LIVE.ZFIRST, LIVE.world);
  FONTS.then(() => Object.keys(PORT).forEach(drawSign));
  // flecha guía: solo con un duelo o un reto en marcha (N.guide.riv). La pieza siguiente al ir por libre (N.guide sin riv) se marca nada más que en el minimapa
  const ARROW = createArrow(scene);
  function placeAt(e) {   // teletransporte limpio a una entrada (parado, mirando hacia la pieza)
    S.x = e.x; S.z = e.z; S.yaw = e.yaw; S.y = groundH(e.x, e.z, e.y ?? 1); S.vx = S.vz = S.vy = S.w = 0;
    S.grounded = true; S.trick = S.vflip = S.wall = S.manual = S.grind = S.lip = S.mag = S.skipRail = S.hop = null; S.cat = S.slam = S.elevBail = false; S.chute = S.apex = null; S.chK = S.chV = 0; S.leap = null;
    S.airYaw = S.airT = S.wallRoll = S.pitch = S.lean = 0; S.drifting = false; S.driftT = S.driftScore = 0; S.trauma = .3; S.camRef = S.y; S.camOcc = 0; S.railCd = .3;
    elBal.hidden = true; skLast[0] = skLast[1] = null; TRL.lift(0); TRL.lift(1);
    camYaw.v = e.yaw; camPos.set(S.x - Math.sin(e.yaw) * 8, S.y + 4, S.z - Math.cos(e.yaw) * 8); camLook.set(S.x + Math.sin(e.yaw) * 3, S.y + 1.1, S.z + Math.cos(e.yaw) * 3); LIVE.teleported = true; AU.teleport();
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
    leave(); if (isRP()) LIVE.REPLAY.toggleReplay();
    LIVE.RIV?.cancel(); LIVE.RETO?.cancel(); S.combo = null; N.cur = N.run = N.guide = N.last = null; ARROW.hide();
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
        const t = LIVE.simT - R.t0, rec = ZREC[c.zone] == null || t < ZREC[c.zone];
        if (rec) { ZREC[c.zone] = t; try { localStorage.setItem('driftflip.zonas', JSON.stringify(ZREC)); } catch (e) {} drawSign(c.zone); }
        pop((rec ? '¡RÉCORD ' : 'CIRCUITO ') + ZNAME[c.zone] + (rec ? '! ' : ' ') + fmtT(t), rec ? '#f2c230' : ZCOL[c.zone]); AU.sfx('bank', 1000, rec); N.run = null;
        if (mine()) METER.track('zone_circuit_done', { barrio: c.zone, segundos: +t.toFixed(1), record: rec });
      }
    } else if (c.idx >= 0) N.run = null;
    if (c.next) N.guide = { to: c.next, a: 0, off: 0, t: 0, dead: false };
  }
  function nav(dt) {
    const p = pieceAt(S.x, S.z);
    if (p && Math.hypot(S.x - p.cx, S.z - p.cz) < (p.r ?? 18)) {   // pasa por el centro de la pieza
      if (N.cur !== p) { N.cur = p; if (N.run && N.run.zone !== p.zone) N.run = null; if (p.idx === 0) N.run = { zone: p.zone, k: -1, t0: LIVE.simT }; }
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

  return {
    ZCOL, ZNAME, pieceAt, linkPieces, firstOf, useNav, NAV, areaOf, ZREC, fmtT, METER, GCALL, PORT, buildPorticos, ARROW, placeAt, dropHere, restartPiece,
    nav,
  };
}
