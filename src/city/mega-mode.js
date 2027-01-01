// Drift Flip · destrucción masiva: qué se rompe al chocar, daños y su combo.
import { boxSize } from '../render/destroy.js';
import { SMOKE_COLS as smokeCols } from '../render/particles.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { fmt } from '../core/dom.js';
import { TB_HI, WALL_MIN } from '../game/constants.js';
import { S, LIVE } from '../game/state.js';
import { bkGrid } from './brk-index.js';

export function createMegaMode({ camera, railShow, cones, PARKED, TRAFFIC, spawn, dustRing, DEB, AU, brkSmash, pop, LATE }) {
  const MSLOW = { t: 0 };
  const MRAIL = [];   // tramos de barra rotos { r, a, b, t, x, z, parts, asmT }
  function railHeal(k) { railShow(k.r, k.a, k.b, true); const i = k.r.brk.findIndex(e => e.a === k.a && e.b === k.b); if (i >= 0) k.r.brk.splice(i, 1); }
  function railRestoreAll() { while (MRAIL.length) railHeal(MRAIL.pop()); }   // cámara lenta de los golpes gordos (s reales)
  const DX = { n: 0, t: -9, pts: 0, all: 0, dmg: 0, best: (() => { try { return +localStorage.getItem('driftflip.danos') || 0; } catch (e) { return 0; } })() };   // combo de destrucción y daños en € de la partida · all: todo lo roto, en puntos (de ahí sale cuántos drones manda CERO)
  const eur = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
  function dxAdd(value, pts, big) {   // suma al combo DESTRUCCIÓN ×N, a los daños y al turbo
    if (LIVE.simT - DX.t > 2.5) { DX.n = 0; DX.pts = 0; }
    DX.n++; DX.t = LIVE.simT; DX.pts += pts; DX.all += Math.min(pts, 700); DX.dmg += value; if (LATE.mine()) LATE.STATS.add('eur', value);
    S.tbBank = Math.min(TB_HI + .2, (S.tbBank || 0) + (big ? .6 : .25)); if (S.turboCd > 0) S.turboCd = Math.max(0, S.turboCd - (big ? 1 : .3));   // romper recarga el turbo
  }
  function dxStep() {   // se cobra al pasar 2,5 s sin romper nada
    if (DX.n && LIVE.simT - DX.t > 2.5) {
      if (DX.n >= 3) { const p = DX.pts * DX.n; LIVE.score += p; pop('¡DESTRUCCIÓN ×' + DX.n + '! +' + fmt(p), '#ff1f3d'); AU.sfx('bank', p, false); }
      DX.n = 0; DX.pts = 0;
    }
    if (DX.dmg > DX.best) { DX.best = DX.dmg; if (LIVE.simT - (DX.sv || 0) > 2) { DX.sv = LIVE.simT; try { localStorage.setItem('driftflip.danos', String(Math.round(DX.best))); } catch (e) {} } }
  }
  function bigHit(x, y, z, k) {   // golpe gordo: cámara lenta, zoom, destello y temblor
    MSLOW.t = Math.max(MSLOW.t, .5 * k); camera.fov -= 7 * k; S.trauma = Math.min(1, S.trauma + .5 * k);
    LATE.elFlash.style.background = 'radial-gradient(circle,#ffffff00 25%,#ffffffdd)'; LATE.elFlash.style.transition = 'none'; LATE.elFlash.style.opacity = String(Math.min(1, .6 * k)); void LATE.elFlash.offsetWidth; LATE.elFlash.style.transition = 'opacity .45s ease-out'; LATE.elFlash.style.opacity = 0;
    AU.sfx('boom', x, y, z);
  }
  // onda de choque: al entrar muy rápido, lo de alrededor también sale despedido
  function megaShock(x, z, r) {
    const md = LATE.MODES.active(), BK = md.hasBreakables && md.brk;
    if (BK) for (const o of bkGrid(BK).range(x - r, z - r, x + r, z + r, [])) if (!o.broken && Math.hypot(o.x - x, o.z - z) < r) brkSmash(BK, o, true);
    if (md.hasCones) for (const c of cones) { if (c.fly || !c.g.parent || !c.g.parent.visible) continue; const dx = c.g.position.x - x, dz = c.g.position.z - z, d = Math.hypot(dx, dz); if (d > r) continue; c.fly = true; c.v.set(dx / d * 12 + S.vx * .3, 8, dz / d * 12 + S.vz * .3); c.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)); }
    {
      for (const P of PARKED) { if (P.fly) continue; const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d > r) continue; P.fly = { vx: dx / d * 9 + S.vx * .3, vy: rnd(6, 9), vz: dz / d * 9 + S.vz * .3, rx: rnd(-6, 6), rz: rnd(-6, 6) }; P.t = LIVE.simT; P.box.h = 0; dxAdd(40000, 60); }
      for (const c of TRAFFIC.cars) { if (c.fly || Math.hypot(c.box.x - x, c.box.z - z) > r) continue; if (TRAFFIC.smash(c, S)) dxAdd(80000, 80); }
    }
  }
  // velocidades (m/s) a partir de las que se rompe cada cosa: por debajo es un choque normal. Los edificios piden ir rápido Y casi de frente; si no, wallride
  const BRK_SP = { wall: 24, low: 14, car: 11, rail: 12, pole: 7, shock: 28 }, HEAD_ON = .82;   // HEAD_ON: seno del ángulo con la pared (≈ 55°)
  let megaT = -9;   // última pared grande reventada
  const GROUND_WALL = 12;   // rodando a partir de esta velocidad, rozar un edificio en diagonal ya es wallride (sin saltar)
  const inBox = b => Math.abs(S.x - b.x) < b.hw && Math.abs(S.z - b.z) < b.hd;
  // cara de la caja contra la que vas y cuánto de la velocidad va contra ella; `ride`: vale para wallride (no es bajita, ni un poste, ni la esquina)
  function wallHit(b) {
    const ex = Math.abs(S.x - b.x) - b.hw, ez = Math.abs(S.z - b.z) - b.hd, alongX = ez > ex;
    return { vn: alongX ? Math.max(0, -S.vz * Math.sign(S.z - b.z)) : Math.max(0, -S.vx * Math.sign(S.x - b.x)),
      ride: b.h - (b.y0 || 0) >= WALL_MIN && S.y <= b.h - 1.5 && Math.min(ex, ez) <= -1 && (alongX ? b.hw : b.hd) >= 1.5 };
  }
  const tunnel = b => b.scar && inBox(b.orig) || LIVE.simT - megaT < 1;   // dentro de un edificio o justo después de reventar una pared: sigues abriendo túnel aunque hayas perdido velocidad
  function megaBreaks(b, sp) {   // ¿se rompe esta caja del mapa a esta velocidad?
    if (tunnel(b)) return sp > 4;
    const s = boxSize(b); if (s.small) return sp > clamp(7 + s.V / 15, 7, 14);
    const h = wallHit(b); if (h.ride) return h.vn > BRK_SP.wall && h.vn > sp * HEAD_ON;
    return sp > (b.h - (b.y0 || 0) < WALL_MIN ? BRK_SP.low : BRK_SP.wall);
  }
  // rodando contra un edificio en diagonal: sube a la pared en vez de romperla o rebotar
  function groundWall(b, nx, nz) {
    if (!S.grounded || !b || !b.st && !b.scar || boxSize(b).small || tunnel(b)) return false;
    const sp = Math.hypot(S.vx, S.vz); if (sp < GROUND_WALL || wallHit(b).vn > sp * HEAD_ON) return false;
    return LATE.tryWall(nx, nz, b);
  }
  // abre un agujero en la caja b, con sus daños, su polvo y su derrumbe. at: { x, y, z, vx, vz, t } · far: desde lejos (un misil): sin cámara lenta ni sacudida, que eso es de quien choca
  function wreck(b, at, far) {
    const r = LIVE.MEGA?.hit(b, at); if (!r) return null; const { x, y, z } = at, big = far ? (...p) => AU.sfx('boom', ...p.slice(0, 3)) : bigHit;
    const cx = (r.R[0] + r.R[3]) / 2, cz = (r.R[2] + r.R[5]) / 2;
    if (r.fresh) {
      if (!far) S.trauma = Math.min(1, S.trauma + (r.small ? .25 : .55)); LIVE.score += r.small ? 40 : 120;
      LIVE.CITYFX?.damageLed(r.R, false); LIVE.CDET?.damage(r.R);
      AU.sfx('smash', r.mat, cx, y + 1, cz, r.small ? 1.2 : 2, r.vid); if (!far) AU.sfx('crash', r.small ? .35 : .75);
      dustRing(x, y, z, r.small ? 8 : 12, r.small ? 4 : 6, r.small ? .5 : .65);
      if (!r.small) { big(cx, y + 1, cz, 1); for (let i = 0; i < 10; i++) spawn(i % 2 ? 0xd8d4cc : 0xb8b4ac, V(cx + rnd(-3, 3), y + rnd(.5, 4), cz + rnd(-3, 3)), V(rnd(-1, 1), rnd(.2, 1), rnd(-1, 1)), rnd(2.5, 4), rnd(1.2, 2), { drag: 1.5, grow: true }); }   // polvo que se queda flotando en el agujero
    } else { if (!far) S.trauma = Math.min(1, S.trauma + .1); AU.sfx('smash', r.mat, cx, y + 1, cz, .9, r.vid); }
    if (r.collapse) {   // derrumbe: lo de arriba se viene abajo
      const c = r.collapse; big(c.x, c.y, c.z, 1.6); if (!far) S.trauma = 1; AU.sfx('smash', 'stone', c.x, c.y + 4, c.z, 3, r.vid); LATE.showTrick('¡DERRUMBE!', LATE.addCombo('DERRUMBE', 2000));
      LIVE.CITYFX?.damageLed([c.x - c.w - 2, 0, c.z - c.w - 2, c.x + c.w + 2, c.h + 4, c.z + c.w + 2], true); LIVE.CDET?.damage([c.x - c.w - 2, c.y, c.z - c.w - 2, c.x + c.w + 2, c.h + 4, c.z + c.w + 2]);
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; spawn(smokeCols[i % 3], V(c.x + Math.cos(a) * c.w, rnd(.5, 3), c.z + Math.sin(a) * c.w), V(Math.cos(a) * rnd(6, 12), rnd(1, 4), Math.sin(a) * rnd(6, 12)), rnd(2, 3.2), rnd(1.6, 2.8), { drag: 2, grow: true }); }
    }
    dxAdd(r.value, r.collapse ? 2000 : r.small ? 40 : r.fresh ? 150 : 30, !r.small);
    return r;
  }
  // choque contra una caja del mapa, un camión o un coche de calle. Devuelve true si lo atraviesas
  function megaHit(b) {
    const sp = Math.hypot(S.vx, S.vz); if (!LIVE.MEGA) return false;
    if (b.smash) return b.smash(sp);   // las paredes de la primera partida saben romperse solas
    if (b.st || b.scar) {
      if (!megaBreaks(b, sp)) return false;
      const r = wreck(b, { x: S.x, y: S.y, z: S.z, vx: S.vx, vz: S.vz, t: LIVE.simT }); if (!r) return false;
      if (!r.small) megaT = LIVE.simT;
      const k = 1 - r.slow; S.vx *= k; S.vz *= k;
      if (r.fresh && sp > BRK_SP.shock) megaShock(S.x, S.z, 7);
      return true;
    }
    if (sp < BRK_SP.car) return false;
    const tc = TRAFFIC.cars.find(c => c.box === b || c.cab === b);
    if (tc && TRAFFIC.smash(tc, S)) {
      S.vx *= .88; S.vz *= .88; LIVE.score += 150; bigHit(b.x, 1, b.z, .7);
      AU.sfx('smash', 'metal', b.x, .8, b.z, 1.6); AU.sfx('crash', .7); dustRing(b.x, 0, b.z, 14, 6, .9);
      for (let i = 0; i < 14; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, V(b.x, 1, b.z), V(rnd(-8, 8), rnd(3, 9), rnd(-8, 8)), rnd(.25, .5), rnd(.1, .2), { basic: true, g: 20 });   // chispas
      DEB.frac([{ w: 1.8, h: .5, d: .5, c: 0x3a3a46, x: b.x, y: .6, z: b.z, ry: 0 }, { w: .9, h: .3, d: .9, c: 0xf4f4ec, x: b.x, y: 1.2, z: b.z, ry: 0 }], { x: S.x, z: S.z, vx: S.vx, vz: S.vz }, { size: 1, H: 2 });
      dxAdd(120000, 150, true);
      if (sp > BRK_SP.shock) megaShock(S.x, S.z, 7);
      return true;
    }
    return false;
  }
  // barras de grind y rampas por detrás o de lado: se atraviesan saltando chispas y trozos (la barra sigue ahí)
  function megaThru(o) {
    const sp = Math.hypot(S.vx, S.vz); if (sp < BRK_SP.rail) return false;
    const key = o.rail || o.surf; if (LIVE.simT - (key._mt || -9) < .4) { return true; } key._mt = LIVE.simT;
    S.vx *= .965; S.vz *= .965; S.trauma = Math.min(1, S.trauma + .15);
    for (let i = 0; i < 16; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, V(o.x, o.y, o.z), V(S.vx * .3 + rnd(-7, 7), rnd(2, 8), S.vz * .3 + rnd(-7, 7)), rnd(.25, .5), rnd(.08, .16), { basic: true, g: 22 });
    if (o.rail && (LIVE.RIV?.busy || LIVE.RETO?.on)) AU.sfx('smash', 'spark', o.x, o.y, o.z);   // en un duelo las barras aguantan: nadie te quita el camino
    else if (o.rail) {   // la barra se parte: desaparece el tramo golpeado (unos 5 m) y sus trozos salen volando; vuelve a los 10 s
      AU.sfx('smash', 'spark', o.x, o.y, o.z); AU.sfx('smash', 'metal', o.x, o.y, o.z, 1); dxAdd(25000, 30);
      const r = o.rail; if (r.visSet && !r.closed) {
        const a = Math.max(0, o.s - 2.6), b = Math.min(r.len, o.s + 2.6), parts = railShow(r, a, b, false);
        (r.brk || (r.brk = [])).push({ a, b }); MRAIL.push({ r, a, b, t: LIVE.simT, x: o.x, z: o.z, parts, asmT: 0 });
        if (parts.length) DEB.frac(parts, { x: S.x, z: S.z, vx: S.vx, vz: S.vz, gy: 0 }, { size: 1.3, H: 2, k: .9 });
      }
    }
    else { AU.sfx('smash', 'stone', o.x, o.y, o.z, 1); DEB.frac([{ w: 1.8, h: Math.max(.4, o.y), d: 1.2, c: 0x9c9ca8, x: o.x, y: o.y / 2, z: o.z, ry: S.yaw }], { x: S.x, z: S.z, vx: S.vx, vz: S.vz }, { size: 1, H: 2 }); dxAdd(30000, 30); }
    return true;
  }
  const brkKind = o => o.casa ? 'casa' : o.glass ? 'glass' : (o.hydrant || o.vending) ? 'metal' : o.cafe ? 'crate' : o.cols[1] === 0xfff2c0 ? 'lamp' : o.cols[2] === 0xe8c870 ? 'crate' : o.cols[1] === 0x2a2a36 ? 'drum' : o.h > 3 ? 'tree' : 'bush';

  return { MSLOW, MRAIL, railHeal, railRestoreAll, DX, eur, dxAdd, dxStep, bigHit, BRK_SP, groundWall, megaHit, megaThru, brkKind, wreck, megaShock };
}
