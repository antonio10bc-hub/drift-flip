// Drift Flip · monta el norte del mapa: el nudo, el aeropuerto con todo lo que se mueve en él, sus carteles y sus letras.
import * as THREE from 'three';
import { skinAll } from '../render/floor.js';
import { LINK_Z0, CIRCUITS } from './city-grid.js';
import { bake, rebake } from '../core/bake.js';
import { cullCopies } from '../render/still.js';
import { makeHoloLetters } from './holo-letters.js';
import { fixRails, AIR_RAILS } from './flow-fixes.js';
import { RAIL } from '../render/looks.js';
import { joinBrk } from './map-kit.js';
import { V } from '../core/vec.js';
import { seedAt } from '../core/seed.js';
import { S, AIR, LIVE } from '../game/state.js';

export async function mountNorth({
  AIR_MOD, FONTS, camera, grad, BOX, HULL, mat, glow, part, cityWorld, boxes, surfs, rails, railPath, railGeo, arcPts, railAt, railNear, buildRails,
  groundH, CITY, VISTAS, cones, cone, drawPoly, spawn, AU, pop, addCombo, showTrick, grabRail, turboKick, ZCOL, ZNAME, linkPieces, firstOf, useNav, NAV,
  buildPorticos, swapSets, SIGN_SC, makeSign,
}) {
  // ================= EL NORTE: el nudo (src/city/city-link.js) y el aeropuerto (src/airport/airport.js), que se cargan aparte y se montan con la ciudad ya terminada =================
  // Va en airGroup, dentro del mundo de la ciudad: se ve, se oculta y se graba con ella. Se construye con las listas vacías y al final se suman a las de la ciudad.
  function letterPos(L) { const q = railAt(L.rail, L.at); L.off = !!L.rail.off || q.h > 300; L.x = q.x; L.y = q.h + 1.9; L.z = q.z; }   // sobre su barra, vaya donde vaya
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
    const { buildAirport, makeJumbo, makeLinkTrain, AIR_ZONES, LINK_ZONES, AIR_CIRCUITS_W, AIR_ZC, LINK_CIRCUIT, ARENA_ZONES, ARENA_CIRCUITS, arenaPieces } = AIR.mod;
    const city = swapSets({ b: [], s: [], r: [] }, false), nCone = cones.length; LIVE.world = airGroup;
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
    if (LIVE.LIGHT_C) AIR.O.setNight(LIVE.LIGHT_C.night ?? (LIVE.LIGHT_C.win ? 1 : 0));
    const zones = ['nudo', ...AIR_ZONES, ...LINK_ZONES, ...ARENA_ZONES], r0 = city.r.length;
    for (const p of A.pieces) { p.r0 += r0; p.r1 += r0; }   // sus barras van detrás de las de la ciudad
    NAV.pieces.push(...A.pieces, ...arenaPieces()); NAV.zones.push(...zones); linkPieces(NAV.pieces, { ...CIRCUITS, ...AIR_CIRCUITS_W, ...ARENA_CIRCUITS, nudo: LINK_CIRCUIT, spurs: { cells: [...CIRCUITS.spurs.cells, ...AIR.mod.AIR_SPURS_W.cells], to: [...CIRCUITS.spurs.to, ...AIR.mod.AIR_SPURS_W.to] } });
    NAV.first = firstOf(NAV.pieces, NAV.zones); useNav(NAV);
    const before = new Set(airGroup.children); buildPorticos(zones, LIVE.ZFIRST, airGroup); const gates = airGroup.children.filter(o => !before.has(o));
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
    for (const o of [...LIVE.EX.signs.map(s => s.g), ...AIR.signs.map(s => s.g), ...gates]) if (o?.parent === airGroup || o?.parent === cityWorld) lot(o, 420);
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
    AIR.cull = () => { if (LIVE._booted) { SMALL ||= small([]); cullSmall(); } const p = camera.position; cullMoving(p); for (const L of lots.values()) { const [x, z, far] = L.userData.at; L.visible = Math.hypot(p.x - x, p.z - z) < far; } };
    skinAll(airGroup);   // la misma textura que la ciudad (src/render/floor.js)
    const north = swapSets(city, false); LIVE.world = cityWorld;
    boxes.push(...north.b); surfs.push(...north.s); rails.push(...north.r);
    airGroup.updateMatrixWorld(true); for (const o of airGroup.children) if (!o.userData.dyn) o.traverse(q => { if (!q.userData.dyn) q.matrixAutoUpdate = false; });
  }
  // ---- letras de AEROPUERTO, de la más fácil a la más difícil: cada una va sobre una barra señalada, y muchas se mueven con ella ----
  {
    const by = l => rails.find(r => r.label === l), WA = LIVE.EX.WA, RS = [[rails.find(r => r.bag), .25], [by('¡AVIÓN RODANDO!'), .5], [by('¡TREN DEL AEROPUERTO!'), .6], [by('¡CORREO AÉREO!'), .6], [AIR.H.ring, null], [by('¡AVIÓN COLGADO!'), .5], [by('¡LOMO DEL AVIÓN!'), .55], [by('¡LANZAMIENTO!'), .5], [by('¡TIROLINA A LA TERMINAL!'), .45], [rails.find(r => r.sqd === 0), .6]];
    RS.forEach(([r, f], i) => {
      if (!r) { console.warn('Drift Flip: letra', WA.w[i], 'de AEROPUERTO sin su barra'); return; }
      const at = f == null ? railNear(r, 200, 837).s : r.len * f, L = { i, W: WA, ch: WA.w[i], col: 0x2fd8ff, a: WA.got.has(i) ? 0 : 1, rail: r, at, x: 0, y: 0, z: 0, key: -1 };
      LIVE.EX.letters.push(L); letterPos(L);
    });
    LIVE.EX.holo = makeHoloLetters(cityWorld, LIVE.EX.letters, FONTS);
  }

  return { airGroup, letterPos };
}
