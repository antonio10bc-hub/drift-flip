// Drift Flip · choques del coche: muros, costados de rampas, puntas de barra y techos.
import { clamp } from '../core/math.js';
import { CEIL_Y, CEIL_W } from '../game/constants.js';
import { S, LIVE } from '../game/state.js';
import { FOOT } from '../car/car-space.js';

export function createContact({ GB, GS, GR_, qB2, qS2, qR2, railAt, railNear, surfLocal, surfIn, surfH, groundH, AU }) {
  // muro: cajas altas, barras y los laterales/traseras de rampas (por delante sí se puede subir)
  // rozar el costado de una rampa o de una barra yendo casi paralelo no es un choque: el coche se desliza a lo largo y sale un poco hacia fuera
  function glance({ surf, rail, s, side }, dt) {
    let f = surf;
    if (rail) { const q = railAt(rail, s); f = { s: q.dx, c: q.dz }; side = (S.x - q.x) * f.c - (S.z - q.z) * f.s < 0 ? -1 : 1; }
    const sp = Math.hypot(S.vx, S.vz), a = S.vx * f.s + S.vz * f.c; if (Math.abs(a) < sp * .7) return false;
    const vx = f.s * a + f.c * side * 5, vz = f.c * a - f.s * side * 5;
    if (blocked(S.x + vx * dt, S.z + vz * dt)) return false;
    S.vx = vx; S.vz = vz; S.x += vx * dt; S.z += vz * dt; return true;
  }
  // llegar de frente a la punta de una barra no es un choque: la siguiente de una cadena se engancha en cuanto toca
  function railTip(r, t) {
    if (r.closed || (t > 2 && t < r.len - 2)) return false;
    const q = railAt(r, t), sp = Math.hypot(S.vx, S.vz) || 1;
    return (q.dx * S.vx + q.dz * S.vz) / sp * (t > 2 ? -1 : 1) > .87;
  }
  function blocked(nx, nz) {
    LIVE.blkB = null; LIVE.blkO = null;
    const c = Math.cos(S.yaw), s = Math.sin(S.yaw);
    for (const [lx, lz] of FOOT) {
      const px = nx + lx * c + lz * s, pz = nz - lx * s + lz * c, ox = S.x + lx * c + lz * s, oz = S.z - lx * s + lz * c;
      // solo bloquea al entrar: si el coche ya está solapado (p. ej. cayó encima), puede salir
      let fh = null;   // altura del suelo bajo este punto del coche (en una rampa el morro va más alto que el centro)
      for (const b of GB.near(px, pz, qB2)) if (b.h - S.y > (b.floor ? 1.3 : .6) && !(b.y0 && S.y + 1.5 < b.y0) && Math.abs(px - b.x) <= b.hw && Math.abs(pz - b.z) <= b.hd && !(Math.abs(ox - b.x) <= b.hw && Math.abs(oz - b.z) <= b.hd)) {
        if (b.floor && S.grounded) { if (fh === null) fh = groundH(ox, oz, S.y + .6); if (b.h - fh <= 1.3) continue; }   // final de rampa que sube a una plataforma: se continúa
        LIVE.blkB = b; return true;
      }
      if (!S.grind) for (const r of GR_.near(px, pz, qR2)) { const n = railNear(r, px, pz); if (n && n.d < .45 && n.h - S.y > .25 && n.h - S.y < 1.6) { const o = railNear(r, ox, oz); if (!(o && o.d < .45) && !railTip(r, n.s)) { LIVE.blkO = { rail: r, s: n.s, x: n.x, y: n.h, z: n.z, side: 2 }; return true; } } }
      for (const sf of GS.near(px, pz, qS2)) {
        const [u, v] = surfLocal(sf, px, pz); if (!surfIn(sf, u, v)) continue;
        const [uo, vo] = surfLocal(sf, ox, oz); if (surfIn(sf, uo, vo)) continue;
        if (uo < 0 && Math.abs(vo) <= sf.w / 2 + .5) continue;   // entra por delante
        if (S.grounded && surfIn(sf, ...surfLocal(sf, S.x, S.z))) continue;   // ya la está bajando: las ruedas de atrás entran por lo alto, no chocan
        if (surfH(sf, u) - S.y > .6 && !(S.grounded && surfH(sf, u) - groundH(ox, oz, S.y + .6) <= .6) && !(sf.hang && S.y + 1.5 < surfH(sf, u) - .7)) { LIVE.blkO = { surf: sf, x: px, y: Math.min(surfH(sf, u), S.y + 1.5), z: pz, side: uo >= 0 && uo <= sf.end ? Math.sign(vo) : 0 }; return true; }   // rampa colgada (.hang): por debajo se pasa
      }
    }
    return false;
  }

  // techo: subiendo bajo una losa alta el coche se da contra ella. Tiene que parar antes de h - 1,8, porque desde ahí groundH la da por suelo y lo subiría encima
  function ceilHit() {
    if (S.vy <= 0 && S.y <= S.prevY && S.y < CEIL_Y - 1.5 || S.cat) return;
    const c = Math.cos(S.yaw), s = Math.sin(S.yaw);
    for (const [lx, lz] of [[0, 0], ...FOOT]) {
      const px = S.x + lx * c + lz * s, pz = S.z - lx * s + lz * c;
      for (const b of GB.near(px, pz, qB2)) if (b.floor && b.y0 >= CEIL_Y && !b.dyn && !b.off && Math.min(b.hw, b.hd) >= CEIL_W && S.prevY < b.h - 1.8 && S.y + 1.5 > b.y0 && Math.abs(px - b.x) <= b.hw && Math.abs(pz - b.z) <= b.hd) {
        if (S.vy > 6) { S.trauma = Math.min(1, S.trauma + .2); AU.sfx('crash', clamp(S.vy / 40, .15, .6)); }
        if (S.vy > 0) { S.vx *= .8; S.vz *= .8; S.vy = -10; }   // rebota hacia abajo y pierde algo de marcha: así cae cerca y no se estampa a lo lejos
        S.y = b.y0 - 1.5; return;
      }
    }
  }

  return { glance, blocked, ceilHit };
}
