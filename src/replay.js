// Drift Flip · Repetición (últimos 10 s con cámaras de cine, L) y exportación a vídeo (V).
// La cámara hace de realizador: la repetición ya sabe lo que va a pasar, así que cada toma se elige mirando los segundos
// que va a durar (que el coche se vea todo el rato, sin edificios, árboles ni decorado en medio: cajas de colisión y lo que
// se ve, src/cam-occ.js) y se alternan planos cercanos, medios y lejanos. Cada toma es una función suave del tiempo
// (posición del coche promediada y rumbo de su velocidad, no del morro): nada tiembla, y la pausa, el fotograma a
// fotograma y el vídeo ven exactamente lo mismo.
export function createReplay({ REC, FXL, canvas, camera, sky, post, pressed, V, clamp, rnd, TAU, groundH, camVis, camClose, segHit, clearParts, spawn, frac, skSet, ZERO, getBrk, worldSnap, applyWorld, getCarNodes, tailSet, TAIL_BRK, chuteVis, getS, getSimT, addSimT, AU, homeLook, setLook, resetFilt, syncPrevPose, $ }) {
  let RP = null, VREC = null;

  function fxPlay(e, on = true) {
    if (e[1] === 'p') { if (on) spawn(e[2], e[3], e[4].clone(), e[5], e[6], e[7]); }
    else if (e[1] === 'd') { if (on) frac(e[2], e[3], { ...e[4], rec: false }); }   // trozos rígidos (misma semilla: salen igual)
    else if (e[1] === 's') skSet(e[2], on ? e[3] : ZERO);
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
    REC.push([simT, car.position.x, car.position.y, car.position.z, car.rotation.y, tilt.rotation.x, tilt.rotation.y, tilt.rotation.z, body.scale.x, body.scale.y, body.scale.z, body.position.y, wheels[0].sp.rotation.x, fw ? fw.piv.rotation.y : 0, tailM.color.getHex(), worldSnap(), S.chK, S.chute ? S.chute.t : 0]);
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
    tailSet(f[14] === TAIL_BRK); chuteVis(f[16] || 0, f[17] || 0);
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
    headTable();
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
  function posAt(t, o) { const i = idxAt(t), a = fracAt(i, t), j = a > 0 ? i + 1 : i; return o.set(PX[i] + (PX[j] - PX[i]) * a, PY[i] + (PY[j] - PY[i]) * a, PZ[i] + (PZ[j] - PZ[i]) * a); }
  const segOf = t => { const i = idxAt(t), s = SG[i]; return t > SEGS[s][1] && s + 1 < SEGS.length ? s + 1 : s; };
  const _p = V();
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
  // aire que empieza en los próximos 1,6 s (saltos de más de 0,35 s): para que la toma lo cubra entero
  function airRun(t0, seg) {
    let i = idxAt(t0); const n = TT.length;
    while (i < n && SG[i] === seg && TT[i] < t0 + 1.6 && !AIRF[i]) i++;
    if (i >= n || SG[i] !== seg || !AIRF[i]) return null;
    let j = i; while (j < n - 1 && SG[j + 1] === seg && (AIRF[j + 1] || (j + 10 < n && AIRF[j + 10] && SG[j + 10] === seg))) j++;
    return TT[j] - TT[i] > .35 ? [TT[i], TT[j]] : null;
  }

  // coche en el instante t: entre dos fotogramas grabados se interpola (si no, a 120 Hz o con el paso de física irregular va a saltos)
  const FI = new Array(18), WI = [];
  function lerpWorld(A, B, a) {   // solo carrera: rivales (posición y giros); lo demás, el fotograma de antes
    if (!A || !B || !A.race || !B.race || A.length !== B.length) return A;
    WI.length = A.length; WI.race = true; WI.lp = a < .5 ? A.lp : B.lp;   // salto de fe: el personaje (src/leap.js)
    for (let k = 0; k < A.length; k++) { const d = B[k] - A[k]; WI[k] = Math.abs(d) < 3 ? A[k] + d * a : A[k]; }
    return WI;
  }
  function applyAt(t) {
    const i = idxAt(t), a = fracAt(i, t), A = REC.at(i);
    if (a <= 0) { applyRec(A); return; }
    const B = REC.at(i + 1);
    for (const k of [1, 2, 3, 8, 9, 10, 11, 13, 16]) FI[k] = A[k] + (B[k] - A[k]) * a;
    for (const k of [4, 5, 6, 7, 12]) FI[k] = A[k] + angD(B[k], A[k]) * a;
    FI[0] = t; FI[14] = a < .5 ? A[14] : B[14]; FI[17] = a < .5 ? A[17] : B[17]; FI[15] = lerpWorld(A[15], B[15], a);
    applyRec(FI);
  }

  // ---------- que algo tape: segmento coche → cámara contra cajas de colisión y lo que se ve ----------
  function clear(a, b) {
    camVis(Math.min(a.x, b.x) - 1, Math.min(a.z, b.z) - 1, Math.max(a.x, b.x) + 1, Math.max(a.z, b.z) + 1);
    return segHit(a, b, .3) >= 1;
  }
  // se ve el coche si se ve su centro o su techo (una valla o un coche aparcado al lado tapan la mitad de abajo, no el coche)
  const _top = V(), seen = (c, cp) => clear(c, cp) || clear(_top.set(c.x, c.y + .7, c.z), cp);
  const por = () => clamp((1 - camera.aspect) / .55, 0, 1);   // pantalla en vertical: planos cercanos algo más lejos y abiertos
  // teleobjetivo: el campo justo para que quepan `frame` metros (en vertical, o en horizontal si la pantalla es estrecha)
  const zoomFov = (d, frame, lo = 12, hi = 62) => clamp(2 * Math.atan(frame / 2 / Math.max(d, .1) / Math.min(1, camera.aspect)) * 180 / Math.PI, lo, hi);
  const put = (o, P, hx, hz, f, s, u) => o.set(P.x + hx * f + hz * s, P.y + u, P.z + hz * f - hx * s);   // f: hacia delante · s: de lado · u: arriba
  const R_ = V(), C_ = V();

  // ---------- tipos de toma ----------
  // cls: 0 cercana · 1 media · 2 lejana (enseña el sitio) · w: peso · need: velocidad mínima · air / slow: peso si viene un salto / si va despacio
  // dur / maxD: duración y distancia máxima al coche, si no son las de su clase
  // mk(c) prepara una toma con su azar (c: t0, t1, seg, k escala de distancia, sd lado, pz/pf ajuste de pantalla vertical) y devuelve at(t, o)
  const TYPES = {
    chase: { cls: 0, w: 1.2, air: .8, slow: .6, mk(c) {   // detrás, algo de lado
      const d = rnd(5.2, 6.8) * c.pz, h = rnd(1.5, 2.3) + c.por, lat = rnd(.3, 1.4) * c.sd, fov = rnd(60, 68) + c.pf;
      return (t, o) => { const H = head(t, c.seg); smooth(t, .3, c.seg, R_); put(o.cp, R_, H.x, H.z, -d, lat, h); carAt(t, c.seg, o.aim).addScaledVector(V(H.x, 0, H.z), 2.5); o.fov = fov; };
    } },
    front: { cls: 0, w: .7, need: 7, air: .5, mk(c) {   // delante, el coche viene hacia la cámara
      const d = rnd(6.5, 9) * c.pz, h = rnd(.9, 1.5), lat = rnd(.4, 1.6) * c.sd, fov = rnd(46, 54) + c.pf;
      return (t, o) => { const H = head(t, c.seg); smooth(t, .3, c.seg, R_); put(o.cp, R_, H.x, H.z, d, lat, h); carAt(t, c.seg, o.aim); o.fov = fov; };
    } },
    side: { cls: 0, w: .9, air: 1.2, mk(c) {   // de lado y bajo, acompañándolo
      const L = rnd(5, 7) * c.pz * c.sd, lead = rnd(-.5, 2), h = rnd(.7, 1.4), fov = rnd(50, 58) + c.pf;
      return (t, o) => { const H = head(t, c.seg); smooth(t, .3, c.seg, R_); put(o.cp, R_, H.x, H.z, lead, L, h); carAt(t, c.seg, o.aim).addScaledVector(V(H.x, 0, H.z), 1.2); o.fov = fov; };
    } },
    wheel: { cls: 0, w: .5, need: 6, air: .3, slow: .3, mk(c) {   // a ras de suelo junto a la rueda de atrás, mirando hacia delante
      const L = 3 * c.sd, fov = rnd(78, 84) + c.pf, roll = -c.sd * rnd(.03, .07);
      return (t, o) => { const H = head(t, c.seg); smooth(t, .12, c.seg, R_); put(o.cp, R_, H.x, H.z, -1.8, L, .45); carAt(t, c.seg, o.aim).addScaledVector(V(H.x, 0, H.z), 6); o.aim.y -= .3; o.fov = fov; o.roll = roll; };
    } },
    flyby: { cls: 0, w: .8, need: 12, air: 1.5, slow: 0, dur: [1.6, 2.3], maxD: 70, mk(c) {   // quieta junto a la trazada: el coche pasa rozando
      const tm = c.t0 + (c.t1 - c.t0) * rnd(.45, .6); if (head(tm, c.seg).v < 12) return null;
      const H = { ...HD }, P = smooth(tm, .3, c.seg, V()), cp = put(V(), P, H.x, H.z, rnd(-1, 1.5), c.sd * rnd(3.5, 6), rnd(.35, 1.1)), fov = rnd(70, 78) + c.pf, roll = c.sd * rnd(.02, .05);
      return (t, o) => { o.cp.copy(cp); carAt(t, c.seg, o.aim); o.fov = fov; o.roll = roll; };
    } },
    orbit: { cls: 1, w: .9, air: 2, slow: 1.8, mk(c) {   // da vueltas alrededor
      const a0 = rnd(0, TAU), w = c.sd * rnd(.3, .55), R = rnd(8, 12) * c.k * c.pz, h = rnd(1.4, 4.5), fov = rnd(50, 56) + c.pf;
      return (t, o) => { const a = a0 + w * (t - c.t0); smooth(t, .3, c.seg, R_); o.cp.set(R_.x + Math.sin(a) * R, R_.y + h, R_.z + Math.cos(a) * R); carAt(t, c.seg, o.aim); o.fov = fov; };
    } },
    heli: { cls: 1, w: .6, air: 1.2, mk(c) {   // desde arriba, detrás
      const b = -rnd(5, 9), lat = rnd(0, 5) * c.sd, h = rnd(14, 24) * c.k, fov = rnd(48, 54) + c.pf;
      return (t, o) => { const H = head(t, c.seg); smooth(t, .6, c.seg, R_); put(o.cp, R_, H.x, H.z, b * c.k, lat, h); carAt(t, c.seg, o.aim).addScaledVector(V(H.x, 0, H.z), 4); o.fov = fov; };
    } },
    tele: { cls: 1, w: 1.1, air: 2, slow: .6, maxD: 110, mk(c) {   // desde la cuneta con teleobjetivo: lo sigue y cierra el plano poco a poco
      const tm = c.t0 + (c.t1 - c.t0) * rnd(.35, .65), H = { ...head(tm, c.seg) }, P = smooth(tm, .3, c.seg, V());
      const cp = put(V(), P, H.x, H.z, rnd(-4, 12), c.sd * rnd(10, 24) * c.k, rnd(1.4, 6)), frame = rnd(9, 15), zin = rnd(0, .2);
      return (t, o) => { o.cp.copy(cp); const H2 = head(t, c.seg); carAt(t, c.seg, o.aim).addScaledVector(V(H2.x, 0, H2.z), Math.min(H2.v * .06, 2.5)); o.fov = zoomFov(cp.distanceTo(o.aim), frame * (1 - zin * (t - c.t0) / (c.t1 - c.t0 || 1))); };
    } },
    drone: { cls: 2, w: .8, air: 1.3, mk(c) {   // dron alto y lejos que lo acompaña más despacio: va enseñando el sitio
      const H = { ...head(c.t0, c.seg) }, P0 = smooth(c.t0, .6, c.seg, V()), base = put(V(), P0, H.x, H.z, -rnd(15, 32) * c.k, c.sd * rnd(8, 26) * c.k, rnd(9, 22) * c.k), rise = rnd(0, 1.5), frame = rnd(16, 26);
      return (t, o) => { smooth(t, .6, c.seg, R_); o.cp.copy(base).addScaledVector(R_.sub(P0), .8); o.cp.y += rise * (t - c.t0); carAt(t, c.seg, o.aim); o.fov = zoomFov(o.cp.distanceTo(o.aim), frame, 34, 56); };
    } },
    crane: { cls: 2, w: .7, air: 1.6, slow: 1.3, mk(c) {   // plano general desde lejos y alto, subiendo despacio
      const tm = c.t0 + (c.t1 - c.t0) * rnd(.3, .7), P = smooth(tm, .3, c.seg, V()), a = rnd(0, TAU), D = rnd(35, 70) * c.k, cp = V(P.x + Math.sin(a) * D, P.y + rnd(10, 32) * c.k, P.z + Math.cos(a) * D), rise = rnd(.5, 2.5), frame = rnd(28, 45);
      return (t, o) => { o.cp.copy(cp); o.cp.y += rise * (t - c.t0); const H = head(t, c.seg); carAt(t, c.seg, o.aim).addScaledVector(V(H.x, 0, H.z), Math.min(H.v * .08, 4)); o.fov = zoomFov(o.cp.distanceTo(o.aim), frame, 30, 58); };
    } },
  };
  const DUR = [[2.1, 3], [2.6, 3.6], [3.2, 4.4]], MAXD = [26, 75, 140];

  // la toma se ve entera (cada 0,15 s): cámara sobre el suelo, sin nada pequeño delante del objetivo (banco, toldo, letrero), ni
  // pegada al coche ni perdida, y nada entre ella y el coche
  const O2 = { cp: V(), aim: V(), fov: 55, roll: 0 };
  function valid(sh) {
    for (let t = sh.t0; ; t += .15) {
      const tt = Math.min(t, sh.t1); O2.roll = 0; sh.at(tt, O2); carAt(tt, sh.seg, C_);
      const cp = O2.cp; if (cp.y < groundH(cp.x, cp.z, cp.y + 1) + .3 || camClose(C_, cp)) return false;
      const d = cp.distanceTo(C_); if (d < 2 || d > sh.maxD) return false;
      if (!seen(C_, cp)) return false;
      if (tt >= sh.t1) return true;
    }
  }
  function use(sh) { RP.prev = RP.S ? RP.S.type : null; RP.S = sh; RP.blk = 0; RP.cutF = true; if (sh.cls === 2) RP.farT = sh.t0; return sh; }
  // la siguiente toma: por peso (variedad, alternar cerca/lejos, lo que viene) y, de cada tipo, de la versión más lejana a la más
  // cercana hasta encontrar una que se vea entera. Así se ajusta al sitio: en un callejón salen planos pegados o desde arriba; en campo abierto, lejanos
  function plan(t0) {
    const seg = segOf(t0), v = head(t0, seg).v, air = airRun(t0, seg), pr = por(), last = RP.S, se = Math.max(SEGS[seg][1], t0 + .05);
    const cand = [];
    for (const id in TYPES) {
      const T = TYPES[id]; if (T.need && v < T.need) continue;
      let w = T.w;
      if (last) { if (last.type === id) w *= .08; else if (RP.prev === id) w *= .4; const dc = Math.abs(T.cls - last.cls); w *= dc === 0 ? .45 : dc === 2 ? 1.6 : 1; }
      else if (T.cls === 2) w *= 2.5;   // la primera, plano general
      if (T.cls === 2 && t0 - RP.farT > 6) w *= 2.2;   // que no pase mucho sin enseñar el sitio
      if (air) w *= T.air ?? 1;
      if (v < 5) w *= T.slow ?? 1;
      if (w > 0) cand.push([id, w]);
    }
    let tries = 0;
    while (cand.length && tries < 26) {
      let sum = 0; for (const c of cand) sum += c[1];
      let r = Math.random() * sum, k = 0; while (k < cand.length - 1 && (r -= cand[k][1]) > 0) k++;
      const id = cand.splice(k, 1)[0][0], T = TYPES[id];
      let t1 = t0 + rnd(...(T.dur || DUR[T.cls]));
      if (air && air[0] < t1 && air[1] + .5 > t1) t1 = Math.min(t0 + 5.5, air[1] + .5);   // el salto, entero
      if (t1 > se - 1) t1 = se;   // sin dejar un retal corto antes del final o de un salto de sitio
      const sd0 = Math.random() < .5 ? -1 : 1;
      for (const k of T.cls ? [1, .72, .5] : [1, .82]) for (const sd of [sd0, -sd0]) {
        const c = { t0, t1, seg, k, sd, por: pr, pz: (1 + .45 * pr) * k, pf: 14 * pr };
        const at = T.mk(c); tries++; if (!at) break;
        const sh = { type: id, cls: T.cls, t0, t1, seg, at, maxD: T.maxD || MAXD[T.cls] };
        if (valid(sh)) return use(sh);
      }
    }
    // nada se ve entero (túnel, callejón cerrado): pegada detrás y baja, y si algo se cruza se acerca al coche
    const c = { t0, t1: Math.min(se, t0 + 2.5), seg, k: 1, sd: 1, por: pr, pz: 1, pf: 14 * pr };
    return use({ type: 'tight', cls: 0, t0, t1: c.t1, seg, fb: true, at: (t, o) => { const H = head(t, seg); smooth(t, .3, seg, R_); put(o.cp, R_, H.x, H.z, -3.6 * c.pz, 0, 1.4); carAt(t, seg, o.aim).addScaledVector(V(H.x, 0, H.z), 2); o.fov = 70 + c.pf; } });
  }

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
    if (RP.t > TT[TT.length - 1]) { RP.t = TT[0]; fxRewind(); RP.S = null; RP.farT = RP.t; }
    fxTo(RP.t);
    applyAt(RP.t);
    let S = RP.S;
    if (!S || RP.t < S.t0 - 1e-6 || RP.t > S.t1) S = plan(RP.t);
    const frame = () => { O.roll = 0; S.at(RP.t, O); carAt(RP.t, S.seg, C_); };
    frame();
    // si algo se cruza que no estaba previsto (lo que se mueve), corte a otra toma en vez de empujar la cámara
    if (dt > 0) {
      if (seen(C_, O.cp) && !camClose(C_, O.cp)) RP.blk = 0;
      else if ((RP.blk += dt) > .2 && !S.fb && RP.t - S.t0 > .3) { S = plan(RP.t); frame(); }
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

  function rpLabel() {
    $('rpl').textContent = VREC ? '● GRABANDO ' + Math.round(clamp((RP.t - REC.first()[0]) / (VREC.end - REC.first()[0]), 0, 1) * 100) + '%' : RP && RP.pause ? '❚❚ PAUSA · ' + (RP.t - REC.first()[0]).toFixed(2) + ' S' : '● REPETICIÓN';
    $('rpl').classList.toggle('on', !!(RP && RP.pause));
    $('rpx').innerHTML = VREC ? 'L · CANCELAR' : 'ESPACIO · PAUSA &nbsp; ← → · FOTOGRAMA &nbsp; F · FOTO &nbsp; T · FILTRO &nbsp; V · VÍDEO &nbsp; L · SALIR';
    $('rpc').hidden = !!VREC; $('rpc').querySelector('[data-a="p"]').textContent = RP && RP.pause ? '▶ SEGUIR' : '❚❚ PAUSA';
  }
  function recVideo() {
    if (!RP || VREC) return;
    if (!window.MediaRecorder || !canvas.captureStream) { $('rpl').textContent = '● TU NAVEGADOR NO PUEDE GRABAR'; return; }
    AU.init();
    const vs = canvas.captureStream(30), as = AU.recStream(), st = new MediaStream([...vs.getVideoTracks(), ...(as ? as.getAudioTracks() : [])]);
    const mt = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    let mr; try { mr = new MediaRecorder(st, mt ? { mimeType: mt, videoBitsPerSecond: 8e6 } : {}); } catch (e) { $('rpl').textContent = '● NO SE PUDO GRABAR'; return; }
    const ch = [], rec = VREC = { mr, end: REC.last()[0], cancel: false };
    mr.ondataavailable = e => { if (e.data.size) ch.push(e.data); };
    mr.onstop = () => {
      vs.getTracks().forEach(t => t.stop());
      if (rec.cancel || !ch.length) return;
      const type = (mr.mimeType || mt || 'video/webm').split(';')[0], ext = type.includes('mp4') ? 'mp4' : 'webm', d = new Date(), p2 = n => String(n).padStart(2, '0');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(ch, { type }));
      a.download = `drift-flip-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.${ext}`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    };
    RP.t = REC.first()[0]; RP.S = null; RP.farT = RP.t; RP.pause = false; fxRewind();
    mr.start(250); AU.sfx('ui', 'save'); rpLabel();
  }
  function stopVideo(cancel) {
    if (!VREC) return;
    VREC.cancel = cancel;
    if (VREC.mr.state !== 'inactive') VREC.mr.stop();
    VREC = null;
    if (RP) rpLabel();
  }
  function toggleReplay() {
    if (RP) {
      stopVideo(true); clearParts();
      for (let i = RP.fi; i < FXL.length; i++) if (FXL.at(i)[1] !== 'p' && FXL.at(i)[1] !== 'd') fxPlay(FXL.at(i));
      RP = null; resetFilt(); setLook(homeLook()); AU.sfx('replayOut');
      document.body.classList.remove('replay'); $('rp').hidden = true;
      for (const k in pressed) pressed[k] = false;
      if (REC.length) applyRec(REC.last());
      syncPrevPose();
      return;
    }
    if (REC.length < 30) return;
    prep();
    RP = { t: REC.first()[0], S: null, prev: null, farT: REC.first()[0], blk: 0, lift: 0, pin: 1, cutF: true, dt: 0, fi: 0, pause: false };
    fxRewind(); document.body.classList.add('replay'); $('rp').hidden = false;
    rpLabel(); resetFilt(); setLook(homeLook()); AU.sfx('replayIn');
  }

  return {
    get state() { return RP; },
    record, replayStep, toggleReplay, recVideo, stopVideo, rpLabel, setPause, stepBy,
  };
}
