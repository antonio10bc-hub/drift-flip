// Drift Flip · efectos al conducir: humo, huellas, llamas, estelas y rayas de velocidad.
import { smokeColor, flamePal, accentOf } from '../car/car-colors.js';
import { SMOKE_COLS as smokeCols } from '../render/particles.js';
import { TAU, clamp, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { toWorld } from '../car/car-space.js';
import { S, RACE, LIVE } from '../game/state.js';

export function createDriveFx({ camera, CAR, tipL, tipR, exL, exR, _nc2, classFx, FXK, fxN, spawn, skidSeg, skLast, TRL, trailOn, trailSeg }) {
  // humo, huellas, llamas, estelas y rayas de velocidad. Devuelve si las ruedas queman goma parado o patinan
  function driveFx(dt, { thr, brk, hb }, { fx, fz, vf, spd, slip, lvl }) {
    const burn = S.launch > 0 && S.launch < .9 && vf < 9;
    const slide = S.grounded && ((S.drifting && slip > .1) || (hb && spd > 4) || (brk && vf > 14) || burn);
    const wetVfx = LIVE.LIGHT_C ? clamp(Math.max(LIVE.LIGHT_C.wet || 0, LIVE.LIGHT_C.rain || 0), 0, 1) : 0;
    const cvSpray = RACE.on && RACE.def.cover?.spray;
    for (let k = 0; k < 2; k++) {
      const wp = toWorld(k ? -.88 : .88, 0, -1.4);
      if (wetVfx > .25 && S.grounded && spd > 8 && Math.random() < wetVfx * (slide ? .85 : clamp((spd - 8) / 36, .18, .55))) {
        spawn(Math.random() < .45 ? 0xd8f2ff : 0x8ccae8, wp.clone().setY(wp.y + .18), V(-fx * (spd * .28) + rnd(-1.4, 1.4), rnd(1.4, 3.6), -fz * (spd * .28) + rnd(-1.4, 1.4)), rnd(.28, .55), rnd(.16, .34), { g: 16, basic: true });
      }
      // nieve o arena que levantan las ruedas (def.cover.spray): solo efecto, el agarre no cambia
      if (cvSpray && S.grounded && spd > 7) for (let n = fxN('humo', slide ? .8 : clamp((spd - 7) / 45, .08, .4)); n > 0; n--) spawn(cvSpray[Math.random() * cvSpray.length | 0], wp.clone().setY(wp.y + .15), V(-fx * spd * .2 + rnd(-2, 2), rnd(1.2, slide ? 4.6 : 3), -fz * spd * .2 + rnd(-2, 2)), rnd(.35, .7), rnd(.14, .36), { g: 13 });
      if (trailOn()) { if (slide || (S.boost > 0 && S.grounded)) trailSeg(k, wp); else TRL.lift(k); }   // las especiales salen también con el turbo
      if (slide) {
        if (!trailOn()) skidSeg(k, wp);
        for (let n = fxN('humo', (trailOn() ? .1 : .62) * (burn ? .9 : clamp(slip * 2.5 + (hb ? .4 : 0), .25, 1))); n > 0; n--) spawn(wetVfx > .45 ? 0xaad4ec : cvSpray ? cvSpray[n % cvSpray.length | 0] : smokeColor(CAR.cfg, smokeCols), wp.clone().setY(wp.y + .3), V(S.vx * .15 + rnd(-1.5, 1.5), rnd(1, 2.4), S.vz * .15 + rnd(-1.5, 1.5)), rnd(.5, .85), rnd(.38, .7) * (trailOn() ? .55 : 1), { drag: 1.5, grow: true });
        if (lvl) for (let i = 0; i < 2; i++) spawn(lvl === 2 ? (i ? 0xffb030 : 0xff6a20) : (i ? 0x8ad8f0 : 0x3a8af0), wp.clone().setY(wp.y + .15), V(-fx * 6 + rnd(-3, 3), rnd(2, 6), -fz * 6 + rnd(-3, 3)), .3, .14, { g: 20, basic: true });
      } else skLast[k] = null;
    }
    const fl = S.boost > 0 ? (S.boostL ? 5 : 2) : FXK.llama > 1 && thr && spd > 6 ? .7 * (FXK.llama - 1) : 0;   // con MÁS o MUCHO, también al acelerar sin turbo
    if (fl) for (const ex of [exL, exR]) { const p = ex.getWorldPosition(V()), pal = flamePal(CAR.cfg, S.boostL === 1 ? [0xffffff, 0x8ad8f0, 0x3a8af0] : [0xffffff, 0xffe070, 0xff8a20]); for (let i = fxN('llama', fl); i > 0; i--) spawn(pal[Math.random() * 3 | 0], p, V(-fx * 10 + rnd(-1, 1), rnd(0, 1.5), -fz * 10 + rnd(-1, 1)), .18, rnd(.25, .45), { basic: true }); }
    if (CAR.cfg.estela !== 'no' && (FXK.estela > 1 ? spd > 8 : spd > 18 && (S.drifting || S.grind || !S.grounded))) for (const k of [1, -1]) for (let n = fxN('estela', 1); n > 0; n--) spawn(CAR.cfg.estela === 'neon' ? CAR.neonM.color.getHex() : CAR.cfg.estela === 'acento' ? accentOf(CAR.cfg) : CAR.cfg.estela === 'arcoiris' ? _nc2.setHSL(LIVE.simT * .5 % 1, 1, .6).getHex() : 0xff3040, toWorld(k * .62, .8, -2.25), V(), .28, .15, { basic: true });   // estelas de luz desde los pilotos
    classFx(dt, spd, thr, slide);
    if (!S.grounded && !S.grind && (S.trick || S.vflip)) for (const tp of [tipL, tipR]) spawn(S.trick ? 0xf4f4ff : 0x8ad8f0, tp.getWorldPosition(V()), V(), .35, .22, { basic: true });
    if (spd > 26 && !RACE.done) { const n = (spd - 26) * .12; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = rnd(2.5, 6);
      const p = camera.position.clone().add(V(fx * rnd(6, 22) + Math.cos(a) * r * fz, Math.sin(a) * r * .6 + 1.5, fz * rnd(6, 22) - Math.cos(a) * r * fx));
      if (p.y > .3) spawn(0xffffff, p, V(), .2, .05, { basic: true, yaw: Math.atan2(S.vx, S.vz), stretch: 3 + spd * .06 }); } }
    return { burn, slide };
  }

  return { driveFx };
}
