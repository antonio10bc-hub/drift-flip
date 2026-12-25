// Drift Flip · del aire al suelo: paracaídas, aterrizajes, giros en el aire y parada en el borde de un cuarto de tubo.
import { TAU, clamp, rnd, angDiff } from '../core/math.js';
import { V } from '../core/vec.js';
import { VMAX } from '../game/constants.js';
import { S, K, LIVE, RACE } from '../game/state.js';

export function createLanding({ qpH, gradH, spawn, dustRing, AU, pop, addCombo, showTrick, balStep, loseCombo, finishTrick, manualStart }) {
  function openChute() {
    S.chute = { t: 0 }; S.chV = 7; S.w *= .3; S.trauma = Math.min(1, S.trauma + .25); AU.sfx('chute');
    pop('¡PARACAÍDAS!', '#f2c230');
  }
  function land(h) {
    // la velocidad se proyecta sobre la superficie: caer en la curva de un tubo te devuelve hacia abajo con inercia
    if (S.cat) { S.cat = false; S.vx *= .45; S.vz *= .45; }
    const [hx, hz] = gradH(S.x, S.z, S.y + .6); let imp = -S.vy; S.gvy = 0;
    if (hx * hx + hz * hz > .09) {
      const n = V(-hx, 1, -hz).normalize(), v3 = V(S.vx, S.vy, S.vz), d = v3.dot(n);
      if (d < 0) { v3.addScaledVector(n, -d); S.vx = v3.x; S.vz = v3.z; S.gvy = Math.min(0, v3.y); imp = -d; }
    }
    if (S.trick && !S.trick.done && S.trickGnd && S.airT < .35) { S.trick = null; S.vflip = null; }   // salto desde el suelo que la cuesta corta enseguida: no es fallo, el truco se anula sin castigo
    if (S.vflip) S.yaw = S.vflip.from + S.vflip.dir * Math.PI;
    S.y = h; S.vy = 0; S.grounded = true; S.vflip = null; S.lastRail = null;
    if (S.slam) { S.slam = false; S.trauma = 1; S.compV += 2; dustRing(S.x, S.y, S.z, 24, 14, .5); AU.sfx('slam'); }
    // en una rampa o un tubo se toca suelo antes que en el llano: basta con llevar el truco casi a la mitad
    const slopeLand = hx * hx + hz * hz > .09, bad = S.trick && !S.trick.done && S.trick.t / S.trick.T.dur < (slopeLand ? .45 : .82);
    S.compV += clamp(imp, 0, 30) * .09; S.trauma = Math.min(1, S.trauma + clamp(imp / 30, .1, .6));
    dustRing(S.x, S.y, S.z, 16, clamp(imp, 4, 20) * .45, .5);
    if (!bad) AU.sfx('land', clamp(imp / 25, .1, 1));
    if (bad) { S.vx *= .4; S.vz *= .4; S.w += rnd(-3, 3); S.trauma = 1; loseCombo(); pop('¡MAL ATERRIZAJE!', '#ff1f3d'); AU.sfx('badLand'); }
    else if (S.trick && !S.trick.done) finishTrick();
    if (!bad) { awardSpin(); cleanLanding(slopeLand); } else S.airYaw = 0;
    const sp = Math.hypot(S.vx, S.vz);
    if (!bad && S.combo) {
      if ((K.KeyW || K.ArrowUp) && (K.KeyS || K.ArrowDown) && sp > 6) manualStart();
      else if (K.Space && Math.abs(S.sSm) > .3 && sp > 8) driftLink();   // caer derrapando enlaza el combo con el derrape
      // si no, se cobra tras BANK_GRACE en suelo plano (en step)
    }
    else if (!bad && S.airT > .7) { const pts = Math.round(S.airT * 200); LIVE.score += pts; if (!RACE.on) pop('AIRE +' + pts, '#fff'); }
    S.trick = null; S.airT = 0;
  }
  // giros libres en el aire (A/D mantenidas): cada media vuelta completa puntúa al caer
  function awardSpin() {
    const a = Math.abs(S.airYaw), n = Math.round(a / Math.PI); S.airYaw = 0;
    if (n < 1 || Math.abs(a - n * Math.PI) > .9) return;
    const deg = String(n * 180); showTrick(deg, addCombo(deg, 80 * n * (n + 1)));
  }
  // aterrizaje perfecto: alineado con la marcha tras truco, en pendiente o tocando Espacio justo al caer → conserva y empuja +14 % de velocidad
  function cleanLanding(slopeLand = false) {
    const sp = Math.hypot(S.vx, S.vz);
    if (S.airT < .42 || sp < 6) return;
    const a = Math.abs(angDiff(Math.atan2(S.vx, S.vz), S.yaw)); if (a > .34 && a < Math.PI - .34) return;
    if (!(S.sinceDone <= .45 || S.landSpaceT > 0 || slopeLand)) return;
    S.landSpaceT = 0;
    const target = Math.min(VMAX * 1.15, sp * 1.14);
    if (target > sp) { const f = target / sp; S.vx *= f; S.vz *= f; }
    showTrick('¡ATERRIZAJE PERFECTO!', addCombo('PERFECTO', 250)); S.boost = Math.max(S.boost, .55); S.trauma = Math.min(1, S.trauma + .32); S.compV += 1.4;
    const cp = V(S.x, S.y + .4, S.z);
    for (let k = 0; k < 12; k++) { const ang = k / 12 * TAU; spawn(k % 2 ? 0x5ad06a : 0xf2c230, cp, V(Math.cos(ang) * 9 + S.vx * .3, rnd(1, 3.5), Math.sin(ang) * 9 + S.vz * .3), .32, .22, { basic: true }); }
    AU.sfx('clean');
  }
  function driftLink() {
    S.drifting = true; S.driftT = 0; S.turboT = 0; S.driftScore = 0; S.noDrift = -.4;
    showTrick('DRIFT', addCombo('DRIFT', 150)); AU.sfx('driftOn');
  }
  // ---- lip stall: espacio al llegar arriba de un cuarto de tubo te deja en el borde; soltarlo te deja caer dentro ----
  const qpAt = (sf, u, v) => [sf.x + sf.s * u + sf.c * v, sf.z + sf.c * u - sf.s * v];
  function lipStart(sf, v) {
    [S.x, S.z] = qpAt(sf, sf.dm + .4, v); S.y = sf.Hc; S.vx = S.vz = S.vy = 0; S.w = 0; S.grounded = false; S.airYaw = 0;
    S.yaw = Math.atan2(-sf.s, -sf.c); S.drifting = false; S.grounded = true;
    S.lip = { sf, v, t: 0, bal: rnd(-.15, .15), balV: rnd(-.5, .5) };
    showTrick('LIP STALL', addCombo('LIP STALL', 250)); S.compV += 2; S.trauma = Math.min(1, S.trauma + .2); AU.sfx('lip');
  }
  function lipStep(dt, sIn) {
    const L = S.lip; L.t += dt; S.vx = S.vz = S.vy = 0;
    if (S.combo) S.combo.pts += 110 * dt;
    if (balStep(L, dt, sIn, 1 + L.t * .25)) lipDrop(false); else if (!K.Space || L.t > 3) lipDrop(true);
  }
  function lipDrop(ok) {
    const L = S.lip, sf = L.sf, u = sf.dm - .25; S.lip = null;
    [S.x, S.z] = qpAt(sf, u, L.v); S.y = qpH(sf.R, u) + .1; S.vx = -sf.s * 4; S.vz = -sf.c * 4; S.vy = -2; S.railCd = .3; S.airT = 0; S.grounded = false;
    if (!ok) { loseCombo(); pop('¡TE CAÍSTE DEL BORDE!', '#ff1f3d'); S.trauma = .8; AU.sfx('lipFall'); }
  }

  return { openChute, land, awardSpin, lipStart, lipStep };
}
