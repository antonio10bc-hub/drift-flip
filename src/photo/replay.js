// Drift Flip · Repetición (últimos 10 s con cámaras de cine, L) y exportación a vídeo (V).
// La cámara hace de realizador: la repetición ya sabe lo que va a pasar, así que para cada corte se preparan decenas de tomas
// (fija que gira, fija del todo, desde una azotea, grúa, dron, acompañando…) y se queda la de más nota: que el coche se vea
// todo el rato (cajas de colisión y lo que se ve, src/drive/cam-occ.js), de tres cuartos, a buen tamaño, sin nada ocupando el
// primer plano, con fondo abierto y sin barridos bruscos. Mandan los planos medios y generales; de cerca, solo si hay un derrape.
// Cada toma es una función suave del tiempo (posición del coche promediada y rumbo de su velocidad, no del morro): nada
// tiembla, y la pausa, el fotograma a fotograma y el vídeo ven exactamente el mismo montaje.
import { LIVE } from '../game/state.js';
import * as THREE from 'three';
import { icon } from '../hud/icons.js';
import { startRec } from './rec.js';
import { V } from '../core/vec.js';
import { clamp, rnd, TAU } from '../core/math.js';
import { $ } from '../core/dom.js';
export function createReplay({ getCreator, REC, FXL, canvas, camera, sky, post, pressed, groundH, camVis, camClose, camRail, camMovers, segHit, clearParts, spawn, frac, skSet, trSet, ZERO, getBrk, worldSnap, applyWorld, getCarNodes, tailSet, TAIL_BRK, chuteVis, getS, getSimT, addSimT, AU, homeLook, setLook, resetFilt, syncPrevPose }) {
  let RP = null, VREC = null;

  function fxPlay(e, on = true) {
    if (e[1] === 'p') { if (on) spawn(e[2], e[3], e[4].clone(), e[5], e[6], e[7]); }
    else if (e[1] === 'd') { if (on) frac(e[2], e[3], { ...e[4], rec: false }); }   // trozos rígidos (misma semilla: salen igual)
    else if (e[1] === 's') skSet(e[2], on ? e[3] : ZERO);
    else if (e[1] === 'h') trSet(e[2], on ? e[3] : null);   // huellas especiales (trails.js)
    else if (e[1] === 'c' || e[1] === 'C') { const b = (e[1] === 'c') === on; e[2].broken = b; e[2].g.visible = !b; }
    else {
      const BK = getBrk();
      if (e[1] === 'B') { if (on) BK.fix(e[2]); else BK.smash(e[2]); }
      else if (on) BK.smash(e[2]); else BK.fix(e[2]);
    }
  }
  function fxRewind() { clearParts(); for (let i = FXL.length - 1; i >= 0; i--) fxPlay(FXL.at(i), false); RP.fi = 0; }
  function fxTo(t) { while (RP.fi < FXL.length && FXL.at(RP.fi)[0] <= t) fxPlay(FXL.at(RP.fi++)); }

  function record(dt) {
    const simT = addSimT(dt);
    const { car, tilt, body, wheels, tailM } = getCarNodes();
    const S = getS(), fw = wheels.find(w => w.front);
    REC.push([simT, car.position.x, car.position.y, car.position.z, car.rotation.y, tilt.rotation.x, tilt.rotation.y, tilt.rotation.z, body.scale.x, body.scale.y, body.scale.z, body.position.y, wheels[0].sp.rotation.x, fw ? fw.piv.rotation.y : 0, tailM.color.getHex(), worldSnap(), S.chK, S.chute ? S.chute.t : 0, LIVE.DRONE?.k || 0]);
    REC.dropWhile(r => r[0] < simT - 10);
    const t0 = REC.first()[0];
    FXL.dropWhile(e => e[0] < t0);
  }

  function applyRec(f) {
    applyWorld(f[15]);
    const { car, tilt, body, wheels, shadow } = getCarNodes();
    car.position.set(f[1], f[2], f[3]); car.rotation.y = f[4]; tilt.rotation.set(f[5], f[6], f[7]);
    body.scale.set(f[8], f[9], f[10]); body.position.y = f[11];
    for (const w of wheels) { w.sp.rotation.x = f[12]; if (w.front) w.piv.rotation.y = f[13]; }
    tailSet(f[14] === TAIL_BRK); chuteVis(f[16] || 0, f[17] || 0); LIVE.DRONE?.pose(f[18] || 0, f[0]);
    const sh = groundH(f[1], f[3], f[2] + .6);
    shadow.position.set(f[1], sh + .05, f[3]); shadow.rotation.z = f[4];
    const hk = clamp(1 - (f[2] - sh) / 12, .3, 1); shadow.scale.setScalar(.7 + hk * .3); shadow.material.opacity = .32 * hk;
  }

  // ---------- la grabación como pista continua: se muestrea en cualquier instante, no solo en los fotogramas grabados ----------
  // TT/PX/PY/PZ/YW: tiempo, posición y giro de cada fotograma · SG: tramo (un salto de sitio, como caer al agua o un rescate,
  // empieza tramo nuevo: ni se interpola ni una toma lo cruza) · AIR: en el aire
  let TT = new Float64Array(0), PX, PY, PZ, YW, SG, AIRF, SEGS = [];
  function prep() {
    const n = REC.length; TT = new Float64Array(n); PX = new Float64Array(n); PY = new Float64Array(n); PZ = new Float64Array(n); YW = new Float64Array(n); SG = new Int32Array(n); AIRF = new Uint8Array(n); SEGS = [];
    let s = 0, a = 0;
    for (let i = 0; i < n; i++) {
      const f = REC.at(i); TT[i] = f[0]; PX[i] = f[1]; PY[i] = f[2]; PZ[i] = f[3]; YW[i] = f[4];
      if (i && (Math.hypot(PX[i] - PX[i - 1], PY[i] - PY[i - 1], PZ[i] - PZ[i - 1]) > 5 || TT[i] - TT[i - 1] > .5)) { SEGS.push([TT[a], TT[i - 1]]); s++; a = i; }
      SG[i] = s; AIRF[i] = PY[i] - groundH(PX[i], PZ[i], PY[i] + .6) > 1.2 ? 1 : 0;
    }
    SEGS.push([TT[a], TT[n - 1]]);
    for (const w of SMW) SM[w] = smoothTable(w);
    headTable(); measure();
  }
  // posición promediada con todos los fotogramas a ±w s del mismo tramo (triángulo, por tiempo): quita botes, baches y golpes
  // sin ir por detrás del coche. Densa a propósito: con unas pocas muestras sueltas cada golpe reaparece varias veces como tirón
  const SMW = [.12, .3, .6], SM = {};
  function smoothTable(w) {
    const n = TT.length, X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let W = 0, x = 0, y = 0, z = 0;
      for (let d = -1; d <= 1; d += 2) for (let j = d < 0 ? i : i + 1; j >= 0 && j < n && SG[j] === SG[i]; j += d) {
        const u = Math.abs(TT[j] - TT[i]); if (u >= w) break;
        const k = (1 - u / w) * ((TT[Math.min(n - 1, j + 1)] - TT[Math.max(0, j - 1)]) || 1e-3);
        x += PX[j] * k; y += PY[j] * k; z += PZ[j] * k; W += k;
      }
      X[i] = x / W; Y[i] = y / W; Z[i] = z / W;
    }
    return { X, Y, Z };
  }
  const angD = (b, a) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; };
  function idxAt(t) {
    let lo = 0, hi = TT.length - 1;
    if (t <= TT[0]) return 0; if (t >= TT[hi]) return hi;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TT[m] <= t) lo = m; else hi = m; }
    return lo;
  }
  const fracAt = (i, t) => { const j = i + 1; return j < TT.length && SG[j] === SG[i] ? clamp((t - TT[i]) / (TT[j] - TT[i] || 1), 0, 1) : 0; };
  const segOf = t => { const i = idxAt(t), s = SG[i]; return t > SEGS[s][1] && s + 1 < SEGS.length ? s + 1 : s; };
  function smooth(t, w, seg, o) {   // w: uno de SMW
    const s = SEGS[seg], T = SM[w]; t = clamp(t, s[0], s[1]);
    const i = idxAt(t), a = fracAt(i, t), j = a > 0 ? i + 1 : i;
    return o.set(T.X[i] + (T.X[j] - T.X[i]) * a, T.Y[i] + (T.Y[j] - T.Y[i]) * a, T.Z[i] + (T.Z[j] - T.Z[i]) * a);
  }
  const carAt = (t, seg, o) => { smooth(t, .12, seg, o); o.y += .75; return o; };   // el punto al que se mira (centro del coche)
  // rumbo: hacia donde va de verdad, no hacia donde mira el morro (en un trompo o un derrape da vueltas). Como un remolque atado
  // con una cuerda de ROPE m: gira hacia donde avanza el coche según lo que recorre (parado no gira; al chocar y rebotar gira
  // sin latigazo). Se pasa hacia delante y hacia atrás y se juntan, para que no vaya con retraso
  const ROPE = 5;
  let HX = new Float64Array(0), HZ = HX, HV = HX;
  function headTable() {
    const n = TT.length, T = SM[.3], vx = new Float64Array(n), vz = new Float64Array(n); HV = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = i > 0 && SG[i - 1] === SG[i] ? i - 1 : i, b = i < n - 1 && SG[i + 1] === SG[i] ? i + 1 : i, dt = TT[b] - TT[a];
      if (dt > 0) { vx[i] = (T.X[b] - T.X[a]) / dt; vz[i] = (T.Z[b] - T.Z[a]) / dt; HV[i] = Math.hypot(vx[i], vz[i]); }
    }
    const pass = step => {
      const ox = new Float64Array(n), oz = new Float64Array(n); let hx = 0, hz = 1;
      for (let k = 0; k < n; k++) {
        const i = step > 0 ? k : n - 1 - k, p = i - step;
        if (p < 0 || p >= n || SG[p] !== SG[i]) { hx = Math.sin(YW[i]); hz = Math.cos(YW[i]); }   // empieza el tramo: hacia donde mira
        else if (HV[i] > .3) {
          const a = 1 - Math.exp(-HV[i] * Math.abs(TT[i] - TT[p]) / ROPE);
          hx += (vx[i] / HV[i] - hx) * a; hz += (vz[i] / HV[i] - hz) * a; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l;
        }
        ox[i] = hx; oz[i] = hz;
      }
      return [ox, oz];
    };
    const [fx, fz] = pass(1), [bx, bz] = pass(-1);
    HX = new Float64Array(n); HZ = new Float64Array(n);
    for (let i = 0; i < n; i++) { let x = fx[i] + bx[i], z = fz[i] + bz[i], l = Math.hypot(x, z); if (l < .3) { x = fx[i]; z = fz[i]; l = 1; } HX[i] = x / l; HZ[i] = z / l; }
  }
  const HD = { x: 0, z: 1, v: 0 };
  function head(t, seg) {
    const s = SEGS[seg]; t = clamp(t, s[0], s[1]);
    const i = idxAt(t), a = fracAt(i, t), j = a > 0 ? i + 1 : i, x = HX[i] + (HX[j] - HX[i]) * a, z = HZ[i] + (HZ[j] - HZ[i]) * a, l = Math.hypot(x, z) || 1;
    HD.x = x / l; HD.z = z / l; HD.v = HV[i] + (HV[j] - HV[i]) * a; return HD;
  }
  // saltos de más de 0,35 s del tramo que tocan [a, b]: para no cortar en mitad de uno. Los larguísimos (una barra por el cielo) no son un salto
  function airRun(a, b, seg) {
    const n = TT.length; let i = idxAt(a); while (i > 0 && SG[i - 1] === seg && AIRF[i] && AIRF[i - 1]) i--;
    for (; i < n && SG[i] === seg && TT[i] < b; i++) {
      if (!AIRF[i]) continue;
      let j = i; while (j < n - 1 && SG[j + 1] === seg && (AIRF[j + 1] || (j + 10 < n && AIRF[j + 10] && SG[j + 10] === seg))) j++;
      const d = TT[j] - TT[i]; if (d > .35 && d < 4.2) return [TT[i], TT[j]];
      i = j;
    }
    return null;
  }
  // qué parte de [a, b] va derrapando: con el morro lejos de hacia donde avanza
  function driftIn(a, b, seg) {
    let n = 0, k = 0;
    for (let t = a; t < b; t += .1) { const H = head(t, seg), q = noseAt(t); n++; if (H.v > 7 && !AIRF[idxAt(t)] && H.x * Math.sin(q) + H.z * Math.cos(q) < .94) k++; }
    return n ? k / n : 0;
  }
  const noseAt = t => { const i = idxAt(t), a = fracAt(i, t); return a > 0 ? YW[i] + angD(YW[i + 1], YW[i]) * a : YW[i]; };
  // largo del coche (un camión pide más distancia que un kart)
  let LEN = 4.6;
  function measure() {
    const { car, tilt, body } = getCarNodes(); car.rotation.y = 0; tilt.rotation.set(0, 0, 0); car.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(body); LEN = b.isEmpty() ? 4.6 : clamp(b.max.z - b.min.z, 4, 9);
  }

  // coche en el instante t: entre dos fotogramas grabados se interpola (si no, a 120 Hz o con el paso de física irregular va a saltos)
  const FI = new Array(19), WI = [];
  function lerpWorld(A, B, a) {   // solo carrera: rivales (posición y giros); lo demás, el fotograma de antes
    if (!A || !B || !A.race || !B.race || A.length !== B.length) return A;
    WI.length = A.length; WI.race = true; WI.lp = a < .5 ? A.lp : B.lp;   // salto de fe: el personaje (src/race/leap.js)
    for (let k = 0; k < A.length; k++) { const d = B[k] - A[k]; WI[k] = Math.abs(d) < 3 ? A[k] + d * a : A[k]; }
    return WI;
  }
  function applyAt(t) {
    const i = idxAt(t), a = fracAt(i, t), A = REC.at(i);
    if (a <= 0) { applyRec(A); return; }
    const B = REC.at(i + 1);
    for (const k of [1, 2, 3, 8, 9, 10, 11, 13, 16, 18]) FI[k] = A[k] + (B[k] - A[k]) * a;
    for (const k of [4, 5, 6, 7, 12]) FI[k] = A[k] + angD(B[k], A[k]) * a;
    FI[0] = t; FI[14] = a < .5 ? A[14] : B[14]; FI[17] = a < .5 ? A[17] : B[17]; FI[15] = lerpWorld(A[15], B[15], a);
    applyRec(FI);
  }

  // ---------- que algo tape: segmento coche → cámara contra cajas de colisión y lo que se ve ----------
  function clear(a, b) {
    camVis(Math.min(a.x, b.x) - 1, Math.min(a.z, b.z) - 1, Math.max(a.x, b.x) + 1, Math.max(a.z, b.z) + 1);
    if (segHit(a, b, .06) < 1) return false;   // margen mínimo: con más, la pared a la que va pegado el coche no contaría (segHit se salta la caja en la que empieza)
    _m.copy(a).sub(b); const l = _m.length(); _m.multiplyScalar(Math.min(1, 1.5 / Math.max(l, .01))).add(b);
    return segHit(_m, b, .35) >= 1;   // y aire alrededor de la cámara
  }
  // se ve el coche si se ve su centro o su techo (una valla o un coche aparcado al lado tapan la mitad de abajo, no el coche)
  const _m = V(), _top = V(), seen = (c, cp) => clear(c, cp) || clear(_top.set(c.x, c.y + .7, c.z), cp);
  const por = () => clamp((1 - camera.aspect) / .55, 0, 1);   // pantalla en vertical: algo más lejos
  // el encuadre se piensa en metros: `frame` son los que caben en el lado corto de la pantalla (el coche mide unos 4,6)
  const tanV = fov => Math.tan(fov * Math.PI / 360), frameOf = (d, fov) => 2 * d * tanV(fov) * Math.min(1, camera.aspect);
  const zoomFov = (d, frame, lo = 14, hi = 64) => clamp(2 * Math.atan(frame / 2 / Math.max(d, .1) / Math.min(1, camera.aspect)) * 180 / Math.PI, lo, hi);
  const put = (o, P, hx, hz, f, s, u) => o.set(P.x + hx * f + hz * s, P.y + u, P.z + hz * f - hx * s);   // f: hacia delante · s: de lado · u: arriba
  const R_ = V(), C_ = V();

  // ---------- tipos de toma ----------
  // cls: 0 cercana · 1 media · 2 general (enseña el sitio) · b: nota de salida · need: velocidad mínima · n: intentos por escala
  // air / drift / slow: lo que suma si hay un salto, un derrape o el coche va despacio · dur: duración, si no es la de su clase
  // mk(c) prepara una toma con su azar (c: t0, t1, seg, k escala de distancia, sd lado, tm momento importante, z tamaño del coche y pantalla)
  // y devuelve at(t, o), o null si ahí no tiene sentido
  // cámara quieta en su sitio que gira siguiendo al coche. El plano se cierra solo en parte cuando se aleja: el coche crece al
  // acercarse y se pierde al irse, como en una retransmisión
  const tripod = (c, cp, frame, ex, rise = 0) => {
    const d0 = cp.distanceTo(carAt(c.tm, c.seg, C_)), F = frame * c.z;
    return (t, o) => {
      o.cp.copy(cp); o.cp.y += rise * (t - c.t0); smooth(t, .3, c.seg, o.aim); const H = head(t, c.seg), l = Math.min(H.v * .05, 1.8); o.aim.x += H.x * l; o.aim.z += H.z * l; o.aim.y += .75;
      const d = o.cp.distanceTo(o.aim); o.fov = zoomFov(d, F * Math.pow(d / Math.max(d0, 1), ex));
    };
  };
  // cámara que va con el coche: f delante, s de lado, u arriba (sobre su rumbo) y mira un poco hacia donde va
  const rig = (c, f, s, u, fov, w = .3, lead = 1) => (t, o) => {
    const H = head(t, c.seg); smooth(t, w, c.seg, R_); put(o.cp, R_, H.x, H.z, f * c.z * c.k, s * c.z * c.k * c.sd, u * (.6 + .4 * c.k) * c.z);
    carAt(t, c.seg, o.aim); o.aim.x += H.x * lead; o.aim.z += H.z * lead; o.fov = fov;
  };
  // altura para una cámara quieta: a la del coche o, si va por el aire o por arriba, desde el suelo mirando hacia arriba
  const stand = (cp, y, h) => { const g = groundH(cp.x, cp.z, y + 1.5); cp.y = y - g > 3 && y - g < 24 && Math.random() < .6 ? g + 1.7 : Math.max(y, g) + h; return cp; };
  const TYPES = {
    pan: { cls: 1, b: .5, air: .45, drift: .25, n: 4, mk(c) {   // trípode al lado de la calle: gira con el coche al pasar
      const H = { ...head(c.tm, c.seg) }, P = smooth(c.tm, .3, c.seg, V()), lat = (Math.max(9, H.v * .6) + rnd(0, 8)) * c.k * c.z;
      return tripod(c, stand(put(V(), P, H.x, H.z, rnd(-5, 9), c.sd * lat, 0), P.y, [1.2, 1.7, 3, 5.5][Math.random() * 4 | 0]), rnd(8, 12), .55);
    } },
    oncoming: { cls: 1, b: .45, need: 9, air: .15, drift: .25, n: 3, mk(c) {   // delante, al borde: el coche viene de lejos hacia la cámara
      const H = { ...head(c.t1, c.seg) }, P = smooth(c.t1, .3, c.seg, V());
      const cp = stand(put(V(), P, H.x, H.z, (7 + H.v * rnd(.15, .5)) * c.k * c.z, c.sd * rnd(3, 8) * c.z, 0), P.y, rnd(1, 2.6)), T = { ...c, tm: c.t1 };
      return tripod(T, cp, rnd(7, 9.5), .75);
    } },
    still: { cls: 2, b: .65, need: 6, air: .35, drift: .1, slow: -.3, n: 8, dur: [1.9, 3], mk(c) {   // fija del todo: el coche cruza el cuadro de lado a lado
      const A = carAt(c.t0, c.seg, V()), B = carAt(c.t1, c.seg, V()), M = carAt((c.t0 + c.t1) / 2, c.seg, V()), dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz); if (L < 8) return null;
      const D = Math.max(L * rnd(.55, .85), 14 * c.z) * (c.k + 1) / 2, aim = V((A.x + B.x + M.x) / 3, (A.y + B.y + M.y) / 3 + 1, (A.z + B.z + M.z) / 3);
      const cp = stand(put(V(), aim, dx / L, dz / L, rnd(-.9, .9) * D, c.sd * D, 0), aim.y - 1.7, [1.6, 3.5, 8][Math.random() * 3 | 0]), fov = clamp(rnd(48, 58) + 10 * c.por, 40, 68);
      return (t, o) => { o.cp.copy(cp); o.aim.copy(aim); o.fov = fov; };
    } },
    roof: { cls: 2, b: .8, air: .25, drift: .1, n: 8, mk(c) {   // desde lo alto de algo que hay cerca (azotea, puente, grada)
      const P = smooth(c.tm, .3, c.seg, V()), a = rnd(0, TAU), D = rnd(18, 55) * c.k * c.z, cp = V(P.x + Math.sin(a) * D, 0, P.z + Math.cos(a) * D);
      cp.y = groundH(cp.x, cp.z, P.y + 40) + 1.8; if (cp.y < P.y + 4.5 || cp.y > P.y + D * .9) return null;
      return tripod(c, cp, rnd(13, 20), .35);
    } },
    crane: { cls: 2, b: .4, air: .25, slow: .15, n: 4, mk(c) {   // plano general de lejos, subiendo despacio
      const P = smooth(c.tm, .3, c.seg, V()), a = rnd(0, TAU), D = rnd(28, 62) * c.k * c.z, cp = V(P.x + Math.sin(a) * D, P.y + D * rnd(.14, .5), P.z + Math.cos(a) * D);
      return tripod(c, cp, rnd(17, 28), .3, rnd(.5, 2));
    } },
    drone: { cls: 2, b: .4, air: .25, n: 4, mk(c) {   // dron que lo acompaña más despacio: va enseñando el sitio
      const H = { ...head(c.t0, c.seg) }, P0 = smooth(c.t0, .6, c.seg, V()), base = put(V(), P0, H.x, H.z, rnd(-28, 22) * c.k * c.z, c.sd * rnd(9, 24) * c.k * c.z, rnd(6, 16) * c.k), rise = rnd(0, 1.2), frame = rnd(13, 21) * c.z;
      return (t, o) => { smooth(t, .6, c.seg, R_); o.cp.copy(base).addScaledVector(R_.sub(P0), .8); o.cp.y += rise * (t - c.t0); carAt(t, c.seg, o.aim); o.fov = zoomFov(o.cp.distanceTo(o.aim), frame, 26, 56); };
    } },
    lead: { cls: 1, b: .35, need: 5, drift: .3, n: 2, mk: c => rig(c, rnd(8, 11), rnd(4, 7.5), rnd(1.5, 3), rnd(40, 47)) },   // delante, de tres cuartos
    side: { cls: 1, b: .3, air: .3, drift: .15, n: 2, mk: c => rig(c, rnd(-2, 4), rnd(10, 14), rnd(1.3, 3), rnd(40, 47), .3, 1.5) },   // en paralelo
    follow: { cls: 1, b: .15, air: -.1, n: 2, mk: c => rig(c, -rnd(9, 12), rnd(3, 6.5), rnd(2.6, 4.6), rnd(44, 50), .3, 3) },   // detrás, de tres cuartos
    top: { cls: 1, b: .1, air: -.3, drift: .45, slow: -.2, n: 2, mk: c => rig(c, -rnd(3, 8), rnd(0, 6), rnd(20, 28), rnd(36, 42), .6, 1) },   // cenital: el dibujo del derrape
    orbit: { cls: 1, b: .2, air: .35, drift: .15, slow: .45, n: 3, mk(c) {   // da vueltas alrededor, despacio
      const a0 = rnd(0, TAU), w = c.sd * rnd(.2, .38), R = rnd(10, 14) * c.k * c.z, h = rnd(1.6, 4.5), fov = rnd(42, 48);
      return (t, o) => { const a = a0 + w * (t - c.t0); smooth(t, .3, c.seg, R_); o.cp.set(R_.x + Math.sin(a) * R, R_.y + h, R_.z + Math.cos(a) * R); carAt(t, c.seg, o.aim); o.fov = fov; };
    } },
    close: { cls: 0, b: -.3, need: 8, drift: 1.1, n: 2, dur: [1.4, 2], mk: c => c.drift < .4 ? null : rig(c, rnd(5.5, 6.8), rnd(3.5, 5), rnd(1, 1.6), rnd(44, 50)) },   // de cerca: solo para ver un derrape, y corto
  };
  const DUR = [[1.6, 2.2], [2.6, 3.8], [3, 4.4]];

  // ---------- la nota de una toma ----------
  const O2 = { cp: V(), aim: V(), fov: 55, roll: 0 }, _d = V(), _p = V(), _r = V(), _u = V(), _q = V();
  const eye = o => { _d.copy(o.aim).sub(o.cp).normalize(); _r.set(-_d.z, 0, _d.x); const l = _r.length(); if (l < 1e-3) _r.set(1, 0, 0); else _r.divideScalar(l); _u.crossVectors(_r, _d); };   // hacia dónde mira, su derecha y su arriba
  // lado del coche que se ve, por el ángulo con el morro (grados → nota): el tres cuartos delantero es el bueno; justo detrás, el que menos
  const SIDE = [[0, .5], [25, 1], [65, 1], [90, .75], [145, .7], [165, .45], [180, .25]];
  const sideNote = a => { let i = 1; while (i < SIDE.length - 1 && a > SIDE[i][0]) i++; const [x0, y0] = SIDE[i - 1], [x1, y1] = SIDE[i]; return y0 + (y1 - y0) * clamp((a - x0) / (x1 - x0), 0, 1); };
  // si la toma deja de valer en tt se recorta ahí, y solo se descarta si queda demasiado corta
  const trim = (sh, tt, step, min) => { sh.t1 = Math.min(sh.t1, tt - step); if (sh.se - sh.t1 < 1.3) sh.t1 = sh.se - 1.3; return sh.t1 - sh.t0 >= min; };   // ni deja un retal para la siguiente

  // 1 · lo barato, sin mirar obstáculos: tamaño del coche, dentro del cuadro, barrido, lado que se ve y continuidad con la toma anterior
  function grade(sh, last, min) {
    const T = TYPES[sh.type], ta = Math.min(1, camera.aspect), dt = .2; let n = 0, side = 0, size = 0, pan = 0, px = 0, py = 0, pz = 0;
    for (let k = 0; ; k++) {
      const t = Math.min(sh.t0 + k * dt, sh.t1), end = t >= sh.t1; O2.roll = 0; sh.at(t, O2); carAt(t, sh.seg, C_); eye(O2);
      _p.copy(C_).sub(O2.cp); const d = _p.length(), z = _p.dot(_d), tv = tanV(O2.fov), F = frameOf(d, O2.fov) / LEN;   // F: cuántos coches caben en el lado corto
      const w = k ? Math.acos(clamp(_d.x * px + _d.y * py + _d.z * pz, -1, 1)) / Math.max(end ? t - (sh.t0 + (k - 1) * dt) : dt, .05) : 0;   // giro de la cámara, rad/s
      const bad = z < 3 || Math.abs(_p.dot(_r)) > z * tv * camera.aspect * .86 || Math.abs(_p.dot(_u)) > z * tv * .8 || F < 1.12 || F > 10 || d > 130 || w > 1.9 || O2.cp.y < groundH(O2.cp.x, O2.cp.z, O2.cp.y + 1) + .5;
      if (bad) { if (!trim(sh, t, dt, min)) return false; break; }
      if (!k) { sh.dir0 = Math.atan2(-_p.x, -_p.z); sh.F0 = F; }
      const q = noseAt(t); side += sideNote(Math.acos(clamp(-(_p.x * Math.sin(q) + _p.z * Math.cos(q)) / (Math.hypot(_p.x, _p.z) || 1), -1, 1)) * 180 / Math.PI);
      size += F < 1.35 ? (1.35 - F) * 2.5 : F > 5 ? (F - 5) * .25 : 0;
      pan += Math.max(0, w / (2 * Math.atan(tv * ta)) - .7);   // en pantallas por segundo: con teleobjetivo el mismo giro marea más
      px = _d.x; py = _d.y; pz = _d.z; n++;
      if (end) break;
    }
    if (n < 2) return false;
    O2.roll = 0; sh.at(sh.t1, O2); carAt(sh.t1, sh.seg, C_); sh.dir1 = Math.atan2(O2.cp.x - C_.x, O2.cp.z - C_.z); sh.F1 = frameOf(O2.cp.distanceTo(C_), O2.fov) / LEN;
    let s = T.b + side / n * (T.cls === 2 ? .35 : .8) - size / n - pan / n * .5 + (sh.air ? T.air || 0 : 0) + sh.drift * (T.drift || 0) + (sh.v < 5 ? T.slow || 0 : 0) + rnd(0, .45);
    s -= Math.max(0, sh.want - sh.t1) * .25;
    if (sh.air && sh.t1 > sh.air[0] && sh.t1 < sh.air[1]) s -= .7;   // cortar en pleno salto
    if (last) {
      const da = Math.abs(angD(sh.dir0, last.dir1)), r = Math.max(sh.F0 / last.F1, last.F1 / sh.F0);
      if (da < .55 && r < 1.6) s -= .9;   // casi el mismo plano: el corte parece un fallo
      if (T.cls === last.cls) s -= T.cls === 1 ? .2 : .45;
      if (last.fixed && TRAVEL[sh.type] || !last.fixed && !TRAVEL[sh.type]) s += .2;   // alternar cámara quieta y en movimiento
      for (let i = RP.used.length - 1, w = .9; i >= 0 && w > .15; i--, w *= .6) if (RP.used[i] === sh.type) s -= w;   // variedad
    } else if (T.cls === 2) s += .5;   // se abre con un plano general
    sh.sc = s; return true;
  }
  const TRAVEL = { drone: 1, lead: 1, side: 1, follow: 1, top: 1, orbit: 1, close: 1 };

  // 2 · lo caro: que se vea el coche toda la toma y, en tres momentos, qué hay entre la cámara y él por todo el cuadro y cuánto fondo queda detrás
  const FAN = [[-.7, .15], [.7, .15], [-.4, -.4], [.4, -.4], [0, .6], [-.7, .7], [.7, .7]];
  const free = (a, b) => { camVis(Math.min(a.x, b.x) - 1, Math.min(a.z, b.z) - 1, Math.max(a.x, b.x) + 1, Math.max(a.z, b.z) + 1); return segHit(a, b, .1); };
  function look(sh, min) {
    const dt = clamp(2 / Math.max(sh.v, 1), .05, .15); let n = 0, half = 0;   // cada 2 m como mucho: deprisa, entre dos muestras cabe una pared entera
    for (let k = 0; ; k++) {
      const t = Math.min(sh.t0 + k * dt, sh.t1); O2.roll = 0; sh.at(t, O2); carAt(t, sh.seg, C_);
      if (camClose(C_, O2.cp) || camRail(O2.cp) || !seen(C_, O2.cp)) { if (!trim(sh, t, dt, min)) return false; sh.sc -= .25; break; }
      if (!clear(C_, O2.cp)) half += .5; n++;
      // coche metido en una caja (esquina de un edificio, o el hueco que sobra en la caja de uno girado): segHit no la cuenta al salir
      // de él, así que se mira también desde la cámara. No veta (a veces ahí no hay nada), pero resta
      if ((1 - free(O2.cp, C_)) * O2.cp.distanceTo(C_) > 3) half += 1.5;
      if (t >= sh.t1) break;
    }
    let fg = 0, bg = 0;
    for (const u of [.12, .5, .88]) {
      const t = sh.t0 + (sh.t1 - sh.t0) * u; O2.roll = 0; sh.at(t, O2); carAt(t, sh.seg, C_); eye(O2); const d = O2.cp.distanceTo(C_), tv = tanV(O2.fov);
      for (const [x, y] of FAN) { _q.copy(_d).addScaledVector(_r, x * tv * camera.aspect).addScaledVector(_u, y * tv).multiplyScalar(d * .7).add(O2.cp); if (free(O2.cp, _q) < 1) fg++; }
      const bx = _d.x, bz = _d.z, l = Math.hypot(bx, bz) || 1, by = Math.max(_d.y / l, .04);
      for (const a of [-.4, 0, .4]) { const c = Math.cos(a) / l, s = Math.sin(a) / l, x = bx * c + bz * s, z = bz * c - bx * s; _p.set(C_.x + x * 3, C_.y + by * 3 + .6, C_.z + z * 3); _q.set(C_.x + x * 48, C_.y + by * 48 + .6, C_.z + z * 48); bg += free(_p, _q); }
    }
    fg /= 3 * FAN.length; bg /= 9;
    sh.sc -= half / n + fg * 2.2 + (1 - bg) * .7; return true;
  }

  // la siguiente toma desde t0, tras `last`. Va por trozos (yield) para prepararla mientras se ve la anterior, sin tirón en el corte
  function* direct(t0, last) {
    const seg = segOf(t0); t0 = Math.max(t0, SEGS[seg][0]);
    const se = Math.max(SEGS[seg][1], t0 + .05), left = se - t0, v = head(t0 + Math.min(1, left / 2), seg).v, pr = por(), z = clamp(LEN / 4.6, .9, 1.9) * (1 + .3 * pr);
    let n = 0;
    for (const min of [1.7, .9]) {   // si no hay nada que aguante, valen más cortas
      const need = Math.min(min, left - .01), L = [];
      for (const id in TYPES) {
        const T = TYPES[id]; if (T.need && v < T.need) continue;
        for (const k of [1, .7, .48]) for (let i = 0; i < T.n * (k === 1 ? 2 : 1); i++) {
          let t1 = t0 + rnd(...(T.dur || DUR[T.cls])); const air = airRun(t0, t1 + .3, seg);
          if (air && air[1] + .5 > t1 && air[0] < t1 + .3) t1 = air[0] - t0 > 2.2 ? air[0] - .35 : Math.min(t0 + 5.5, air[1] + .5);   // el salto, entero: en esta toma o en la siguiente
          if (t1 > se - 1.4) t1 = left < 5 ? se : se - 1.8;   // sin dejar un retal corto antes del final o de un salto de sitio
          const drift = driftIn(t0, t1, seg), c = { t0, t1, seg, k, sd: i & 1 ? 1 : -1, z, por: pr, drift, air: air && air[0] < t1 ? air : null, tm: t0 + (t1 - t0) * rnd(.4, .65) };
          if (c.air) c.tm = clamp((c.air[0] + c.air[1]) / 2, t0, t1);
          const at = T.mk(c); if (!at) continue;
          const sh = { type: id, cls: T.cls, t0, t1, se, want: t1, seg, at, air: c.air, drift, v, fixed: !TRAVEL[id] };
          if (grade(sh, last, need)) L.push(sh);
          if (++n % 4 === 0) yield;
        }
      }
      // de más a menos nota: mirar obstáculos solo puede quitarla, así que se para cuando la siguiente ya no puede ganar
      L.sort((a, b) => b.sc - a.sc); let best = null, m = 0;
      for (const sh of L) { if (best && best.sc >= sh.sc || m > 90) break; m++; if (look(sh, need) && (!best || sh.sc > best.sc)) best = sh; yield; }
      if (best) return best;
    }
    // nada se ve entero (túnel, callejón cerrado): detrás y, si algo se cruza, se acerca al coche
    return { type: 'tight', cls: 1, t0, t1: Math.min(se, t0 + 2.5), seg, fb: true, dir1: 0, F1: 2, at: rig({ seg, k: 1, sd: 1, z }, -7, .8, 2.3, 58, .3, 2) };
  }
  // montaje: tomas seguidas ya decididas de esta pasada. Volver atrás, pausar o guardar el vídeo enseña las mismas
  const endT = () => TT[TT.length - 1], after = S => S.t1 >= endT() - .02 ? TT[0] : S.t1 + 1e-4;
  function prepare(ms) {   // adelanta la próxima toma con lo que sobra del fotograma
    const S = RP.cuts[RP.cuts.length - 1]; if (!S) return;
    if (!RP.next || RP.next.of !== S || RP.next.t1 !== S.t1) RP.next = { of: S, t1: S.t1, g: direct(after(S), S), sh: null };
    const N = RP.next; for (const e = performance.now() + ms; !N.sh && performance.now() < e;) { const r = N.g.next(); if (r.done) N.sh = r.value; }
  }
  function shotAt(t) {
    let S = RP.cuts.find(c => t <= c.t1 + 1e-6 && t >= c.from - 1e-6); if (S) return S;
    for (let k = 0; k < 40; k++) {
      const last = RP.cuts[RP.cuts.length - 1] || RP.prev;
      let N = RP.next; if (!N || N.of !== last || N.t1 !== last.t1) N = { g: direct(RP.cuts.length ? last.t1 + 1e-4 : TT[0], last), sh: null };
      while (!N.sh) { const r = N.g.next(); if (r.done) N.sh = r.value; }
      S = N.sh; S.from = RP.cuts.length ? last.t1 : TT[0]; RP.next = null; RP.cuts.push(S); RP.used.push(S.type); if (RP.used.length > 6) RP.used.shift();
      if (t <= S.t1 + 1e-6) return S;
    }
    return S;
  }
  function newEdit() { RP.prev = RP.cuts[RP.cuts.length - 1] || null; RP.cuts = []; RP.S = null; }   // otra pasada, otro montaje

  // pausa (ESPACIO) y fotograma a fotograma (← →): para elegir el momento y sacar la foto (F)
  function setPause(on = !RP.pause) { if (!RP || VREC) return; RP.pause = on; rpLabel(); }
  function stepBy(d) {
    if (!RP || VREC) return; RP.pause = true;
    const t = clamp(RP.t + d, TT[0], TT[TT.length - 1]);
    if (t < RP.t) fxRewind();
    RP.t = t; rpLabel();
  }
  const O = { cp: V(), aim: V(), fov: 55, roll: 0 };
  function replayStep(dt) {
    if (RP.pause) dt = 0;
    RP.t += dt; RP.dt = dt;
    if (VREC) { if (RP.t > VREC.end) stopVideo(false); else rpLabel(); }
    if (RP.t > endT()) { RP.t = TT[0]; fxRewind(); newEdit(); }
    if (RP.asp !== camera.aspect) { RP.asp = camera.aspect; RP.cuts = []; RP.next = null; }   // cambia la forma de la pantalla: otros encuadres
    fxTo(RP.t);
    applyAt(RP.t); camMovers(getCarNodes().car.position.x, getCarNodes().car.position.z);
    let S;
    const frame = () => { S = shotAt(RP.t); if (S !== RP.S) { RP.S = S; RP.blk = 0; RP.cutF = true; } O.roll = 0; S.at(RP.t, O); carAt(RP.t, S.seg, C_); };
    frame();
    // si algo se cruza que no estaba previsto (lo que se mueve), corte a otra toma en vez de empujar la cámara
    if (dt > 0) {
      if (seen(C_, O.cp) && !camClose(C_, O.cp)) RP.blk = 0;
      else if ((RP.blk += dt) > .3 && !S.fb && RP.t - S.t0 > .6 && S.t1 - RP.t > .5) { S.t1 = RP.t - 1e-3; RP.cuts.length = RP.cuts.indexOf(S) + 1; RP.next = null; frame(); }
      prepare(2);
    }
    if (S.fb) {   // la de emergencia se acerca al coche si algo se cruza: deprisa al acercarse, despacio al volver (sin vaivén)
      camVis(Math.min(C_.x, O.cp.x) - 1, Math.min(C_.z, O.cp.z) - 1, Math.max(C_.x, O.cp.x) + 1, Math.max(C_.z, O.cp.z) + 1);
      const h = segHit(C_, O.cp, .3), tg = h < 1 ? Math.max(h * .9, .3) : 1;
      RP.pin = RP.cutF ? tg : RP.pin + (tg - RP.pin) * (1 - Math.exp(-dt * (tg < RP.pin ? 9 : 2)));
      O.cp.sub(C_).multiplyScalar(RP.pin).add(C_);
    }
    // nunca bajo el suelo: lo sube suave (rampas, bordillos), sin el tirón de un fotograma a otro
    const need = Math.max(0, groundH(O.cp.x, O.cp.z, O.cp.y + 1) + .35 - O.cp.y);
    RP.lift = RP.cutF ? need : RP.lift + (need - RP.lift) * (1 - Math.exp(-dt * (need > RP.lift ? 14 : 2.5)));
    RP.cutF = false; O.cp.y += RP.lift;
    camera.position.copy(O.cp); camera.lookAt(O.aim); if (O.roll) camera.rotateZ(O.roll);
    camera.fov = O.fov; camera.updateProjectionMatrix();
    sky.position.copy(camera.position); post.uniforms.uVig.value = .35;
  }

  function lab(el, id, txt) {   // icono y texto; el icono solo se rehace si cambia
    if (typeof el === 'string') el = $(el);
    if (el.dataset.ic !== id) { el.dataset.ic = id; el.innerHTML = icon(id) + '<span></span>'; }
    el.lastElementChild.textContent = txt;
  }
  function rpLabel() {
    const pau = !!(RP && RP.pause); lab('rpl', !VREC && pau ? 'pause' : 'record', VREC ? 'GRABANDO ' + Math.round(clamp((RP.t - REC.first()[0]) / (VREC.end - REC.first()[0]), 0, 1) * 100) + '%' : pau ? 'PAUSA · ' + (RP.t - REC.first()[0]).toFixed(2) + ' S' : 'REPETICIÓN');
    $('rpl').classList.toggle('on', !!(RP && RP.pause));
    $('rpx').innerHTML = VREC ? 'L · CANCELAR' : 'ESPACIO · PAUSA &nbsp; ← → · FOTOGRAMA &nbsp; F · FOTO &nbsp; T · FILTRO &nbsp; V · VÍDEO &nbsp; L · SALIR';
    $('rpc').hidden = !!VREC; lab($('rpc').querySelector('[data-a="p"]'), pau ? 'play' : 'pause', pau ? 'SEGUIR' : 'PAUSA');
  }
  function recVideo() {
    if (!RP || VREC) return;
    const cr = getCreator?.(), on = cr && cr.on;   // modo creador: su lienzo (formato fijo, marca y HUD) a 60 fps
    if (on && cr.rec) return;
    const r = startRec(on ? cr.canvas : canvas, on ? { fps: 60, bps: 16e6, AU, tag: cr.tag } : { fps: 30, bps: 8e6, AU });
    if (typeof r === 'string') { lab('rpl', 'record', r); return; }
    VREC = { r, end: REC.last()[0] };
    RP.t = REC.first()[0]; RP.S = null; RP.pause = false; fxRewind();
    AU.sfx('ui', 'save'); rpLabel();
  }
  function stopVideo(cancel) {
    if (!VREC) return;
    VREC.r.stop(cancel);
    VREC = null;
    if (RP) rpLabel();
  }
  function toggleReplay() {
    if (RP) {
      stopVideo(true); clearParts();
      for (let i = RP.fi; i < FXL.length; i++) if (FXL.at(i)[1] !== 'p' && FXL.at(i)[1] !== 'd') fxPlay(FXL.at(i));
      RP = null; if (!getCreator?.()?.on) { resetFilt(); setLook(homeLook()); } AU.sfx('replayOut');   // en el modo creador el clima elegido se queda
      document.body.classList.remove('replay'); $('rp').hidden = true;
      for (const k in pressed) pressed[k] = false;
      if (REC.length) applyRec(REC.last());
      syncPrevPose();
      return;
    }
    if (REC.length < 30) return;
    prep();
    RP = { t: REC.first()[0], S: null, cuts: [], used: [], prev: null, next: null, asp: camera.aspect, blk: 0, lift: 0, pin: 1, cutF: true, dt: 0, fi: 0, pause: false };
    fxRewind(); document.body.classList.add('replay'); $('rp').hidden = false;
    rpLabel(); if (!getCreator?.()?.on) { resetFilt(); setLook(homeLook()); } AU.sfx('replayIn');
  }

  return {
    get state() { return RP; }, get recording() { return !!VREC; },
    record, replayStep, toggleReplay, recVideo, stopVideo, rpLabel, setPause, stepBy,
  };
}
