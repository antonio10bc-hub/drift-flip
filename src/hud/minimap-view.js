// Drift Flip · minimapa de la ciudad: arriba a la derecha, gira con el coche.
import { t } from '../i18n.js';
import { CELL, IN } from '../city/city-grid.js';
import { createMinimap } from './minimap.js';
import { drawIcon } from './icons.js';
import { drawGhost } from '../rivals/reto.js';
import { TAU, clamp } from '../core/math.js';
import { $, setSty } from '../core/dom.js';
import { S, N, AIR, LIVE } from '../game/state.js';

export function createMinimapView({ RND, gl, scene, LOOKS, setLook, boxes, rails, car, STAND, ZCOL, ZNAME, pieceAt, areaOf, ZREC, fmtT, LATE }) {
  // minimapa: arriba a la derecha, gira con el coche. Pieza actual, siguiente (contorno amarillo) y barras cercanas
  const mmC = $('mmc'), mmX = mmC.getContext('2d'), mmT = $('mmt'), MMS = mmC.width;
  // minimapa: foto aérea real (src/hud/minimap.js), gira con el coche; pieza siguiente en rojo, letras, objetivos y el coche
  const MMA = createMinimap({ gl, scene, car, stand: STAND, get S() { return S; }, boxes, pieces: () => LIVE.PIECES,
    daylightBake: () => {
      const prevLook = RND.getLook(), dayIdx = LOOKS.findIndex(l => l[0] === 'ACTUAL');
      if (dayIdx >= 0 && prevLook !== dayIdx) setLook(dayIdx); LIVE.INI?.whole(true);   // la foto se hace una vez: con la ciudad entera, aunque se esté generando
      return () => { LIVE.INI?.whole(false); if (RND.getLook() !== prevLook) setLook(prevLook); };
    } });
  function drawMini() {
    const R0 = MMA.R0, s = MMS / (2 * R0), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), o = MMS / 2, x = mmX;
    const P = (X, Z) => { const dx = X - S.x, dz = Z - S.z; return [o + (-dx * fz + dz * fx) * s, o - (dx * fx + dz * fz) * s]; };
    const inV = (a, b, m = 6) => a > -m && a < MMS + m && b > -m && b < MMS + m, INK = '#111', RED = '#ff1f3d';
    x.clearRect(0, 0, MMS, MMS); MMA.base(x, MMS, R0);
    const cur = pieceAt(S.x, S.z) || N.cur, nxt = N.guide && !N.guide.dead ? N.guide.to : cur && cur.next, RN = N.run;
    x.lineCap = x.lineJoin = 'round';
    // territorios: su frontera en el color de cada zona (src/menu/menu.js, los mismos que el mapa del TAB)
    const TZ = LATE.MENU.territories(), FAR = R0 * 1.5 + CELL;
    for (const w of [6, 3]) for (const z in TZ) { let any = false; x.beginPath(); for (const [i, j, k, l] of TZ[z].e) { if (Math.abs((i + k) / 2 * CELL - S.x) > FAR || Math.abs((j + l) / 2 * CELL - S.z) > FAR) continue; any = true; x.moveTo(...P(i * CELL, j * CELL)); x.lineTo(...P(k * CELL, l * CELL)); } if (any) { x.strokeStyle = w > 3 ? INK : LIVE.RIV?.beaten(z) ? LIVE.RIV.mine : ZCOL[z]; x.lineWidth = w; x.stroke(); } }
    // pieza siguiente: sus barras en rojo y su contorno
    if (nxt) {
      x.strokeStyle = RED; x.lineWidth = 2.6;
      for (let i = nxt.r0; i < nxt.r1; i++) { const r = rails[i]; if (!r || r.own) continue; x.beginPath(); r.segs.forEach((g, k) => { const [a, b] = P(g.ax, g.az); k ? x.lineTo(a, b) : x.moveTo(a, b); const [c, d] = P(g.ax + g.dx * g.len, g.az + g.dz * g.len); x.lineTo(c, d); }); x.stroke(); }
      { x.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], k) => { const [a, b] = P(nxt.cx + u * IN, nxt.cz + v * IN); k ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.setLineDash([5, 4]); x.strokeStyle = RED; x.lineWidth = 2; x.stroke(); x.setLineDash([]); }
    }
    const OUT = '#fff';
    for (const L of LIVE.EX.letters) if (!L.W.got.has(L.i) && !L.off) { const [a, b] = P(L.x, L.z); if (inV(a, b, 4)) { x.fillStyle = L.W.css; x.fillRect(a - 3, b - 3, 6, 6); x.strokeStyle = OUT; x.lineWidth = 1.5; x.strokeRect(a - 3, b - 3, 6, 6); } }
    for (const [X, Z, c] of [...LATE.LOC.markers(), AIR.J.marker(), AIR.H.marker(), ...AIR.Q.markers(), ...AIR.C.markers(), ...AIR.X.markers()]) { const [a, b] = P(X, Z); if (inV(a, b)) { x.beginPath(); x.arc(a, b, 4, 0, TAU); x.fillStyle = c; x.fill(); x.strokeStyle = OUT; x.lineWidth = 1.5; x.stroke(); } }
    if (LIVE.RIV) for (const m of LIVE.RIV.marks()) {   // rivales: su emblema; el de tu duelo se queda en el borde aunque salga del mapa
      let [a, b] = P(m.x, m.z); if (m.hot || m.edge) { a = clamp(a, 12, MMS - 12); b = clamp(b, 12, MMS - 12); } else if (!inV(a, b)) continue;
      LIVE.RIV.drawEmblem(x, m.id, a, b, m.hot || m.edge ? 11 : 8, m.zone === 'cero' ? '#fff' : m.won && !m.hot ? '#ff1f3d' : ZCOL[m.zone]);
    }
    const RT = LIVE.RETO && !LIVE.RETO.on && LIVE.RETO.mark(); if (RT) { const [a, b] = P(RT.x, RT.z); if (inV(a, b)) drawGhost(x, a, b, 20, RT.n, RT.done); }   // la salida del reto del día
    for (const f of LIVE.DRONE?.FOES.ships || []) { const [a, b] = P(f.p.x, f.p.z); x.beginPath(); x.arc(clamp(a, 9, MMS - 9), clamp(b, 9, MMS - 9), 6, 0, TAU); x.fillStyle = RED; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.5; x.stroke(); }   // drones de CERO
    drawIcon(x, 'player', o, o, 24);
    const z = cur ? cur.zone : areaOf(S.x, S.z);
    const txt = t(AIR.X.hud() || (RN ? ZNAME[RN.zone] + ' ' + (RN.k + 1) + '/' + LIVE.ZFIRST[RN.zone].n + ' · ' + fmtT(LIVE.simT - RN.t0) : ZNAME[z] + (ZREC[z] != null ? ' · RÉCORD ' + fmtT(ZREC[z]) : '')));
    if (mmT.textContent !== txt) mmT.textContent = txt;
    setSty(mmT, 'color', ZCOL[z] || '#fff');
  }

  return { mmX, MMS, MMA, drawMini };
}
