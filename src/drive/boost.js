// Drift Flip · turbo: barra del HUD, golpe de aceleración, salto al acabar una barra con nitro y fin del derrape.
import { TAU, clamp, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { $, fmt, setTxt, setSty } from '../core/dom.js';
import { RACE_VMAX, G, TB_LO, TB_HI, TB_MAX, TB_CD } from '../game/constants.js';
import { S, RACE, LIVE } from '../game/state.js';

export function createBoost({ spawn, megaOn, AU, DX, eur, SPDO, pop, addCombo, showTrick, loseCombo }) {
  const elDx = $('dx'), elDxd = $('dxd'), elDxn = $('dxn'), elFlash = $('tflash'), elLines = $('tlines');
  function turboHud(lvl) {
    const cd = S.turboCd > 0, dk = RACE.on && RACE.draft > 0 && !cd && !S.drifting ? clamp(RACE.draft / 1.3, 0, 1) : 0;   // en la estela: la barra se llena de REBUFO
    const dxOn = megaOn() && DX.dmg > 0; if (elDx.hidden === dxOn) elDx.hidden = !dxOn;   // daños en € y combo DESTRUCCIÓN ×N
    if (dxOn) { setTxt(elDxd, 'DAÑOS ' + eur(DX.dmg)); setTxt(elDxn, DX.n >= 2 ? 'DESTRUCCIÓN ×' + DX.n : ''); }
    const D = LIVE.DRONE?.turbo;   // volando: llena y azul, listo; gris, cuánto falta
    if (D) SPDO.turbo(D.k, D.run ? 'l2' : D.wait ? 'cd' : 'df', D.wait && !D.run ? 'ESPERA' : 'TURBO');
    else SPDO.turbo(cd ? S.turboCd / TB_CD : S.drifting ? (S.turboT || 0) / TB_MAX : dk || (S.tbBank || 0) / TB_MAX, cd ? 'cd' : lvl === 2 ? 'l2' : lvl === 1 ? 'l1' : dk ? 'df' : '', cd ? 'ESPERA' : lvl ? '¡SUELTA!' : dk ? 'REBUFO' : 'TURBO');
    setSty(elLines, 'opacity', String(+Math.max(S.boost > 0 && S.boostL ? Math.min(1, S.boost * 1.5) * (S.boostL === 2 ? 1 : .7) : 0, dk * .6).toFixed(2)));
  }
  // sk: firma propia del golpe ('air' rebufo: blanco y estelas de aire; 'wall' salto de pared: amarillo; 'rail' nitro raíl: azul eléctrico)
  const KICK_SK = {
    air: ['radial-gradient(circle,#ffffff00 35%,#e8f8ffcc)', [0xffffff, 0xe8f8ff, 0xa8e8ff]],
    wall: ['radial-gradient(circle,#f2c23000 30%,#ffd040bb)', [0xffffff, 0xf2c230, 0xff9a20]],
    rail: ['radial-gradient(circle,#00d8ff00 28%,#00aaffcc)', [0xffffff, 0x70f8ff, 0x00b8ff]],
  };
  // salto potente al acabar una barra con nitro (r.kick: v, vy, minSpd y opcionalmente target {x,y,z}, cone y range):
  // si sales mirando al objetivo (dentro del cono), el salto se corrige hacia él y cae justo allí
  function railKick(r) {
    if (r.kick.fly) return r.kick.fly();
    const K = r.kick, sp = Math.hypot(S.vx, S.vz) || 1, T = K.target;
    let dx = S.vx / sp, dz = S.vz / sp, vh = Math.max(sp, K.v), vy = K.vy, hit = false;
    if (T) {
      const tx = T.x - S.x, tz = T.z - S.z, D = Math.hypot(tx, tz) || 1;
      if ((tx * dx + tz * dz) / D > Math.cos(K.cone) && D < K.range) { dx = tx / D; dz = tz / D; vh = K.v; const t = D / vh; vy = (T.y - S.y + G * t * t / 2) / t; hit = true; }
    }
    S.lastRail = S.skipRail = r; S.grind = null; S.railCd = .4;
    S.yaw = Math.atan2(dx, dz); turboKick(1, 'rail');
    S.vx = dx * vh; S.vz = dz * vh; S.vy = vy; S.w = 0; if (hit) S.chuteCut = true;
    S.boost = Math.max(S.boost, .8); S.boostL = 1; S.trauma = Math.min(1, S.trauma + .4); AU.sfx('railBoost');
    showTrick(hit ? K.hitName : K.name, addCombo(hit ? K.hitCombo : K.combo, hit ? 600 : 300));
  }
  function turboKick(lv, sk) {   // golpe de turbo: empujón inmediato + destello + anillo de chispas
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), sp0 = Math.hypot(S.vx, S.vz);
    const k = (lv === 2 ? 11 : 7) * (RACE.on ? clamp(1 - Math.max(0, sp0 - 48) / 22, .25, 1) : 1);
    S.vx += fx * k; S.vz += fz * k;
    if (RACE.on) { const sp1 = Math.hypot(S.vx, S.vz); if (sp1 > RACE_VMAX) { const f = RACE_VMAX / sp1; S.vx *= f; S.vz *= f; } }
    elFlash.style.background = KICK_SK[sk] ? KICK_SK[sk][0] : lv === 2 ? 'radial-gradient(circle,#ffb03000 30%,#ff6a20aa)' : 'radial-gradient(circle,#8ad8f000 30%,#3a8af0aa)';
    elFlash.style.transition = 'none'; elFlash.style.opacity = 1; void elFlash.offsetWidth; elFlash.style.transition = 'opacity .5s ease-out'; elFlash.style.opacity = 0;
    const c = KICK_SK[sk] ? KICK_SK[sk][1] : lv === 2 ? [0xffffff, 0xffb030, 0xff6a20] : [0xffffff, 0x8ad8f0, 0x3a8af0];
    if (sk === 'air') for (let i = 0; i < 36; i++) { const a = rnd(0, TAU), rr = rnd(.8, 2.2); spawn(c[i % 3], V(S.x + Math.cos(a) * rr, S.y + .7 + Math.sin(a) * rr * .6, S.z + Math.sin(a) * rr * .3), V(-fx * rnd(25, 45) + Math.cos(a) * 3, Math.sin(a) * 2, -fz * rnd(25, 45) + Math.sin(a) * 3), rnd(.3, .5), .14, { basic: true }); }   // estelas de aire hacia atrás
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; spawn(c[i % 3], V(S.x, S.y + .5, S.z), V(Math.cos(a) * 14 - fx * 6, rnd(1, 4), Math.sin(a) * 14 - fz * 6), .3, rnd(.3, .5), { basic: true }); }
  }
  function endDrift(ok) {
    const linked = !!S.combo;
    if (ok && (S.turboT || 0) > TB_LO) { const lv = S.turboT > TB_HI ? 2 : 1; S.turboCd = TB_CD; S.boost = lv === 2 ? 1.6 : 1; S.boostL = lv; turboKick(lv); S.trauma = Math.min(1, S.trauma + (lv === 2 ? .55 : .4)); AU.sfx('turbo', lv); pop((lv === 2 ? 'TURBO MÁXIMO ' : 'TURBO ') + '+' + fmt(S.driftScore), lv === 2 ? '#ff1f3d' : '#fff'); }
    if (!linked && ok && S.driftT > .5) LIVE.score += Math.round(S.driftScore);
    S.drifting = false; S.driftT = 0; S.turboT = 0; S.driftScore = 0;
    if (linked && !ok) loseCombo();   // derrape enlazado: un choque lo pierde; si acaba bien, el combo se cobra en el suelo (o sigue si despega)
  }

  return { elFlash, elLines, turboHud, railKick, turboKick, endDrift };
}
