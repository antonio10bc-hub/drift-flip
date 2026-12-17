// Drift Flip · Vistas lejanas de Chongqing (Montañas escalonadas, viaductos elevados con tráfico vivo,
// puentes atirantados monumentales y bahía oceánica viva con cabos, islas y buques cargueros).
// Cero colisiones, cero mutación de Math.random global, cero intrusión en la zona jugable, ≤ 6 draw calls.
import * as THREE from 'three';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const UP = new THREE.Vector3(0, 1, 0);

export function createCityVistas({ world, BOX, grad, seeded, WORLD = 272, SOUTH_LIMIT = 282 }) {
  const group = new THREE.Group();
  group.userData.dyn = true;
  group.userData.noMini = true;
  world.add(group);

  const rng = seeded(202703);
  const rand = (a, b) => a + rng() * (b - a);
  const pick = arr => arr[(rng() * arr.length) | 0];

  const skyBeacons = [];
  const staticParts = [];
  const glowParts = [];

  // Temporales de construcción (se liberan tras hornear los InstancedMesh)
  const _eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const _q = new THREE.Quaternion();
  const _v0 = new THREE.Vector3();
  const _v1 = new THREE.Vector3();
  const _dir = new THREE.Vector3();

  const pushBox = (list, x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) => {
    if (ry === 0 && rx === 0 && rz === 0) {
      list.push({ x, y, z, sx, sy, sz, qx: 0, qy: 0, qz: 0, qw: 1, col });
    } else {
      _eu.set(rx, ry, rz, 'YXZ');
      _q.setFromEuler(_eu);
      list.push({ x, y, z, sx, sy, sz, qx: _q.x, qy: _q.y, qz: _q.z, qw: _q.w, col });
    }
  };

  const addStatic = (x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) =>
    pushBox(staticParts, x, y, z, sx, sy, sz, col, ry, rx, rz);

  const addGlow = (x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) =>
    pushBox(glowParts, x, y, z, sx, sy, sz, col, ry, rx, rz);

  const addStrut = (list, x0, y0, z0, x1, y1, z1, thickX, thickZ, col) => {
    _v0.set(x0, y0, z0);
    _v1.set(x1, y1, z1);
    _dir.subVectors(_v1, _v0);
    const len = _dir.length();
    if (len < 0.01) return;
    _dir.divideScalar(len);
    _q.setFromUnitVectors(UP, _dir);
    list.push({
      x: (x0 + x1) * 0.5,
      y: (y0 + y1) * 0.5,
      z: (z0 + z1) * 0.5,
      sx: thickX,
      sy: len,
      sz: thickZ,
      qx: _q.x,
      qy: _q.y,
      qz: _q.z,
      qw: _q.w,
      col,
    });
  };

  // =========================================================================
  // 1. CORDILLERA ESCALONADA DE CHONGQING (山城 · r = 760..1100 m, z > -320)
  // =========================================================================
  const MTN_LOW  = [0x345549, 0x3d6354];   // pinar esmeralda profundo
  const MTN_MID  = [0x496b6e, 0x55747c];   // cresta media pizarra-turquesa neblinosa
  const MTN_HIGH = [0x5d6e7e, 0x6b7c8c];   // risco y cumbre gris azulado

  const addMountainPeak = (cx, cz, baseW, baseD, totalH, tiers, ry, highPalette) => {
    let curY = -1.5;
    let ox = 0, oz = 0;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    for (let t = 0; t < tiers; t++) {
      const f0 = t / tiers;
      const f1 = (t + 1) / tiers;
      // Altura de estrato decreciente hacia la cresta para silueta natural
      const stepH = (totalH + 1.5) * (t === 0 ? 0.28 : (0.72 / (tiers - 1)) * (1.12 - f0 * 0.26));
      const taper = Math.pow(1 - f0 * 0.74, 1.05);
      const w = baseW * taper * rand(0.92, 1.06);
      const d = baseD * taper * rand(0.90, 1.05);
      if (t > 0) {
        const jx = rand(-baseW * 0.08, baseW * 0.08) * (1 - f0 * 0.4);
        const jz = rand(-baseD * 0.07, baseD * 0.07) * (1 - f0 * 0.4);
        ox += jx * cs + jz * sn;
        oz += -jx * sn + jz * cs;
      }
      let col;
      if (f1 <= 0.42) col = pick(MTN_LOW);
      else if (f1 <= 0.76) col = pick(MTN_MID);
      else col = highPalette ? pick(MTN_HIGH) : pick(MTN_MID);

      addStatic(cx + ox, curY + stepH * 0.5, cz + oz, w, stepH, d, col, ry + rand(-0.08, 0.08));
      curY += stepH;
    }
  };

  // Anillo interior de colinas verdes (foothills: r ∈ [760..860], h = 55..115 m)
  const FOOTHILL_N = 26;
  const A_MIN = -0.24;
  const A_MAX = Math.PI + 0.24;
  for (let i = 0; i < FOOTHILL_N; i++) {
    const u = i / (FOOTHILL_N - 1);
    const a = A_MIN + u * (A_MAX - A_MIN) + rand(-0.045, 0.045);
    const r = rand(765, 855);
    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;
    if (cz < -265) continue;
    const h = rand(56, 114);
    const w = rand(115, 178);
    const d = rand(82, 128);
    addMountainPeak(cx, cz, w, d, h, 4, -a + Math.PI * 0.5, h > 92);
  }

  // Cordillera principal de fondo (backdrop ridge: r ∈ [885..1075], h = 115..235 m)
  const RIDGE_N = 30;
  for (let i = 0; i < RIDGE_N; i++) {
    const u = i / (RIDGE_N - 1);
    const a = A_MIN + u * (A_MAX - A_MIN) + rand(-0.035, 0.035);
    const r = rand(890, 1070);
    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;
    if (cz < -245) continue;
    // Picos más dramáticos al norte, noroeste y noreste detrás del skyline
    const northBoost = 0.78 + 0.28 * Math.max(0, Math.sin(a));
    const hero = (i === 5 || i === 11 || i === 15 || i === 20 || i === 25) ? 1.18 : 1.0;
    const h = clamp(rand(118, 205) * northBoost * hero, 115, 235);
    const w = rand(140, 225);
    const d = rand(105, 165);
    const tiers = h > 175 ? 6 : 5;
    const ry = -a + Math.PI * 0.5;
    addMountainPeak(cx, cz, w, d, h, tiers, ry, true);

    // Contraforte lateral bajo entre cumbres para continuidad orgánica de sierra
    if (i < RIDGE_N - 1) {
      const aMid = a + (A_MAX - A_MIN) / (RIDGE_N - 1) * 0.5;
      const rMid = rand(910, 1010);
      const sx = Math.cos(aMid) * rMid;
      const sz = Math.sin(aMid) * rMid;
      if (sz > -250) {
        const sh = rand(46, 86);
        addStatic(sx, sh * 0.5 - 1, sz, rand(110, 155), sh + 1, rand(75, 110), pick(MTN_LOW), -aMid + Math.PI * 0.5);
        addStatic(sx, sh + rand(8, 16), sz, rand(72, 108), rand(22, 38), rand(52, 82), pick(MTN_MID), -aMid + Math.PI * 0.5);
      }
    }
  }

  // =========================================================================
  // 2. AUTOPISTAS ELEVADAS MULTINIVEL ESTILO CHONGQING (INTERCAMBIADORES HUANGJUEWAN)
  //    Nivel 1 (y = 18 m): N-S x = ±304  |  Nivel 2 (y = 29 m): E-O z = +304
  //    Nivel 3 (y = 40..46 m): Skyway Norte z = +464 & Skyways Ext. x = ±464 (y = 20 → 40 m)
  //    Separación vertical estricta ≥ 9 m en todo cruce + rampas curvas 4D + codos a puentes
  // =========================================================================
  const L1_Y = 18;
  const L2_Y = 29;
  const L3_Y = 40;
  const OUTER_EW_Y = 20;
  const VIADUCT_W = 14;
  const SKYWAY_W = 12;
  const RAMP_W = 7.6;

  const COL_ASPHALT     = 0x2a2f3a;
  const COL_BARRIER     = 0x8c94a2;
  const COL_MEDIAN      = 0x747d8c;
  const COL_PIER        = 0x7e8796;
  const COL_GIRDER      = 0x5d6676;
  const COL_POLE        = 0x3b4250;
  const COL_LAMP        = 0xffe49e;
  const COL_NEON_CYAN   = 0x3ee8ff;
  const COL_NEON_AMBER  = 0xffb84d;

  const smoothstep = t => {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };

  // Registro geométrico de todos los tableros viales para evitar pilares atravesando pisos inferiores
  const deckCorridors = [];
  const pendingPiers = [];
  let nextRoadId = 1;

  const registerDeckSegment = (roadId, ax, ay, az, bx, by, bz, width) => {
    deckCorridors.push({ roadId, ax, ay, az, bx, by, bz, halfW: width * 0.5 });
  };

  const pierSafe = (roadId, px, pz, deckY, pierR = 1.9) => {
    // Prohibido cualquier pilar dentro o rozando la caja jugable [-278..278] x [-472..278]
    if (Math.abs(px) < 282 && pz < 282 && pz > -476) return false;
    for (let i = 0; i < deckCorridors.length; i++) {
      const s = deckCorridors[i];
      if (s.roadId === roadId) continue;
      // Bloquea si cualquier otro tablero vial pasa por debajo (o rozando al mismo nivel) del pilar
      if (Math.min(s.ay, s.by) > deckY + 0.5) continue;
      const dx = s.bx - s.ax;
      const dz = s.bz - s.az;
      const lenSq = dx * dx + dz * dz;
      let t = 0;
      if (lenSq > 1e-6) {
        t = clamp(((px - s.ax) * dx + (pz - s.az) * dz) / lenSq, 0, 1);
      }
      const segY = s.ay + (s.by - s.ay) * t;
      if (segY > deckY + 0.5) continue;
      const cx = s.ax + dx * t;
      const cz = s.az + dz * t;
      const dist = Math.hypot(px - cx, pz - cz);
      if (dist < s.halfW + pierR + 1.8) return false;
    }
    return true;
  };

  const queuePier = (roadId, px, pz, deckY, width, yaw, pierThick = 3.2) => {
    pendingPiers.push({ roadId, px, pz, deckY, width, yaw, pierThick });
  };

  // Pórtico gemelo (twin-leg straddle bent) para salvar tableros inferiores sin perforarlos
  const buildStraddleBent = (cx, cz, deckY, upperWidth, axis, halfSpan = 11.0) => {
    const legH = deckY - 2.9;
    const beamY = deckY - 2.75;
    if (axis === 'x') {
      // Tablero superior corre a lo largo de X; piernas desplazadas en X fuera del tablero N-S inferior
      addStatic(cx - halfSpan, legH * 0.5, cz, 3.0, legH, 3.4, COL_PIER);
      addStatic(cx + halfSpan, legH * 0.5, cz, 3.0, legH, 3.4, COL_PIER);
      addStatic(cx, beamY, cz, halfSpan * 2 + 3.6, 2.2, Math.max(3.6, upperWidth * 0.34), COL_GIRDER);
      addStatic(cx, beamY + 1.15, cz, halfSpan * 2 + 2.8, 0.5, Math.max(4.0, upperWidth * 0.38), COL_BARRIER);
    } else {
      addStatic(cx, legH * 0.5, cz - halfSpan, 3.4, legH, 3.0, COL_PIER);
      addStatic(cx, legH * 0.5, cz + halfSpan, 3.4, legH, 3.0, COL_PIER);
      addStatic(cx, beamY, cz, Math.max(3.6, upperWidth * 0.34), 2.2, halfSpan * 2 + 3.6, COL_GIRDER);
      addStatic(cx, beamY + 1.15, cz, Math.max(4.0, upperWidth * 0.38), 0.5, halfSpan * 2 + 2.8, COL_BARRIER);
    }
  };

  // Constructor reutilizable de viaductos y rampas curvas 3D (tablero, viga cajón, barreras, neón, farolas y pilares)
  const buildCurvedDeck = (pts, width, options = {}) => {
    const {
      hasMedian = false,
      neonCol = null,
      pierSpacing = 44,
      lampSpacing = 48,
      doubleLamp = false,
      skipEndPiers = 18,
      skipPiersAt = null,
      registerDeck = true,
      skipBarriersAtEnds = false,
    } = options;

    const roadId = nextRoadId++;
    const n = pts.length;
    if (n < 2) return;
    const halfW = width * 0.5;
    const barrierOff = halfW - 0.42;

    // Precalcular longitudes acumuladas y ángulos de cada tramo
    let accLen = 0;
    let nextPierDist = skipEndPiers;
    let nextLampDist = Math.max(16, lampSpacing * 0.5);
    const segLens = new Float64Array(n - 1);
    const segYaws = new Float64Array(n - 1);
    let totalLen = 0;
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      segLens[i] = Math.hypot(dx, dy, dz);
      segYaws[i] = Math.atan2(dx, dz);
      totalLen += segLens[i];
    }

    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const segLen = segLens[i];
      if (segLen < 0.05) continue;

      if (registerDeck) registerDeckSegment(roadId, a[0], a[1], a[2], b[0], b[1], b[2], width);

      const horiz = Math.hypot(dx, dz);
      const ry = segYaws[i];
      const rx = -Math.atan2(dy, Math.max(1e-4, horiz));

      // Estimar curvatura local para solapar bordes exteriores sin grietas ni z-fighting
      let dYaw = 0;
      if (i > 0) {
        let diff = ry - segYaws[i - 1];
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        dYaw = Math.max(dYaw, Math.abs(diff));
      }
      if (i < n - 2) {
        let diff = segYaws[i + 1] - ry;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        dYaw = Math.max(dYaw, Math.abs(diff));
      }

      const pad = Math.min(3.2, Math.max(0.55, halfW * dYaw * 1.15 + 0.45));
      const boxLen = segLen + pad;
      const mx = (a[0] + b[0]) * 0.5;
      const my = (a[1] + b[1]) * 0.5 + (i & 1) * 0.004;
      const mz = (a[2] + b[2]) * 0.5;

      // Vector local +X horizontal (perpendicular a la calzada)
      const lxX = Math.cos(ry);
      const lxZ = -Math.sin(ry);

      // Tablero asfáltico y viga cajón estructural inferior
      addStatic(mx, my - 0.72, mz, width, 1.44, boxLen, COL_ASPHALT, ry, rx, 0);
      addStatic(mx, my - 2.02, mz, width * 0.56, 1.24, boxLen, COL_GIRDER, ry, rx, 0);

      // Barreras laterales (se omiten en el tramo terminal si se funde lateralmente con otro tablero)
      const omitBarrier = skipBarriersAtEnds && (i === 0 || i === n - 2);
      if (!omitBarrier) {
        addStatic(mx - lxX * barrierOff, my + 0.52, mz - lxZ * barrierOff, 0.76, 1.04, boxLen, COL_BARRIER, ry, rx, 0);
        addStatic(mx + lxX * barrierOff, my + 0.52, mz + lxZ * barrierOff, 0.76, 1.04, boxLen, COL_BARRIER, ry, rx, 0);
      }

      if (hasMedian) {
        addStatic(mx, my + 0.44, mz, 0.70, 0.88, boxLen, COL_MEDIAN, ry, rx, 0);
      }

      // Tira luminosa arquitectónica nocturna bajo el borde exterior de la viga
      if (neonCol !== null && segLen > 1.2) {
        const neonOff = halfW + 0.08;
        const glowLen = Math.max(0.8, segLen - 0.35);
        addGlow(mx - lxX * neonOff, my - 1.38, mz - lxZ * neonOff, 0.28, 0.46, glowLen, neonCol, ry, rx, 0);
        addGlow(mx + lxX * neonOff, my - 1.38, mz + lxZ * neonOff, 0.28, 0.46, glowLen, neonCol, ry, rx, 0);
      }

      // Pilares de apoyo a lo largo de la trayectoria (validados al final con pierSafe)
      while (nextPierDist <= accLen + segLen && nextPierDist <= totalLen - skipEndPiers) {
        const localT = clamp((nextPierDist - accLen) / segLen, 0, 1);
        const px = a[0] + dx * localT;
        const py = a[1] + dy * localT;
        const pz = a[2] + dz * localT;
        const skipHere = skipPiersAt && skipPiersAt(px, pz);
        if (!skipHere) {
          queuePier(roadId, px, pz, py, width, ry, width >= 12 ? 3.2 : 2.6);
        }
        nextPierDist += pierSpacing;
      }

      // Farolas nocturnas en mediana (autopistas) o en borde exterior (rampas)
      while (nextLampDist <= accLen + segLen && nextLampDist <= totalLen - 12) {
        const localT = clamp((nextLampDist - accLen) / segLen, 0, 1);
        const px = a[0] + dx * localT;
        const py = a[1] + dy * localT;
        const pz = a[2] + dz * localT;
        if (doubleLamp) {
          addStatic(px, py + 3.5, pz, 0.40, 6.0, 0.40, COL_POLE, ry, 0, 0);
          addStatic(px, py + 6.4, pz, 4.2, 0.32, 0.32, COL_POLE, ry, 0, 0);
          addGlow(px - lxX * 1.85, py + 6.18, pz - lxZ * 1.85, 0.72, 0.40, 1.0, COL_LAMP, ry, 0, 0);
          addGlow(px + lxX * 1.85, py + 6.18, pz + lxZ * 1.85, 0.72, 0.40, 1.0, COL_LAMP, ry, 0, 0);
        } else {
          const edgeOff = halfW - 0.35;
          const fx = px + lxX * edgeOff;
          const fz = pz + lxZ * edgeOff;
          addStatic(fx, py + 3.2, fz, 0.34, 5.4, 0.34, COL_POLE, ry, 0, 0);
          addStatic(fx - lxX * 1.05, py + 5.75, fz - lxZ * 1.05, 2.2, 0.28, 0.28, COL_POLE, ry, 0, 0);
          addGlow(fx - lxX * 1.95, py + 5.56, fz - lxZ * 1.95, 0.65, 0.36, 0.92, COL_LAMP, ry, 0, 0);
        }
        nextLampDist += lampSpacing;
      }

      accLen += segLen;
    }
  };

  // Helper: muestreo de curva Bézier cúbica 2D
  const sampleCubic2D = (p0, p1, p2, p3, steps, includeLast = true) => {
    const out = [];
    const end = includeLast ? steps : steps - 1;
    for (let i = 0; i <= end; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const b0 = mt * mt * mt;
      const b1 = 3 * mt * mt * t;
      const b2 = 3 * mt * t * t;
      const b3 = t * t * t;
      out.push([
        b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
        b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1],
      ]);
    }
    return out;
  };

  // Helper: convierte puntos 2D locales (u, v) del intercambiador en puntos 3D del mundo con perfil Y suave
  const localUVToWorld3D = (sx, uvPts, yFn) => {
    const n = uvPts.length;
    const cumS = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      cumS[i] = cumS[i - 1] + Math.hypot(uvPts[i][0] - uvPts[i - 1][0], uvPts[i][1] - uvPts[i - 1][1]);
    }
    const tot = Math.max(1e-4, cumS[n - 1]);
    return uvPts.map(([u, v], i) => [sx * (304 + u), yFn(cumS[i] / tot), 304 + v]);
  };

  // --- A. NIVEL 1 (y = 18 m): Autopistas principales Oeste & Este N-S (x = ±304, z = -245..620) ---
  const buildStraightAxisPts = (axis, fixedCoord, from, to, yFn, segments) => {
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const s = from + (to - from) * (i / segments);
      const y = typeof yFn === 'function' ? yFn(s) : yFn;
      pts.push(axis === 'x' ? [s, y, fixedCoord] : [fixedCoord, y, s]);
    }
    return pts;
  };

  const l1WestPts = buildStraightAxisPts('z', -304, -245, 620, L1_Y, 18);
  const l1EastPts = buildStraightAxisPts('z',  304, -245, 620, L1_Y, 18);
  buildCurvedDeck(l1WestPts, VIADUCT_W, { hasMedian: true, doubleLamp: true, pierSpacing: 48, lampSpacing: 56, skipEndPiers: 22 });
  buildCurvedDeck(l1EastPts, VIADUCT_W, { hasMedian: true, doubleLamp: true, pierSpacing: 48, lampSpacing: 56, skipEndPiers: 22 });

  // --- B. NIVEL 2 (y = 29 m): Autopista principal Norte E-O (z = +304, x = -620..620) ---
  // Pasa 11 m por ENCIMA del Nivel 1 en x = ±304 y 9 m por ENCIMA de los Skyways Ext. en x = ±464
  const l2NorthPts = buildStraightAxisPts('x', 304, -620, 620, L2_Y, 24);
  buildCurvedDeck(l2NorthPts, VIADUCT_W, {
    hasMedian: true,
    neonCol: COL_NEON_AMBER,
    doubleLamp: true,
    pierSpacing: 48,
    lampSpacing: 56,
    skipEndPiers: 22,
    skipPiersAt: px => Math.abs(Math.abs(px) - 304) < 22 || Math.abs(Math.abs(px) - 464) < 20,
  });

  // Pórticos gemelos (straddle bents) para el Nivel 2 sobre x = ±304 (L1) y x = ±464 (Skyways Ext.)
  for (const sx of [-1, 1]) {
    buildStraddleBent(sx * 304, 304, L2_Y, VIADUCT_W, 'x', 11.0);
    buildStraddleBent(sx * 464, 304, L2_Y, VIADUCT_W, 'x', 10.0);
  }

  // --- C. NIVEL 3 (y = 40..46 m): Skyway Exterior Norte (z = +464, x = -620..620) ---
  // Ondula majestuosamente en el skyline central hasta y = 46 m; plano a y = 40 m en |x| >= 280
  const outerNorthY = x => {
    const ax = Math.abs(x);
    if (ax < 280) return L3_Y + 6.0 * (0.5 + 0.5 * Math.cos((Math.PI * ax) / 280));
    return L3_Y;
  };
  const l3NorthPts = buildStraightAxisPts('x', 464, -620, 620, outerNorthY, 32);
  buildCurvedDeck(l3NorthPts, SKYWAY_W, {
    hasMedian: true,
    neonCol: COL_NEON_CYAN,
    doubleLamp: true,
    pierSpacing: 52,
    lampSpacing: 60,
    skipEndPiers: 22,
    skipPiersAt: px => Math.abs(Math.abs(px) - 304) < 22,
  });

  // Pórticos gemelos altos para el Skyway Exterior Norte sobre Nivel 1 en x = ±304 (22 m de gálibo)
  for (const sx of [-1, 1]) {
    buildStraddleBent(sx * 304, 464, L3_Y, SKYWAY_W, 'x', 11.0);
  }

  // --- D. SKYWAYS EXTERIORES OESTE & ESTE (x = ±464, z = -160..392 → curva 90° R=72 m a (±392, 464)) ---
  // Pasan a y = 20 m (9 m BAJO el Nivel 2 en z = 304), suben suavemente y empalman a ras con el Skyway Norte
  const outerSkywaySidePts = [];
  for (const sx of [-1, 1]) {
    const pts = [];
    // Tramo recto a y = 20 m desde z = -160 hasta z = 324 (10 segmentos)
    for (let i = 0; i <= 10; i++) {
      const z = -160 + (324 - (-160)) * (i / 10);
      pts.push([sx * 464, OUTER_EW_Y, z]);
    }
    // Ascenso recto z = 324..392 (68 m) + curva 90° R = 72 m hasta (sx * 392, 464) (113.1 m)
    // Alcanza y = 40 m al 76% de la curva para entrar completamente nivelado en el empalme a ras
    const straightRise = 68.0;
    const arcR = 72.0;
    const arcLen = arcR * (Math.PI * 0.5);
    const climbSpan = straightRise + arcLen * 0.76;
    for (let i = 1; i <= 4; i++) {
      const f = i / 4;
      const z = 324 + straightRise * f;
      const y = OUTER_EW_Y + (L3_Y - OUTER_EW_Y) * smoothstep((straightRise * f) / climbSpan);
      pts.push([sx * 464, y, z]);
    }
    const arcSteps = 16;
    for (let i = 1; i <= arcSteps; i++) {
      const f = i / arcSteps;
      const ang = f * (Math.PI * 0.5);
      const x = sx * (392 + arcR * Math.cos(ang));
      const z = 392 + arcR * Math.sin(ang);
      const y = OUTER_EW_Y + (L3_Y - OUTER_EW_Y) * smoothstep((straightRise + arcLen * f) / climbSpan);
      pts.push([x, y, z]);
    }
    outerSkywaySidePts.push({ sx, pts });
    buildCurvedDeck(pts, SKYWAY_W, {
      hasMedian: true,
      neonCol: COL_NEON_CYAN,
      doubleLamp: true,
      pierSpacing: 48,
      lampSpacing: 58,
      skipEndPiers: 22,
      skipPiersAt: (_px, pz) => Math.abs(pz - 304) < 18,
      skipBarriersAtEnds: true,
    });
  }

  // --- E. INTERCAMBIADORES ESPAGUETI MULTINIVEL DE CHONGQING EN (-304, 304) Y (+304, 304) ---
  // 5 rampas curvas por cada esquina (10 rampas totales), todas con separación vertical ≥ 20 m en cruces
  const interchangeRamps = [];
  for (const sx of [-1, 1]) {
    // 1) Rampa Lazo Sur-Exterior (Cuadrante IV: Nivel 1 → Nivel 2, y = 18 → 29 m, R = 74.5 m)
    {
      const uv = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * (Math.PI * 0.5);
        uv.push([78 - 74.5 * Math.cos(ang), -78 + 74.5 * Math.sin(ang)]);
      }
      const pts = localUVToWorld3D(sx, uv, f => L1_Y + (L2_Y - L1_Y) * smoothstep(f));
      buildCurvedDeck(pts, RAMP_W, { neonCol: COL_NEON_AMBER, pierSpacing: 40, lampSpacing: 44, skipEndPiers: 20, skipBarriersAtEnds: true });
      interchangeRamps.push({ name: 'loop_se', pts, cars: 3, isHeadlight: sx > 0 });
    }

    // 2) Viaducto Aéreo Semidireccional 4º Nivel (Nivel 2 → cima y = 41.5 m → Nivel 1, 22+ m sobre todo)
    {
      const spanA = sampleCubic2D([-142, 3.5], [-102, 3.5], [-68, 44], [0, 46], 16, false);
      const spanB1 = sampleCubic2D([0, 46], [26, 47.5], [36, 66], [30, 90], 10, false);
      const spanB2 = sampleCubic2D([30, 90], [22, 114], [3.5, 130], [3.5, 162], 12, true);
      const uvAll = [...spanA, ...spanB1, ...spanB2];
      const nA = spanA.length;
      const cumS = new Float64Array(uvAll.length);
      for (let i = 1; i < uvAll.length; i++) {
        cumS[i] = cumS[i - 1] + Math.hypot(uvAll[i][0] - uvAll[i - 1][0], uvAll[i][1] - uvAll[i - 1][1]);
      }
      const peakS = cumS[nA];
      const totS = cumS[uvAll.length - 1];
      const pts = uvAll.map(([u, v], i) => {
        const s = cumS[i];
        let y;
        if (s <= peakS) {
          y = L2_Y + (41.5 - L2_Y) * smoothstep(s / peakS);
        } else {
          y = 41.5 - (41.5 - L1_Y) * smoothstep((s - peakS) / Math.max(1e-4, totS - peakS));
        }
        return [sx * (304 + u), y, 304 + v];
      });
      buildCurvedDeck(pts, RAMP_W, { neonCol: COL_NEON_CYAN, pierSpacing: 42, lampSpacing: 46, skipEndPiers: 22, skipBarriersAtEnds: true });
      interchangeRamps.push({ name: 'sky_flyover', pts, cars: 6, isHeadlight: true });
    }

    // 3) Rampa Conectora Norte-Exterior (Cuadrante I: Nivel 1 → Nivel 2, y = 18 → 29 m, R = 74.5 m)
    {
      const uv = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * (Math.PI * 0.5);
        uv.push([78 - 74.5 * Math.cos(ang), 78 - 74.5 * Math.sin(ang)]);
      }
      const pts = localUVToWorld3D(sx, uv, f => L1_Y + (L2_Y - L1_Y) * smoothstep(f));
      buildCurvedDeck(pts, RAMP_W, { neonCol: COL_NEON_AMBER, pierSpacing: 40, lampSpacing: 44, skipEndPiers: 20, skipBarriersAtEnds: true });
      interchangeRamps.push({ name: 'conn_ne', pts, cars: 3, isHeadlight: sx < 0 });
    }

    // 4) Rampa de Enlace al Skyway Exterior (Nivel 2 → Skyway Norte, y = 29 → 40 m, arco R = 76 m)
    {
      const s1 = [];
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * (Math.PI * 0.5);
        s1.push([172 - 76 * Math.sin(ang), 79.5 - 76 * Math.cos(ang)]);
      }
      const s2 = sampleCubic2D([96, 79.5], [96, 130], [74, 157.2], [28, 157.2], 14, true);
      const pts = localUVToWorld3D(sx, [...s1, ...s2], f => L2_Y + (L3_Y - L2_Y) * smoothstep(f));
      buildCurvedDeck(pts, RAMP_W, { neonCol: COL_NEON_CYAN, pierSpacing: 44, lampSpacing: 48, skipEndPiers: 22, skipBarriersAtEnds: true });
      interchangeRamps.push({ name: 'skyway_conn', pts, cars: 4, isHeadlight: false });
    }

    // 5) Rampa Conectora Norte-Interior (Cuadrante II: Nivel 1 → Nivel 2, y = 18 → 29 m, R = 68.5 m)
    {
      const uv = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * (Math.PI * 0.5);
        uv.push([-72 + 68.5 * Math.cos(ang), 72 - 68.5 * Math.sin(ang)]);
      }
      const pts = localUVToWorld3D(sx, uv, f => L1_Y + (L2_Y - L1_Y) * smoothstep(f));
      buildCurvedDeck(pts, RAMP_W, { neonCol: COL_NEON_AMBER, pierSpacing: 38, lampSpacing: 44, skipEndPiers: 18, skipBarriersAtEnds: true });
      interchangeRamps.push({ name: 'conn_ni', pts, cars: 2, isHeadlight: sx > 0 });
    }
  }

  // --- F. CODOS COSTEROS CURVOS DE APROXIMACIÓN A LOS PUENTES ATIRANTADOS ---
  // Curva suave 90° desde (sx*304, -245, y=18) hasta el tablero del puente (sx*365, -345, y=26) tangente a ±X
  const bridgeApproachPts = [];
  for (const sx of [-1, 1]) {
    const pts = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const ang = f * (Math.PI * 0.5);
      const x = sx * (365 - 61 * Math.cos(ang));
      const z = -245 - 100 * Math.sin(ang);
      const y = L1_Y + (26 - L1_Y) * smoothstep(f);
      pts.push([x, y, z]);
    }
    bridgeApproachPts.push({ sx, pts });
    buildCurvedDeck(pts, 14.4, {
      hasMedian: true,
      neonCol: COL_NEON_CYAN,
      doubleLamp: true,
      pierSpacing: 40,
      lampSpacing: 44,
      skipEndPiers: 16,
    });
  }

  // Resolver todos los pilares diferidos verificando estrictamente pierSafe() contra todos los tableros
  for (let i = 0; i < pendingPiers.length; i++) {
    const p = pendingPiers[i];
    const pierR = p.pierThick * 0.5;
    if (!pierSafe(p.roadId, p.px, p.pz, p.deckY, pierR)) continue;
    const pierH = p.deckY - 2.6;
    if (pierH <= 1.0) continue;
    addStatic(p.px, pierH * 0.5, p.pz, p.pierThick, pierH, p.pierThick, COL_PIER, p.yaw, 0, 0);
    // Capitel / ménsula transversal orientada perpendicular al tablero
    addStatic(p.px, pierH + 0.55, p.pz, p.width * 0.84, 1.3, Math.max(2.4, p.pierThick * 0.85), COL_BARRIER, p.yaw, 0, 0);
  }

  // =========================================================================
  // 3. DOS PUENTES ATIRANTADOS MONUMENTALES DE CHONGQING (z = -345, y = 26 m)
  // =========================================================================
  const BRIDGE_Z = -345;
  const BRIDGE_Y = 26;
  const BRIDGE_W = 15;
  const COL_CRIMSON      = 0xc83438;
  const COL_CRIMSON_DARK = 0x9c2228;
  const COL_STEEL        = 0xd8e0ea;
  const COL_CABLE        = 0xe2e9f2;
  const COL_CAISSON      = 0x6c7584;
  const COL_DECK_DARK    = 0x262b36;
  const COL_BRIDGE_CYAN  = 0x48e6ff;
  const COL_BRIDGE_GOLD  = 0xffd26a;

  const buildCableStayedBridge = (x0, x1, pylonsX) => {
    const span = x1 - x0;
    const midX = (x0 + x1) * 0.5;

    // Tablero principal, viga aerodinámica de acero, barandillas carmesí/plata y mediana
    addStatic(midX, BRIDGE_Y - 0.85, BRIDGE_Z, span, 1.7, BRIDGE_W, COL_DECK_DARK);
    addStatic(midX, BRIDGE_Y - 2.5, BRIDGE_Z, span, 2.0, BRIDGE_W * 0.78, COL_GIRDER);
    for (const side of [-1, 1]) {
      const sz = BRIDGE_Z + side * (BRIDGE_W * 0.5 - 0.42);
      addStatic(midX, BRIDGE_Y + 0.65, sz, span, 1.2, 0.78, COL_CRIMSON);
      addStatic(midX, BRIDGE_Y + 1.32, sz, span, 0.28, 0.92, COL_STEEL);
      // Tiras luminosas nocturnas cian en la viga inferior y dorado en la cornisa
      const segs = 12;
      const segLen = span / segs;
      for (let i = 0; i < segs; i++) {
        const sx = x0 + (i + 0.5) * segLen;
        addGlow(sx, BRIDGE_Y - 1.55, BRIDGE_Z + side * (BRIDGE_W * 0.5 + 0.14), segLen - 2.4, 0.55, 0.28, COL_BRIDGE_CYAN);
        addGlow(sx, BRIDGE_Y + 1.52, sz, segLen * 0.36, 0.34, 0.44, COL_BRIDGE_GOLD);
      }
    }
    addStatic(midX, BRIDGE_Y + 0.5, BRIDGE_Z, span, 0.95, 0.76, COL_MEDIAN);

    // Pilas de aproximación en los extremos del tablero
    const endPiers = [x0 + 18, x0 + 56, x1 - 56, x1 - 18];
    for (const px of endPiers) {
      if (pylonsX.some(tx => Math.abs(px - tx) < 35)) continue;
      addStatic(px, (BRIDGE_Y - 3.2) * 0.5, BRIDGE_Z - 4.2, 3.2, BRIDGE_Y - 3.2, 3.2, COL_PIER);
      addStatic(px, (BRIDGE_Y - 3.2) * 0.5, BRIDGE_Z + 4.2, 3.2, BRIDGE_Y - 3.2, 3.2, COL_PIER);
      addStatic(px, BRIDGE_Y - 3.6, BRIDGE_Z, 3.8, 1.8, BRIDGE_W * 0.92, COL_STEEL);
    }

    // Torres/pilonos icónicos de diamante/H en rojo carmesí hasta y = 108 m (+ aguja a 113 m)
    for (const px of pylonsX) {
      // Cimentación marina de hormigón
      addStatic(px, 2.5, BRIDGE_Z, 13.5, 7.0, 24.5, COL_CAISSON);
      addStatic(px, 6.4, BRIDGE_Z, 11.2, 1.4, 22.0, COL_STEEL);

      // Piernas de diamante N/S con 3 tramos inclinados elegantes (y = 6 → 26 → 74 → 105)
      for (const side of [-1, 1]) {
        const zBase = BRIDGE_Z + side * 9.8;
        const zDeck = BRIDGE_Z + side * 8.4;
        const zMid  = BRIDGE_Z + side * 9.3;
        const zTop  = BRIDGE_Z + side * 4.2;
        const zCap  = BRIDGE_Z + side * 1.9;
        // Tramo inferior
        addStrut(staticParts, px, 6.5, zBase, px, 26.5, zDeck, 4.6, 3.8, COL_CRIMSON);
        // Tramo medio (apertura en diamante)
        addStrut(staticParts, px, 26.0, zDeck, px, 64.0, zMid, 4.2, 3.4, COL_CRIMSON);
        // Tramo superior convergente
        addStrut(staticParts, px, 63.5, zMid, px, 98.0, zTop, 3.8, 3.0, COL_CRIMSON);
        // Cabeza de anclaje superior
        addStrut(staticParts, px, 97.5, zTop, px, 108.0, zCap, 3.4, 2.6, COL_CRIMSON_DARK);

        // Bandas verticales doradas luminosas nocturnas en las aristas de las torres
        addStrut(glowParts, px + 2.15, 29.0, zDeck, px + 2.0, 63.0, zMid, 0.36, 0.36, COL_BRIDGE_GOLD);
        addStrut(glowParts, px - 2.15, 29.0, zDeck, px - 2.0, 63.0, zMid, 0.36, 0.36, COL_BRIDGE_GOLD);
        addStrut(glowParts, px + 1.95, 64.5, zMid, px + 1.75, 97.5, zTop, 0.36, 0.36, COL_BRIDGE_GOLD);
        addStrut(glowParts, px - 1.95, 64.5, zMid, px - 1.75, 97.5, zTop, 0.36, 0.36, COL_BRIDGE_GOLD);
      }

      // Vigas transversales plateadas (H-frame / diamante)
      addStatic(px, 23.0, BRIDGE_Z, 4.4, 2.6, 17.4, COL_STEEL);
      addStatic(px, 52.0, BRIDGE_Z, 3.8, 2.8, 18.0, COL_STEEL);
      addStatic(px, 78.0, BRIDGE_Z, 3.4, 2.6, 13.8, COL_STEEL);
      addStatic(px, 102.5, BRIDGE_Z, 4.2, 4.8, 7.6, COL_CRIMSON);
      addStatic(px, 107.2, BRIDGE_Z, 3.4, 2.2, 5.2, COL_STEEL);
      // Aguja superior para baliza de aviación
      addStatic(px, 110.8, BRIDGE_Z, 1.1, 5.2, 1.1, COL_STEEL);

      // Luces de corona y travesaños en glowMesh
      addGlow(px, 53.6, BRIDGE_Z, 4.2, 0.65, 16.4, COL_BRIDGE_CYAN);
      addGlow(px, 79.5, BRIDGE_Z, 3.8, 0.65, 12.2, COL_BRIDGE_GOLD);
      addGlow(px, 105.6, BRIDGE_Z, 4.5, 1.15, 6.2, COL_BRIDGE_GOLD);

      // Baliza aérea roja parpadeante en el ápice de cada pilono
      skyBeacons.push([px, 113.8, BRIDGE_Z]);

      // Abanico de cables atirantados (8 pares por lado × 2 caras N/S = 32 cables/pilono)
      const cableOffsets = [18, 31, 44, 57, 70, 83, 96, 109];
      for (const dir of [-1, 1]) {
        for (let k = 0; k < cableOffsets.length; k++) {
          const deckX = px + dir * cableOffsets[k];
          if (deckX < x0 + 4 || deckX > x1 - 4) continue;
          const t = k / (cableOffsets.length - 1);
          const anchorY = 70 + t * 30;   // y = 70..100 m en la torre
          const topOffZ = 8.4 - t * 4.4; // acompaña el estrechamiento del diamante
          for (const side of [-1, 1]) {
            addStrut(
              staticParts,
              px + dir * 1.4, anchorY, BRIDGE_Z + side * topOffZ,
              deckX, BRIDGE_Y + 0.6, BRIDGE_Z + side * (BRIDGE_W * 0.5 - 0.55),
              0.38, 0.38, COL_CABLE
            );
          }
        }
      }
    }
  };

  // Puente Bahía Este: x = 364..760 (empalme tangencial directo con el codo costero en x = 365), pilonos en x = 460 y 655
  buildCableStayedBridge(364, 760, [460, 655]);
  // Puente Bahía Oeste: x = -760..-364 (empalme tangencial directo con el codo costero en x = -365), pilonos en x = -460 y -655
  buildCableStayedBridge(-760, -364, [-655, -460]);

  // =========================================================================
  // 4. BAHÍA OCEÁNICA SUR VIVA: CABOS ROCOSOS, FARO E ISLAS LEJANAS
  //    (estrictamente fuera del mar jugable x ∈ [-272..272], z ∈ [-470..-282])
  // =========================================================================
  const ROCK_COLS = [0x4c5866, 0x5b6776, 0x67727e];
  const HEAD_PINE = [0x345549, 0x3d6354, 0x466d5c];

  const addRockyMass = (cx, cz, w, d, h, ry, tiers = 4, rockOnly = false) => {
    let curY = -1.2;
    for (let t = 0; t < tiers; t++) {
      const f = t / tiers;
      const sh = (h + 1.2) * (t === 0 ? 0.34 : 0.66 / (tiers - 1));
      const taper = 1 - f * 0.62;
      const col = (t >= tiers - 2 && !rockOnly) ? pick(HEAD_PINE) : pick(ROCK_COLS);
      addStatic(
        cx + rand(-w * 0.05, w * 0.05) * t,
        curY + sh * 0.5,
        cz + rand(-d * 0.05, d * 0.05) * t,
        w * taper,
        sh,
        d * taper,
        col,
        ry + rand(-0.1, 0.1)
      );
      curY += sh;
    }
  };

  // Cabos costeros Oeste y Este flanqueando la bocana de la bahía (|x| ∈ [415..880], z ∈ [-365..-650])
  const HEADLAND_LAYOUT = [
    [455, -405, 118, 92, 42, 0.22],
    [545, -385, 138, 108, 62, -0.15],
    [665, -375, 152, 116, 74, 0.12],
    [795, -380, 165, 128, 86, -0.20],
    [460, -490, 96, 86, 28, 0.32],     // promontorio del faro en el cabo Este
    [560, -515, 124, 98, 48, -0.28],
    [685, -525, 140, 112, 64, 0.18],
    [825, -545, 155, 124, 72, -0.12],
    [590, -625, 118, 92, 34, 0.40],
    [740, -640, 136, 104, 46, -0.35],
  ];

  for (const side of [-1, 1]) {
    for (let i = 0; i < HEADLAND_LAYOUT.length; i++) {
      const [hx, hz, hw, hd, hh, hry] = HEADLAND_LAYOUT[i];
      // En el lado oeste variamos ligeramente la forma para naturalidad orgánica
      const jitterX = side === -1 ? rand(-18, 18) : 0;
      const jitterZ = side === -1 ? rand(-16, 16) : 0;
      const scaleH = side === -1 ? rand(0.86, 1.14) : 1.0;
      // En el promontorio del faro (side === 1, i === 4), dejamos la cima plana y precisa
      if (side === 1 && i === 4) {
        addStatic(460, 8.0, -490, 92, 18.0, 84, 0x525e6c, 0.25);
        addStatic(460, 20.5, -490, 62, 11.0, 56, 0x3d6354, 0.25);
        addStatic(460, 26.5, -490, 32, 3.0, 30, 0x67727e, 0.25);
      } else {
        const cx = side * hx + jitterX;
        const cz = hz + jitterZ;
        // Garantiza holgura absoluta fuera de |x| <= 278
        if (Math.abs(cx) - hw * 0.6 < 310) continue;
        addRockyMass(cx, cz, hw, hd, hh * scaleH, side * hry, 4, false);
      }
    }
  }

  // Faro lejano en el promontorio del cabo Este en (460, -490)
  {
    const lx = 460, lz = -490, baseY = 28;
    const LH_WHITE = 0xf0f2f6;
    const LH_RED   = 0xd4383c;
    // Pedestal y cuerpo rayado rojo/blanco en 4 tramos decrecientes
    addStatic(lx, baseY + 3.0, lz, 8.8, 6.0, 8.8, LH_WHITE, 0.25);
    addStatic(lx, baseY + 9.0, lz, 7.6, 6.0, 7.6, LH_RED, 0.25);
    addStatic(lx, baseY + 15.0, lz, 6.5, 6.0, 6.5, LH_WHITE, 0.25);
    addStatic(lx, baseY + 20.8, lz, 5.5, 5.6, 5.5, LH_RED, 0.25);
    // Galería, linterna luminosa y cúpula carmesí
    addStatic(lx, baseY + 24.2, lz, 7.4, 1.3, 7.4, 0x2e3542, 0.25);
    addGlow(lx, baseY + 26.6, lz, 4.6, 3.6, 4.6, 0xffec9c, 0.25);
    addStatic(lx, baseY + 29.2, lz, 5.6, 1.8, 5.6, LH_RED, 0.25);
    addStatic(lx, baseY + 30.8, lz, 2.4, 1.6, 2.4, LH_RED, 0.25);
    // Casa del farero junto a la torre
    addStatic(lx + 10.5, baseY + 2.6, lz + 4.5, 9.5, 5.2, 7.2, 0xe8ebf0, 0.25);
    addStatic(lx + 10.5, baseY + 5.8, lz + 4.5, 10.2, 1.4, 7.8, 0xb8463e, 0.25);
    // Baliza parpadeante del faro
    skyBeacons.push([lx, baseY + 32.0, lz]);
  }

  // 2 Islas oceánicas lejanas y neblinosas rompiendo el horizonte sur (z = -790 y -870)
  // Isla Oeste: (-220, -790), altura ~36 m
  {
    const ix = -220, iz = -790;
    addStatic(ix, 4.0, iz, 148, 10.0, 78, 0x566a74, 0.14);
    addStatic(ix - 14, 13.5, iz + 4, 106, 11.0, 58, 0x456562, 0.18);
    addStatic(ix + 28, 12.0, iz - 6, 72, 10.0, 48, 0x4c6b6a, -0.10);
    addStatic(ix - 18, 23.5, iz + 2, 64, 11.0, 38, 0x3b5c54, 0.16);
    addStatic(ix - 20, 32.0, iz + 3, 34, 8.0, 22, 0x5d7682, 0.16);
  }
  // Isla Este: (290, -870), altura ~44 m (silueta doble)
  {
    const ix = 290, iz = -870;
    addStatic(ix, 4.5, iz, 184, 11.0, 88, 0x546a76, -0.16);
    addStatic(ix - 34, 15.0, iz + 6, 98, 12.0, 62, 0x466664, -0.12);
    addStatic(ix + 38, 14.0, iz - 8, 86, 11.0, 54, 0x4c6d6c, 0.14);
    addStatic(ix - 38, 26.5, iz + 5, 58, 13.0, 38, 0x3d5e58, -0.14);
    addStatic(ix - 40, 38.0, iz + 4, 30, 12.0, 22, 0x627c88, -0.14);
    addStatic(ix + 40, 24.0, iz - 7, 46, 10.0, 32, 0x4b6c68, 0.12);
  }

  // =========================================================================
  // HORNEADO DE MALLAS ESTÁTICAS (2 draw calls: staticMesh + glowMesh)
  // =========================================================================
  const buildInstancedStatic = (parts, material) => {
    const count = Math.max(1, parts.length);
    const mesh = new THREE.InstancedMesh(BOX, material, count);
    mesh.count = parts.length;
    mesh.userData.dyn = true;
    mesh.userData.noMini = true;
    mesh.frustumCulled = false;

    const M = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const col = new THREE.Color();

    for (let i = 0; i < parts.length; i++) {
      const e = parts[i];
      p.set(e.x, e.y, e.z);
      q.set(e.qx, e.qy, e.qz, e.qw);
      s.set(e.sx, e.sy, e.sz);
      M.compose(p, q, s);
      mesh.setMatrixAt(i, M);
      mesh.setColorAt(i, col.setHex(e.col));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    return mesh;
  };

  const staticMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad, fog: true });
  const staticMesh = buildInstancedStatic(staticParts, staticMat);

  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: true });
  const glowMesh = buildInstancedStatic(glowParts, glowMat);
  glowMesh.visible = false;

  // =========================================================================
  // 5. RÍOS ANIMADOS DE TRÁFICO 3D POR SPLINES EN TODOS LOS NIVELES (2 InstancedMesh, ~244 vehículos)
  // =========================================================================
  const CAR_COLS = [0xe8eef4, 0xa8b2c0, 0x343a48, 0xd84248, 0xefc036, 0x3b72b8, 0x2f8a86, 0x5c6472];
  const HEAD_COL = 0xfff2c8;
  const TAIL_COL = 0xff2a3d;

  const trafficCars = [];

  // Desplaza una polilínea 3D lateralmente (laneOff > 0 desplaza a la derecha del sentido de avance)
  const offsetPolyline = (rawPts, laneOff, reverse = false) => {
    const src = reverse ? [...rawPts].reverse() : rawPts;
    if (laneOff === 0) return src;
    const n = src.length;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const pPrev = src[Math.max(0, i - 1)];
      const pNext = src[Math.min(n - 1, i + 1)];
      const tx = pNext[0] - pPrev[0];
      const tz = pNext[2] - pPrev[2];
      const tl = Math.hypot(tx, tz) || 1;
      // Normal horizontal derecha al avanzar en dirección (tx, tz): (-tz/tl, tx/tl)
      const rx = -tz / tl;
      const rz = tx / tl;
      out[i] = [src[i][0] + rx * laneOff, src[i][1], src[i][2] + rz * laneOff];
    }
    return out;
  };

  // Precomputa segmentos 3D con cuaterniones de vértice para interpolación suave sin asignaciones por frame
  const compileSplineRoute = pts => {
    const n = pts.length;
    const segs = [];
    const vQuats = new Array(n);
    const eTmp = new THREE.Euler(0, 0, 0, 'YXZ');

    for (let i = 0; i < n; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(n - 1, i + 1)];
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const dz = p1[2] - p0[2];
      const horiz = Math.hypot(dx, dz) || 1e-4;
      const yaw = Math.atan2(dx, dz);
      const pitch = -Math.atan2(dy, horiz);
      eTmp.set(pitch, yaw, 0, 'YXZ');
      vQuats[i] = new THREE.Quaternion().setFromEuler(eTmp);
    }

    let acc = 0;
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 0.05) continue;
      const horiz = Math.hypot(dx, dz) || 1e-4;
      const yaw = Math.atan2(dx, dz);
      const pitch = -Math.atan2(dy, horiz);
      segs.push({
        ax: a[0], ay: a[1], az: a[2],
        dx, dy, dz,
        len,
        s0: acc,
        s1: acc + len,
        yaw,
        pitch,
        q0: vQuats[i],
        q1: vQuats[i + 1],
      });
      acc += len;
    }
    return { segs, totalLen: Math.max(1, acc) };
  };

  const addSplineTraffic = (rawPts, { count, laneOff = 0, reverse = false, isHeadlight = true, speedMin = 26, speedMax = 38 }) => {
    const pts = offsetPolyline(rawPts, laneOff, reverse);
    const route = compileSplineRoute(pts);
    for (let i = 0; i < count; i++) {
      const isBig = rng() < 0.16;
      const len = isBig ? rand(6.2, 8.0) : rand(4.0, 5.2);
      const w = isBig ? rand(2.15, 2.40) : rand(1.85, 2.08);
      const h = isBig ? rand(2.05, 2.50) : rand(1.35, 1.65);
      const spd = isBig ? rand(speedMin * 0.78, speedMin * 0.96) : rand(speedMin, speedMax);
      trafficCars.push({
        route,
        segIdx: 0,
        u: (i + rand(0.12, 0.88)) / count,
        speed: spd / route.totalLen,
        isHeadlight: isHeadlight === 'mix' ? (i & 1) === 0 : isHeadlight,
        len,
        w,
        h,
        col: pick(CAR_COLS),
      });
    }
  };

  const addTwoWaySplineTraffic = (rawPts, { countPerLane, laneOff, speedMin = 26, speedMax = 38 }) => {
    addSplineTraffic(rawPts, { count: countPerLane, laneOff, reverse: false, isHeadlight: true, speedMin, speedMax });
    addSplineTraffic(rawPts, { count: countPerLane, laneOff, reverse: true, isHeadlight: false, speedMin, speedMax });
  };

  // Nivel 1: Autopistas Oeste & Este N-S (x = ±304, y = 18 m) — 32 + 32 = 64 vehículos
  addTwoWaySplineTraffic(l1WestPts, { countPerLane: 16, laneOff: 3.4 });
  addTwoWaySplineTraffic(l1EastPts, { countPerLane: 16, laneOff: 3.4 });

  // Nivel 2: Autopista Norte E-O (z = +304, y = 29 m) — 44 vehículos
  addTwoWaySplineTraffic(l2NorthPts, { countPerLane: 22, laneOff: 3.4 });

  // Nivel 3: Skyway Exterior Norte (z = +464, y = 40..46 m) — 32 vehículos
  addTwoWaySplineTraffic(l3NorthPts, { countPerLane: 16, laneOff: 2.8, speedMin: 28, speedMax: 40 });

  // Skyways Exteriores Oeste & Este con subida y curva 90° (y = 20 → 40 m, carril interior sur empalmando con z = 461.2) — 14 + 14 = 28 vehículos
  for (const side of outerSkywaySidePts) {
    // Flujo expreso continuo por el carril sur (laneOff = -2.8 en ambos sentidos mantiene z = 461.2 sin cruzar mediana)
    addSplineTraffic(side.pts, {
      count: 14,
      laneOff: -2.8,
      reverse: side.sx > 0,
      isHeadlight: side.sx < 0,
      speedMin: 26,
      speedMax: 36,
    });
  }

  // 10 Rampas curvas multinivel en los dos intercambiadores Chongqing — 36 vehículos
  for (const r of interchangeRamps) {
    addSplineTraffic(r.pts, {
      count: r.cars,
      laneOff: 0,
      reverse: false,
      isHeadlight: r.name === 'sky_flyover' ? 'mix' : r.isHeadlight,
      speedMin: 22,
      speedMax: 30,
    });
  }

  // Codos costeros curvos + Puentes Atirantados Este y Oeste (flujo continuo y = 18 → 26 m) — 20 + 20 = 40 vehículos
  for (const app of bridgeApproachPts) {
    const fullBridgePts = [...app.pts];
    for (let i = 1; i <= 8; i++) {
      const x = app.sx * (365 + (755 - 365) * (i / 8));
      fullBridgePts.push([x, BRIDGE_Y, BRIDGE_Z]);
    }
    addTwoWaySplineTraffic(fullBridgePts, { countPerLane: 10, laneOff: 3.4, speedMin: 26, speedMax: 37 });
  }

  const carBodyMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad, fog: true });
  const carBodyMesh = new THREE.InstancedMesh(BOX, carBodyMat, trafficCars.length);
  carBodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  carBodyMesh.userData.dyn = true;
  carBodyMesh.userData.noMini = true;
  carBodyMesh.frustumCulled = false;

  const carLightMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, fog: true });
  const carLightMesh = new THREE.InstancedMesh(BOX, carLightMat, trafficCars.length);
  carLightMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  carLightMesh.userData.dyn = true;
  carLightMesh.userData.noMini = true;
  carLightMesh.frustumCulled = false;

  {
    const cl = new THREE.Color();
    for (let i = 0; i < trafficCars.length; i++) {
      const c = trafficCars[i];
      carBodyMesh.setColorAt(i, cl.setHex(c.col));
      carLightMesh.setColorAt(i, cl.setHex(c.isHeadlight ? HEAD_COL : TAIL_COL));
    }
    if (carBodyMesh.instanceColor) carBodyMesh.instanceColor.needsUpdate = true;
    if (carLightMesh.instanceColor) carLightMesh.instanceColor.needsUpdate = true;
  }
  group.add(carBodyMesh);
  group.add(carLightMesh);

  // =========================================================================
  // 6. 3 BUQUES CARGUEROS NAVEGANDO AL SUR (z = -545, -645, -735 · 2 InstancedMesh)
  // =========================================================================
  const CONT_COLS = [0xd85a2e, 0x28848c, 0xe0aa30, 0x2e64b0, 0xc8383c, 0x368c58, 0xe4dfd0];
  const SHIP_SPECS = [
    { z: -545, len: 60, w: 12.5, dir:  1, speed: 5.8, x: -240, hull: 0x22324a, water: 0xa82e34 },
    { z: -645, len: 72, w: 14.0, dir: -1, speed: 4.6, x:  340, hull: 0x38343c, water: 0xb43632 },
    { z: -735, len: 64, w: 13.0, dir:  1, speed: 6.5, x: -560, hull: 0x283e54, water: 0x9e322e },
  ];

  const shipBodyParts = [];
  const shipGlowParts = [];

  SHIP_SPECS.forEach((sp, shipIdx) => {
    const L = sp.len, W = sp.w, d = sp.dir;
    const addSB = (lx, ly, lz, sx, sy, sz, col, isWake = false) => {
      shipBodyParts.push({ shipIdx, lx: lx * d, ly, lz, sx, sy, sz, col, isWake });
    };
    const addSG = (lx, ly, lz, sx, sy, sz, col) => {
      shipGlowParts.push({ shipIdx, lx: lx * d, ly, lz, sx, sy, sz, col });
    };

    // Obra viva roja + casco principal + proa escalonada + cubierta
    addSB(0, 0.7, 0, L * 0.94, 1.5, W * 0.94, sp.water);
    addSB(-L * 0.02, 3.1, 0, L * 0.90, 3.6, W, sp.hull);
    addSB(L * 0.47, 3.6, 0, L * 0.14, 4.1, W * 0.64, sp.hull);
    addSB(L * 0.54, 4.1, 0, L * 0.08, 4.4, W * 0.34, sp.hull);
    addSB(-L * 0.02, 5.15, 0, L * 0.86, 0.5, W * 0.92, 0x454e5e);

    // 2 niveles de bloques de contenedores multicolores
    const stacks = 4;
    const cLen = (L * 0.54) / stacks - 0.8;
    for (let s = 0; s < stacks; s++) {
      const cx = L * 0.30 - s * (cLen + 0.95);
      // Nivel 1 (babor y estribor)
      addSB(cx, 6.75, -W * 0.22, cLen, 2.7, W * 0.39, pick(CONT_COLS));
      addSB(cx, 6.75,  W * 0.22, cLen, 2.7, W * 0.39, pick(CONT_COLS));
      // Nivel 2 (parcial para perfil estilizado de carga)
      if (s !== 0 || shipIdx === 1) {
        addSB(cx, 9.4, -W * 0.21, cLen * 0.96, 2.5, W * 0.37, pick(CONT_COLS));
      }
      if (s !== stacks - 1) {
        addSB(cx, 9.4,  W * 0.21, cLen * 0.96, 2.5, W * 0.37, pick(CONT_COLS));
      }
    }

    // Puente de mando blanco en popa, alas, chimenea y mástil
    const bx = -L * 0.33;
    addSB(bx, 8.9, 0, L * 0.16, 7.2, W * 0.82, 0xedf2f8);
    addSB(bx + L * 0.02, 13.1, 0, L * 0.09, 2.4, W * 1.06, 0xf4f7fc);
    addSB(bx + L * 0.03, 13.2, 0, L * 0.095, 1.0, W * 1.08, 0x202a38);
    addSB(bx - L * 0.06, 12.2, 0, 3.2, 4.4, 2.6, 0xc83a38);
    addSB(bx + L * 0.01, 16.0, 0, 1.0, 4.2, 1.0, 0xd4dce6);

    // Estela de espuma sutil en popa (y = 0.22 fijo sobre la superficie del mar)
    addSB(-L * 0.64, 0.22, 0, L * 0.24, 0.18, W * 0.56, 0xdff5ff, true);
    addSB(-L * 0.88, 0.21, 0, L * 0.22, 0.16, W * 0.38, 0xcbeafa, true);

    // Luces nocturnas del carguero (puente, cubierta, tope de mástil, navegación roja/verde y popa)
    addSG(bx + L * 0.035, 13.2, 0, L * 0.10, 0.85, W * 0.92, 0xffe496);
    addSG(bx + L * 0.085, 8.5, 0, 0.65, 1.1, W * 0.55, 0xffd274);
    addSG(bx + L * 0.01, 18.2, 0, 1.05, 1.05, 1.05, 0xfff5d8);
    addSG(bx + L * 0.02, 13.4,  W * 0.56 * d, 0.9, 0.9, 0.9, 0x2ef078);   // estribor verde
    addSG(bx + L * 0.02, 13.4, -W * 0.56 * d, 0.9, 0.9, 0.9, 0xff3244);   // babor rojo
    addSG(L * 0.50, 7.6, 0, 0.95, 0.95, 0.95, 0xfff0c8);                  // proa
  });

  const shipBodyMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad, fog: true });
  const shipBodyMesh = new THREE.InstancedMesh(BOX, shipBodyMat, shipBodyParts.length);
  shipBodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shipBodyMesh.userData.dyn = true;
  shipBodyMesh.userData.noMini = true;
  shipBodyMesh.frustumCulled = false;

  const shipGlowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: true });
  const shipGlowMesh = new THREE.InstancedMesh(BOX, shipGlowMat, shipGlowParts.length);
  shipGlowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shipGlowMesh.userData.dyn = true;
  shipGlowMesh.userData.noMini = true;
  shipGlowMesh.frustumCulled = false;
  shipGlowMesh.visible = false;

  {
    const cl = new THREE.Color();
    for (let i = 0; i < shipBodyParts.length; i++) shipBodyMesh.setColorAt(i, cl.setHex(shipBodyParts[i].col));
    for (let i = 0; i < shipGlowParts.length; i++) shipGlowMesh.setColorAt(i, cl.setHex(shipGlowParts[i].col));
    if (shipBodyMesh.instanceColor) shipBodyMesh.instanceColor.needsUpdate = true;
    if (shipGlowMesh.instanceColor) shipGlowMesh.instanceColor.needsUpdate = true;
  }
  group.add(shipBodyMesh);
  group.add(shipGlowMesh);

  // =========================================================================
  // 7. ANIMACIÓN SIN ASIGNACIONES POR FRAME + TRANSICIÓN DÍA / NOCHE
  // =========================================================================
  const _M = new THREE.Matrix4();
  const _P = new THREE.Vector3();
  const _S = new THREE.Vector3();
  const _Q = new THREE.Quaternion();
  const _QID = new THREE.Quaternion();
  const _FWD = new THREE.Vector3();
  const _UPV = new THREE.Vector3();
  const shipX = SHIP_SPECS.map(s => s.x);
  const shipBob = new Float64Array(SHIP_SPECS.length);

  let nightK = 0;
  let simTime = 0;

  function syncTraffic() {
    const lightLenMul = 0.42 + 1.55 * nightK;
    const lightWMul = 0.82 + 0.34 * nightK;

    for (let i = 0; i < trafficCars.length; i++) {
      const c = trafficCars[i];
      const segs = c.route.segs;
      const dist = c.u * c.route.totalLen;

      // Búsqueda O(1) amortizada del segmento actual a lo largo de la polilínea 3D
      let idx = c.segIdx;
      if (idx >= segs.length || dist < segs[idx].s0) idx = 0;
      while (idx < segs.length - 1 && dist > segs[idx].s1) idx++;
      c.segIdx = idx;

      const seg = segs[idx];
      const t = clamp((dist - seg.s0) / seg.len, 0, 1);

      // Posición 3D exacta sobre el tablero + orientación continua 3D (yaw + pitch vía slerp)
      const cx = seg.ax + seg.dx * t;
      const cyBase = seg.ay + seg.dy * t;
      const cz = seg.az + seg.dz * t;
      _Q.slerpQuaternions(seg.q0, seg.q1, t);
      _FWD.set(0, 0, 1).applyQuaternion(_Q);
      _UPV.set(0, 1, 0).applyQuaternion(_Q);

      // Entrada/salida suave en los extremos de ruta para evitar apariciones bruscas
      const edgeDist = Math.min(dist, c.route.totalLen - dist);
      const edgeFade = clamp(edgeDist / 16, 0, 1);
      const sw = c.w * edgeFade;
      const sh = c.h * edgeFade;
      const sl = c.len * edgeFade;

      _P.set(
        cx + _UPV.x * (sh * 0.5),
        cyBase + _UPV.y * (sh * 0.5),
        cz + _UPV.z * (sh * 0.5)
      );
      _S.set(sw, sh, sl);
      _M.compose(_P, _Q, _S);
      carBodyMesh.setMatrixAt(i, _M);

      // Bloque luminoso de faros (delante) o pilotos traseros (detrás) orientado en 3D
      const lLen = 1.65 * lightLenMul * edgeFade;
      const lW = c.w * 0.86 * lightWMul * edgeFade;
      const lH = (0.48 + 0.24 * nightK) * edgeFade;
      const bumperSign = c.isHeadlight ? 1 : -1;
      const fwdOff = bumperSign * (sl * 0.5 + lLen * 0.34);
      const upOff = 0.72 * edgeFade;

      _P.set(
        cx + _FWD.x * fwdOff + _UPV.x * upOff,
        cyBase + _FWD.y * fwdOff + _UPV.y * upOff,
        cz + _FWD.z * fwdOff + _UPV.z * upOff
      );
      _S.set(lW, lH, lLen);
      _M.compose(_P, _Q, _S);
      carLightMesh.setMatrixAt(i, _M);
    }
    carBodyMesh.instanceMatrix.needsUpdate = true;
    carLightMesh.instanceMatrix.needsUpdate = true;
  }

  function syncShips(now, forceGlow = false) {
    for (let s = 0; s < SHIP_SPECS.length; s++) {
      shipBob[s] = Math.sin(now * 1.1 + s * 2.15) * 0.25;
    }

    for (let i = 0; i < shipBodyParts.length; i++) {
      const p = shipBodyParts[i];
      const sp = SHIP_SPECS[p.shipIdx];
      const bx = shipX[p.shipIdx] + p.lx;
      const by = p.isWake ? p.ly : (p.ly + shipBob[p.shipIdx]);
      const bz = sp.z + p.lz;
      const wakePulse = p.isWake ? (0.9 + 0.14 * Math.sin(now * 2.4 + p.shipIdx * 1.7)) : 1;
      _P.set(bx, by, bz);
      _S.set(p.sx * wakePulse, p.sy, p.sz);
      _M.compose(_P, _QID, _S);
      shipBodyMesh.setMatrixAt(i, _M);
    }
    shipBodyMesh.instanceMatrix.needsUpdate = true;

    if (shipGlowMesh.visible || forceGlow) {
      for (let i = 0; i < shipGlowParts.length; i++) {
        const p = shipGlowParts[i];
        const sp = SHIP_SPECS[p.shipIdx];
        _P.set(shipX[p.shipIdx] + p.lx, p.ly + shipBob[p.shipIdx], sp.z + p.lz);
        _S.set(p.sx, p.sy, p.sz);
        _M.compose(_P, _QID, _S);
        shipGlowMesh.setMatrixAt(i, _M);
      }
      shipGlowMesh.instanceMatrix.needsUpdate = true;
    }
  }

  function update(dt, now) {
    const step = Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0;
    simTime += step;
    const t = Number.isFinite(now) ? now : simTime;

    if (step > 0) {
      for (let i = 0; i < trafficCars.length; i++) {
        const c = trafficCars[i];
        c.u += c.speed * step;
        if (c.u >= 1) c.u -= Math.floor(c.u);
      }
      for (let s = 0; s < SHIP_SPECS.length; s++) {
        const sp = SHIP_SPECS[s];
        let x = shipX[s] + sp.dir * sp.speed * step;
        if (x > 820) x -= 1640;
        else if (x < -820) x += 1640;
        shipX[s] = x;
      }
    }

    syncTraffic();
    syncShips(t);
  }

  function setNight(night, c) {
    const n = clamp(Number.isFinite(night) ? night : 0, 0, 1);
    nightK = n;

    const gAmt = clamp((n - 0.10) / 0.72, 0, 1);
    glowMesh.visible = gAmt > 0.01;
    glowMat.opacity = Math.pow(gAmt, 1.35) * 0.94;

    const sAmt = clamp((n - 0.12) / 0.70, 0, 1);
    shipGlowMesh.visible = sAmt > 0.01;
    shipGlowMat.opacity = Math.pow(sAmt, 1.30) * 0.95;

    carLightMat.opacity = 0.34 + 0.60 * Math.pow(n, 0.85);

    // Sincronizar matrices visibles de inmediato (incluye luces de barcos recién encendidas)
    syncTraffic();
    syncShips(simTime);
  }

  // Inicializar matrices en el frame 0
  syncTraffic();
  syncShips(0, true);

  return { group, skyBeacons, update, setNight };
}
