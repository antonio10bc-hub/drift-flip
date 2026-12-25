// Drift Flip · piezas del parque: todo se reduce a altura del suelo + muros + barras.
import * as THREE from 'three';
import { Grid, boxAABB, surfAABB, railAABB } from '../core/grid.js';
import { RAIL } from '../render/looks.js';
import { clamp } from '../core/math.js';
import { LIVE } from '../game/state.js';

export function createParkKit({ HULL, RAILM, mat, part, LATE }) {
  const boxes = [], surfs = [], rails = [];
  // rejillas espaciales sobre esas listas (src/core/grid.js): se indexan al terminar de construir y al cambiar de escena
  const GB = new Grid(boxes, boxAABB), GS = new Grid(surfs, surfAABB), GR_ = new Grid(rails, railAABB);
  const reindex = () => { GB.reindex(); GS.reindex(); GR_.reindex(); }, unindex = () => { GB.invalidate(); GS.invalidate(); GR_.invalidate(); };
  const qB = [], qS = [], qR = [], qB2 = [], qS2 = [], qR2 = [], qB3 = [], qS3 = [];   // resultados reutilizados (uno por sitio de consulta: no se pisan)
  // floor: se puede subir encima (plataformas); si no, solo cuenta como suelo si es bajo (bordillos)
  function block(x, z, w, d, h, c = 0x9a9aa4, hull = true, floor = false) { boxes.push({ x, z, hw: w / 2, hd: d / 2, h, floor }); return part(LIVE.world, w, h, d, c, x, h / 2, z, hull); }
  function platform(x, z, w, d, h) {
    block(x, z, w, d, h, 0x9c9ca8, true, true);
    part(LIVE.world, w - .4, .06, d - .4, 0xbcbcc6, x, h + .03, z, false);
    part(LIVE.world, w + .1, .3, d + .1, RAIL, x, h - .15, z, false);   // borde pintado
  }
  function surfGroup(s) { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw; LIVE.world.add(g); return g; }
  // rampa: sube linealmente a lo largo de u desde la altura base b (sirve de salto o para subir de nivel)
  function kicker(x, z, yaw, w, L, H, b = 0, lip = true) {
    const s = { k: 'k', x, z, yaw, w, L, H, b, end: L, s: Math.sin(yaw), c: Math.cos(yaw) }; surfs.push(s);
    const g = surfGroup(s), n = Math.max(10, Math.round(L / 1.2));
    for (let i = 0; i < n; i++) { const h = b + (i + .6) / n * H; part(g, w, h, L / n, i % 2 ? 0xa8a8b2 : 0xb4b4be, 0, h / 2, (i + .5) * L / n); }
    if (lip) part(g, w + .2, .22, .3, RAIL, 0, b + H, L - .15, false, RAILM);
  }
  const slope = (x, z, yaw, w, L, H, b = 0) => kicker(x, z, yaw, w, L, H, b, false);
  // tiñe la última pieza añadida al mundo (rampa, cuarto de tubo) con el color del circuito; los labios amarillos se quedan
  function tint(c) { const g = LIVE.world.children.at(-1); if (!g) return; const c2 = new THREE.Color(c).multiplyScalar(.92).getHex(); let k = 0; g.traverse(o => { if (o.isMesh && o.material !== RAILM && o.material !== HULL && o.material.isMeshToonMaterial) o.material = mat(k++ % 2 ? c : c2); }); }
  // cuarto de tubo: curva circular de radio R casi hasta la vertical, con plataforma detrás
  const qpH = (R, u) => R - Math.sqrt(R * R - u * u);
  function qp(x, z, yaw, w, R) {
    const dm = R * .96, Hc = qpH(R, dm), s = { k: 'q', x, z, yaw, w, R, dm, Hc, end: dm + 3, s: Math.sin(yaw), c: Math.cos(yaw) }; surfs.push(s);
    const g = surfGroup(s), n = 16;
    for (let i = 0; i < n; i++) { const u0 = i * dm / n, u1 = (i + 1) * dm / n, h = qpH(R, (u0 + u1) / 2) + .05; part(g, w, h, u1 - u0, i % 2 ? 0xa4a4b0 : 0xb0b0bc, 0, h / 2, (u0 + u1) / 2); }
    part(g, w, Hc, 3, 0x8e8e9a, 0, Hc / 2, dm + 1.5);
    part(g, w + .1, .32, .32, 0xd8dce6, 0, Hc + .1, dm + .1);
  }
  // barras de grind: polilíneas [x, z, h] (rectas, curvas, en pendiente o cerradas en aro)
  function railPath(pts, closed = false, np = false) { rails.push(railGeo(pts, closed, np)); }   // np: cable sin postes
  function railGeo(pts, closed = false, np = false) {
    if (closed) pts = [...pts, pts[0]];
    const segs = []; let s0 = 0, minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az, ah] = pts[i], [bx, bz, bh] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); if (len < .01) continue;
      segs.push({ ax, az, ah, dx: (bx - ax) / len, dz: (bz - az) / len, dh: (bh - ah) / len, len, s0 }); s0 += len;
      minx = Math.min(minx, ax, bx); maxx = Math.max(maxx, ax, bx); minz = Math.min(minz, az, bz); maxz = Math.max(maxz, az, bz);
    }
    return { segs, len: s0, closed, np, minx: minx - 3.5, maxx: maxx + 3.5, minz: minz - 3.5, maxz: maxz + 3.5 };
  }
  // entradas y salidas a ras del suelo: si un extremo queda entre 0,2 y 2,2 m por encima de lo que hay debajo (suelo, cubierta de barco,
  // tejado...), baja hasta casi tocarlo en los últimos 3,5 m; así llegar de frente nunca es chocar con la punta de la barra
  function taperRail(r) {
    if (r.own || r.closed || r.moving || r.sky) return;
    const pts = r.segs.map(g => [g.ax, g.az, g.ah]), e = r.segs.at(-1); pts.push([e.ax + e.dx * e.len, e.az + e.dz * e.len, e.ah + e.dh * e.len]);
    let changed = false;
    for (const end of [0, 1]) {
      const P = end ? pts : pts.slice().reverse(), [x, z, h] = P[P.length - 1], gh = LATE.groundH(x, z, h);
      if (h - gh <= .2 || h - gh > 2.2) continue;
      const [px, pz] = P[P.length - 2], d = Math.hypot(x - px, z - pz);
      if (d > 4.5) { const k = 3.5 / d; P.splice(P.length - 1, 0, [x + (px - x) * k, z + (pz - z) * k, h]); }
      P[P.length - 1] = [x, z, gh + .12]; changed = true;
      if (end) pts.splice(0, pts.length, ...P); else pts.splice(0, pts.length, ...P.reverse());
    }
    if (changed) Object.assign(r, railGeo(pts, false, r.np));
  }
  const arcPts = (cx, cz, r, a0, a1, h0, h1 = h0, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + (a1 - a0) * t; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r, h0 + (h1 - h0) * t]; });
  function railAt(r, s) {   // punto, tangente horizontal y pendiente en la longitud s
    if (r.closed) s = ((s % r.len) + r.len) % r.len;
    let g = r.segs[0]; for (const q of r.segs) { if (s >= q.s0) g = q; else break; }
    const t = clamp(s - g.s0, 0, g.len); return { x: g.ax + g.dx * t, z: g.az + g.dz * t, h: g.ah + g.dh * t, dx: g.dx, dz: g.dz, dh: g.dh };
  }
  function railNear(r, x, z) {
    if (x < r.minx || x > r.maxx || z < r.minz || z > r.maxz) return null;
    let best = null;
    for (const g of r.segs) {
      const t = clamp((x - g.ax) * g.dx + (z - g.az) * g.dz, 0, g.len), px = g.ax + g.dx * t, pz = g.az + g.dz * t, d = Math.hypot(x - px, z - pz);
      if (!best || d < best.d) best = { d, s: g.s0 + t, x: px, z: pz, h: g.ah + g.dh * t };
    }
    if (best && r.brk && r.brk.length && LATE.railBroken(r, best.s)) return null;   // tramo roto (destrucción masiva): ahí no hay barra
    return best;
  }

  return {
    boxes, surfs, rails, GB, GS, GR_, reindex, unindex, qB, qS, qR, qB2, qS2, qR2, qB3, qS3, platform, kicker, slope, tint, qpH, qp, railPath, railGeo,
    taperRail, arcPts, railAt, railNear,
  };
}
