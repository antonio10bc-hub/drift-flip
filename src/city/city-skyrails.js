// Drift Flip · Red viaria asfaltada de Chongqing (buildUrbanRoads) y Circuitos Exprés de Sky-Rails entre azoteas (buildSkyRails).
export function createSkyRails(ctx) {
  const {
    B, WB, boxes, surfs, rails, anchors, fx,
    setT, ramp, rail, arc, solid, decoR, shadow, footBusy, laneNear,
    CANAL, districtOf, createRng, clamp, TAU, GR, DK,
  } = ctx;

  // Helper seguro para el lote nocturno WB (solo WB.g se renderiza en M.win → glow=true siempre)
  const wbBox = (w, h, d, c, x, y, z, ry = 0) => WB.box(w, h, d, c, x, y, z, ry, false, true);

  // Helper para colocar cajas locales rotadas en Y alrededor de (cx, cz)
  const putRot = (batch, cx, cz, ry, w, h, d, c, lx, ly, lz, hull = false, glow = false) => {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    batch.box(w, h, d, c, cx + lx * cs + lz * sn, ly, cz - lx * sn + lz * cs, ry, hull, glow);
  };

  // =========================================================================
  // 1. RED VIARIA ASFALTADA MODERNA DE CHONGQING (buildUrbanRoads)
  // =========================================================================
  function buildUrbanRoads() {
    setT(0, 0, 0, 1, 1, 0);
    const R = createRng(614903);

    // Rectángulos exclusivos de otros barrios unificados (Parque, Polígono, Puerto y Canal)
    const EXCLUDE = [
      [-107.5, -107.5, 107.5, 107.5],                       // Gran Parque Central unificado
      [131.0, 131.0, 272.5, 272.5],                         // Complejo Industrial (Polígono)
      [-272.5, -284.0, 272.5, -210.5],                      // Explanada Portuaria unificada
      [CANAL.x0 - 1.5, CANAL.z0, CANAL.x1 + 1.5, CANAL.z1 + 1.5], // Canal del puente levadizo
    ];

    // Resta exacta 2D de rectángulos [x0, z0, x1, z1] → garantiza 0 solapes con Parque/Polígono/Puerto/Canal
    const subtractRects = (rect, cuts) => {
      let list = [rect];
      for (const [cx0, cz0, cx1, cz1] of cuts) {
        const next = [];
        for (const [x0, z0, x1, z1] of list) {
          if (x1 <= cx0 || x0 >= cx1 || z1 <= cz0 || z0 >= cz1) {
            next.push([x0, z0, x1, z1]);
            continue;
          }
          if (x0 < cx0) next.push([x0, z0, cx0, z1]);
          if (x1 > cx1) next.push([cx1, z0, x1, z1]);
          const ix0 = Math.max(x0, cx0), ix1 = Math.min(x1, cx1);
          if (z0 < cz0) next.push([ix0, z0, ix1, cz0]);
          if (z1 > cz1) next.push([ix0, cz1, ix1, z1]);
        }
        list = next;
        if (!list.length) break;
      }
      return list.filter(([x0, z0, x1, z1]) => x1 - x0 > 0.45 && z1 - z0 > 0.45);
    };

    const inExcluded = (x, z, pad = 0) => EXCLUDE.some(([x0, z0, x1, z1]) => x >= x0 - pad && x <= x1 + pad && z >= z0 - pad && z <= z1 + pad);

    // Bandas exactas de las rondas de tráfico asfaltadas (roadRibbon en src/city/roads.js: ±203 ancho 15.4m, ±113 ancho 9.4m)
    const onTrafficRibbon = (x, z, pad = 0.6) => {
      const ax = Math.abs(x), az = Math.abs(z);
      if ((Math.abs(ax - 203) < 7.7 + pad && az <= 210.7 + pad) || (Math.abs(az - 203) < 7.7 + pad && ax <= 210.7 + pad)) return true;
      if ((Math.abs(ax - 113) < 4.7 + pad && az <= 117.7 + pad) || (Math.abs(az - 113) < 4.7 + pad && ax <= 117.7 + pad)) return true;
      return false;
    };

    // Capas Y estrictamente separadas (CERO z-fighting):
    //   ground = 0.000
    //   gutter/bordillo viario = top 0.015 (por debajo de floorCentro bordillo 0.024)
    //   asfalto urbano oscuro  = top 0.019 (por debajo de dashes 0.040, shadow 0.038, parking 0.050, roadRibbon 0.035/0.052)
    //   rodadas sutiles        = top 0.021
    //   rejillas / registros   = top 0.023
    //   líneas STOP y flechas  = top 0.031 (y=0.025, h=0.012 → bajo roadRibbon 0.035 y pasos de cebra 0.072)
    const COL_ASPHALT = 0x323742;
    const COL_WEAR    = 0x2b303a;
    const COL_GUTTER  = 0x5a6070;
    const COL_PAINT   = 0xeceef2;
    const COL_GRATE   = 0x222630;
    const COL_GRATE_B = 0x3a404e;

    const drawClippedSlab = (x0, z0, x1, z1, yTop, col) => {
      const pieces = subtractRects([x0, z0, x1, z1], EXCLUDE);
      for (const [rx0, rz0, rx1, rz1] of pieces) {
        B.box(rx1 - rx0, yTop, rz1 - rz0, col, (rx0 + rx1) / 2, yTop / 2, (rz0 + rz1) / 2, 0, false);
      }
    };

    const Cs = [-200, -120, -40, 40, 120, 200];
    const CELL_S = [-240, -160, -80, 0, 80, 160, 240];
    const G_HALF = 13.8;   // 27.6 m con cuneta/bordillo de granito
    const A_HALF = 12.75;  // 25.5 m de calzada asfaltada oscura

    // ---- A. CRUCES URBANOS (cuadrados disjuntos 27.6 × 27.6 m en cada intersección) ----
    for (const cx of Cs) {
      for (const cz of Cs) {
        drawClippedSlab(cx - G_HALF, cz - G_HALF, cx + G_HALF, cz + G_HALF, 0.015, COL_GUTTER);
        drawClippedSlab(cx - A_HALF, cz - A_HALF, cx + A_HALF, cz + A_HALF, 0.019, COL_ASPHALT);
      }
    }

    // ---- B. TRAMOS ENTRE CRUCES (disjuntos de los cruces: [S - 26.2, S + 26.2], unión exacta en ±13.8) ----
    // Tramos Norte-Sur a lo largo de x = Cs
    for (const cx of Cs) {
      for (const S of CELL_S) {
        const z0 = Math.max(-272, S - 26.2), z1 = Math.min(272, S + 26.2);
        drawClippedSlab(cx - G_HALF, z0, cx + G_HALF, z1, 0.015, COL_GUTTER);
        drawClippedSlab(cx - A_HALF, z0, cx + A_HALF, z1, 0.019, COL_ASPHALT);
        // Franjas sutiles de rodadura más oscuras en ambos carriles (evitando las rondas de tráfico)
        for (const side of [-5.8, 5.8]) {
          if (Math.abs(Math.abs(cx + side) - 203) < 8.5 || Math.abs(Math.abs(cx + side) - 113) < 5.5) continue;
          drawClippedSlab(cx + side - 1.9, z0 + 2, cx + side + 1.9, z1 - 2, 0.021, COL_WEAR);
        }
      }
    }

    // Tramos Este-Oeste a lo largo de z = Cs
    for (const cz of Cs) {
      for (const S of CELL_S) {
        const x0 = Math.max(-272, S - 26.2), x1 = Math.min(272, S + 26.2);
        drawClippedSlab(x0, cz - G_HALF, x1, cz + G_HALF, 0.015, COL_GUTTER);
        drawClippedSlab(x0, cz - A_HALF, x1, cz + A_HALF, 0.019, COL_ASPHALT);
        for (const side of [-5.8, 5.8]) {
          if (Math.abs(Math.abs(cz + side) - 203) < 8.5 || Math.abs(Math.abs(cz + side) - 113) < 5.5) continue;
          drawClippedSlab(x0 + 2, cz + side - 1.9, x1 - 2, cz + side + 1.9, 0.021, COL_WEAR);
        }
      }
    }

    // ---- C. AVENIDAS PERIMETRALES EXTERIORES (entre bloques exteriores ±266 y el límite ±272) ----
    // Disjuntas de los bloques (S ± 26.2 llega hasta ±266.2)
    drawClippedSlab(-272, -210.5, -266.2, 272, 0.015, COL_GUTTER);
    drawClippedSlab(-271.2, -210.5, -266.8, 271.2, 0.019, COL_ASPHALT);
    drawClippedSlab(266.2, -210.5, 272, 131.0, 0.015, COL_GUTTER);
    drawClippedSlab(266.8, -210.5, 271.2, 131.0, 0.019, COL_ASPHALT);
    drawClippedSlab(-266.2, 266.2, 131.0, 272, 0.015, COL_GUTTER);
    drawClippedSlab(-266.2, 266.8, 131.0, 271.2, 0.019, COL_ASPHALT);

    // ---- D. LÍNEAS BLANCAS DE STOP EN INTERSECCIONES DEL CENTRO (justo antes de los pasos de cebra en ±15.2 m) ----
    for (const cx of Cs) {
      for (const cz of Cs) {
        if (inExcluded(cx, cz, 2) || districtOf(cx, cz) !== 'centro') continue;
        // STOP norte y sur (eje N-S, pintado en la mitad derecha de aproximación de cada sentido)
        for (const dir of [-1, 1]) {
          const sz = cz + dir * 15.2;
          const sx = cx + dir * 5.8;
          if (!inExcluded(sx, sz, 1.5) && !onTrafficRibbon(sx, sz, 0.8)) {
            B.box(10.2, 0.012, 0.62, COL_PAINT, sx, 0.025, sz, 0, false);
          }
          // STOP este y oeste (eje E-W)
          const ex = cx + dir * 15.2;
          const ez = cz - dir * 5.8;
          if (!inExcluded(ex, ez, 1.5) && !onTrafficRibbon(ex, ez, 0.8)) {
            B.box(0.62, 0.012, 10.2, COL_PAINT, ex, 0.025, ez, 0, false);
          }
        }

        // Rejillas metálicas de drenaje pluvial en las 4 esquinas junto a la cuneta (±12.2 m)
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const gx = cx + sx * 12.1, gz = cz + sz * 15.6;
            if (!inExcluded(gx, gz, 1.2) && !onTrafficRibbon(gx, gz, 0.4)) {
              B.box(0.86, 0.014, 1.7, COL_GRATE, gx, 0.016, gz, 0, false);
              for (const k of [-0.52, 0, 0.52]) B.box(0.7, 0.016, 0.16, COL_GRATE_B, gx, 0.017, gz + k, 0, false);
            }
          }
        }
      }
    }

    // ---- E. FLECHAS DIRECCIONALES PINTADAS EN CALZADA (recto y giro) + REGISTROS DE ALCANTARILLA ----
    const paintLaneArrow = (x, z, yaw, turnDir = 0) => {
      if (inExcluded(x, z, 2.5) || onTrafficRibbon(x, z, 1.6) || districtOf(x, z) !== 'centro') return;
      if (footBusy(x, z, yaw, 1.6, 2.8, 0.3)) return;
      const y = 0.024;
      // Fuste principal de la flecha
      putRot(B, x, z, yaw, 0.44, 0.011, 3.2, COL_PAINT, 0, y, -0.35);
      // Punta recta
      putRot(B, x, z, yaw, 0.42, 0.011, 1.35, COL_PAINT, -0.42, y, 1.15);
      putRot(B, x, z, yaw, 0.42, 0.011, 1.35, COL_PAINT, 0.42, y, 1.15);
      putRot(B, x, z, yaw, 1.35, 0.011, 0.42, COL_PAINT, 0, y, 0.85);
      putRot(B, x, z, yaw, 0.52, 0.011, 0.52, COL_PAINT, 0, y, 1.62);
      // Brazo lateral opcional de giro (flecha combinada recto+giro)
      if (turnDir !== 0) {
        putRot(B, x, z, yaw, 1.4, 0.011, 0.4, COL_PAINT, turnDir * 0.72, y, 0.2);
        putRot(B, x, z, yaw, 0.48, 0.011, 0.96, COL_PAINT, turnDir * 1.25, y, 0.2);
      }
    };

    // Flechas y registros a mitad de manzana en avenidas N-S
    for (const cx of Cs) {
      for (const S of CELL_S) {
        if (S < -200) continue;
        for (const off of [-14, 14]) {
          const z = S + off;
          const turn = R.next() < 0.35 ? (R.next() < 0.5 ? 1 : -1) : 0;
          paintLaneArrow(cx + 5.8, z, 0, turn);
          paintLaneArrow(cx - 5.8, z, Math.PI, -turn);
        }
        // Tapa de registro de servicios + parche sutil de asfalto en centro de tramo
        const mx = cx + (R.next() < 0.5 ? 3.2 : -3.2), mz = S;
        if (!inExcluded(mx, mz, 2) && !onTrafficRibbon(mx, mz, 1.2) && districtOf(mx, mz) === 'centro') {
          B.box(1.1, 0.014, 1.1, 0x262b36, mx, 0.016, mz, 0, false);
          B.box(0.76, 0.016, 0.76, 0x3e4452, mx, 0.017, mz, Math.PI / 4, false);
        }
      }
    }

    // Flechas y registros a mitad de manzana en avenidas E-W
    for (const cz of Cs) {
      for (const S of CELL_S) {
        for (const off of [-14, 14]) {
          const x = S + off;
          const turn = R.next() < 0.35 ? (R.next() < 0.5 ? 1 : -1) : 0;
          paintLaneArrow(x, cz - 5.8, Math.PI / 2, turn);
          paintLaneArrow(x, cz + 5.8, -Math.PI / 2, -turn);
        }
        const mx = S, mz = cz + (R.next() < 0.5 ? 3.2 : -3.2);
        if (!inExcluded(mx, mz, 2) && !onTrafficRibbon(mx, mz, 1.2) && districtOf(mx, mz) === 'centro') {
          B.box(1.1, 0.014, 1.1, 0x262b36, mx, 0.016, mz, 0, false);
          B.box(0.76, 0.016, 0.76, 0x3e4452, mx, 0.017, mz, Math.PI / 4, false);
        }
      }
    }
  }

  // =========================================================================
  // 2. CIRCUITOS EXPRÉS DE SKY-RAILS ENTRE AZOTEAS DE RASCACIELOS (buildSkyRails)
  // =========================================================================
  function buildSkyRails() {
    setT(0, 0, 0, 1, 1, 0);
    const R = createRng(991377);

    // Excluir torres giratorias / dinámicas que no deben anclar raíles estáticos
    const nearDynamicTower = (x, z) =>
      anchors.some(a => (a.type === 'spin' || a.type === 'bend') && Math.hypot(a.x - x, a.z - z) < 20);

    // Comprobar proximidad a la vía del monorraíl Liziba (±127 m)
    const nearMonorail = (x, z, m = 4.6) =>
      (Math.abs(Math.abs(x) - 127) < m && Math.abs(z) <= 127 + m) ||
      (Math.abs(Math.abs(z) - 127) < m && Math.abs(x) <= 127 + m);

    const smoothstep = t => t * t * (3 - 2 * t);

    // Órbita del ascensor imán de la torre Apex: anillo libre de cualquier pieza (gancho de 5,6 m girando de y = 3 a 110 m)
    const APX = anchors.find(a => a.type === 'apexMag');
    const nearApex = (x, z, m = 4.5) => !!APX && Math.hypot(x - APX.x, z - APX.z) < APX.r + 2.9 + m;

    // Recopilar azoteas candidatas desde fx.rooftops (con respaldo seguro desde boxes si aún estuviera vacío)
    const rawSource = (fx.rooftops && fx.rooftops.length > 0)
      ? fx.rooftops
      : boxes
          .filter(b => b.h >= 44 && b.h <= 90 && b.hw >= 3.2 && b.hd >= 3.2 && !b.dyn && districtOf(b.x, b.z) === 'centro')
          .map(b => ({ x: b.x, z: b.z, hw: b.hw, hd: b.hd, h: b.h, w: b.hw * 2, d: b.hd * 2, bx: b.x, bz: b.z, h1: b.h * 0.6 }));

    if (!rawSource.length) return;

    // Filtrar azoteas jugables (excluir aguja Apex de 108 m, chimeneas estrechas, torres dinámicas o terrazas tapadas por pisos superiores)
    const candidates = [];
    for (const rf of rawSource) {
      if (rf.h < 44 || rf.h > 90 || rf.hw < 3.2 || rf.hd < 3.2) continue;
      if (districtOf(rf.x, rf.z) !== 'centro') continue;
      if (nearDynamicTower(rf.x, rf.z)) continue;
      if (APX && Math.hypot(Math.max(0, Math.abs(rf.x - APX.x) - rf.hw), Math.max(0, Math.abs(rf.z - APX.z) - rf.hd)) < APX.r + 6) continue;
      // Evitar terrazas bajas que tengan otra torre más alta encima de su centro
      const covered = boxes.some(b =>
        !b.dyn && b.h > rf.h + 2.0 &&
        Math.abs(b.x - rf.x) < b.hw + rf.hw * 0.45 &&
        Math.abs(b.z - rf.z) < b.hd + rf.hd * 0.45
      );
      if (covered) continue;
      // Deduplicar si dos registros apuntan al mismo rascacielos
      const dupIdx = candidates.findIndex(c => Math.hypot(c.x - rf.x, c.z - rf.z) < 10);
      if (dupIdx >= 0) {
        if (rf.h > candidates[dupIdx].h) candidates[dupIdx] = rf;
      } else {
        candidates.push(rf);
      }
    }

    if (candidates.length < 3) return;

    // Distancia del centro de una azotea a su borde en la dirección unitaria (ux, uz)
    const roofEdgeDist = (rf, ux, uz) => {
      const rx = Math.abs(ux) > 1e-4 ? rf.hw / Math.abs(ux) : 1e9;
      const rz = Math.abs(uz) > 1e-4 ? rf.hd / Math.abs(uz) : 1e9;
      return Math.min(rx, rz);
    };

    // Comprobar que una trayectoria 3D de puntos [x, z, y] no atraviesa ningún otro edificio en boxes
    const pathClear = (pts, ignoreRoofs) => {
      for (let i = 1; i < pts.length - 1; i++) {
        const [px, pz, py] = pts[i];
        if (nearApex(px, pz)) return false;
        for (const b of boxes) {
          if (b.dyn || b.h < py - 1.4) continue;
          if (ignoreRoofs.some(rf => Math.abs(b.x - rf.x) < rf.hw + 2.5 && Math.abs(b.z - rf.z) < rf.hd + 2.5)) continue;
          if (Math.abs(px - b.x) < b.hw + 2.0 && Math.abs(pz - b.z) < b.hd + 2.0) return false;
        }
      }
      return true;
    };

    // Garantizar que toda azotea usada en un circuito sea 100 % transitable (b.top = true en groundH)
    const ensureDriveableRoof = rf => {
      let found = false;
      for (const b of boxes) {
        if (b.dyn) continue;
        if (Math.abs(b.x - rf.x) < 1.6 && Math.abs(b.z - rf.z) < 1.6 && Math.abs(b.h - rf.h) < 1.6) {
          b.top = true;
          found = true;
        }
      }
      if (!found) {
        boxes.push({ x: rf.x, z: rf.z, hw: rf.hw, hd: rf.hd, h: rf.h, y0: rf.h - 1.5, floor: true, top: true });
      }
    };

    // Rampa de azotea limpia: dibuja SOLO la cuña sobre y = baseY (sin columna hasta el suelo) + borde luminoso
    const roofKicker = (x, z, yaw, w, L, H, baseY, accentCol) => {
      const sYaw = Math.sin(yaw), cYaw = Math.cos(yaw);
      const surf = { k: 'k', x, z, yaw, w, L, H, b: baseY, end: L, s: sYaw, c: cYaw };
      surfs.push(surf);
      const n = Math.max(6, Math.round(L / 0.85));
      for (let i = 0; i < n; i++) {
        const hi = (i + 0.65) / n * H;
        const u = (i + 0.5) * L / n;
        const col = i % 2 ? 0x424a5a : 0x525c6e;
        B.box(w, hi, L / n + 0.04, col, x + sYaw * u, baseY + hi / 2, z + cYaw * u, yaw, true);
      }
      // Labio luminoso amarillo + guía lateral neón (visible de día y de noche)
      const lx = x + sYaw * (L - 0.14), lz = z + cYaw * (L - 0.14);
      B.box(w + 0.26, 0.22, 0.34, 0xf2c230, lx, baseY + H + 0.04, lz, yaw, false, true);
      wbBox(w + 0.32, 0.24, 0.36, accentCol, lx, baseY + H + 0.06, lz, yaw);
      for (const sd of [-1, 1]) {
        const ox = cYaw * sd * (w / 2 + 0.12), oz = -sYaw * sd * (w / 2 + 0.12);
        B.box(0.18, 0.28, L * 0.88, accentCol, x + sYaw * (L * 0.5) + ox, baseY + H * 0.45, z + cYaw * (L * 0.5) + oz, yaw, false, true);
        wbBox(0.22, 0.24, L * 0.88, accentCol, x + sYaw * (L * 0.5) + ox, baseY + H * 0.45, z + cYaw * (L * 0.5) + oz, yaw);
      }
      return surf;
    };

    // La barra empieza al pie del trampolín de la azotea y pasa por encima de él: subiendo te engancha sola y,
    // si llegas en sentido contrario, te deja en la azotea en vez de contra el canto del trampolín
    const overKicker = (pts, R, ux, uz, u0, L, H) => {
      const at = (u, h) => [R.x + ux * u, R.z + uz * u, h], uE = (pts[0][0] - R.x) * ux + (pts[0][1] - R.z) * uz, top = R.h + H + 0.85;
      const out = [at(u0 + L * 0.12, R.h + 0.9), at(u0 + L * 0.5, R.h + H * 0.5 + 0.9), at(Math.min(u0 + L, uE - 0.2), top)];
      return [...out, ...pts.map(([x, z, h], i) => i < 3 ? [x, z, Math.max(h, top - i * 0.35)] : [x, z, h])];
    };

    // Generar puntos de arco suave entre azoteas A y B
    const buildHopPts = (A, B2, extraArch = 0) => {
      const dx = B2.x - A.x, dz = B2.z - A.z;
      const dist = Math.hypot(dx, dz) || 1;
      const ux = dx / dist, uz = dz / dist;
      const eA = roofEdgeDist(A, ux, uz), eB = roofEdgeDist(B2, ux, uz);
      const ax = A.x + ux * Math.max(0.5, eA - 0.4), az = A.z + uz * Math.max(0.5, eA - 0.4);
      const bx = B2.x - ux * Math.max(0.5, eB - 1.6), bz = B2.z - uz * Math.max(0.5, eB - 1.6);
      const y0 = A.h + 1.15, y1 = B2.h + 1.15;
      const midBase = (y0 + y1) / 2;
      const archH = Math.max(3.2, Math.max(A.h, B2.h) + 3.2 - midBase) + extraArch;
      const pts = [];
      const N = 12;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const px = ax + (bx - ax) * t;
        const pz = az + (bz - az) * t;
        const py = y0 + (y1 - y0) * smoothstep(t) + 4 * t * (1 - t) * archH;
        pts.push([px, pz, py]);
      }
      // Pequeño tramo nivelado de entrada sobre la azotea B para aterrizar sin desnivel brusco
      if (eB > 3.6) {
        pts.push([bx + ux * 1.9, bz + uz * 1.9, y1]);
      }
      return { pts, ux, uz, eA, eB, ax, az, bx, bz };
    };

    // Buscar un punto despejado a nivel de calle para el trampolín + Sky-Lift hacia R0
    const findStreetApproach = (R0, nextRoof) => {
      const dirToNext = nextRoof
        ? (() => { const d = Math.hypot(nextRoof.x - R0.x, nextRoof.z - R0.z) || 1; return [(nextRoof.x - R0.x) / d, (nextRoof.z - R0.z) / d]; })()
        : [0, 1];
      const angles = Array.from({ length: 16 }, (_, i) => i * TAU / 16);
      const dists = [42, 46, 50, 38, 54, 34];
      const idealD = clamp(R0.h * 0.78, 36, 52);
      let best = null;

      for (const ang of angles) {
        // Dirección desde la calle hacia el edificio
        const ux = Math.sin(ang), uz = Math.cos(ang);
        const e0 = roofEdgeDist(R0, ux, uz);
        const ex = R0.x - ux * Math.max(0.5, e0 - 1.5);
        const ez = R0.z - uz * Math.max(0.5, e0 - 1.5);

        for (const d of dists) {
          const sx = ex - ux * d;
          const sz = ez - uz * d;
          if (Math.abs(sx) > 256 || Math.abs(sz) > 256) continue;
          if (districtOf(sx, sz) !== 'centro') continue;
          const midKx = sx + ux * 3.0, midKz = sz + uz * 3.0;
          if (laneNear(sx, sz, 5.2) || laneNear(midKx, midKz, 5.2)) continue;
          if (nearMonorail(sx, sz, 4.8) || nearMonorail(midKx, midKz, 4.8)) continue;
          if (footBusy(midKx, midKz, ang, 3.5, 5.0, 0.7)) continue;
          if (nearApex(sx, sz, 8) || nearApex(midKx, midKz, 8)) continue;
          // Preferir espacio despejado detrás de la rampa para carrerilla
          const runClear = !footBusy(sx - ux * 6.0, sz - uz * 6.0, ang, 2.2, 3.6, 0.35);

          // Construir curva de prueba del Sky-Lift y verificar CERO colisiones en el aire
          const p0x = sx + ux * 7.2, p0z = sz + uz * 7.2;
          const testPts = [];
          for (let i = 0; i <= 11; i++) {
            const t = i / 11;
            testPts.push([p0x + (ex - p0x) * t, p0z + (ez - p0z) * t, 1.65 + (R0.h + 1.15 - 1.65) * smoothstep(t)]);
          }
          if (!pathClear(testPts, [R0])) continue;

          // Preferir aproximación alineada, pendiente elegante y torre inicial accesible (50..64 m)
          const align = ux * dirToNext[0] + uz * dirToNext[1];
          const score = align * 18 + (runClear ? 10 : 0) - Math.abs(d - idealD) * 0.45 - Math.max(0, R0.h - 58) * 0.65;
          if (!best || score > best.score) {
            best = { sx, sz, yaw: ang, ux, uz, ex, ez, e0, d, score };
          }
        }
      }
      return best;
    };

    // Buscar salida Sky-Drop despejada desde la última azotea Rk hacia una avenida
    const findSkyDropExit = (Rk, prevRoof) => {
      const dirIn = prevRoof
        ? (() => { const d = Math.hypot(Rk.x - prevRoof.x, Rk.z - prevRoof.z) || 1; return [(Rk.x - prevRoof.x) / d, (Rk.z - prevRoof.z) / d]; })()
        : [0, 1];
      const angles = Array.from({ length: 16 }, (_, i) => i * TAU / 16);
      const dists = [42, 48, 36, 54, 32, 60];
      let best = null;

      for (const ang of angles) {
        const ux = Math.sin(ang), uz = Math.cos(ang);
        const eK = roofEdgeDist(Rk, ux, uz);
        const ax = Rk.x + ux * Math.max(0.5, eK - 0.5);
        const az = Rk.z + uz * Math.max(0.5, eK - 0.5);

        for (const d of dists) {
          const ex = ax + ux * d, ez = az + uz * d;
          if (Math.abs(ex) > 256 || Math.abs(ez) > 256) continue;
          if (districtOf(ex, ez) !== 'centro') continue;
          if (laneNear(ex, ez, 4.8) || nearMonorail(ex, ez, 4.4)) continue;
          if (footBusy(ex, ez, ang, 2.5, 4.2, 0.6)) continue;
          if (nearApex(ex, ez, 6)) continue;

          const testPts = [];
          for (let i = 0; i <= 12; i++) {
            const t = i / 12;
            const y = (Rk.h + 1.2) + (1.6 - (Rk.h + 1.2)) * smoothstep(t) + Math.sin(t * Math.PI) * 1.4;
            testPts.push([ax + (ex - ax) * t, az + (ez - az) * t, y]);
          }
          if (!pathClear(testPts, [Rk])) continue;

          const align = ux * dirIn[0] + uz * dirIn[1];
          const score = align * 18 - Math.abs(d - 44) * 0.25;
          if (!best || score > best.score) {
            best = { ax, az, ex, ez, ux, uz, yaw: ang, eK, d, score };
          }
        }
      }
      return best;
    };

    // ---- 3 SECTORES DEL SKYLINE DE CHONGQING ----
    const SECTORS = [
      {
        name: 'Oeste Glass Express',
        primary: 0x38e8ff,
        secondary: 0xf2c230,
        filter: r => r.x < -115 && r.z >= -170 && r.z <= 240,
      },
      {
        name: 'Norte Skyline Run',
        primary: 0xff3a88,
        secondary: 0x38e8ff,
        filter: r => r.z > 115 && r.x >= -130 && r.x <= 135,
      },
      {
        name: 'Este Commercial Hop',
        primary: 0xffbe42,
        secondary: 0xe8323c,
        filter: r => r.x > 115 && r.z >= -175 && r.z <= 115,
      },
    ];

    const usedRoofs = new Set();

    // Construir mejor cadena de 3 a 5 azoteas dentro de un sector (pasada 1 estricta, pasada 2 relajada si hace falta)
    const buildSectorChain = sector => {
      const pool = candidates.filter(r => !usedRoofs.has(r) && sector.filter(r));
      if (pool.length < 3) return null;

      // Ordenar posibles azoteas iniciales prefiriendo alturas moderadas (50..62 m) para un ascenso fluido
      const starts = [...pool].sort((a, b) => Math.abs(a.h - 55) - Math.abs(b.h - 55));

      const searchPass = (minDist, maxDist, maxDh, minTurnDot) => {
        let bestPlan = null;
        for (const R0 of starts) {
          const chain = [R0];
          const hops = [];
          const localUsed = new Set([R0]);

          while (chain.length < 5) {
            const cur = chain[chain.length - 1];
            const prev = chain.length >= 2 ? chain[chain.length - 2] : null;
            const prevDir = prev
              ? (() => { const d = Math.hypot(cur.x - prev.x, cur.z - prev.z) || 1; return [(cur.x - prev.x) / d, (cur.z - prev.z) / d]; })()
              : null;

            let nextBest = null;
            for (const cand of pool) {
              if (localUsed.has(cand)) continue;
              const dist = Math.hypot(cand.x - cur.x, cand.z - cur.z);
              if (dist < minDist || dist > maxDist) continue;
              const dh = Math.abs(cand.h - cur.h);
              if (dh > maxDh) continue;

              // Comprobar ángulo de giro cómodo sobre la azotea (evitar giros cerrados de 180°)
              let turnDot = 0.5;
              if (prevDir) {
                const ux = (cand.x - cur.x) / dist, uz = (cand.z - cur.z) / dist;
                turnDot = prevDir[0] * ux + prevDir[1] * uz;
                if (turnDot < minTurnDot) continue;
              }

              // Verificar trayectoria libre de colisiones con edificios intermedios
              let hop = buildHopPts(cur, cand, 0);
              if (!pathClear(hop.pts, [cur, cand])) {
                hop = buildHopPts(cur, cand, 5.5);
                if (!pathClear(hop.pts, [cur, cand])) continue;
              }

              // Puntuar saltos fluidos: distancia óptima ~45–68 m, desnivel suave, giro limpio
              const score = turnDot * 14 - Math.abs(dist - 54) * 0.22 - dh * 0.48 + (cand.hw + cand.hd) * 0.35;
              if (!nextBest || score > nextBest.score) {
                nextBest = { cand, hop, score };
              }
            }

            if (!nextBest) break;
            chain.push(nextBest.cand);
            hops.push(nextBest.hop);
            localUsed.add(nextBest.cand);
          }

          if (chain.length < 3) continue;

          // Validar entrada despejada a nivel de calle para R0
          const approach = findStreetApproach(chain[0], chain[1]);
          if (!approach) continue;

          const exit = findSkyDropExit(chain[chain.length - 1], chain[chain.length - 2]);
          const totalScore = chain.length * 40 + approach.score + (exit ? 25 + exit.score * 0.3 : 0);
          if (!bestPlan || totalScore > bestPlan.totalScore) {
            bestPlan = { chain, hops, approach, exit, totalScore };
          }
          if (chain.length >= 4 && exit && approach.score > 10) break;
        }
        return bestPlan;
      };

      // Pasada 1: parámetros óptimos (dist 28..92 m, Δh <= 22 m)
      // Pasada 2 (respaldo): permite saltos más amplios si las torres del sector están más separadas
      return searchPass(28, 92, 22, -0.25) || searchPass(24, 118, 42, -0.45);
    };

    // ---- CONSTRUIR LOS 3 CIRCUITOS SKY-RAIL EXPRÉS ----
    for (const sector of SECTORS) {
      const plan = buildSectorChain(sector);
      if (!plan) continue;

      const { chain, hops, approach, exit } = plan;
      for (const rf of chain) {
        usedRoofs.add(rf);
        ensureDriveableRoof(rf);
      }

      // ---- A. ENTRADA A PIE DE CALLE: RAMP + PÓRTICO SKYLINE + RAÍL SKY-LIFT (r.lift = 25) ----
      const { sx, sz, yaw: aYaw, ux: aUx, uz: aUz, ex: aEx, ez: aEz, e0 } = approach;
      const R0 = chain[0];

      // Rampa lanzadera luminosa en calle hacia el Sky-Lift
      ramp(sx, sz, aYaw, 5.5, 6, 1.5, 0, [0x3c4454, 0x4c566a], true);
      for (const sd of [-1, 1]) {
        putRot(B, sx, sz, aYaw, 0.22, 0.24, 5.6, sector.primary, sd * 2.86, 0.78, 3.0, false, true);
        putRot(WB, sx, sz, aYaw, 0.24, 0.22, 5.6, sector.primary, sd * 2.86, 0.82, 3.0, false, true);
      }
      // Marcas luminosas en el asfalto delante del trampolín para que el jugador vea la subida desde lejos
      for (let m = 1; m <= 3; m++) {
        const cx = sx - aUx * (m * 2.4), cz = sz - aUz * (m * 2.4);
        if (!laneNear(cx, cz, 4.4)) {
          putRot(B, cx, cz, aYaw, 3.4 - m * 0.4, 0.04, 0.42, sector.primary, 0, 0.036, 0, false, true);
          putRot(WB, cx, cz, aYaw, 3.4 - m * 0.4, 0.05, 0.42, sector.primary, 0, 0.042, 0, false, true);
        }
      }

      // Pórtico luminoso SKYLINE flanqueando el trampolín (pilares fuera del ancho de 5.5 m y fuera de carriles)
      const archX = sx + aUx * 1.4, archZ = sz + aUz * 1.4;
      const aCs = Math.cos(aYaw), aSn = Math.sin(aYaw);
      const p1x = archX - aCs * 3.85, p1z = archZ + aSn * 3.85;
      const p2x = archX + aCs * 3.85, p2z = archZ - aSn * 3.85;
      if (!laneNear(p1x, p1z, 4.2) && !laneNear(p2x, p2z, 4.2)) {
        const AH = 7.0;
        for (const [px, pz] of [[p1x, p1z], [p2x, p2z]]) {
          B.box(0.68, AH, 0.68, 0x222836, px, AH / 2, pz, aYaw, true);
          B.box(0.92, 0.9, 0.92, 0x3a4252, px, 0.45, pz, aYaw, false);
          B.box(0.24, AH - 1.2, 0.74, sector.primary, px, AH / 2 + 0.2, pz, aYaw, false, true);
          wbBox(0.28, AH - 1.2, 0.78, sector.primary, px, AH / 2 + 0.2, pz, aYaw);
          boxes.push({ x: px, z: pz, hw: 0.38, hd: 0.38, h: AH, floor: false });
        }
        // Dintel superior SKYLINE con bandas neón cian/dorado
        B.box(8.8, 0.92, 0.78, 0x1b202c, archX, AH + 0.36, archZ, aYaw, true);
        B.box(9.1, 0.26, 0.88, sector.secondary, archX, AH + 0.88, archZ, aYaw, false, true);
        B.box(7.8, 0.34, 0.84, sector.primary, archX, AH + 0.36, archZ, aYaw, false, true);
        wbBox(9.1, 0.28, 0.92, sector.secondary, archX, AH + 0.88, archZ, aYaw);
        wbBox(7.8, 0.36, 0.88, sector.primary, archX, AH + 0.36, archZ, aYaw);
      }

      // Curva del Sky-Lift Ascent Rail (12 tramos suaves con smoothstep + nivelación sobre la azotea R0)
      const p0x = sx + aUx * 7.2, p0z = sz + aUz * 7.2;
      const liftPts = [];
      const NL = 12;
      for (let i = 0; i <= NL; i++) {
        const t = i / NL;
        liftPts.push([
          p0x + (aEx - p0x) * t,
          p0z + (aEz - p0z) * t,
          1.65 + (R0.h + 1.15 - 1.65) * smoothstep(t),
        ]);
      }
      if (e0 > 3.6) {
        liftPts.push([aEx + aUx * 2.2, aEz + aUz * 2.2, R0.h + 1.15]);
      }
      const liftRail = rail(liftPts, true, true);
      liftRail.lift = 19;
      liftRail.metal = true;
      liftRail.label = '¡ASCENSO SKYLINE!';
      liftRail.comboName = 'SKYLINE';
      liftRail.comboPts = 300;

      // Pilares metálicos estructurales de apoyo bajo el ascenso (verificando carriles y edificios)
      for (const idx of [3, 6, 9]) {
        const [px, pz, py] = liftPts[idx];
        const ph = py - 0.35;
        if (ph < 3.0) continue;
        if (laneNear(px, pz, 4.6) || nearMonorail(px, pz, 4.2)) continue;
        if (Math.abs(px - R0.x) < R0.hw + 1.2 && Math.abs(pz - R0.z) < R0.hd + 1.2) continue;
        if (footBusy(px, pz, 0, 0.9, 0.9, 0.35)) continue;
        B.box(0.68, ph, 0.68, 0x2c3442, px, ph / 2, pz, 0, true);
        B.box(1.18, 0.65, 1.18, 0x424a5a, px, 0.32, pz, 0, false);
        B.box(1.45, 0.34, 1.45, sector.secondary, px, ph, pz, 0, false, true);
        wbBox(0.82, 0.28, 0.82, sector.primary, px, Math.max(2.5, ph - 1.0), pz, 0);
        boxes.push({ x: px, z: pz, hw: 0.36, hd: 0.36, h: ph, floor: false });
      }

      // ---- B. SALTOS ENTRE AZOTEAS: RAÍLES AÉREOS + RAMPAS DE LANZAMIENTO + GUÍAS LUMINOSAS ----
      for (let i = 0; i < hops.length; i++) {
        const A = chain[i], B2 = chain[i + 1], hop = hops[i];
        const hYaw = Math.atan2(hop.ux, hop.uz);

        // Raíl aéreo entre rascacielos (con r.lift >= 20 para garantizar subida fluida en saltos ascendentes)
        const kLen = clamp(hop.eA * 0.65, 3.4, 5.2);
        const kStart = Math.max(-hop.eA + 1.2, hop.eA - kLen - 0.8);
        const hr = rail(overKicker(hop.pts, A, hop.ux, hop.uz, kStart, kLen, 1.25), true, true);
        hr.metal = true;
        hr.lift = (B2.h - A.h > 18) ? 27 : 21;
        hr.label = '¡SALTO RASCACIELOS!';
        hr.comboName = 'AZOTEA';
        hr.comboPts = 350;

        // Rampa de lanzamiento limpia sobre la azotea A alineada con el raíl hacia B
        const kWid = clamp(Math.min(A.hw, A.hd) * 1.05, 3.2, 4.4);
        const kx = A.x + hop.ux * kStart, kz = A.z + hop.uz * kStart;
        roofKicker(kx, kz, hYaw, kWid, kLen, 1.25, A.h, sector.primary);

        // Pista guía luminosa en la azotea A y zona de recepción luminosa en la azotea B
        const guideA = Math.max(2.0, hop.eA * 0.7);
        B.box(kWid * 0.55, 0.08, guideA, 0x262e3c, A.x, A.h + 0.06, A.z, hYaw, false);
        for (const sd of [-1, 1]) {
          putRot(B, A.x, A.z, hYaw, 0.2, 0.1, guideA, sector.primary, sd * (kWid * 0.32), A.h + 0.09, 0, false, true);
          putRot(WB, A.x, A.z, hYaw, 0.24, 0.12, guideA, sector.primary, sd * (kWid * 0.32), A.h + 0.11, 0, false, true);
        }
        // Balizas de anclaje estilo puente atirantado en los bordes de salida (A) y llegada (B)
        for (const [rf, px, pz] of [[A, hop.ax, hop.az], [B2, hop.bx, hop.bz]]) {
          for (const sd of [-1, 1]) {
            putRot(B, px, pz, hYaw, 0.34, 2.4, 0.34, 0x262e3c, sd * 2.1, rf.h + 1.2, 0, true);
            putRot(B, px, pz, hYaw, 0.42, 0.32, 0.42, sector.secondary, sd * 2.1, rf.h + 2.48, 0, false, true);
            putRot(WB, px, pz, hYaw, 0.46, 0.36, 0.46, sector.primary, sd * 2.1, rf.h + 2.48, 0, false, true);
          }
          // Franja luminosa de aterrizaje sobre B
          if (rf === B2) {
            const padL = clamp(hop.eB * 0.9, 3.0, 6.2);
            B.box(3.4, 0.08, padL, 0x242c3a, B2.x, B2.h + 0.06, B2.z, hYaw, false);
            for (const sd of [-1, 1]) {
              putRot(B, B2.x, B2.z, hYaw, 0.22, 0.1, padL, sector.secondary, sd * 1.75, B2.h + 0.09, 0, false, true);
              putRot(WB, B2.x, B2.z, hYaw, 0.24, 0.12, padL, sector.secondary, sd * 1.75, B2.h + 0.11, 0, false, true);
            }
          }
        }
      }

      // ---- C. DESCENSO ESPECTACULAR SKY-DROP EN EL ÚLTIMO RASCACIELOS (Rk → CALLE) ----
      if (exit) {
        const Rk = chain[chain.length - 1];
        const { ax, az, ex, ez, ux, uz, yaw: eYaw, eK } = exit;

        // Gran trampolín de lanzamiento final en la azotea Rk (H = 2.2 m para megasaltos al vacío)
        const dLen = clamp(eK * 0.72, 3.6, 5.5);
        const dWid = clamp(Math.min(Rk.hw, Rk.hd) * 1.15, 3.4, 4.8);
        const dStart = Math.max(-eK + 1.0, eK - dLen - 0.6);
        roofKicker(Rk.x + ux * dStart, Rk.z + uz * dStart, eYaw, dWid, dLen, 2.2, Rk.h, sector.secondary);

        // Balizas gemelas doradas/carmesí marcando el salto final
        for (const sd of [-1, 1]) {
          putRot(B, ax, az, eYaw, 0.42, 3.1, 0.42, 0x222836, sd * (dWid * 0.5 + 0.55), Rk.h + 1.55, 0, true);
          putRot(B, ax, az, eYaw, 0.54, 0.46, 0.54, sector.secondary, sd * (dWid * 0.5 + 0.55), Rk.h + 3.2, 0, false, true);
          putRot(WB, ax, az, eYaw, 0.58, 0.5, 0.58, sector.secondary, sd * (dWid * 0.5 + 0.55), Rk.h + 3.2, 0, false, true);
        }

        // Raíl descendente Sky-Drop desde Rk.h + 1.2 m hasta nivel de calle (y = 1.6 m)
        const dropPts = [];
        const ND = 14;
        for (let i = 0; i <= ND; i++) {
          const t = i / ND;
          const py = (Rk.h + 1.2) + (1.6 - (Rk.h + 1.2)) * smoothstep(t) + Math.sin(t * Math.PI) * 1.4;
          dropPts.push([ax + (ex - ax) * t, az + (ez - az) * t, py]);
        }
        // Pequeña prolongación horizontal de salida a ras de calle si está despejada
        const outX = ex + ux * 4.5, outZ = ez + uz * 4.5;
        if (Math.abs(outX) < 258 && Math.abs(outZ) < 258 && !laneNear(outX, outZ, 4.6) && !nearMonorail(outX, outZ, 4.2) && !footBusy(outX, outZ, eYaw, 1.5, 2.5, 0.5)) {
          dropPts.push([outX, outZ, 1.3]);
        }
        const dropRail = rail(overKicker(dropPts, Rk, ux, uz, dStart, dLen, 2.2), true, true);
        dropRail.metal = true;
        dropRail.label = '¡CAÍDA SKYLINE!';
        dropRail.comboName = 'DESCENSO';
        dropRail.comboPts = 400;

        // Soporte final limpio junto a la salida en calle (si no estorba ningún carril)
        const [sx2, sz2, sy2] = dropPts[10];
        if (!laneNear(sx2, sz2, 4.6) && !nearMonorail(sx2, sz2, 4.2) && !footBusy(sx2, sz2, 0, 0.9, 0.9, 0.35) && sy2 > 3.2) {
          B.box(0.62, sy2 - 0.3, 0.62, 0x2c3442, sx2, (sy2 - 0.3) / 2, sz2, 0, true);
          B.box(1.3, 0.32, 1.3, sector.secondary, sx2, sy2 - 0.3, sz2, 0, false, true);
          wbBox(0.76, 0.26, 0.76, sector.primary, sx2, Math.max(2.0, sy2 - 1.1), sz2, 0);
          boxes.push({ x: sx2, z: sz2, hw: 0.34, hd: 0.34, h: sy2 - 0.3, floor: false });
        }
      }

      // Balizas nocturnas en las 4 esquinas de cada azotea del circuito para legibilidad desde cualquier ángulo
      for (const rf of chain) {
        const bx = Math.max(1.2, rf.hw - 0.6), bz = Math.max(1.2, rf.hd - 0.6);
        for (const sx3 of [-1, 1]) {
          for (const sz3 of [-1, 1]) {
            B.box(0.32, 0.52, 0.32, 0x262e3c, rf.x + sx3 * bx, rf.h + 0.26, rf.z + sz3 * bz, 0, false);
            B.box(0.38, 0.24, 0.38, sector.primary, rf.x + sx3 * bx, rf.h + 0.58, rf.z + sz3 * bz, 0, false, true);
            wbBox(0.42, 0.28, 0.42, sector.primary, rf.x + sx3 * bx, rf.h + 0.58, rf.z + sz3 * bz, 0);
          }
        }
      }

      // Evitar warning de variable sin usar si se inspecciona
      void R;
      void arc;
      void solid;
      void decoR;
      void shadow;
      void TAU;
      void GR;
      void DK;
    }
  }

  return { buildUrbanRoads, buildSkyRails };
}
